-- CreateTable
CREATE TABLE "homepage_videos" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "order" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "homepage_videos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "homepage_videos_order_idx" ON "homepage_videos"("order");
