/**
 * KRE8 Drops — Entitlement Service
 * Access is granted ONLY via an active Entitlement record.
 * Never check Drop status alone to decide whether a buyer can access content.
 *
 * Paid sales: commission (10%) and creator net (90%) are based on the Drop's
 * listed price. Paystack fees are passed to the buyer at checkout, so they are
 * recorded on the ledger but not deducted from the creator.
 *
 * After each successful paid sale, the creator's 90% is auto-transferred to
 * their saved Nigerian bank account (Paystack Transfer), when bank is on file
 * and the amount meets the minimum.
 *
 * 1-of-1: first successful paid digital sale closes the Drop (same as physical).
 */

const { claimSale, refundCharge, LOST_SALE_MESSAGE } = require('./saleClaim');

const COMMISSION_RATE = 0.10; // 10% — frozen per transaction at purchase time

// Minimum auto-payout in kobo (₦100). Aligns with wallet min transfer.
const MIN_AUTO_PAYOUT_KOBO = parseInt(
  process.env.DROPS_MIN_WITHDRAWAL_KOBO || process.env.DROPS_MIN_AUTO_PAYOUT_KOBO || '10000',
  10
);

/**
 * Immediately send creatorNet to the creator's saved bank after a sale.
 * Non-blocking from the buyer's perspective (errors are logged, balance kept).
 */
async function triggerAutoPayout(prisma, creatorId, amountKobo) {
  try {
    const amount = Math.round(Number(amountKobo) || 0);
    if (amount <= 0) {
      return { success: false, reason: 'zero_amount' };
    }

    const bank = await prisma.creatorBankAccount.findUnique({
      where: { creatorId },
    });

    if (!bank || !bank.paystackRecipientCode) {
      console.log(
        `Auto-payout deferred: creator ${creatorId} has no bank account (₦${amount / 100} held in wallet)`
      );
      return { success: false, reason: 'no_bank_account' };
    }

    if (amount < MIN_AUTO_PAYOUT_KOBO) {
      console.log(
        `Auto-payout deferred: ₦${amount / 100} below minimum ₦${MIN_AUTO_PAYOUT_KOBO / 100} (held in wallet)`
      );
      return { success: false, reason: 'below_minimum' };
    }

    const { requestPayout } = require('./walletService');
    const payoutResult = await requestPayout(prisma, creatorId, {
      amountKobo: amount,
      allowConcurrent: true,
      reason: 'KRE8 Drops sale — auto payout',
    });

    if (payoutResult.success) {
      console.log(
        `Auto-payout ok: ₦${amount / 100} → creator ${creatorId} (${payoutResult.payout?.status || 'submitted'})`
      );
    } else {
      console.error(`Auto-payout failed for creator ${creatorId}:`, payoutResult.error || payoutResult.reason);
    }

    return payoutResult;
  } catch (error) {
    console.error('Auto-payout error:', error);
    return { success: false, reason: 'error', error: error.message };
  }
}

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
            price: true,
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
            provider: true,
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

async function claimFreeDrop(prisma, { dropId, buyerId }) {
  if (!buyerId) {
    return { success: false, error: 'Not authenticated', status: 401 };
  }

  const drop = await prisma.drop.findUnique({
    where: { id: dropId },
    select: {
      id: true,
      title: true,
      slug: true,
      price: true,
      currency: true,
      status: true,
      creatorId: true,
      publishAt: true,
      saleEndsAt: true,
    },
  });

  if (!drop) {
    return { success: false, error: 'Drop not found', status: 404 };
  }
  if (drop.creatorId === buyerId) {
    return {
      success: false,
      error: 'You already own this Drop as the creator — it will not appear in Library purchases',
      status: 400,
    };
  }

  const price = Number(drop.price) || 0;
  if (price > 0) {
    return { success: false, error: 'This Drop is not free — use checkout', status: 400 };
  }

  const now = new Date();
  if (drop.status !== 'live') {
    return { success: false, error: 'This Drop is not available to claim', status: 400 };
  }
  if (drop.publishAt && new Date(drop.publishAt) > now) {
    return { success: false, error: 'Sale has not started yet', status: 400 };
  }
  if (drop.saleEndsAt && new Date(drop.saleEndsAt) < now) {
    return { success: false, error: 'Sale has ended', status: 400 };
  }

  const already = await hasEntitlement(prisma, buyerId, dropId);
  if (already) {
    return {
      success: true,
      alreadyOwned: true,
      message: 'Already in your Library',
    };
  }

  const idempotencyKey = `free_${dropId}_${buyerId}`;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existingEnt = await tx.dropEntitlement.findFirst({
        where: { buyerId, dropId, status: 'active' },
      });
      if (existingEnt) {
        return { alreadyOwned: true, entitlement: existingEnt };
      }

      let purchase = await tx.dropPurchase.findFirst({
        where: {
          OR: [{ idempotencyKey }, { dropId, buyerId }],
        },
      });

      if (purchase && purchase.paymentStatus === 'success') {
        let ent = await tx.dropEntitlement.findFirst({
          where: { purchaseId: purchase.id },
        });
        if (!ent) {
          ent = await grantEntitlement(tx, {
            purchaseId: purchase.id,
            buyerId,
            dropId,
          });
        }
        return { alreadyOwned: true, purchase, entitlement: ent };
      }

      if (!purchase) {
        purchase = await tx.dropPurchase.create({
          data: {
            dropId,
            buyerId,
            amount: 0,
            currency: drop.currency || 'NGN',
            paymentStatus: 'success',
            provider: 'free_claim',
            providerReference: idempotencyKey,
            idempotencyKey,
            paidAt: new Date(),
          },
        });
      } else {
        purchase = await tx.dropPurchase.update({
          where: { id: purchase.id },
          data: {
            paymentStatus: 'success',
            provider: 'free_claim',
            providerReference: purchase.providerReference || idempotencyKey,
            paidAt: new Date(),
            amount: 0,
          },
        });
      }

      const entitlement = await grantEntitlement(tx, {
        purchaseId: purchase.id,
        buyerId,
        dropId,
      });

      const existingTx = await tx.dropTransaction.findUnique({
        where: { purchaseId: purchase.id },
      });
      if (!existingTx) {
        await tx.dropTransaction.create({
          data: {
            purchaseId: purchase.id,
            grossAmount: 0,
            commissionRate: 0,
            commissionAmount: 0,
            processingFee: 0,
            creatorNet: 0,
            currency: drop.currency || 'NGN',
          },
        });
      }

      await tx.dropEvent.create({
        data: {
          dropId,
          eventType: 'claimed_free',
          actorId: buyerId,
          metadata: JSON.stringify({ purchaseId: purchase.id, amountKobo: 0 }),
        },
      });

      return { alreadyOwned: false, purchase, entitlement };
    });

    return {
      success: true,
      alreadyOwned: !!result.alreadyOwned,
      purchase: result.purchase,
      entitlement: result.entitlement,
      message: result.alreadyOwned
        ? 'Already in your Library'
        : 'Added to your Library',
    };
  } catch (error) {
    if (error.code === 'P2002') {
      try {
        const purchase = await prisma.dropPurchase.findFirst({
          where: { dropId, buyerId },
        });
        if (purchase) {
          const ent = await prisma.dropEntitlement.findFirst({
            where: { purchaseId: purchase.id },
          });
          if (!ent) {
            await prisma.dropEntitlement.create({
              data: {
                purchaseId: purchase.id,
                buyerId,
                dropId,
                status: 'active',
                grantedAt: new Date(),
              },
            });
          }
        }
      } catch (e) {
        console.error('claimFreeDrop race recovery:', e);
      }
      return {
        success: true,
        alreadyOwned: true,
        message: 'Already in your Library',
      };
    }
    console.error('claimFreeDrop error:', error);
    return { success: false, error: error.message || 'Claim failed', status: 500 };
  }
}

/**
 * Create the full post-payment records in one transaction:
 * Purchase (success) + Entitlement + Ledger + Creator wallet credit (90% of listed).
 * Then auto-transfer creator net to bank when possible.
 * Closes the Drop (1-of-1) after first paid digital sale.
 */
async function fulfillSuccessfulPayment(prisma, {
  dropId,
  buyerId,
  amountKobo,
  listedAmountKobo,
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
      // A second, different charge for something already bought
      if (existing.providerReference && existing.providerReference !== providerReference) {
        await refundCharge(prisma, { reference: providerReference, dropId, buyerId, amountKobo });
      }
      return { alreadyProcessed: true, purchase: existing };
    }
  }

  const charged = Math.round(Number(amountKobo) || 0);
  let listed = listedAmountKobo != null ? Math.round(Number(listedAmountKobo) || 0) : null;
  if (listed == null || listed <= 0) {
    const dropRow = await prisma.drop.findUnique({
      where: { id: dropId },
      select: { price: true },
    });
    listed = dropRow ? Math.round(Number(dropRow.price) || 0) : charged;
  }
  if (listed <= 0) listed = charged;

  const fee = Math.max(0, Math.round(Number(processingFeeKobo) || 0));
  const commissionAmount = Math.round(listed * COMMISSION_RATE);
  const creatorNet = Math.max(0, listed - commissionAmount);

  const result = await prisma.$transaction(async (tx) => {
    // Claim first: a concurrent confirmation waits here until this one commits
    if (!(await claimSale(tx, dropId, `digital:${buyerId}`))) {
      return { lostSale: true };
    }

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
          amount: charged,
        },
      });
    } else {
      purchase = await tx.dropPurchase.create({
        data: {
          dropId,
          buyerId,
          amount: charged,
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
        grossAmount: listed,
        commissionRate: COMMISSION_RATE,
        commissionAmount,
        processingFee: fee,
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
          chargedAmountKobo: charged,
          listedAmountKobo: listed,
          processingFeeKobo: fee,
          commissionAmount,
          creatorNet,
          autoPayout: true,
        }),
      },
    });

    return {
      alreadyProcessed: false,
      purchase: { ...purchase, entitlement, transaction },
      emailPayload: {
        dropId,
        buyerId,
        amountKobo: charged,
        listedAmountKobo: listed,
        currency,
        providerReference: providerReference || purchase.providerReference,
        commissionAmount,
        creatorNet,
        purchaseId: purchase.id,
      },
      creatorNet,
      creatorId: drop ? drop.creatorId : null,
    };
  });

  if (result.lostSale) {
    await prisma.dropPurchase.updateMany({
      where: { dropId, buyerId, paymentStatus: { not: 'success' } },
      data: { paymentStatus: 'failed' },
    });
    await refundCharge(prisma, { reference: providerReference, dropId, buyerId, amountKobo });
    return { success: false, lostSale: true, purchase: null, error: LOST_SALE_MESSAGE };
  }

  if (!result.alreadyProcessed && result.emailPayload) {
    try {
      const { sendDropPurchaseEmailsSafe } = require('./dropEmail');
      sendDropPurchaseEmailsSafe(prisma, result.emailPayload);
    } catch (err) {
      console.error('Could not queue drop purchase emails:', err.message || err);
    }
  }

  // 1-of-1: close Drop after first paid digital sale
  if (!result.alreadyProcessed && result.purchase && dropId) {
    try {
      const shipping = require('./shipping/shipping.service');
      if (typeof shipping.markDropSold === 'function') {
        await shipping.markDropSold(prisma, dropId, 'digital_sale');
      } else {
        await prisma.drop.updateMany({
          where: { id: dropId, status: 'live' },
          data: { status: 'closed' },
        });
      }
    } catch (e) {
      try {
        await prisma.drop.updateMany({
          where: { id: dropId, status: 'live' },
          data: { status: 'closed' },
        });
      } catch (e2) {
        console.error('Could not mark drop sold after digital payment:', e2.message || e2);
      }
    }
  }

  const netForPayout = result.creatorNet != null ? result.creatorNet : creatorNet;
  const creatorIdForPayout = result.creatorId;
  if (!result.alreadyProcessed && result.purchase && netForPayout > 0 && creatorIdForPayout) {
    setImmediate(() => {
      triggerAutoPayout(prisma, creatorIdForPayout, netForPayout).catch((err) => {
        console.error('Auto-payout failed (non-blocking):', err);
      });
    });
  }

  return result;
}

module.exports = {
  COMMISSION_RATE,
  MIN_AUTO_PAYOUT_KOBO,
  hasEntitlement,
  getEntitlement,
  listBuyerEntitlements,
  grantEntitlement,
  revokeEntitlement,
  claimFreeDrop,
  fulfillSuccessfulPayment,
  triggerAutoPayout,
};
