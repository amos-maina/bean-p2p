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

/**
 * Normalize to 254xxxxxxxxx format (no + sign)
 */
export function normalizePhoneToDigits(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');

  if (!cleaned) {
    return '';
  }

  // If starts with 254
  if (cleaned.startsWith('254')) {
    return cleaned;
  }

  // If starts with 0 (local Kenya format)
  if (cleaned.startsWith('0')) {
    return '254' + cleaned.substring(1);
  }

  // If 9 digits
  if (cleaned.length === 9) {
    return '254' + cleaned;
  }

  // If 10 digits starting with 7
  if (cleaned.length === 10 && cleaned.startsWith('7')) {
    return '254' + cleaned;
  }

  return cleaned;
}

/**
 * Format phone to local display format (0xxxxxxxxx)
 */
export function formatPhoneLocal(phone: string): string {
  const normalized = normalizePhoneToDigits(phone);

  if (!normalized || normalized.length < 9) {
    return phone;
  }

  // Remove 254 prefix and add 0
  if (normalized.startsWith('254')) {
    return '0' + normalized.substring(3);
  }

  return normalized;
}

/**
 * Format phone for display with masking (+254 700 ••• 456)
 */
export function maskPhoneNumber(phone: string): string {
  const normalized = normalizePhoneToDigits(phone);

  if (!normalized || normalized.length < 9) {
    return phone;
  }

  // Extract parts: 254 700 123 456
  const countryCode = normalized.substring(0, 3); // 254
  const prefix = normalized.substring(3, 6); // 700
  const suffix = normalized.substring(9); // 456

  return `+${countryCode} ${prefix} ••• ${suffix}`;
}

/**
 * Validate Kenyan phone number
 */
export function isValidKenyanPhone(phone: string): boolean {
  const normalized = normalizePhoneToDigits(phone);

  // Must be 254 followed by 9 digits
  if (!/^254\d{9}$/.test(normalized)) {
    return false;
  }

  // Check for valid Kenyan prefixes (07x, 01x, 06x, 05x, 03x, 02x)
  const prefix = normalized.substring(3, 5);
  const validPrefixes = ['07', '01', '06', '05', '03', '02'];

  return validPrefixes.includes(prefix);
}

/**
 * Detect carrier from phone number
 */
export function detectCarrier(phone: string): string {
  const normalized = normalizePhoneToDigits(phone);

  // Normalize to start with 07xx
  let msisdn = normalized;
  if (msisdn.startsWith("+254")) {
    msisdn = "0" + msisdn.slice(4);
  }

  // Extract first 4 digits (e.g. 0722, 0733, 0757)
  const prefix = msisdn.substring(0, 4);

  // Safaricom ranges
  const safaricomPrefixes = [
    "0700","0701","0702","0703","0704","0705","0706","0707","0708","0709",
    "0710","0711","0712","0713","0714","0715","0716","0717","0718","0719",
    "0720","0721","0722","0723","0724","0725","0726","0727","0728","0729",
    "0740","0741","0742","0743","0744","0745","0746","0747","0748","0749",
    "0757","0758","0759",
    "0790","0791","0792","0793","0794","0795","0796","0797","0798","0799",
  ];

  // Airtel ranges
  const airtelPrefixes = [
    "0730","0731","0732","0733","0734","0735","0736","0737","0738","0739",
    "0750","0751","0752","0753","0754","0755","0756",
  ];

  // Telkom ranges
  const telkomPrefixes = [
    "0770","0771","0772","0773","0774","0775","0776","0777","0778","0779",
  ];

  // Equitel ranges
  const equitelPrefixes = [
    "0763","0764","0765","0766","0767","0768","0769",
  ];

  if (safaricomPrefixes.includes(prefix)) return "Safaricom";
  if (airtelPrefixes.includes(prefix)) return "Airtel";
  if (telkomPrefixes.includes(prefix)) return "Telkom";
  if (equitelPrefixes.includes(prefix)) return "Equitel";

  return "Unknown";
}
/**
 * Parse phone input with validation
 */
export function parsePhoneInput(input: string): {
  phone: string;
  isValid: boolean;
  error?: string;
  carrier?: string;
} {
  const trimmed = input.trim();

  if (!trimmed) {
    return { phone: '', isValid: false, error: 'Phone number is required' };
  }

  const normalized = normalizePhoneToDigits(trimmed);

  if (!normalized) {
    return { phone: '', isValid: false, error: 'Invalid phone number format' };
  }

  if (!isValidKenyanPhone(normalized)) {
    return {
      phone: normalized,
      isValid: false,
      error: 'Invalid phone number. Must be a valid Kenyan number (07x, 01x, etc.)',
    };
  }

  return {
    phone: normalized,
    isValid: true,
    carrier: detectCarrier(normalized),
  };
}