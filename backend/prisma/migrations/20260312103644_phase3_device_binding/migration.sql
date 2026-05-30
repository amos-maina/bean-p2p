/*
  Warnings:

  - You are about to drop the column `lastSeen` on the `devices` table. All the data in the column will be lost.
  - You are about to drop the column `trusted` on the `devices` table. All the data in the column will be lost.
  - You are about to drop the `sessions` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[userId,deviceFingerprint]` on the table `devices` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `trustedUntil` to the `devices` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_deviceId_fkey";

-- DropForeignKey
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_userId_fkey";

-- DropIndex
DROP INDEX "devices_deviceFingerprint_key";

-- AlterTable
ALTER TABLE "devices" DROP COLUMN "lastSeen",
DROP COLUMN "trusted",
ADD COLUMN     "deviceName" VARCHAR(100) NOT NULL DEFAULT 'Unknown Device',
ADD COLUMN     "hasBiometric" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastUsed" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "trustedUntil" TIMESTAMP(3) NOT NULL;

-- DropTable
DROP TABLE "sessions";

-- CreateTable
CREATE TABLE "biometric_credentials" (
    "id" SERIAL NOT NULL,
    "deviceId" INTEGER NOT NULL,
    "credentialId" VARCHAR(255) NOT NULL,
    "credentialPublicKey" TEXT NOT NULL,
    "signatureCounter" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsed" TIMESTAMP(3),

    CONSTRAINT "biometric_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "biometric_credentials_credentialId_key" ON "biometric_credentials"("credentialId");

-- CreateIndex
CREATE INDEX "biometric_credentials_deviceId_idx" ON "biometric_credentials"("deviceId");

-- CreateIndex
CREATE INDEX "devices_trustedUntil_idx" ON "devices"("trustedUntil");

-- CreateIndex
CREATE UNIQUE INDEX "devices_userId_deviceFingerprint_key" ON "devices"("userId", "deviceFingerprint");

-- AddForeignKey
ALTER TABLE "biometric_credentials" ADD CONSTRAINT "biometric_credentials_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
