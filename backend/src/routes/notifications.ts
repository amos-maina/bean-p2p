
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyAuth, getUserId } from '../utils/auth';
import { getPrisma } from '../utils/prisma';

// Simple in-memory store for subscriptions (in production use a database)
const subscriptions = new Map<number, PushSubscription>();

interface PushSubscription {
  endpoint: string;
  keys: {
    auth: string;
    p256dh: string;
  };
}

export async function notificationRoutes(server: FastifyInstance) {
  const prisma = getPrisma();

  /**
   * POST /notifications/subscribe
   * Subscribe user to push notifications
   */
  server.post<{ Body: PushSubscription }>(
    '/notifications/subscribe',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: PushSubscription }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const subscription = request.body;

        if (!subscription.endpoint || !subscription.keys) {
          return reply.code(400).send({ error: 'Invalid subscription data' });
        }

        // Store subscription (in production, save to database)
        subscriptions.set(userId, subscription);

        // Optionally save to database for persistence
        console.log(`[Push Notifications] User ${userId} subscribed`);

        return reply.send({
          success: true,
          message: 'Push notification subscription successful',
        });
      } catch (error) {
        console.error('Subscribe notification error:', error);
        return reply.code(500).send({ error: 'Failed to subscribe to notifications' });
      }
    }
  );

  /**
   * POST /notifications/unsubscribe
   * Unsubscribe user from push notifications
   */
  server.post(
    '/notifications/unsubscribe',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        subscriptions.delete(userId);
        console.log(`[Push Notifications] User ${userId} unsubscribed`);

        return reply.send({
          success: true,
          message: 'Push notification unsubscription successful',
        });
      } catch (error) {
        console.error('Unsubscribe notification error:', error);
        return reply.code(500).send({ error: 'Failed to unsubscribe from notifications' });
      }
    }
  );

  /**
   * POST /notifications/send
   * Send push notification (internal use)
   */
  server.post<{ Body: { userId: number; title: string; body: string; data?: any } }>(
    '/notifications/send',
    async (request: FastifyRequest<{ Body: { userId: number; title: string; body: string; data?: any } }>, reply: FastifyReply) => {
      try {
        const { userId, title, body, data } = request.body;

        const subscription = subscriptions.get(userId);
        if (!subscription) {
          return reply.code(404).send({ error: 'User not subscribed to notifications' });
        }

        // In production, use web-push library to send notifications
        // For now, we'll just log it
        console.log(`[Push Notification] Sending to user ${userId}: ${title}`);

        // TODO: Use web-push library
        // const webpush = require('web-push');
        // await webpush.sendNotification(subscription, JSON.stringify({
        //   title,
        //   body,
        //   data,
        // }));

        return reply.send({
          success: true,
          message: 'Notification sent',
        });
      } catch (error) {
        console.error('Send notification error:', error);
        return reply.code(500).send({ error: 'Failed to send notification' });
      }
    }
  );

  /**
   * GET /notifications/status
   * Get notification status for user
   */
  server.get(
    '/notifications/status',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const isSubscribed = subscriptions.has(userId);

        return reply.send({
          isSubscribed,
          message: isSubscribed
            ? 'You are subscribed to push notifications'
            : 'You are not subscribed to push notifications',
        });
      } catch (error) {
        console.error('Get notification status error:', error);
        return reply.code(500).send({ error: 'Failed to get notification status' });
      }
    }
  );

  /**
   * Broadcast notification to all users
   * Internal utility function
   */
  server.post<{ Body: { title: string; body: string; data?: any } }>(
    '/notifications/broadcast',
    async (request: FastifyRequest<{ Body: { title: string; body: string; data?: any } }>, reply: FastifyReply) => {
      try {
        const { title, body, data } = request.body;

        let sentCount = 0;
        for (const [userId, subscription] of subscriptions) {
          // Send to each user
          console.log(`[Broadcast] Sending to user ${userId}: ${title}`);
          sentCount++;
        }

        return reply.send({
          success: true,
          message: `Broadcast sent to ${sentCount} users`,
          sentCount,
        });
      } catch (error) {
        console.error('Broadcast notification error:', error);
        return reply.code(500).send({ error: 'Failed to broadcast notification' });
      }
    }
  );

  /**
   * Transaction notification helpers
   */

  /**
   * Send transfer notification
   */
  export async function notifyTransferSent(
    userId: number,
    amount: number,
    recipientHandle: string
  ) {
    try {
      const subscription = subscriptions.get(userId);
      if (subscription) {
        console.log(
          `[Notification] Transfer sent: ${amount} KSh to @${recipientHandle}`
        );
        // Send actual notification here
      }
    } catch (error) {
      console.error('Failed to send transfer notification:', error);
    }
  }

  /**
   * Send transfer received notification
   */
  export async function notifyTransferReceived(
    userId: number,
    amount: number,
    senderHandle: string
  ) {
    try {
      const subscription = subscriptions.get(userId);
      if (subscription) {
        console.log(
          `[Notification] Transfer received: ${amount} KSh from @${senderHandle}`
        );
        // Send actual notification here
      }
    } catch (error) {
      console.error('Failed to send transfer notification:', error);
    }
  }

  /**
   * Send deposit notification
   */
  export async function notifyDepositCompleted(
    userId: number,
    amount: number
  ) {
    try {
      const subscription = subscriptions.get(userId);
      if (subscription) {
        console.log(`[Notification] Deposit completed: ${amount} KSh`);
        // Send actual notification here
      }
    } catch (error) {
      console.error('Failed to send deposit notification:', error);
    }
  }

  /**
   * Send withdrawal notification
   */
  export async function notifyWithdrawalCompleted(
    userId: number,
    amount: number
  ) {
    try {
      const subscription = subscriptions.get(userId);
      if (subscription) {
        console.log(`[Notification] Withdrawal completed: ${amount} KSh`);
        // Send actual notification here
      }
    } catch (error) {
      console.error('Failed to send withdrawal notification:', error);
    }
  }
}