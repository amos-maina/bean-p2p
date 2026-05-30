/**
 * Validate and normalize phone numbers
 * Supports formats: +254..., +1..., 0..., or plain numbers
 */
export function validateAndNormalizePhone(phone: string): { valid: boolean; normalized?: string; error?: string } {
  // Remove all spaces and dashes
  const cleaned = phone.replace(/[\s\-]/g, '');

  // Check if it's a valid phone number
  if (!cleaned) {
    return { valid: false, error: 'Phone number cannot be empty' };
  }

  // Handle various formats
  let normalized = '';

  if (cleaned.startsWith('+254')) {
    // Kenya: +254xxxxxxxxx
    if (cleaned.length !== 13) {
      return { valid: false, error: 'Kenya phone number must be +254 followed by 9 digits' };
    }
    normalized = cleaned;
  } else if (cleaned.startsWith('254')) {
    // Kenya: 254xxxxxxxxx (no +)
    if (cleaned.length !== 12) {
      return { valid: false, error: 'Kenya phone number must be 254 followed by 9 digits' };
    }
    normalized = '+' + cleaned;
  } else if (cleaned.startsWith('07') || cleaned.startsWith('01')) {
    // Kenya: 07xxxxxxxx or 01xxxxxxxx
    if (cleaned.length !== 10) {
      return { valid: false, error: 'Kenya phone number must be 10 digits starting with 07 or 01' };
    }
    normalized = '+254' + cleaned.slice(1);
  } else if (cleaned.startsWith('+1')) {
    // US/Canada: +1xxxxxxxxxx
    if (cleaned.length !== 12) {
      return { valid: false, error: 'US/Canada phone number must be +1 followed by 10 digits' };
    }
    normalized = cleaned;
  } else if (cleaned.startsWith('1') && cleaned.length === 11) {
    // US/Canada: 1xxxxxxxxxx
    normalized = '+' + cleaned;
  } else if (cleaned.length === 10 && /^\d+$/.test(cleaned)) {
    // Assume US/Canada if 10 digits
    normalized = '+1' + cleaned;
  } else {
    return { valid: false, error: 'Unrecognized phone number format' };
  }

  // Final validation: must contain only digits after +
  if (!/^\+\d{11,}$/.test(normalized)) {
    return { valid: false, error: 'Invalid phone number format' };
  }

  return { valid: true, normalized };
}

/**
 * Extract country code from normalized phone
 */
export function getCountryCode(normalizedPhone: string): string {
  if (normalizedPhone.startsWith('+254')) return '+254';
  if (normalizedPhone.startsWith('+1')) return '+1';
  return '';
}

/**
 * Get country name from phone
 */
export function getCountryName(normalizedPhone: string): string {
  if (normalizedPhone.startsWith('+254')) return 'Kenya';
  if (normalizedPhone.startsWith('+1')) return 'USA/Canada';
  return 'Unknown';
}


