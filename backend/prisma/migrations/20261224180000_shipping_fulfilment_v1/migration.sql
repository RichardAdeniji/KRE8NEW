-- KRE8 Shipping & Fulfilment v1 (manual provider ready; Speedaf later)

ALTER TABLE "drops" ADD COLUMN IF NOT EXISTS "physicalEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "drops" ADD COLUMN IF NOT EXISTS "physicalPrice" INTEGER;
ALTER TABLE "drops" ADD COLUMN IF NOT EXISTS "physicalSizeCodes" TEXT;

CREATE TABLE IF NOT EXISTS "shipping_package_presets" (
  "id" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "printWidthCm" DOUBLE PRECISION,
  "printHeightCm" DOUBLE PRECISION,
  "packageLengthCm" DOUBLE PRECISION NOT NULL,
  "packageWidthCm" DOUBLE PRECISION NOT NULL,
  "packageHeightCm" DOUBLE PRECISION NOT NULL,
  "packageWeightKg" DOUBLE PRECISION NOT NULL,
  "frameType" TEXT NOT NULL DEFAULT 'standard',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "shipping_package_presets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "shipping_package_presets_code_key" ON "shipping_package_presets"("code");

CREATE TABLE IF NOT EXISTS "shipping_addresses" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "street" TEXT NOT NULL,
  "landmark" TEXT,
  "postalCode" TEXT,
  "instructions" TEXT,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "shipping_addresses_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "shipping_addresses_userId_idx" ON "shipping_addresses"("userId");

CREATE TABLE IF NOT EXISTS "shipping_quotes" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "dropId" TEXT,
  "presetId" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'MANUAL',
  "serviceCode" TEXT NOT NULL,
  "serviceName" TEXT NOT NULL,
  "feeKobo" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "originSnapshot" TEXT NOT NULL,
  "addressSnapshot" TEXT NOT NULL,
  "packageSnapshot" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "rawResponse" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "shipping_quotes_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "shipping_quotes_userId_idx" ON "shipping_quotes"("userId");
CREATE INDEX IF NOT EXISTS "shipping_quotes_expiresAt_idx" ON "shipping_quotes"("expiresAt");

CREATE TABLE IF NOT EXISTS "physical_orders" (
  "id" TEXT NOT NULL,
  "orderNumber" TEXT NOT NULL,
  "buyerId" TEXT NOT NULL,
  "dropId" TEXT NOT NULL,
  "presetId" TEXT NOT NULL,
  "sizeCode" TEXT NOT NULL,
  "quoteId" TEXT,
  "digitalPurchaseId" TEXT,
  "artworkAmountKobo" INTEGER NOT NULL,
  "shippingFeeKobo" INTEGER NOT NULL,
  "totalKobo" INTEGER NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "addressSnapshot" TEXT NOT NULL,
  "paymentStatus" TEXT NOT NULL DEFAULT 'pending',
  "provider" TEXT NOT NULL DEFAULT 'paystack',
  "providerReference" TEXT,
  "idempotencyKey" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending_payment',
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "physical_orders_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "physical_orders_orderNumber_key" ON "physical_orders"("orderNumber");
CREATE UNIQUE INDEX IF NOT EXISTS "physical_orders_idempotencyKey_key" ON "physical_orders"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "physical_orders_buyerId_idx" ON "physical_orders"("buyerId");
CREATE INDEX IF NOT EXISTS "physical_orders_status_idx" ON "physical_orders"("status");
CREATE INDEX IF NOT EXISTS "physical_orders_dropId_idx" ON "physical_orders"("dropId");

CREATE TABLE IF NOT EXISTS "shipments" (
  "id" TEXT NOT NULL,
  "physicalOrderId" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'MANUAL',
  "providerShipmentId" TEXT,
  "trackingNumber" TEXT,
  "waybillUrl" TEXT,
  "shippingFeeKobo" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending_booking',
  "idempotencyKey" TEXT NOT NULL,
  "bookedAt" TIMESTAMP(3),
  "deliveredAt" TIMESTAMP(3),
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "shipments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "shipments_physicalOrderId_key" ON "shipments"("physicalOrderId");
CREATE UNIQUE INDEX IF NOT EXISTS "shipments_idempotencyKey_key" ON "shipments"("idempotencyKey");
CREATE INDEX IF NOT EXISTS "shipments_status_idx" ON "shipments"("status");
CREATE INDEX IF NOT EXISTS "shipments_trackingNumber_idx" ON "shipments"("trackingNumber");

CREATE TABLE IF NOT EXISTS "shipping_events" (
  "id" TEXT NOT NULL,
  "shipmentId" TEXT,
  "physicalOrderId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "message" TEXT,
  "rawPayload" TEXT,
  "actorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "shipping_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "shipping_events_physicalOrderId_idx" ON "shipping_events"("physicalOrderId");
CREATE INDEX IF NOT EXISTS "shipping_events_shipmentId_idx" ON "shipping_events"("shipmentId");

INSERT INTO "shipping_package_presets" ("id","code","label","printWidthCm","printHeightCm","packageLengthCm","packageWidthCm","packageHeightCm","packageWeightKg","frameType","isActive","sortOrder","notes","createdAt","updatedAt")
VALUES
  (gen_random_uuid()::text, 'A4', 'A4 framed print', 21, 29.7, 35, 28, 6, 1.2, 'standard', true, 1, 'Placeholder dims — measure before live Speedaf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A3', 'A3 framed print', 29.7, 42, 45, 35, 8, 1.8, 'standard', true, 2, 'Placeholder dims — measure before live Speedaf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A2', 'A2 framed print', 42, 59.4, 65, 48, 10, 2.8, 'standard', true, 3, 'Placeholder dims — measure before live Speedaf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'A1', 'A1 framed print', 59.4, 84.1, 90, 65, 12, 4.0, 'standard', true, 4, 'Placeholder dims — measure before live Speedaf', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
