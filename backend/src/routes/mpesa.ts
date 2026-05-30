/**
 * M-Pesa Integration Routes
 * Handles deposits (STK Push) and withdrawals (B2C)
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyAuth, getUserId } from '../utils/auth';
import { getPrisma } from '../utils/prisma';
import { validateAndNormalizePhone } from '../utils/phone';
import {
  initiateSTKPush,
  initiateB2CTransfer,
  validateMpesaPhoneNumber,
  convertKESToCents,
} from '../services/mpesa';

export async function mpesaRoutes(server: FastifyInstance) {
  const prisma = getPrisma();

  /**
   * POST /mpesa/deposit
   * Initiate STK Push for deposit (Lipa na M-Pesa Online)
   * User scans QR or enters phone, receives M-Pesa prompt
   */
  server.post<{ Body: { phone: string; amount: number } }>(
    '/mpesa/deposit',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { phone: string; amount: number } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { phone, amount } = request.body;

        // Validate inputs
        if (!phone || amount < 10 || amount > 150000) {
          return reply.code(400).send({
            error: 'Invalid phone or amount. Amount must be between KES 10 and KES 150,000',
          });
        }

        // Validate phone number
        if (!validateMpesaPhoneNumber(phone)) {
          return reply.code(400).send({ error: 'Invalid M-Pesa phone number' });
        }

        // Get user
        const user = await prisma.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          return reply.code(404).send({ error: 'User not found' });
        }

        // Create pending deposit transaction
        const amountCents = convertKESToCents(amount);
        const conversationId = `DEP-${userId}-${Date.now()}`;

        const transaction = await prisma.transactionRecord.create({
          data: {
            fromId: null, // Deposit from external source
            toId: userId,
            amount: BigInt(amountCents),
            type: 'deposit',
            status: 'pending',
            idempotencyKey: conversationId,
            metadata: {
              phone,
              mpesaPhoneNumber: phone,
              conversationId,
              initiatedAt: new Date().toISOString(),
            },
          },
        });

        // Initiate STK Push
        try {
          const stkResponse = await initiateSTKPush(
            phone,
            amount,
            `DEP-${user.handle}`,
            `Deposit to Beam Wallet - ${user.handle}`
          );

          // Update transaction with M-Pesa response
          await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              metadata: {
                ...transaction.metadata,
                checkoutRequestId: stkResponse.CheckoutRequestID,
                merchantRequestId: stkResponse.MerchantRequestID,
                stkResponse,
              },
            },
          });

          return reply.code(201).send({
            success: true,
            message: 'Check your phone for M-Pesa prompt',
            transaction: {
              id: transaction.id,
              amount: amount,
              currency: 'KES',
              type: 'deposit',
              status: 'pending',
              checkoutRequestId: stkResponse.CheckoutRequestID,
            },
          });
        } catch (stkError) {
          // Update transaction status to failed
          await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              status: 'failed',
              metadata: {
                ...transaction.metadata,
                error: stkError instanceof Error ? stkError.message : 'STK Push failed',
              },
            },
          });

          throw stkError;
        }
      } catch (error) {
        console.error('Deposit error:', error);
        const errorMsg = error instanceof Error ? error.message : 'Deposit failed';
        return reply.code(500).send({ error: errorMsg });
      }
    }
  );

  /**
   * POST /mpesa/withdraw
   * Initiate B2C withdrawal (send money to M-Pesa)
   */
  server.post<{ Body: { phone: string; amount: number; pin: string } }>(
    '/mpesa/withdraw',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { phone: string; amount: number; pin: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { phone, amount, pin } = request.body;

        // Validate inputs
        if (!phone || amount < 10 || amount > 150000) {
          return reply.code(400).send({
            error: 'Invalid phone or amount. Amount must be between KES 10 and KES 150,000',
          });
        }

        if (!pin || pin.length !== 6) {
          return reply.code(400).send({ error: 'Valid 6-digit PIN required' });
        }

        // Validate phone number
        if (!validateMpesaPhoneNumber(phone)) {
          return reply.code(400).send({ error: 'Invalid M-Pesa phone number' });
        }

        // Get user with balance
        const user = await prisma.user.findUnique({
          where: { id: userId },
          include: { balance: true },
        });

        if (!user) {
          return reply.code(404).send({ error: 'User not found' });
        }

        // Verify PIN (simplified - in production, verify properly)
        const { verifyPin } = await import('../utils/hash');
        const pinValid = await verifyPin(pin, user.pinHash);
        if (!pinValid) {
          return reply.code(401).send({ error: 'Invalid PIN' });
        }

        // Check balance
        const amountCents = convertKESToCents(amount);
        const userBalance = user.balance?.amount || BigInt(0);

        if (userBalance < BigInt(amountCents)) {
          return reply.code(400).send({
            error: `Insufficient balance. Available: KES ${Number(userBalance) / 100}`,
          });
        }

        // Create pending withdrawal transaction
        const conversationId = `WITH-${userId}-${Date.now()}`;

        const transaction = await prisma.transactionRecord.create({
          data: {
            fromId: userId,
            toId: null, // Withdrawal to external account
            amount: BigInt(amountCents),
            type: 'withdrawal',
            status: 'pending',
            idempotencyKey: conversationId,
            metadata: {
              phone,
              mpesaPhoneNumber: phone,
              conversationId,
              initiatedAt: new Date().toISOString(),
            },
          },
        });

        // Deduct from balance immediately (will be refunded if B2C fails)
        await prisma.balance.update({
          where: { userId },
          data: {
            amount: userBalance - BigInt(amountCents),
          },
        });

        // Initiate B2C transfer
        try {
          const b2cResponse = await initiateB2CTransfer(phone, amount, conversationId);

          // Update transaction with M-Pesa response
          await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              metadata: {
                ...transaction.metadata,
                conversationId: b2cResponse.ConversationID,
                originatorConversationId: b2cResponse.OriginatorConversationID,
                b2cResponse,
              },
            },
          });

          return reply.code(201).send({
            success: true,
            message: 'Withdrawal initiated. Money will arrive in your M-Pesa account shortly',
            transaction: {
              id: transaction.id,
              amount: amount,
              currency: 'KES',
              type: 'withdrawal',
              status: 'pending',
              conversationId: b2cResponse.ConversationID,
            },
          });
        } catch (b2cError) {
          // Refund balance if B2C fails
          await prisma.balance.update({
            where: { userId },
            data: {
              amount: userBalance,
            },
          });

          // Update transaction status
          await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              status: 'failed',
              metadata: {
                ...transaction.metadata,
                error: b2cError instanceof Error ? b2cError.message : 'B2C Transfer failed',
              },
            },
          });

          throw b2cError;
        }
      } catch (error) {
        console.error('Withdrawal error:', error);
        const errorMsg = error instanceof Error ? error.message : 'Withdrawal failed';
        return reply.code(500).send({ error: errorMsg });
      }
    }
  );

  /**
   * GET /mpesa/transaction/:id
   * Get M-Pesa transaction status
   */
  server.get<{ Params: { id: string } }>(
    '/mpesa/transaction/:id',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const txId = parseInt(request.params.id);

        const transaction = await prisma.transactionRecord.findFirst({
          where: {
            id: txId,
            OR: [{ fromId: userId }, { toId: userId }],
          },
        });

        if (!transaction) {
          return reply.code(404).send({ error: 'Transaction not found' });
        }

        const amount = Number(transaction.amount) / 100; // Convert from cents to KES

        return reply.send({
          transaction: {
            id: transaction.id,
            type: transaction.type,
            amount: amount,
            currency: 'KES',
            status: transaction.status,
            createdAt: transaction.createdAt.toISOString(),
            updatedAt: transaction.updatedAt.toISOString(),
          },
          metadata: transaction.metadata,
        });
      } catch (error) {
        console.error('Get transaction error:', error);
        return reply.code(500).send({ error: 'Failed to fetch transaction' });
      }
    }
  );
}