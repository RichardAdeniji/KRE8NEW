const { PrismaClient } = require('@prisma/client');

/** Shared Prisma client — prefer this over `new PrismaClient()` per file. */
const prisma = new PrismaClient();

module.exports = { prisma };
