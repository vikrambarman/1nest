-- CreateEnum
CREATE TYPE "OtpChannel" AS ENUM ('EMAIL', 'WHATSAPP', 'SMS', 'CONSOLE');

-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('CUSTOMER_LOGIN', 'ADMIN_LOGIN', 'FORGOT_PASSWORD');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('ADMIN_LOGIN', 'NEW_REQUEST', 'ESTIMATE_APPROVED', 'PAYMENT_SUCCESS', 'JOB_ASSIGNED', 'JOB_STATUS_CHANGED', 'PASSWORD_CHANGED');

-- DropIndex
DROP INDEX "otp_codes_phone_createdAt_idx";

-- AlterTable
ALTER TABLE "otp_codes" ADD COLUMN     "channel" "OtpChannel" NOT NULL DEFAULT 'CONSOLE',
ADD COLUMN     "email" TEXT,
ADD COLUMN     "purpose" "OtpPurpose" NOT NULL DEFAULT 'CUSTOMER_LOGIN',
ALTER COLUMN "phone" DROP NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "passwordHash" TEXT;

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "role" "UserRole",
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "metadata" JSONB,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "notifications_role_isRead_idx" ON "notifications"("role", "isRead");

-- CreateIndex
CREATE INDEX "notifications_createdAt_idx" ON "notifications"("createdAt");

-- CreateIndex
CREATE INDEX "otp_codes_phone_purpose_createdAt_idx" ON "otp_codes"("phone", "purpose", "createdAt");

-- CreateIndex
CREATE INDEX "otp_codes_email_purpose_createdAt_idx" ON "otp_codes"("email", "purpose", "createdAt");

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
