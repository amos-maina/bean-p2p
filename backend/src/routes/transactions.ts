import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyAuth, getUserId } from '../utils/auth';
import { getPrisma } from '../utils/prisma';
import { verifyPin } from '../utils/hash';

interface TransferRequest {
  toHandle: string;
  amount: number;
  pin: string;
  note?: string;
}

// Daily transfer limit in KES
const DAILY_TRANSFER_LIMIT = 150000;

export async function transactionRoutes(server: FastifyInstance) {
  const prisma = getPrisma();

  /**
   * GET /transactions
   * Get user's transaction history
   */
  server.get<{ Querystring: { page?: string; pageSize?: string } }>(
    '/transactions',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Querystring: { page?: string; pageSize?: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const page = parseInt(request.query.page || '1');
        const pageSize = parseInt(request.query.pageSize || '20');

        const skip = (page - 1) * pageSize;

        const transactions = await prisma.transactionRecord.findMany({
          where: {
            OR: [{ fromId: userId }, { toId: userId }],
          },
          include: {
            fromUser: { select: { handle: true } },
            toUser: { select: { handle: true } },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: pageSize,
        });

        const total = await prisma.transactionRecord.count({
          where: {
            OR: [{ fromId: userId }, { toId: userId }],
          },
        });

        return reply.send({
          transactions: transactions.map((tx) => ({
            id: tx.id,
            type: tx.type,
            fromHandle: tx.fromUser?.handle,
            toHandle: tx.toUser?.handle,
            amount: Number(tx.amount) / 100, // Convert from cents to regular amount
            status: tx.status,
            note: tx.note,
            createdAt: tx.createdAt.toISOString(),
          })),
          total,
          page,
          pageSize,
        });
      } catch (error) {
        console.error('Get transactions error:', error);
        return reply.code(500).send({ error: 'Failed to fetch transactions' });
      }
    }
  );

  /**
   * GET /balance
   * Get user's current balance
   */
  server.get<{}>(
    '/balance',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        const balance = await prisma.balance.findUnique({
          where: { userId },
        });

        if (!balance) {
          return reply.code(404).send({ error: 'Balance not found' });
        }

        return reply.send({
          amount: Number(balance.amount) / 100, // Convert from cents to regular amount
          currency: 'KES',
          lastUpdated: balance.updatedAt.toISOString(),
        });
      } catch (error) {
        console.error('Get balance error:', error);
        return reply.code(500).send({ error: 'Failed to fetch balance' });
      }
    }
  );

  /**
   * GET /transfers/check-limits
   * Check user's remaining daily transfer limit
   */
  server.get(
    '/transfers/check-limits',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        // Get today's transfers
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayTransfers = await prisma.transactionRecord.aggregate({
          where: {
            fromId: userId,
            type: 'transfer',
            status: 'completed',
            createdAt: { gte: today },
          },
          _sum: { amount: true },
        });

        const usedToday = Number(todayTransfers._sum.amount || BigInt(0)) / 100;
        const remainingLimit = DAILY_TRANSFER_LIMIT - usedToday;

        return reply.send({
          dailyLimit: DAILY_TRANSFER_LIMIT,
          usedToday,
          remainingLimit: Math.max(0, remainingLimit),
          resetAt: new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        });
      } catch (error) {
        console.error('Check limits error:', error);
        return reply.code(500).send({ error: 'Failed to check limits' });
      }
    }
  );

  /**
   * Risk assessment function
   */
  function assessTransferRisk(amount: number, isNewUser: boolean, dailyTransferCount: number): { score: number; flags: string[] } {
    let score = 0;
    const flags: string[] = [];

    // High amount transfers
    if (amount > 100000) {
      score += 0.3;
      flags.push('high_amount');
    }

    // New user high transfer
    if (isNewUser && amount > 50000) {
      score += 0.4;
      flags.push('new_user_high_transfer');
    }

    // Structuring detection (multiple transfers in short time)
    if (dailyTransferCount > 5) {
      score += 0.3;
      flags.push('potential_structuring');
    }

    // Large daily volume
    if (dailyTransferCount > 10) {
      score += 0.2;
      flags.push('high_daily_frequency');
    }

    return { score: Math.min(score, 1.0), flags };
  }

  /**
   * POST /transfers
   * Send money to another user (P2P Transfer)
   * Uses database transactions to ensure atomicity
   */
  server.post<{ Body: TransferRequest }>(
    '/transfers',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: TransferRequest }>, reply: FastifyReply) => {
      try {
        const fromUserId = getUserId(request);
        const { toHandle, amount, pin, note } = request.body;

        // Validation
        if (!toHandle || amount <= 0) {
          return reply.code(400).send({ error: 'Invalid recipient or amount' });
        }

        if (amount < 10) {
          return reply.code(400).send({ error: 'Minimum transfer amount is KSh 10' });
        }

        if (!pin || pin.length !== 6) {
          return reply.code(400).send({ error: 'Invalid PIN' });
        }

        // Convert amount to cents (stored as BigInt)
        const amountInCents = BigInt(Math.floor(amount * 100));

        // Use atomic transaction to ensure consistency
        const result = await prisma.$transaction(async (tx) => {
          // 1. Verify sender PIN
          const sender = await tx.user.findUnique({
            where: { id: fromUserId },
          });

          if (!sender) {
            throw new Error('Sender not found');
          }

          const pinValid = await verifyPin(pin, sender.pinHash);
          if (!pinValid) {
            throw new Error('Invalid PIN');
          }

          // 2. Find recipient
          const recipient = await tx.user.findUnique({
            where: { handle: toHandle.toLowerCase() },
          });

          if (!recipient) {
            throw new Error('Recipient not found');
          }

          if (recipient.id === fromUserId) {
            throw new Error('Cannot send to yourself');
          }

          // 3. Check sender has sufficient balance
          const senderBalance = await tx.balance.findUnique({
            where: { userId: fromUserId },
          });

          if (!senderBalance || senderBalance.amount < amountInCents) {
            throw new Error('Insufficient balance');
          }

          // 4. Check daily transfer limit
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          const todayTransfers = await tx.transactionRecord.aggregate({
            where: {
              fromId: fromUserId,
              type: 'transfer',
              status: 'completed',
              createdAt: { gte: today },
            },
            _sum: { amount: true },
          });

          const usedToday = Number(todayTransfers._sum.amount || BigInt(0));
          const dailyLimitInCents = BigInt(DAILY_TRANSFER_LIMIT * 100);

          if (usedToday + Number(amountInCents) > Number(dailyLimitInCents)) {
            throw new Error(`Daily transfer limit exceeded. Remaining: KSh ${(Number(dailyLimitInCents - BigInt(usedToday)) / 100).toFixed(2)}`);
          }

          // 5. Get daily transfer count for risk assessment
          const dailyTransferCount = await tx.transactionRecord.count({
            where: {
              fromId: fromUserId,
              type: 'transfer',
              status: 'completed',
              createdAt: { gte: today },
            },
          });

          // 6. Assess risk
          const isNewUser = new Date(sender.createdAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000; // Created in last 7 days
          const { score: riskScore, flags: riskFlags } = assessTransferRisk(amount, isNewUser, dailyTransferCount);

          // 7. Deduct from sender
          await tx.balance.update({
            where: { userId: fromUserId },
            data: { amount: { decrement: amountInCents } },
          });

          // 8. Add to recipient
          await tx.balance.update({
            where: { userId: recipient.id },
            data: { amount: { increment: amountInCents } },
          });

          // 9. Create transaction record with idempotency key
          const idempotencyKey = `${fromUserId}-${recipient.id}-${Date.now()}-${Math.random()}`;
          const transaction = await tx.transactionRecord.create({
            data: {
              fromId: fromUserId,
              toId: recipient.id,
              amount: amountInCents,
              type: 'transfer',
              status: 'completed',
              note,
              idempotencyKey,
              metadata: {
                timestamp: new Date().toISOString(),
                method: 'p2p',
                riskScore,
                riskFlags,
              },
            },
          });

          return { transaction, recipient, riskScore, riskFlags };
        });

        return reply.code(201).send({
          success: true,
          transaction: {
            id: result.transaction.id,
            type: result.transaction.type,
            amount: Number(result.transaction.amount) / 100,
            status: result.transaction.status,
            recipientHandle: result.recipient.handle,
            createdAt: result.transaction.createdAt.toISOString(),
          },
          compliance: {
            riskLevel: result.riskScore < 0.3 ? 'low' : result.riskScore < 0.6 ? 'medium' : 'high',
            flags: result.riskFlags,
            flagged: result.riskScore > 0.6,
          },
          message: 'Transfer completed successfully',
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Transfer failed';

        // Map specific errors to appropriate HTTP codes
        if (message === 'Invalid PIN') {
          return reply.code(401).send({ error: message });
        }
        if (message.includes('not found')) {
          return reply.code(404).send({ error: message });
        }
        if (message.includes('Insufficient balance') || message.includes('Daily transfer limit')) {
          return reply.code(400).send({ error: message });
        }
        if (message.includes('Cannot send to yourself')) {
          return reply.code(400).send({ error: message });
        }

        console.error('Transfer error:', error);
        return reply.code(500).send({ error: message });
      }
    }
  );
}