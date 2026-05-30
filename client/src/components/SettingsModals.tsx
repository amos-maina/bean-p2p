import React, { useState } from 'react';
import { AlertCircle, Loader, Check, X, Phone } from 'lucide-react';
import { getStoredAccessToken } from '../api/client';

interface EditHandleModalProps {
  isOpen: boolean;
  onClose: () => void;
  handle?: string;
  onSuccess: () => void;
}

export function EditHandleModal({
  isOpen,
  onClose,
  handle: initialHandle,
  onSuccess,
}: EditHandleModalProps) {
  const [handle, setHandle] = useState(initialHandle || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setSuccess(false);

    const trimmed = handle.trim();
    if (!trimmed) {
      setError('Handle is required');
      return;
    }

    if (trimmed.length < 3) {
      setError('Handle must be at least 3 characters');
      return;
    }

    if (trimmed.length > 50) {
      setError('Handle must be less than 50 characters');
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
      setError('Handle can only contain letters, numbers, and underscores');
      return;
    }

    setIsLoading(true);

    try {
      const token = getStoredAccessToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('http://localhost:3000/settings/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ handle: trimmed }),
      });

      if (!res.ok) {
        const error = await res.json();
        setError(error.error || 'Failed to update handle');
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update handle');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 w-full max-w-sm space-y-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Edit Handle</h2>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Username</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 font-semibold">@</span>
            <input
              type="text"
              value={handle}
              onChange={(e) => setHandle(e.target.value.toLowerCase())}
              placeholder="username"
              maxLength={50}
              className="w-full pl-7 pr-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {handle.length}/50 characters (letters, numbers, underscores only)
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border border-red-200 dark:border-red-800 flex gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-800 flex gap-2">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
            <p className="text-sm text-green-700 dark:text-green-300">Handle updated!</p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={handleSubmit}
            disabled={isLoading || !handle.trim()}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2 rounded-lg transition flex items-center justify-center gap-2"
          >
            {isLoading ? <Loader className="w-4 h-4 animate-spin" /> : null}
            {isLoading ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-2 rounded-lg transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

interface LinkPhoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  provider: 'mpesa' | 'airtel';
  currentValue?: string;
  onSuccess: () => void;
}

export function LinkPhoneModal({
  isOpen,
  onClose,
  provider,
  currentValue,
  onSuccess,
}: LinkPhoneModalProps) {
  const [phone, setPhone] = useState(currentValue || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 12) value = value.slice(0, 12);
    setPhone(value);
    setError('');
  };

  const handleSubmit = async () => {
    setError('');
    setSuccess(false);

    if (!phone) {
      setError(`${provider === 'mpesa' ? 'M-Pesa' : 'Airtel'} phone number is required`);
      return;
    }

    if (phone.length < 10) {
      setError('Phone number must be at least 10 digits');
      return;
    }

    setIsLoading(true);

    try {
      const token = getStoredAccessToken();
      if (!token) throw new Error('Not authenticated');

      const body: any = {};
      if (provider === 'mpesa') {
        body.linkedMpesa = phone;
      } else {
        body.linkedAirtel = phone;
      }

      const res = await fetch('http://localhost:3000/settings/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const error = await res.json();
        setError(error.error || 'Failed to link account');
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link account');
    } finally {
      setIsLoading(false);
    }
  };

  const providerName = provider === 'mpesa' ? 'M-Pesa' : 'Airtel Money';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 w-full max-w-sm space-y-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Link {providerName}</h2>

        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800 text-sm text-blue-900 dark:text-blue-100">
          Enter your {providerName} phone number in local format (07x, 01x, etc.)
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {providerName} Phone Number
          </label>
          <div className="relative">
            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="tel"
              value={phone}
              onChange={handlePhoneInput}
              placeholder="712345678"
              className="w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {phone.length} digits entered
          </p>
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border border-red-200 dark:border-red-800 flex gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-800 flex gap-2">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
            <p className="text-sm text-green-700 dark:text-green-300">{providerName} linked!</p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={handleSubmit}
            disabled={isLoading || !phone}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2 rounded-lg transition flex items-center justify-center gap-2"
          >
            {isLoading ? <Loader className="w-4 h-4 animate-spin" /> : null}
            {isLoading ? 'Linking...' : 'Link'}
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-2 rounded-lg transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}