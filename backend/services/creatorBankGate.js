/**
 * Creators must have a verified Nigerian bank on file before creating or
 * publishing Drops so sale auto-payouts can reach them.
 */

async function assertCreatorBankReady(prisma, creatorId) {
  if (!creatorId) {
    return {
      success: false,
      error: 'Not authenticated',
      code: 'BANK_REQUIRED',
      status: 401,
    };
  }

  const bank = await prisma.creatorBankAccount.findUnique({
    where: { creatorId },
  });

  if (
    !bank ||
    !String(bank.accountNumber || '').trim() ||
    !String(bank.bankCode || '').trim() ||
    !String(bank.paystackRecipientCode || '').trim()
  ) {
    return {
      success: false,
      error:
        'Add and verify your Nigerian bank account (bank + 10-digit account number) before creating a Drop. Open Wallet to save it.',
      code: 'BANK_REQUIRED',
      status: 400,
    };
  }

  return { success: true, bank };
}

module.exports = { assertCreatorBankReady };
