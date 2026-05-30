// Auth Routes
export interface RegisterRequest {
  handle: string;
  phone: string;
  pin: string;
}

export interface LoginRequest {
  phone: string;
  pin: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    handle: string;
    phone: string;
    kycStatus: string;
  };
}

export interface UserResponse {
  id: number;
  handle: string;
  phone: string;
  kycStatus: string;
  balance: number;
  createdAt: string;
}

// Transaction Routes
export interface TransferRequest {
  toHandle: string;
  amount: number;
  note?: string;
  pin: string;
  idempotencyKey?: string;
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

export interface TransactionsListResponse {
  transactions: TransactionResponse[];
  total: number;
  page: number;
  pageSize: number;
}

// Balance
export interface BalanceResponse {
  amount: number;
  currency: string;
  lastUpdated: string;
}

// Error Response
export interface ErrorResponse {
  error: string;
  code?: string;
  details?: Record<string, any>;
}
