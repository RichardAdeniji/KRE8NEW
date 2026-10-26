/**
 * KRE8 Drops — Entitlement Service
 * Access is granted ONLY via an active Entitlement record.
 * Never check Drop status alone to decide whether a buyer can access content.
 */

const COMMISSION_RATE = 0.10; // 10% — frozen per transaction at purchase time

// Minimum auto-payout amount in kobo (₦1,000)
const MIN_AUTO_PAYOUT_KOBO = 100000;

/**
 * Trigger automatic payout to creator's bank account
 */
async function triggerAutoPayout(prisma, creatorId, amountKobo) {
  try {
    // Check if creator has a bank account
    const bank = await prisma.creatorBankAccount.findUnique({
      where: { creatorId },
    });

    if (!bank || !bank.paystackRecipientCode) {
      console.log(`Auto-payout skipped: creator ${creatorId} has no bank account`);
      return { success: false, reason: 'no_bank_account' };
    }

    // Check minimum payout amount
    if (amountKobo < MIN_AUTO_PAYOUT_KOBO) {
      console.log(`Auto-payout skipped: amount ${amountKobo} below minimum ${MIN_AUTO_PAYOUT_KOBO}`);
      return { success: false, reason: 'below_minimum' };
    }

    // Check for existing pending payout
    const existingPayout = await prisma.creatorPayout.findFirst({
      where: {
        creatorId,
        status: { in: ['pending', 'processing'] },
      },
    });

    if (existingPayout) {
      console.log(`Auto-payout skipped: creator ${creatorId} has payout in progress`);
      return { success: false, reason: 'payout_in_progress' };
    }

    // Import and use payout service
    const { requestPayout } = require('./walletService');
    const payoutResult = await requestPayout(prisma, creatorId, { amountKobo });

    if (payoutResult.success) {
      console.log(`Auto-payout successful: ₦${amountKobo / 100} sent to creator ${creatorId}`);
    } else {
      console.error(`Auto-payout failed for creator ${creatorId}:`, payoutResult.error);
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

/**
 * Free Drop claim — creates a ₦0 success purchase + active entitlement
 * so the Drop appears in Library. Idempotent if already owned.
 */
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
      // Unique race — ensure entitlement exists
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
 * Purchase (success) + Entitlement + Ledger + Creator wallet credit (90%).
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

      // Trigger auto-payout after transaction commits
      // We'll do this outside the transaction to avoid rollback if payout fails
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

  if (!result.alreadyProcessed && result.emailPayload) {
    try {
      const { sendDropPurchaseEmailsSafe } = require('./dropEmail');
      sendDropPurchaseEmailsSafe(prisma, result.emailPayload);
    } catch (err) {
      console.error('Could not queue drop purchase emails:', err.message || err);
    }
  }

  // Trigger auto-payout after transaction commits
  if (!result.alreadyProcessed && result.purchase && creatorNet > 0) {
    try {
      const drop = await prisma.drop.findUnique({
        where: { id: dropId },
        select: { creatorId: true },
      });
      if (drop) {
        // Fire and forget - don't block the response
        triggerAutoPayout(prisma, drop.creatorId, creatorNet).catch((err) => {
          console.error('Auto-payout failed (non-blocking):', err);
        });
      }
    } catch (err) {
      console.error('Error preparing auto-payout:', err);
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
  claimFreeDrop,
  fulfillSuccessfulPayment,
  triggerAutoPayout,
};
