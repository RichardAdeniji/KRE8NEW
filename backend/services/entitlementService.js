/**
 * KRE8 Drops — Entitlement Service
 * Access is granted ONLY via an active Entitlement record.
 * Never check Drop status alone to decide whether a buyer can access content.
 */

const COMMISSION_RATE = 0.10; // 10% — frozen per transaction at purchase time

async function hasEntitlement(prisma, userId, dropId) {
  if (!userId || !dropId) return false;

  const entitlement = await prisma.dropEntitlement.findFirst({
    where: {
      buyerId: userId,
      dropId,
      status: 'active',
    },
    select: { id: true },
  });

  return !!entitlement;
}

async function getEntitlement(prisma, userId, dropId) {
  if (!userId || !dropId) return null;

  return prisma.dropEntitlement.findFirst({
    where: {
      buyerId: userId,
      dropId,
      status: 'active',
    },
    include: {
      purchase: {
        select: {
          id: true,
          amount: true,
          currency: true,
          paidAt: true,
          providerReference: true,
        },
      },
    },
  });
}

async function listBuyerEntitlements(prisma, buyerId, { page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.dropEntitlement.findMany({
      where: { buyerId, status: 'active' },
      include: {
        drop: {
          select: {
            id: true,
            title: true,
            coverImage: true,
            category: true,
            slug: true,
            status: true,
            creator: {
              select: {
                id: true,
                fullName: true,
                username: true,
                profilePicture: true,
              },
            },
          },
        },
        purchase: {
          select: {
            amount: true,
            currency: true,
            paidAt: true,
          },
        },
      },
      orderBy: { grantedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.dropEntitlement.count({
      where: { buyerId, status: 'active' },
    }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
  };
}

async function grantEntitlement(tx, { purchaseId, buyerId, dropId }) {
  return tx.dropEntitlement.create({
    data: {
      purchaseId,
      buyerId,
      dropId,
      status: 'active',
      grantedAt: new Date(),
    },
  });
}

async function revokeEntitlement(prisma, entitlementId, reason, actorId = null) {
  const entitlement = await prisma.dropEntitlement.update({
    where: { id: entitlementId },
    data: {
      status: 'revoked',
      revokedAt: new Date(),
      revokeReason: reason || 'revoked',
    },
  });

  await prisma.dropEvent.create({
    data: {
      dropId: entitlement.dropId,
      eventType: 'entitlement_revoked',
      actorId,
      metadata: JSON.stringify({ entitlementId, reason }),
    },
  });

  return entitlement;
}

/**
 * Create the full post-payment records in one transaction:
 * Purchase (success) + Entitlement + Ledger + Creator wallet credit (90%).
 * Creator net goes to availableBalance so they can withdraw.
 * Idempotent on providerReference / idempotencyKey.
 * On first success only: emails buyer receipt + seller sale notice.
 */
async function fulfillSuccessfulPayment(prisma, {
  dropId,
  buyerId,
  amountKobo,
  currency = 'NGN',
  providerReference,
  idempotencyKey,
  processingFeeKobo = 0,
}) {
  if (providerReference) {
    const existing = await prisma.dropPurchase.findFirst({
      where: {
        OR: [
          { providerReference },
          { idempotencyKey },
        ],
        paymentStatus: 'success',
      },
      include: { entitlement: true, transaction: true },
    });
    if (existing) {
      return { alreadyProcessed: true, purchase: existing };
    }
  }

  const commissionAmount = Math.round(amountKobo * COMMISSION_RATE);
  const creatorNet = amountKobo - commissionAmount - processingFeeKobo;

  const result = await prisma.$transaction(async (tx) => {
    let purchase = await tx.dropPurchase.findFirst({
      where: {
        OR: [
          { idempotencyKey },
          ...(providerReference ? [{ providerReference }] : []),
        ],
      },
    });

    if (purchase) {
      if (purchase.paymentStatus === 'success') {
        const full = await tx.dropPurchase.findUnique({
          where: { id: purchase.id },
          include: { entitlement: true, transaction: true },
        });
        return { alreadyProcessed: true, purchase: full };
      }
      purchase = await tx.dropPurchase.update({
        where: { id: purchase.id },
        data: {
          paymentStatus: 'success',
          providerReference: providerReference || purchase.providerReference,
          paidAt: new Date(),
          amount: amountKobo,
        },
      });
    } else {
      purchase = await tx.dropPurchase.create({
        data: {
          dropId,
          buyerId,
          amount: amountKobo,
          currency,
          paymentStatus: 'success',
          provider: 'paystack',
          providerReference,
          idempotencyKey,
          paidAt: new Date(),
        },
      });
    }

    const entitlement = await grantEntitlement(tx, {
      purchaseId: purchase.id,
      buyerId,
      dropId,
    });

    const transaction = await tx.dropTransaction.create({
      data: {
        purchaseId: purchase.id,
        grossAmount: amountKobo,
        commissionRate: COMMISSION_RATE,
        commissionAmount,
        processingFee: processingFeeKobo,
        creatorNet,
        currency,
      },
    });

    const drop = await tx.drop.findUnique({
      where: { id: dropId },
      select: { creatorId: true },
    });

    if (drop && creatorNet > 0) {
      await tx.creatorBalance.upsert({
        where: { creatorId: drop.creatorId },
        create: {
          creatorId: drop.creatorId,
          pendingBalance: 0,
          availableBalance: creatorNet,
          paidBalance: 0,
        },
        update: {
          availableBalance: { increment: creatorNet },
        },
      });
    }

    await tx.dropEvent.create({
      data: {
        dropId,
        eventType: 'purchased',
        actorId: buyerId,
        metadata: JSON.stringify({
          purchaseId: purchase.id,
          amountKobo,
          commissionAmount,
          creatorNet,
          wallet: 'available',
        }),
      },
    });

    return {
      alreadyProcessed: false,
      purchase: { ...purchase, entitlement, transaction },
      emailPayload: {
        dropId,
        buyerId,
        amountKobo,
        currency,
        providerReference: providerReference || purchase.providerReference,
        commissionAmount,
        creatorNet,
        purchaseId: purchase.id,
      },
    };
  });

  // First-time fulfillment only — never re-send on idempotent retries
  if (!result.alreadyProcessed && result.emailPayload) {
    try {
      const { sendDropPurchaseEmailsSafe } = require('./dropEmail');
      sendDropPurchaseEmailsSafe(prisma, result.emailPayload);
    } catch (err) {
      console.error('Could not queue drop purchase emails:', err.message || err);
    }
  }

  return result;
}

module.exports = {
  COMMISSION_RATE,
  hasEntitlement,
  getEntitlement,
  listBuyerEntitlements,
  grantEntitlement,
  revokeEntitlement,
  fulfillSuccessfulPayment,
};
