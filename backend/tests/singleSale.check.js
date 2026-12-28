/**
 * Two buyers, one Drop, against a real Postgres. Paystack is stubbed.
 * Use a throwaway database only:  DATABASE_URL=... node tests/singleSale.check.js
 */
const assert = require('assert');
const { randomUUID } = require('crypto');
const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const refunds = [];
axios.post = async (url, body) => { if (url.endsWith('/refund')) refunds.push(body.transaction); return { data: { status: true } }; };

const { fulfillSuccessfulPayment } = require('../services/entitlementService');
const prisma = new PrismaClient();

(async () => {
  const user = (n) => prisma.user.create({ data: { email: `${n}-${randomUUID()}@test.local`, fullName: n, username: randomUUID(), password: 'x' } });
  for (let round = 0; round < 5; round++) {
    const creator = await user('creator');
    const buyers = [await user('a'), await user('b')];
    const drop = await prisma.drop.create({
      data: { creatorId: creator.id, title: 't', description: 'd', category: 'music', price: 100000, status: 'live' },
    });
    const pay = (buyer, ref) => fulfillSuccessfulPayment(prisma, {
      dropId: drop.id, buyerId: buyer.id, amountKobo: 100000, listedAmountKobo: 100000,
      providerReference: ref, idempotencyKey: ref,
    });
    const refs = [randomUUID(), randomUUID()];
    refunds.length = 0;
    const results = await Promise.all([pay(buyers[0], refs[0]), pay(buyers[1], refs[1])]);
    const lost = results.findIndex((r) => r.lostSale);
    assert.strictEqual(results.filter((r) => r.lostSale).length, 1, 'exactly one buyer loses');
    assert.strictEqual(await prisma.dropEntitlement.count({ where: { dropId: drop.id } }), 1);
    const balance = await prisma.creatorBalance.findUnique({ where: { creatorId: creator.id } });
    assert.strictEqual(balance.availableBalance, 90000, 'creator credited once');
    assert.deepStrictEqual(refunds, [refs[lost]]);

    // Replays refund nothing more; a second charge from the winner is refunded
    await pay(buyers[lost], refs[lost]);
    await pay(buyers[1 - lost], refs[1 - lost]);
    assert.strictEqual(refunds.length, 1);
    const extra = randomUUID();
    await fulfillSuccessfulPayment(prisma, {
      dropId: drop.id, buyerId: buyers[1 - lost].id, amountKobo: 100000,
      providerReference: extra, idempotencyKey: refs[1 - lost],
    });
    assert.deepStrictEqual(refunds, [refs[lost], extra]);
  }
  console.log('PASS: single sale');
  await prisma.$disconnect();
  process.exit(0);
})().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
