-- CreateEnum
CREATE TYPE "DropStatus" AS ENUM ('draft', 'scheduled', 'live', 'closed', 'suspended', 'removed');

-- CreateEnum
CREATE TYPE "DropAssetAccessLevel" AS ENUM ('public', 'preview', 'private');

-- CreateEnum
CREATE TYPE "DropPurchaseStatus" AS ENUM ('pending', 'success', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "DropEntitlementStatus" AS ENUM ('active', 'revoked');

-- CreateEnum
CREATE TYPE "CreatorPayoutStatus" AS ENUM ('pending', 'processing', 'paid', 'failed');

-- CreateTable
CREATE TABLE "drops" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "coverImage" TEXT,
    "price" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "status" "DropStatus" NOT NULL DEFAULT 'draft',
    "publishAt" TIMESTAMP(3),
    "saleEndsAt" TIMESTAMP(3),
    "slug" TEXT,
    "previewText" TEXT,
    "rightsConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "adminNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drop_assets" (
    "id" TEXT NOT NULL,
    "dropId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "assetType" TEXT NOT NULL,
    "accessLevel" "DropAssetAccessLevel" NOT NULL DEFAULT 'private',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drop_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drop_purchases" (
    "id" TEXT NOT NULL,
    "dropId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "paymentStatus" "DropPurchaseStatus" NOT NULL DEFAULT 'pending',
    "provider" TEXT NOT NULL DEFAULT 'paystack',
    "providerReference" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drop_purchases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drop_entitlements" (
    "id" TEXT NOT NULL,
    "purchaseId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "dropId" TEXT NOT NULL,
    "status" "DropEntitlementStatus" NOT NULL DEFAULT 'active',
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "revokeReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drop_entitlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drop_transactions" (
    "id" TEXT NOT NULL,
    "purchaseId" TEXT NOT NULL,
    "grossAmount" INTEGER NOT NULL,
    "commissionRate" DECIMAL(5,4) NOT NULL,
    "commissionAmount" INTEGER NOT NULL,
    "processingFee" INTEGER NOT NULL DEFAULT 0,
    "creatorNet" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "drop_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_balances" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "pendingBalance" INTEGER NOT NULL DEFAULT 0,
    "availableBalance" INTEGER NOT NULL DEFAULT 0,
    "paidBalance" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_balances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_payouts" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "status" "CreatorPayoutStatus" NOT NULL DEFAULT 'pending',
    "provider" TEXT NOT NULL DEFAULT 'paystack',
    "providerReference" TEXT,
    "bankCode" TEXT,
    "accountNumber" TEXT,
    "accountName" TEXT,
    "failureReason" TEXT,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "drop_events" (
    "id" TEXT NOT NULL,
    "dropId" TEXT,
    "eventType" TEXT NOT NULL,
    "actorId" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "drop_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "drops_slug_key" ON "drops"("slug");

-- CreateIndex
CREATE INDEX "drops_creatorId_idx" ON "drops"("creatorId");

-- CreateIndex
CREATE INDEX "drops_status_idx" ON "drops"("status");

-- CreateIndex
CREATE INDEX "drops_saleEndsAt_idx" ON "drops"("saleEndsAt");

-- CreateIndex
CREATE INDEX "drops_publishAt_idx" ON "drops"("publishAt");

-- CreateIndex
CREATE INDEX "drop_assets_dropId_idx" ON "drop_assets"("dropId");

-- CreateIndex
CREATE UNIQUE INDEX "drop_purchases_idempotencyKey_key" ON "drop_purchases"("idempotencyKey");

-- CreateIndex
CREATE INDEX "drop_purchases_buyerId_idx" ON "drop_purchases"("buyerId");

-- CreateIndex
CREATE INDEX "drop_purchases_providerReference_idx" ON "drop_purchases"("providerReference");

-- CreateIndex
CREATE INDEX "drop_purchases_paymentStatus_idx" ON "drop_purchases"("paymentStatus");

-- CreateIndex
CREATE UNIQUE INDEX "drop_purchases_dropId_buyerId_key" ON "drop_purchases"("dropId", "buyerId");

-- CreateIndex
CREATE UNIQUE INDEX "drop_entitlements_purchaseId_key" ON "drop_entitlements"("purchaseId");

-- CreateIndex
CREATE INDEX "drop_entitlements_buyerId_dropId_idx" ON "drop_entitlements"("buyerId", "dropId");

-- CreateIndex
CREATE INDEX "drop_entitlements_status_idx" ON "drop_entitlements"("status");

-- CreateIndex
CREATE UNIQUE INDEX "drop_transactions_purchaseId_key" ON "drop_transactions"("purchaseId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_balances_creatorId_key" ON "creator_balances"("creatorId");

-- CreateIndex
CREATE INDEX "creator_payouts_creatorId_idx" ON "creator_payouts"("creatorId");

-- CreateIndex
CREATE INDEX "creator_payouts_status_idx" ON "creator_payouts"("status");

-- CreateIndex
CREATE INDEX "drop_events_dropId_idx" ON "drop_events"("dropId");

-- CreateIndex
CREATE INDEX "drop_events_eventType_idx" ON "drop_events"("eventType");

-- CreateIndex
CREATE INDEX "drop_events_createdAt_idx" ON "drop_events"("createdAt");

-- AddForeignKey
ALTER TABLE "drops" ADD CONSTRAINT "drops_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_assets" ADD CONSTRAINT "drop_assets_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "drops"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_purchases" ADD CONSTRAINT "drop_purchases_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "drops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_purchases" ADD CONSTRAINT "drop_purchases_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_entitlements" ADD CONSTRAINT "drop_entitlements_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "drop_purchases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_entitlements" ADD CONSTRAINT "drop_entitlements_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_entitlements" ADD CONSTRAINT "drop_entitlements_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "drops"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_transactions" ADD CONSTRAINT "drop_transactions_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "drop_purchases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_balances" ADD CONSTRAINT "creator_balances_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_payouts" ADD CONSTRAINT "creator_payouts_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_events" ADD CONSTRAINT "drop_events_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "drops"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "drop_events" ADD CONSTRAINT "drop_events_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
