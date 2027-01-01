-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "securityNotifications" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "transactionNotifications" BOOLEAN NOT NULL DEFAULT true;
