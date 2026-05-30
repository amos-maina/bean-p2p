
import axios from 'axios';

// M-Pesa Daraja API configuration
const MPESA_BASE_URL = process.env.MPESA_BASE_URL || 'https://sandbox.safaricom.co.ke';
const MPESA_AUTH_URL = `${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`;
const MPESA_STK_PUSH_URL = `${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`;
const MPESA_B2C_URL = `${MPESA_BASE_URL}/mpesa/b2c/v1/paymentrequest`;
const MPESA_TRANSACTION_STATUS_URL = `${MPESA_BASE_URL}/mpesa/transactionstatus/v1/query`;

interface MpesaAuthResponse {
  access_token: string;
  expires_in: number;
}

interface StkPushRequest {
  BusinessShortCode: string;
  Password: string;
  Timestamp: string;
  TransactionType: string;
  Amount: number;
  PartyA: string;
  PartyB: string;
  PhoneNumber: string;
  CallBackURL: string;
  AccountReference: string;
  TransactionDesc: string;
}

interface StkPushResponse {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
}

interface B2CRequest {
  OriginatorConversationID: string;
  InitiatorName: string;
  SecurityCredential: string;
  CommandID: string;
  Amount: number;
  PartyA: string;
  PartyB: string;
  Remarks: string;
  QueueTimeOutURL: string;
  ResultURL: string;
}

interface B2CResponse {
  OriginatorConversationID: string;
  ConversationID: string;
  ResponseCode: string;
  ResponseDescription: string;
}

// In-memory token cache (use Redis in production)
let cachedToken: { token: string; expiresAt: number } | null = null;

/**
 * Get M-Pesa access token
 * Cached for the duration of validity
 */
export async function getMpesaAccessToken(): Promise<string> {
  try {
    // Check if we have a valid cached token
    if (cachedToken && cachedToken.expiresAt > Date.now()) {
      return cachedToken.token;
    }

    const consumerKey = process.env.MPESA_CONSUMER_KEY;
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET;

    if (!consumerKey || !consumerSecret) {
      throw new Error('M-Pesa credentials not configured');
    }

    const credentials = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');

    const response = await axios.get<MpesaAuthResponse>(MPESA_AUTH_URL, {
      headers: {
        Authorization: `Basic ${credentials}`,
      },
    });

    const token = response.data.access_token;
    const expiresIn = response.data.expires_in * 1000; // Convert to milliseconds

    // Cache the token
    cachedToken = {
      token,
      expiresAt: Date.now() + expiresIn - 60000, // Refresh 1 minute before expiry
    };

    return token;
  } catch (error) {
    console.error('Failed to get M-Pesa access token:', error);
    throw new Error('M-Pesa authentication failed');
  }
}

/**
 * Initiate STK Push (Lipa na M-Pesa Online)
 * User receives prompt on their phone to enter M-Pesa PIN
 */
export async function initiateSTKPush(
  phoneNumber: string,
  amount: number,
  accountReference: string,
  transactionDesc: string
): Promise<StkPushResponse> {
  try {
    const token = await getMpesaAccessToken();

    const shortCode = process.env.MPESA_SHORT_CODE || '174379';
    const passKey = process.env.MPESA_PASS_KEY || '';
    const timestamp = new Date().toISOString().replace(/[:-]/g, '').split('.')[0];

    // Generate password: Base64(ShortCode + PassKey + Timestamp)
    const password = Buffer.from(`${shortCode}${passKey}${timestamp}`).toString('base64');

    // Normalize phone number to 254xxxxxxxxx format
    let normalizedPhone = phoneNumber.replace(/^\+/, '');
    if (normalizedPhone.startsWith('0')) {
      normalizedPhone = '254' + normalizedPhone.substring(1);
    }

    const payload: StkPushRequest = {
      BusinessShortCode: shortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.floor(amount), // Amount in KES (cents already converted to KES)
      PartyA: normalizedPhone,
      PartyB: shortCode,
      PhoneNumber: normalizedPhone,
      CallBackURL: process.env.MPESA_CALLBACK_URL || 'https://yourdomain.com/mpesa/callback',
      AccountReference: accountReference,
      TransactionDesc: transactionDesc,
    };

    const response = await axios.post<StkPushResponse>(MPESA_STK_PUSH_URL, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data;
  } catch (error: any) {
    console.error('STK Push error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.errorMessage || 'STK Push failed');
  }
}

/**
 * Initiate B2C (Withdraw) - Business to Customer transfer
 * Sends money to user's M-Pesa account
 */
export async function initiateB2CTransfer(
  phoneNumber: string,
  amount: number,
  conversationId: string
): Promise<B2CResponse> {
  try {
    const token = await getMpesaAccessToken();

    // Normalize phone number
    let normalizedPhone = phoneNumber.replace(/^\+/, '');
    if (normalizedPhone.startsWith('0')) {
      normalizedPhone = '254' + normalizedPhone.substring(1);
    }

    const initiatorName = process.env.MPESA_INITIATOR_NAME || 'BeamWallet';
    const shortCode = process.env.MPESA_SHORT_CODE || '174379';

    // In production, use actual security credential (encrypted)
    // For sandbox, use the initiator password
    const securityCredential = process.env.MPESA_SECURITY_CREDENTIAL || '';

    const payload: B2CRequest = {
      OriginatorConversationID: conversationId,
      InitiatorName: initiatorName,
      SecurityCredential: securityCredential,
      CommandID: 'BusinessPayment', // For normal payments
      Amount: Math.floor(amount),
      PartyA: shortCode,
      PartyB: normalizedPhone,
      Remarks: 'Beam Wallet Withdrawal',
      QueueTimeOutURL: process.env.MPESA_QUEUE_TIMEOUT_URL || 'https://yourdomain.com/mpesa/timeout',
      ResultURL: process.env.MPESA_RESULT_URL || 'https://yourdomain.com/mpesa/result',
    };

    const response = await axios.post<B2CResponse>(MPESA_B2C_URL, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data;
  } catch (error: any) {
    console.error('B2C Transfer error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.errorMessage || 'B2C Transfer failed');
  }
}

/**
 * Query transaction status
 */
export async function queryTransactionStatus(
  conversationId: string,
  originalConversationId?: string
): Promise<any> {
  try {
    const token = await getMpesaAccessToken();

    const shortCode = process.env.MPESA_SHORT_CODE || '174379';
    const timestamp = new Date().toISOString().replace(/[:-]/g, '').split('.')[0];

    const payload = {
      Initiator: process.env.MPESA_INITIATOR_NAME || 'BeamWallet',
      SecurityCredential: process.env.MPESA_SECURITY_CREDENTIAL || '',
      CommandID: 'TransactionStatusQuery',
      TransactionID: originalConversationId || conversationId,
      PartyA: shortCode,
      IdentifierType: '1', // Phone number
      ResultURL: process.env.MPESA_RESULT_URL || 'https://yourdomain.com/mpesa/result',
      QueueTimeOutURL: process.env.MPESA_QUEUE_TIMEOUT_URL || 'https://yourdomain.com/mpesa/timeout',
      Remarks: 'Query transaction status',
      Occasion: 'beam-wallet',
    };

    const response = await axios.post(MPESA_TRANSACTION_STATUS_URL, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data;
  } catch (error: any) {
    console.error('Transaction status query error:', error.response?.data || error.message);
    throw new Error('Failed to query transaction status');
  }
}

/**
 * Validate phone number format
 */
export function validateMpesaPhoneNumber(phone: string): boolean {
  // Must be 254xxxxxxxxx format (11-13 digits)
  const normalizedPhone = phone.replace(/^\+/, '').replace(/^0/, '254');
  return /^254\d{9,12}$/.test(normalizedPhone);
}

/**
 * Convert amount to KES (from cents)
 */
export function convertCentsToKES(cents: number): number {
  return Math.floor(cents / 100);
}

/**
 * Convert KES to cents
 */
export function convertKESToCents(kes: number): number {
  return Math.floor(kes * 100);
}