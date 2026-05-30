import bcryptjs from 'bcryptjs';

const SALT_ROUNDS = 12;

/**
 * Hash a PIN (6-digit) using bcryptjs
 * Returns a bcrypt hash that is safe to store in the database
 */
export async function hashPin(pin: string): Promise<string> {
  return bcryptjs.hash(pin, SALT_ROUNDS);
}

/**
 * Verify a PIN against a bcrypt hash
 * Returns true if the PIN matches, false otherwise
 */
export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcryptjs.compare(pin, hash);
}

/**
 * Validate PIN format (must be 6 digits)
 */
export function validatePinFormat(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}
