CREATE TABLE "drop_sales" (
  "dropId" TEXT NOT NULL,
  "holder" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "drop_sales_pkey" PRIMARY KEY ("dropId")
);

CREATE TABLE "drop_refunds" (
  "reference" TEXT NOT NULL,
  "dropId" TEXT NOT NULL,
  "buyerId" TEXT NOT NULL,
  "amountKobo" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "drop_refunds_pkey" PRIMARY KEY ("reference")
);

-- Existing sales: the earliest confirmed payment holds the Drop
INSERT INTO "drop_sales" ("dropId", "holder", "createdAt")
SELECT DISTINCT ON ("dropId") "dropId", "holder", "at"
FROM (
  SELECT "dropId", 'digital:' || "buyerId" AS "holder", COALESCE("paidAt", "createdAt") AS "at"
  FROM "drop_purchases" WHERE "paymentStatus" = 'success' AND "amount" > 0
  UNION ALL
  SELECT "dropId", 'order:' || "id", COALESCE("paidAt", "createdAt")
  FROM "physical_orders" WHERE "paymentStatus" = 'paid'
) AS sales
ORDER BY "dropId", "at";
