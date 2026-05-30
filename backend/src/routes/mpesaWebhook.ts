/**
 * M-Pesa Webhook Handlers
 * Receives callbacks from M-Pesa when transactions complete
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getPrisma } from '../utils/prisma';

export async function mpesaWebhookRoutes(server: FastifyInstance) {
  const prisma = getPrisma();

  /**
   * POST /mpesa/callback
   * STK Push callback - receives deposit result
   * Called when user completes/cancels M-Pesa prompt
   */
  server.post<{ Body: any }>(
    '/mpesa/callback',
    async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
      try {
        const body = request.body as any;

        console.log('[M-Pesa Callback] Received:', JSON.stringify(body, null, 2));

        // M-Pesa callback structure
        const result = body?.Body?.stkCallback;

        if (!result) {
          console.error('[M-Pesa Callback] Invalid callback structure');
          return reply.code(400).send({ error: 'Invalid callback structure' });
        }

        const {
          MerchantRequestID,
          CheckoutRequestID,
          ResultCode,
          ResultDesc,
          CallbackMetadata,
        } = result;

        // Find transaction by checkout request ID
        const transaction = await prisma.transactionRecord.findFirst({
          where: {
            type: 'deposit',
            metadata: {
              path: ['checkoutRequestId'],
              equals: CheckoutRequestID,
            },
          },
          include: { toUser: true },
        });

        if (!transaction) {
          console.error('[M-Pesa Callback] Transaction not found:', CheckoutRequestID);
          return reply.code(404).send({ error: 'Transaction not found' });
        }

        // Handle different result codes
        if (ResultCode === 0) {
          // Success - user completed STK
          console.log('[M-Pesa Callback] Deposit successful:', CheckoutRequestID);

          // Extract amount from callback metadata
          let mpesaAmount = 0;
          if (CallbackMetadata?.Item) {
            const amountItem = CallbackMetadata.Item.find((item: any) => item.Name === 'Amount');
            if (amountItem) {
              mpesaAmount = parseFloat(amountItem.Value) || 0;
            }
          }

          // Convert KES to cents
          const amountCents = Math.floor(mpesaAmount * 100);

          // Update transaction to completed
          const updatedTx = await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              status: 'completed',
              metadata: {
                ...transaction.metadata,
                resultCode: ResultCode,
                resultDesc: ResultDesc,
                mpesaAmount,
                mpesaAmountCents: amountCents,
                completedAt: new Date().toISOString(),
                callbackMetadata: CallbackMetadata,
              },
            },
          });

          // Credit user's balance
          if (transaction.toUser && amountCents > 0) {
            const currentBalance = await prisma.balance.findUnique({
              where: { userId: transaction.toUser.id },
            });

            const newBalance = (currentBalance?.amount || BigInt(0)) + BigInt(amountCents);

            await prisma.balance.update({
              where: { userId: transaction.toUser.id },
              data: { amount: newBalance },
            });

            console.log(
              '[M-Pesa Callback] Balance credited for user:',
              transaction.toUser.handle,
              'New balance:',
              newBalance.toString()
            );
          }

          return reply.code(200).send({
            success: true,
            message: 'Deposit confirmed',
            transaction: {
              id: updatedTx.id,
              status: updatedTx.status,
              amount: mpesaAmount,
            },
          });
        } else if (ResultCode === 1032) {
          // User cancelled
          console.log('[M-Pesa Callback] User cancelled STK:', CheckoutRequestID);

          await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              status: 'cancelled',
              metadata: {
                ...transaction.metadata,
                resultCode: ResultCode,
                resultDesc: ResultDesc,
                cancelledAt: new Date().toISOString(),
              },
            },
          });

          return reply.code(200).send({
            success: false,
            message: 'Deposit cancelled by user',
            resultCode: ResultCode,
            resultDesc: ResultDesc,
          });
        } else {
          // Other error codes
          console.log('[M-Pesa Callback] Deposit failed:', CheckoutRequestID, ResultCode, ResultDesc);

          await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              status: 'failed',
              metadata: {
                ...transaction.metadata,
                resultCode: ResultCode,
                resultDesc: ResultDesc,
                failedAt: new Date().toISOString(),
              },
            },
          });

          return reply.code(200).send({
            success: false,
            message: 'Deposit failed',
            resultCode: ResultCode,
            resultDesc: ResultDesc,
          });
        }
      } catch (error) {
        console.error('[M-Pesa Callback] Error:', error);
        // Always return 200 to acknowledge receipt
        return reply.code(200).send({
          error: 'Callback processing error',
          details: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  );

  /**
   * POST /mpesa/result
   * B2C/Transaction Status callback - receives withdrawal/transfer result
   * Called when B2C transfer completes
   */
  server.post<{ Body: any }>(
    '/mpesa/result',
    async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
      try {
        const body = request.body as any;

        console.log('[M-Pesa Result] Received:', JSON.stringify(body, null, 2));

        // M-Pesa result structure
        const result = body?.Result;

        if (!result) {
          console.error('[M-Pesa Result] Invalid result structure');
          return reply.code(400).send({ error: 'Invalid result structure' });
        }

        const {
          ConversationID,
          OriginatorConversationID,
          ResultCode,
          ResultDesc,
          ResultParameters,
          ReferenceData,
        } = result;

        // Find transaction by conversation ID
        let transaction = await prisma.transactionRecord.findFirst({
          where: {
            OR: [
              {
                metadata: {
                  path: ['conversationId'],
                  equals: ConversationID,
                },
              },
              {
                metadata: {
                  path: ['originatorConversationId'],
                  equals: OriginatorConversationID,
                },
              },
            ],
          },
          include: { fromUser: true },
        });

        if (!transaction) {
          console.error('[M-Pesa Result] Transaction not found:', ConversationID);
          return reply.code(200).send({ error: 'Transaction not found' });
        }

        // Handle result codes
        if (ResultCode === 0 || ResultCode === '0') {
          // Success
          console.log('[M-Pesa Result] Transfer successful:', ConversationID);

          // Update transaction status
          const updatedTx = await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              status: 'completed',
              metadata: {
                ...transaction.metadata,
                resultCode: ResultCode,
                resultDesc: ResultDesc,
                completedAt: new Date().toISOString(),
                resultParameters: ResultParameters,
              },
            },
          });

          console.log('[M-Pesa Result] Transaction marked completed:', updatedTx.id);

          return reply.code(200).send({
            success: true,
            message: 'Transfer completed',
            transaction: {
              id: updatedTx.id,
              status: updatedTx.status,
            },
          });
        } else if (ResultCode === 1001 || ResultCode === '1001') {
          // Insufficient balance (should be rare - we check before)
          console.log('[M-Pesa Result] Insufficient balance:', ConversationID);

          // Refund user's balance
          if (transaction.fromUser) {
            const currentBalance = await prisma.balance.findUnique({
              where: { userId: transaction.fromUser.id },
            });

            const amountCents = transaction.amount;
            const refundedBalance = (currentBalance?.amount || BigInt(0)) + amountCents;

            await prisma.balance.update({
              where: { userId: transaction.fromUser.id },
              data: { amount: refundedBalance },
            });

            console.log('[M-Pesa Result] Balance refunded for user:', transaction.fromUser.handle);
          }

          // Mark transaction as failed
          await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              status: 'failed',
              metadata: {
                ...transaction.metadata,
                resultCode: ResultCode,
                resultDesc: ResultDesc,
                failedAt: new Date().toISOString(),
                refunded: true,
              },
            },
          });

          return reply.code(200).send({
            success: false,
            message: 'Transfer failed - insufficient balance',
            resultCode: ResultCode,
            refunded: true,
          });
        } else {
          // Other error codes
          console.log('[M-Pesa Result] Transfer failed:', ConversationID, ResultCode, ResultDesc);

          // Refund balance for withdrawal failures
          if (transaction.type === 'withdrawal' && transaction.fromUser) {
            const currentBalance = await prisma.balance.findUnique({
              where: { userId: transaction.fromUser.id },
            });

            const amountCents = transaction.amount;
            const refundedBalance = (currentBalance?.amount || BigInt(0)) + amountCents;

            await prisma.balance.update({
              where: { userId: transaction.fromUser.id },
              data: { amount: refundedBalance },
            });

            console.log('[M-Pesa Result] Balance refunded for user:', transaction.fromUser.handle);
          }

          // Update transaction status
          await prisma.transactionRecord.update({
            where: { id: transaction.id },
            data: {
              status: 'failed',
              metadata: {
                ...transaction.metadata,
                resultCode: ResultCode,
                resultDesc: ResultDesc,
                failedAt: new Date().toISOString(),
                refunded: transaction.type === 'withdrawal',
              },
            },
          });

          return reply.code(200).send({
            success: false,
            message: 'Transfer failed',
            resultCode: ResultCode,
            resultDesc: ResultDesc,
          });
        }
      } catch (error) {
        console.error('[M-Pesa Result] Error:', error);
        // Always return 200 to acknowledge receipt
        return reply.code(200).send({
          error: 'Result processing error',
          details: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  );

  /**
   * POST /mpesa/timeout
   * Timeout callback - request timed out at M-Pesa
   * Mark transaction as pending/failed
   */
  server.post<{ Body: any }>(
    '/mpesa/timeout',
    async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
      try {
        const body = request.body as any;

        console.log('[M-Pesa Timeout] Received:', JSON.stringify(body, null, 2));

        // Extract conversation ID from request
        const conversationId = body?.ConversationID || body?.OriginatorConversationID;

        if (!conversationId) {
          console.error('[M-Pesa Timeout] No conversation ID found');
          return reply.code(200).send({ error: 'No conversation ID' });
        }

        // Find transaction
        const transaction = await prisma.transactionRecord.findFirst({
          where: {
            OR: [
              {
                metadata: {
                  path: ['conversationId'],
                  equals: conversationId,
                },
              },
              {
                metadata: {
                  path: ['originatorConversationId'],
                  equals: conversationId,
                },
              },
            ],
          },
          include: { fromUser: true },
        });

        if (!transaction) {
          console.error('[M-Pesa Timeout] Transaction not found:', conversationId);
          return reply.code(200).send({ error: 'Transaction not found' });
        }

        console.log('[M-Pesa Timeout] Marking transaction as pending:', transaction.id);

        // For withdrawal timeouts, we need to refund the balance
        // since we deducted it immediately
        if (transaction.type === 'withdrawal' && transaction.status === 'pending') {
          if (transaction.fromUser) {
            const currentBalance = await prisma.balance.findUnique({
              where: { userId: transaction.fromUser.id },
            });

            const refundedBalance = (currentBalance?.amount || BigInt(0)) + transaction.amount;

            await prisma.balance.update({
              where: { userId: transaction.fromUser.id },
              data: { amount: refundedBalance },
            });

            console.log('[M-Pesa Timeout] Balance refunded for user:', transaction.fromUser.handle);
          }
        }

        // Update transaction - mark as timeout
        await prisma.transactionRecord.update({
          where: { id: transaction.id },
          data: {
            status: 'failed',
            metadata: {
              ...transaction.metadata,
              timedOut: true,
              timeoutAt: new Date().toISOString(),
              refunded: transaction.type === 'withdrawal',
            },
          },
        });

        return reply.code(200).send({
          success: true,
          message: 'Timeout recorded',
          transaction: {
            id: transaction.id,
            status: 'failed',
          },
        });
      } catch (error) {
        console.error('[M-Pesa Timeout] Error:', error);
        return reply.code(200).send({
          error: 'Timeout processing error',
          details: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
  );

  /**
   * POST /mpesa/validate
   * Validation callback - M-Pesa validates phone/amount
   * Return 0 to accept, error code to reject
   */
  server.post<{ Body: any }>(
    '/mpesa/validate',
    async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
      try {
        const body = request.body;

        console.log('[M-Pesa Validate] Received:', JSON.stringify(body, null, 2));

        // Validate the transaction details
        // Return 0 to accept, non-zero to reject
        return reply.code(200).send({
          ResultCode: 0,
          ResultDesc: 'Accepted',
        });
      } catch (error) {
        console.error('[M-Pesa Validate] Error:', error);
        return reply.code(200).send({
          ResultCode: 1,
          ResultDesc: 'Rejected',
        });
      }
    }
  );

  /**
   * POST /mpesa/confirm
   * Confirmation callback - optional, for confirming transaction details
   */
  server.post<{ Body: any }>(
    '/mpesa/confirm',
    async (request: FastifyRequest<{ Body: any }>, reply: FastifyReply) => {
      try {
        const body = request.body;

        console.log('[M-Pesa Confirm] Received:', JSON.stringify(body, null, 2));

        // Process confirmation
        // You can log or perform additional validation here
        return reply.code(200).send({
          ResultCode: 0,
          ResultDesc: 'Confirmed',
        });
      } catch (error) {
        console.error('[M-Pesa Confirm] Error:', error);
        return reply.code(200).send({
          ResultCode: 1,
          ResultDesc: 'Confirmation failed',
        });
      }
    }
  );
}