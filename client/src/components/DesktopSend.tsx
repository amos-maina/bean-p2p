import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  AlertCircle,
  Loader,
  Check,
  Eye,
  EyeOff,
  QrCode,
} from 'lucide-react';
import { useTransfer } from '../hooks/useTransfer';
import { QRScanner } from './Qrscanner';

export function DesktopSend() {
  const navigate = useNavigate();
  const { balance, remainingLimit, send, isLoading, error, success, resetSuccess, clearError } =
    useTransfer();

  // Form state
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [note, setNote] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [localError, setLocalError] = useState('');

  // Initialize balance and limits on mount
  useEffect(() => {
    if (balance === null) {
      const init = async () => {
        const transfers = useTransfer();
        await transfers.fetchBalance();
        await transfers.fetchLimits();
      };
      init();
    }
  }, []);

  // Handle QR scan
  const handleQRScanned = (data: string) => {
    const handle = data.startsWith('@') ? data.substring(1) : data.replace(/^https?:\/\/.*\//, '');
    setRecipient(handle);
    setShowScanner(false);
  };

  // Validate inputs
  const validateForm = (): boolean => {
    setLocalError('');

    if (!recipient.trim()) {
      setLocalError('Recipient handle is required');
      return false;
    }

    if (recipient.length < 3) {
      setLocalError('Handle must be at least 3 characters');
      return false;
    }

    if (!amount) {
      setLocalError('Amount is required');
      return false;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setLocalError('Amount must be greater than 0');
      return false;
    }

    if (amountNum < 10) {
      setLocalError('Minimum transfer amount is KSh 10');
      return false;
    }

    if ((balance || 0) < amountNum) {
      setLocalError(`Insufficient balance. Available: KSh ${(balance || 0).toLocaleString()}`);
      return false;
    }

    if (amountNum > remainingLimit) {
      setLocalError(
        `Exceeds daily limit. Remaining: KSh ${remainingLimit.toLocaleString()}`
      );
      return false;
    }

    if (!pin || pin.length !== 6 || !/^\d{6}$/.test(pin)) {
      setLocalError('PIN must be exactly 6 digits');
      return false;
    }

    return true;
  };

  // Handle send
  const handleSend = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      clearError();
      await send({
        toHandle: recipient.toLowerCase(),
        amount: parseFloat(amount),
        pin,
        note: note.trim() || undefined,
      });

      setTimeout(() => {
        navigate('/transactions');
      }, 2000);
    } catch (err) {
      console.error('Transfer failed:', err);
    }
  };

  // Success screen
  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-emerald-50 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center animate-pulse">
              <Check className="w-10 h-10 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Transfer Successful!</h2>
          <p className="text-lg text-slate-600 dark:text-slate-400">
            KSh {parseFloat(amount).toLocaleString()} sent to @{recipient}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-500">
            Redirecting to transactions...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Send Money</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2">
            Transfer money instantly to any Beam user, free of charge
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8">
          {/* Left Column - Form */}
          <div className="space-y-6">
            {/* Error Message */}
            {(error || localError) && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 flex gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700 dark:text-red-300">{error || localError}</p>
              </div>
            )}

            {/* Recipient Input */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                Send to
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="@username"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="flex-1 px-4 py-3 rounded-lg border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
                />
                <button
                  onClick={() => setShowScanner(true)}
                  className="px-4 py-3 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition flex items-center gap-2"
                >
                  <QrCode className="w-5 h-5" />
                  <span className="text-sm font-medium">Scan</span>
                </button>
              </div>
            </div>

            {/* Amount Input */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                Amount (KSh)
              </label>
              <input
                type="number"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
              />
            </div>

            {/* Note Input */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g., Lunch money, Rent..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
              />
            </div>

            {/* PIN Input */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-900 dark:text-white">
                Confirm with PIN
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  placeholder="••••••"
                  value={pin}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setPin(value);
                  }}
                  maxLength={6}
                  className="w-full px-4 py-3 text-center text-2xl font-bold tracking-widest rounded-lg border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 dark:text-gray-400"
                >
                  {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {pin.length < 6 && pin.length > 0 && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  {6 - pin.length} more digit{6 - pin.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>

            {/* Send Button */}
            <button
              onClick={handleSend}
              disabled={isLoading || !recipient || !amount || pin.length < 6}
              className={`w-full py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition ${
                isLoading || !recipient || !amount || pin.length < 6
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {isLoading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Send Money
                </>
              )}
            </button>
          </div>

          {/* Right Column - Summary & Info */}
          <div className="space-y-6">
            {/* Balance Card */}
            <div className="rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 text-white p-6 space-y-3">
              <p className="text-sm opacity-90">Available Balance</p>
              <p className="text-4xl font-bold">KSh {(balance || 0).toLocaleString()}</p>
              <div className="pt-3 border-t border-white/20">
                <p className="text-sm opacity-90">Daily limit remaining</p>
                <p className="text-2xl font-semibold">KSh {remainingLimit.toLocaleString()}</p>
              </div>
            </div>

            {/* Transaction Summary */}
            {amount && (
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6 space-y-4">
                <h3 className="font-semibold text-gray-900 dark:text-white">Transaction Summary</h3>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">You will send</span>
                    <span className="font-semibold text-gray-900 dark:text-white">
                      KSh {parseFloat(amount || '0').toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Processing fee</span>
                    <span className="font-semibold text-green-600 dark:text-green-400">FREE</span>
                  </div>
                  <div className="border-t border-slate-200 dark:border-slate-700 pt-3 flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Recipient gets</span>
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      KSh {parseFloat(amount || '0').toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Info Box */}
            <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30 rounded-xl p-4 space-y-2">
              <h4 className="font-semibold text-blue-900 dark:text-blue-300 text-sm">
                Why Beam is Free
              </h4>
              <ul className="text-sm text-blue-800 dark:text-blue-400 space-y-1">
                <li>✓ No platform fees</li>
                <li>✓ No transaction costs</li>
                <li>✓ Instant transfers</li>
                <li>✓ 100% secure</li>
              </ul>
            </div>
          </div>
        </div>

        {/* QR Scanner */}
        <QRScanner
          isOpen={showScanner}
          onClose={() => setShowScanner(false)}
          onScanned={handleQRScanned}
          title="Scan Recipient QR"
          description="Point camera at QR code"
        />
      </div>
    </div>
  );
}