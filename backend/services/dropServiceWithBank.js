/**
 * Drop lifecycle with bank-on-file enforcement for create + publish.
 */
const dropService = require('./dropService');
const { assertCreatorBankReady } = require('./creatorBankGate');

async function createDrop(prisma, creatorId, data) {
  const bank = await assertCreatorBankReady(prisma, creatorId);
  if (!bank.success) return bank;
  return dropService.createDrop(prisma, creatorId, data);
}

async function publishDrop(prisma, dropId, creatorId) {
  const bank = await assertCreatorBankReady(prisma, creatorId);
  if (!bank.success) return bank;
  return dropService.publishDrop(prisma, dropId, creatorId);
}

module.exports = {
  ...dropService,
  createDrop,
  publishDrop,
  assertCreatorBankReady,
};
