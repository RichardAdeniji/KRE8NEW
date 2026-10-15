-- CreateTable
CREATE TABLE IF NOT EXISTS "creator_bank_accounts" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "bankCode" TEXT NOT NULL,
    "bankName" TEXT,
    "accountNumber" TEXT NOT NULL,
    "accountName" TEXT NOT NULL,
    "paystackRecipientCode" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_bank_accounts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "creator_bank_accounts_creatorId_key" ON "creator_bank_accounts"("creatorId");

CREATE INDEX IF NOT EXISTS "creator_bank_accounts_creatorId_idx" ON "creator_bank_accounts"("creatorId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'creator_bank_accounts_creatorId_fkey'
  ) THEN
    ALTER TABLE "creator_bank_accounts"
      ADD CONSTRAINT "creator_bank_accounts_creatorId_fkey"
      FOREIGN KEY ("creatorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
