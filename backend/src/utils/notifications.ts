import jwt from '@fastify/jwt';
import type { FastifyInstance } from 'fastify';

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