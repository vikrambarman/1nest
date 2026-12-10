-- AlterTable
ALTER TABLE "services" ADD COLUMN     "isTrending" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "seasonTag" TEXT,
ADD COLUMN     "trendingPriority" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "trendingUntil" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "services_isTrending_trendingPriority_sortOrder_idx" ON "services"("isTrending", "trendingPriority", "sortOrder");

-- CreateIndex
CREATE INDEX "services_seasonTag_idx" ON "services"("seasonTag");
