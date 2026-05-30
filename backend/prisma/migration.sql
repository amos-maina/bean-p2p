-- CreateTable users
CREATE TABLE "users" (
    "id" SERIAL NOT NULL PRIMARY KEY,
    "handle" VARCHAR(50) NOT NULL UNIQUE,
    "phone" VARCHAR(20) NOT NULL UNIQUE,
    "pinHash" VARCHAR(255) NOT NULL,
    "kycStatus" TEXT NOT NULL DEFAULT 'unverified',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

-- CreateTable balances
CREATE TABLE "balances" (
    "id" SERIAL NOT NULL PRIMARY KEY,
    "userId" INTEGER NOT NULL UNIQUE,
    "amount" NUMERIC(12,2) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "balances_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable transactions
CREATE TABLE "transactions" (
    "id" SERIAL NOT NULL PRIMARY KEY,
    "fromId" INTEGER,
    "toId" INTEGER,
    "amount" NUMERIC(12,2) NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "status" VARCHAR(50) NOT NULL DEFAULT 'pending',
    "note" TEXT,
    "idempotencyKey" VARCHAR(255) UNIQUE,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    
    CONSTRAINT "transactions_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "transactions_toId_fkey" FOREIGN KEY ("toId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "transactions_fromId_idx" ON "transactions"("fromId");
CREATE INDEX "transactions_toId_idx" ON "transactions"("toId");
CREATE INDEX "transactions_status_idx" ON "transactions"("status");
CREATE INDEX "transactions_createdAt_idx" ON "transactions"("createdAt");

-- CreateTable devices
CREATE TABLE "devices" (
    "id" SERIAL NOT NULL PRIMARY KEY,
    "userId" INTEGER NOT NULL,
    "deviceFingerprint" VARCHAR(255) NOT NULL UNIQUE,
    "trusted" BOOLEAN NOT NULL DEFAULT false,
    "lastSeen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "devices_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "devices_userId_idx" ON "devices"("userId");

-- CreateTable sessions
CREATE TABLE "sessions" (
    "id" SERIAL NOT NULL PRIMARY KEY,
    "userId" INTEGER NOT NULL,
    "deviceId" INTEGER,
    "refreshTokenHash" VARCHAR(255) NOT NULL UNIQUE,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    
    CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "sessions_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "devices" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");
CREATE INDEX "sessions_expiresAt_idx" ON "sessions"("expiresAt");

-- CreateTable provider_events
CREATE TABLE "provider_events" (
    "id" SERIAL NOT NULL PRIMARY KEY,
    "txId" INTEGER NOT NULL,
    "provider" VARCHAR(50) NOT NULL,
    "providerTxId" VARCHAR(255) NOT NULL,
    "rawPayload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT "provider_events_txId_fkey" FOREIGN KEY ("txId") REFERENCES "transactions" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "provider_events_txId_idx" ON "provider_events"("txId");
CREATE INDEX "provider_events_provider_idx" ON "provider_events"("provider");
