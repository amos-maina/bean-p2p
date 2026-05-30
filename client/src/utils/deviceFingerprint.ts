/**
 * Device Fingerprinting Utility for Frontend
 * Generates a consistent device fingerprint for tracking trusted devices
 */

/**
 * Generate device fingerprint from browser info
 * Used to identify the same device on return visits
 */
export function generateDeviceFingerprint(): string {
  const navigator_userAgent = navigator.userAgent;
  const navigator_language = navigator.language;
  const screen_width = window.screen.width;
  const screen_height = window.screen.height;
  const screen_colorDepth = window.screen.colorDepth;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const fingerprintString = `${navigator_userAgent}|${navigator_language}|${screen_width}|${screen_height}|${screen_colorDepth}|${timezone}`;

  // Simple hash function (not crypto-secure, that's done on backend)
  return btoa(fingerprintString);
}

/**
 * Get human-readable device name
 */
export function getDeviceName(): string {
  const ua = navigator.userAgent;

  if (ua.includes('iPhone')) return 'iPhone';
  if (ua.includes('iPad')) return 'iPad';
  if (ua.includes('Android')) {
    if (ua.includes('SM-')) return 'Samsung';
    if (ua.includes('Pixel')) return 'Google Pixel';
    return 'Android Phone';
  }
  if (ua.includes('Windows')) return 'Windows PC';
  if (ua.includes('Mac OS X')) return 'Mac';
  if (ua.includes('Linux')) {
    if (ua.includes('Chrome')) return 'Linux (Chrome)';
    if (ua.includes('Firefox')) return 'Linux (Firefox)';
    return 'Linux Device';
  }

  return 'Unknown Device';
}

/**
 * Check if device fingerprint has changed
 * This indicates a different device/browser
 */
export function hasDeviceFingerprintChanged(storedFingerprint: string): boolean {
  const currentFingerprint = generateDeviceFingerprint();
  return storedFingerprint !== currentFingerprint;
}

/**
 * Store device fingerprint in localStorage
 */
export function storeDeviceFingerprint(fingerprint: string): void {
  localStorage.setItem('deviceFingerprint', fingerprint);
}

/**
 * Get stored device fingerprint
 */
export function getStoredDeviceFingerprint(): string | null {
  return localStorage.getItem('deviceFingerprint');
}

/**
 * Check if this is a trusted device
 * Returns true if fingerprint hasn't changed and device was previously trusted
 */
export function isDeviceTrusted(): boolean {
  const storedFingerprint = getStoredDeviceFingerprint();

  if (!storedFingerprint) {
    return false; // No stored fingerprint = new device
  }

  // If fingerprint changed, device is not trusted
  if (hasDeviceFingerprintChanged(storedFingerprint)) {
    return false;
  }

  return true;
}

/**
 * Mark device as trusted by storing its fingerprint
 */
export function trustDevice(): string {
  const fingerprint = generateDeviceFingerprint();
  storeDeviceFingerprint(fingerprint);
  return fingerprint;
}

/**
 * Untrust device by removing stored fingerprint
 */
export function untrustDevice(): void {
  localStorage.removeItem('deviceFingerprint');
}