/**
 * Push Notifications Service
 * Handles Web Push API integration for real-time transaction updates
 */

interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, any>;
  actions?: NotificationAction[];
  requireInteraction?: boolean;
}

interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

class PushNotificationService {
  private registration: ServiceWorkerRegistration | null = null;
  private isSupported = this.checkSupport();

  /**
   * Check if Push Notifications are supported
   */
  private checkSupport(): boolean {
    return (
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  }

  /**
   * Request notification permission from user
   */
  async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported) {
      console.warn('Push notifications not supported in this browser');
      return 'denied';
    }

    if (Notification.permission === 'granted') {
      return 'granted';
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission;
    }

    return 'denied';
  }

  /**
   * Register Service Worker for push notifications
   */
  async register(): Promise<ServiceWorkerRegistration | null> {
    if (!this.isSupported) {
      console.warn('Service Workers not supported');
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.register(
        '/service-worker.js'
      );
      this.registration = registration;
      console.log('Service Worker registered for push notifications');
      return registration;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return null;
    }
  }

  /**
   * Subscribe to push notifications
   */
  async subscribe(vapidPublicKey: string): Promise<PushSubscription | null> {
    try {
      if (!this.registration) {
        await this.register();
      }

      if (!this.registration) {
        return null;
      }

      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(vapidPublicKey),
      });

      console.log('Push subscription successful');
      return subscription;
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      return null;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe(): Promise<boolean> {
    try {
      if (!this.registration) {
        return false;
      }

      const subscription = await this.registration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        console.log('Push unsubscription successful');
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to unsubscribe from push notifications:', error);
      return false;
    }
  }

  /**
   * Send a local notification
   */
  async sendLocalNotification(options: NotificationOptions): Promise<void> {
    if (!this.isSupported) {
      console.warn('Notifications not supported');
      return;
    }

    if (Notification.permission !== 'granted') {
      console.warn('Notification permission not granted');
      return;
    }

    try {
      if (this.registration) {
        await this.registration.showNotification(options.title, {
          body: options.body,
          icon: options.icon || '/beam-icon.png',
          badge: options.badge || '/beam-badge.png',
          tag: options.tag || 'beam-notification',
          data: options.data,
          actions: options.actions,
          requireInteraction: options.requireInteraction || false,
        });
      }
    } catch (error) {
      console.error('Failed to show notification:', error);
    }
  }

  /**
   * Check if notifications are enabled
   */
  async isEnabled(): Promise<boolean> {
    if (!this.isSupported) {
      return false;
    }

    return Notification.permission === 'granted';
  }

  /**
   * Convert VAPID public key to Uint8Array
   */
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray;
  }
}

export const pushNotificationService = new PushNotificationService();

/**
 * React Hook for Push Notifications
 */
import { useEffect, useState } from 'react';

export function usePushNotifications() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    checkNotificationStatus();
  }, []);

  const checkNotificationStatus = async () => {
    try {
      const enabled = await pushNotificationService.isEnabled();
      setIsEnabled(enabled);
    } catch (err) {
      console.error('Failed to check notification status:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const enable = async () => {
    try {
      setError('');
      setIsLoading(true);

      const permission = await pushNotificationService.requestPermission();
      if (permission !== 'granted') {
        setError('You denied notification permission');
        return;
      }

      // Send subscription to backend
      const subscription = await pushNotificationService.subscribe(
        process.env.REACT_APP_VAPID_PUBLIC_KEY || ''
      );

      if (subscription) {
        // Send to backend for storage
        const token = localStorage.getItem('accessToken');
        if (token) {
          await fetch('http://localhost:3000/notifications/subscribe', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(subscription),
          });
        }

        setIsEnabled(true);
        localStorage.setItem('notificationsEnabled', 'true');
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to enable notifications';
      setError(errorMsg);
      console.error('Failed to enable notifications:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const disable = async () => {
    try {
      setError('');
      setIsLoading(true);

      const success = await pushNotificationService.unsubscribe();
      if (success) {
        setIsEnabled(false);
        localStorage.setItem('notificationsEnabled', 'false');
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to disable notifications';
      setError(errorMsg);
      console.error('Failed to disable notifications:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const sendTestNotification = async () => {
    await pushNotificationService.sendLocalNotification({
      title: 'Beam Wallet',
      body: 'Test notification - you can now receive transaction updates!',
      icon: '/beam-icon.png',
      data: {
        action: 'open_transactions',
      },
    });
  };

  return {
    isEnabled,
    isLoading,
    error,
    enable,
    disable,
    sendTestNotification,
  };
}

/**
 * Notification types for different events
 */
export const notificationTypes = {
  transfer_sent: (amount: number, recipient: string) => ({
    title: 'Money Sent',
    body: `You sent KSh ${amount.toLocaleString()} to @${recipient}`,
    tag: 'transfer_sent',
  }),

  transfer_received: (amount: number, sender: string) => ({
    title: 'Money Received',
    body: `You received KSh ${amount.toLocaleString()} from @${sender}`,
    tag: 'transfer_received',
  }),

  deposit_completed: (amount: number, method: string) => ({
    title: 'Deposit Completed',
    body: `KSh ${amount.toLocaleString()} deposited via ${method}`,
    tag: 'deposit_completed',
  }),

  withdrawal_completed: (amount: number, method: string) => ({
    title: 'Withdrawal Completed',
    body: `KSh ${amount.toLocaleString()} withdrawn to ${method}`,
    tag: 'withdrawal_completed',
  }),

  transaction_failed: (amount: number) => ({
    title: 'Transaction Failed',
    body: `KSh ${amount.toLocaleString()} transaction failed. Please try again.`,
    tag: 'transaction_failed',
    requireInteraction: true,
  }),

  kyc_verified: () => ({
    title: 'KYC Verified',
    body: 'Your account is now verified! Enjoy higher limits.',
    tag: 'kyc_verified',
  }),

  security_alert: (message: string) => ({
    title: 'Security Alert',
    body: message,
    tag: 'security_alert',
    requireInteraction: true,
  }),
};