/**
 * Device Fingerprinting Utility
 * Generates a unique fingerprint for devices based on user-agent and browser info
 */

import crypto from 'crypto';

export interface DeviceInfo {
  userAgent: string;
  language: string;
  timezone: string;
}

/**
 * Generate a unique device fingerprint from device info
 * This fingerprint is used to identify the same device on return visits
 */
export function generateDeviceFingerprint(deviceInfo: DeviceInfo): string {
  const fingerprintString = `${deviceInfo.userAgent}-${deviceInfo.language}-${deviceInfo.timezone}`;
  
  return crypto
    .createHash('sha256')
    .update(fingerprintString)
    .digest('hex');
}

/**
 * Extract device info from request headers
 * Called on backend from user-agent header
 */
export function extractDeviceInfo(userAgent: string): DeviceInfo {
  return {
    userAgent,
    language: 'en-US', // Would come from Accept-Language header in real app
    timezone: 'Africa/Nairobi', // Would come from client in real app
  };
}

/**
 * Get human-readable device name from user-agent
 */
export function getDeviceName(userAgent: string): string {
  // Extract device type
  if (userAgent.includes('iPhone')) return 'iPhone';
  if (userAgent.includes('iPad')) return 'iPad';
  if (userAgent.includes('Android')) return 'Android Phone';
  if (userAgent.includes('Windows')) return 'Windows PC';
  if (userAgent.includes('Macintosh')) {
    if (userAgent.includes('Mac OS X')) return 'Mac';
  }
  if (userAgent.includes('Linux')) return 'Linux Device';
  
  return 'Unknown Device';
}

/**
 * Check if two fingerprints match (same device)
 */
export function fingerprintsMatch(fp1: string, fp2: string): boolean {
  return fp1 === fp2;
}

/**
 * Check if device is still trusted (within 30 days)
 */
export function isDeviceTrusted(trustedUntil: Date): boolean {
  return trustedUntil > new Date();
}

/**
 * Get days remaining for device trust
 */
export function getDaysRemainingForTrust(trustedUntil: Date): number {
  const now = new Date();
  const daysMs = trustedUntil.getTime() - now.getTime();
  const days = Math.ceil(daysMs / (1000 * 60 * 60 * 24));
  
  return Math.max(0, days);
}