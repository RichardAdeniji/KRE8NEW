#!/usr/bin/env node
/**
 * One-shot commerce wipe for staging or production DATABASE_URL.
 *
 * Dry run:
 *   node scripts/wipe-commerce.js
 *
 * Live wipe (required phrase):
 *   CONFIRM=WIPE_DROPS_AND_EARNINGS node scripts/wipe-commerce.js
 *
 * Keep payout rows, only zero balances + delete drops:
 *   CONFIRM=WIPE_DROPS_AND_EARNINGS KEEP_PAYOUTS=1 node scripts/wipe-commerce.js
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { resetCommerce, CONFIRM_PHRASE } = require('../services/commerceResetService');

async function main() {
  const confirm = process.env.CONFIRM || '';
  const dryRun = confirm !== CONFIRM_PHRASE;
  const clearPayoutHistory = process.env.KEEP_PAYOUTS !== '1';

  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set');
    process.exit(1);
  }

  const urlHint = String(process.env.DATABASE_URL).replace(/:[^:@/]+@/, ':***@');
  console.log('Commerce wipe');
  console.log('  database:', urlHint.slice(0, 80) + (urlHint.length > 80 ? '…' : ''));
  console.log('  mode:', dryRun ? 'DRY RUN (set CONFIRM=' + CONFIRM_PHRASE + ' to wipe)' : 'LIVE WIPE');
  console.log('  clear payout history:', clearPayoutHistory);

  const prisma = new PrismaClient();
  try {
    const result = await resetCommerce(prisma, {
      confirm: dryRun ? '' : confirm,
      dryRun,
      clearPayoutHistory,
    });
    console.log(JSON.stringify(result, null, 2));
    if (!result.success) process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
