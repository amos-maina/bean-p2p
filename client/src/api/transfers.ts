/**
 * P2P Transfer API Client
 * Handles all transfer-related API calls
 */

import { getStoredAccessToken } from './client';

const API_BASE = 'http://localhost:3000';

export interface TransferPayload {
  toHandle: string;
  amount: number;
  pin: string;
  note?: string;
}

export interface TransferResponse {
  success: boolean;
  transaction: {
    id: number;
    type: string;
    amount: number;
    status: string;
    recipientHandle: string;
    createdAt: string;
  };
  compliance: {
    riskLevel: 'low' | 'medium' | 'high';
    flags: string[];
    flagged: boolean;
  };
  message: string;
}

export interface LimitsResponse {
  dailyLimit: number;
  usedToday: number;
  remainingLimit: number;
  resetAt: string;
}

export interface TransactionHistory {
  id: number;
  type: string;
  fromHandle?: string;
  toHandle?: string;
  amount: number;
  status: string;
  note?: string;
  createdAt: string;
}

export interface TransactionsResponse {
  transactions: TransactionHistory[];
  total: number;
  page: number;
  pageSize: number;
}

export interface BalanceResponse {
  amount: number;
  currency: string;
  lastUpdated: string;
}

/**
 * Send money to another user
 */
export async function sendTransfer(payload: TransferPayload): Promise<TransferResponse> {
  const token = getStoredAccessToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(`${API_BASE}/transfers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Transfer failed');
  }

  return data as TransferResponse;
}

/**
 * Get user's current balance
 */
export async function getBalance(): Promise<BalanceResponse> {
  const token = getStoredAccessToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(`${API_BASE}/balance`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch balance');
  }

  return data as BalanceResponse;
}

/**
 * Check remaining daily transfer limit
 */
export async function checkTransferLimits(): Promise<LimitsResponse> {
  const token = getStoredAccessToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const response = await fetch(`${API_BASE}/transfers/check-limits`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed to check limits');
  }

  return data as LimitsResponse;
}

/**
 * Get transaction history
 */
export async function getTransactionHistory(
  page: number = 1,
  pageSize: number = 20
): Promise<TransactionsResponse> {
  const token = getStoredAccessToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  const url = new URL(`${API_BASE}/transactions`);
  url.searchParams.append('page', String(page));
  url.searchParams.append('pageSize', String(pageSize));

  const response = await fetch(url.toString(), {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch transactions');
  }

  return data as TransactionsResponse;
}

/**
 * Validate recipient exists
 */
export async function validateRecipient(handle: string): Promise<{ exists: boolean; handle: string }> {
  const token = getStoredAccessToken();
  if (!token) {
    throw new Error('Not authenticated');
  }

  try {
    // Try to search/validate recipient
    // This assumes a /search or /users/validate endpoint exists
    const response = await fetch(`${API_BASE}/users/validate?handle=${encodeURIComponent(handle)}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (response.ok) {
      const data = await response.json();
      return { exists: true, handle: data.handle };
    }

    return { exists: false, handle };
  } catch (error) {
    // Endpoint might not exist yet, return false
    return { exists: false, handle };
  }
}