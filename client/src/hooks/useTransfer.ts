/**
 * useTransfer Hook
 * Manages P2P transfer state and operations
 */

import { useState, useCallback } from 'react';
import {
  sendTransfer,
  checkTransferLimits,
  getBalance,
  getTransactionHistory,
  TransferPayload,
  TransferResponse,
  LimitsResponse,
  BalanceResponse,
  TransactionsResponse,
} from '../api/transfers';


export interface TransferState {
  balance: number | null;
  dailyLimit: number;
  usedToday: number;
  remainingLimit: number;
  resetAt: string | null;
  isLoading: boolean;
  error: string | null;
  success: boolean;
}

export function useTransfer() {
  const [state, setState] = useState<TransferState>({
    balance: null,
    dailyLimit: 150000,
    usedToday: 0,
    remainingLimit: 150000,
    resetAt: null,
    isLoading: false,
    error: null,
    success: false,
  });

  /**
   * Fetch current balance
   */
  const fetchBalance = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      const data = await getBalance();
      setState((prev) => ({
        ...prev,
        balance: data.amount,
        isLoading: false,
      }));
      return data.amount;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch balance';
      setState((prev) => ({ ...prev, error: message, isLoading: false }));
      throw error;
    }
  }, []);

  /**
   * Fetch transfer limits
   */
  const fetchLimits = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));
      const data = await checkTransferLimits();
      setState((prev) => ({
        ...prev,
        dailyLimit: data.dailyLimit,
        usedToday: data.usedToday,
        remainingLimit: data.remainingLimit,
        resetAt: data.resetAt,
        isLoading: false,
      }));
      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch limits';
      setState((prev) => ({ ...prev, error: message, isLoading: false }));
      throw error;
    }
  }, []);

  /**
   * Send transfer
   */
  const send = useCallback(
    async (payload: TransferPayload): Promise<TransferResponse> => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null, success: false }));

        // Validate input
        if (!payload.toHandle || payload.toHandle.trim() === '') {
          throw new Error('Recipient handle is required');
        }

        if (payload.amount <= 0) {
          throw new Error('Amount must be greater than 0');
        }

        if (payload.amount < 10) {
          throw new Error('Minimum transfer amount is KSh 10');
        }

        if (!payload.pin || payload.pin.length !== 6 || !/^\d{6}$/.test(payload.pin)) {
          throw new Error('PIN must be exactly 6 digits');
        }

        // Check against local limits first
        if (payload.amount > state.remainingLimit) {
          throw new Error(
            `Amount exceeds daily limit. Remaining: KSh ${state.remainingLimit.toLocaleString()}`
          );
        }

        if (payload.amount > (state.balance || 0)) {
          throw new Error(
            `Insufficient balance. Available: KSh ${(state.balance || 0).toLocaleString()}`
          );
        }

        // Send transfer
        const response = await sendTransfer(payload);

        setState((prev) => ({
          ...prev,
          isLoading: false,
          success: true,
          // Update balance and limits optimistically
          balance: (prev.balance || 0) - payload.amount,
          usedToday: prev.usedToday + payload.amount,
          remainingLimit: prev.remainingLimit - payload.amount,
        }));

        return response;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Transfer failed';
        setState((prev) => ({ ...prev, error: message, isLoading: false, success: false }));
        throw error;
      }
    },
    [state.balance, state.remainingLimit]
  );

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  /**
   * Reset success state
   */
  const resetSuccess = useCallback(() => {
    setState((prev) => ({ ...prev, success: false }));
  }, []);

  /**
   * Reset entire state
   */
  const reset = useCallback(() => {
    setState({
      balance: null,
      dailyLimit: 150000,
      usedToday: 0,
      remainingLimit: 150000,
      resetAt: null,
      isLoading: false,
      error: null,
      success: false,
    });
  }, []);

  return {
    // State
    balance: state.balance,
    dailyLimit: state.dailyLimit,
    usedToday: state.usedToday,
    remainingLimit: state.remainingLimit,
    resetAt: state.resetAt,
    isLoading: state.isLoading,
    error: state.error,
    success: state.success,

    // Methods
    fetchBalance,
    fetchLimits,
    send,
    clearError,
    resetSuccess,
    reset,
  };
}