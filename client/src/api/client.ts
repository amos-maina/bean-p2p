const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    handle: string;
    phone: string;
    kycStatus: string;
  };
  device?: {
    id: number;
    isTrusted: boolean;
    canUseBiometric: boolean;
  };
  trustDeviceQuestion?: boolean;
}

export interface UserResponse {
  id: number;
  handle: string;
  phone: string;
  kycStatus: string;
  balance: number;
  createdAt: string;
}

export interface BalanceResponse {
  amount: number;
  currency: string;
  lastUpdated: string;
}

export interface TransactionResponse {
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
  transactions: TransactionResponse[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TransferRequest {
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
    createdAt: string;
  };
  message: string;
}

export interface Device {
  id: number;
  name: string;
  isTrusted: boolean;
  hasBiometric: boolean;
  lastUsed?: string;
  trustedUntil: string;
  createdAt: string;
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

export async function register(
  handle: string,
  phone: string,
  pin: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ handle, phone, pin }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Registration failed');
  }

  return res.json();
}

export async function login(
  phone: string,
  pin: string,
  deviceInfo?: { userAgent: string }
): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      phone, 
      pin,
      deviceInfo: deviceInfo || { userAgent: navigator.userAgent }
    }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Login failed');
  }

  return res.json();
}

export async function logout(
  token: string,
  untrust: boolean = false
): Promise<void> {
  const res = await fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ untrust }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Logout failed');
  }
}

export async function trustDevice(
  token: string,
  deviceFingerprint: string
): Promise<{ success: boolean; device: Device }> {
  const res = await fetch(`${API_URL}/auth/trust-device`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ deviceFingerprint }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to trust device');
  }

  return res.json();
}



export async function getDevices(token: string): Promise<{ devices: Device[] }> {
  const res = await fetch(`${API_URL}/auth/devices`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch devices');
  }

  return res.json();
}

export async function untrustDevice(token: string, deviceId: number): Promise<void> {
  const res = await fetch(`${API_URL}/auth/devices/${deviceId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Failed to remove device');
  }
}

export async function getCurrentUser(token: string): Promise<UserResponse> {
  const res = await fetch(`${API_URL}/auth/me`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch user');
  }

  return res.json();
}

export async function registerBiometricCredential(
  token: string,
  deviceId: number,
  credentialId: string,
  publicKey: string
): Promise<void> {
  const res = await fetch(`${API_URL}/auth/biometric/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ deviceId, credentialId, publicKey }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Biometric registration failed');
  }
}


export async function biometricLogin(
  deviceId: number,
  credentialId: string,
  clientDataJSON: string,
  authenticatorData: string,
  signature: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_URL}/auth/biometric-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      deviceId,
      credentialId,
      clientDataJSON,
      authenticatorData,
      signature,
    }),
  });
 
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Biometric login failed');
  }
 
  return res.json();
}

// ============================================================================
// BALANCE & TRANSACTIONS
// ============================================================================

export async function initiateDeposit(
  token: string,
  phone: string,
  amount: number
): Promise<{
  success: boolean;
  message: string;
  transaction: {
    id: number;
    amount: number;
    currency: string;
    type: string;
    status: string;
    checkoutRequestId: string;
  };
}> {
  const res = await fetch(`${API_URL}/mpesa/deposit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ phone, amount }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Deposit initiation failed');
  }

  return res.json();
}

export async function initiateWithdrawal(
  token: string,
  phone: string,
  amount: number,
  pin: string
): Promise<{
  success: boolean;
  message: string;
  transaction: {
    id: number;
    amount: number;
    currency: string;
    type: string;
    status: string;
    conversationId: string;
  };
}> {
  const res = await fetch(`${API_URL}/mpesa/withdraw`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ phone, amount, pin }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Withdrawal initiation failed');
  }

  return res.json();
}

export async function getMpesaTransactionStatus(
  token: string,
  transactionId: number
): Promise<{
  transaction: {
    id: number;
    type: string;
    amount: number;
    currency: string;
    status: string;
    createdAt: string;
    updatedAt: string;
  };
  metadata: any;
}> {
  const res = await fetch(`${API_URL}/mpesa/transaction/${transactionId}`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch transaction status');
  }

  return res.json();
}

export async function getBalance(token: string): Promise<BalanceResponse> {
  const res = await fetch(`${API_URL}/balance`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch balance');
  }

  return res.json();
}

export async function getTransactions(
  token: string,
  page: number = 1,
  pageSize: number = 20
): Promise<TransactionsResponse> {
  const res = await fetch(
    `${API_URL}/transactions?page=${page}&pageSize=${pageSize}`,
    { headers: { 'Authorization': `Bearer ${token}` } }
  );

  if (!res.ok) {
    throw new Error('Failed to fetch transactions');
  }

  return res.json();
}

// ============================================================================
// TRANSFERS
// ============================================================================

export async function sendTransfer(
  token: string,
  transfer: TransferRequest
): Promise<TransferResponse> {
  const res = await fetch(`${API_URL}/transfers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(transfer),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'Transfer failed');
  }

  return res.json();
}

// ============================================================================
// TOKEN MANAGEMENT
// ============================================================================

export function getStoredAccessToken(): string | null {
  return localStorage.getItem('accessToken');
}

export function setStoredAccessToken(token: string): void {
  localStorage.setItem('accessToken', token);
}

export function getStoredDeviceId(): number | null {
  const id = localStorage.getItem('deviceId');
  return id ? parseInt(id) : null;
}

export function setStoredDeviceId(deviceId: number): void {
  localStorage.setItem('deviceId', deviceId.toString());
}

export function clearStoredAuth(): void {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('deviceId');
}

export function isAuthenticated(): boolean {
  return !!getStoredAccessToken();
}

// Aliases for AppContext compatibility
export const getStoredToken = getStoredAccessToken;
export const setStoredToken = setStoredAccessToken;
export const clearStoredToken = clearStoredAuth;