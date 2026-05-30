import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { Lock, AlertCircle, Eye, EyeOff, Loader } from 'lucide-react';

const API_BASE = 'http://localhost:3000';

interface LoginResponse {
  accessToken: string;
  user: {
    id: number;
    handle: string;
    phone: string;
    kycStatus: string;
  };
}

export function Login() {
  const navigate = useNavigate();
  const { login: contextLogin } = useAppContext();

  // Form state
  const [credential, setCredential] = useState(''); // Can be handle or phone
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCredentialChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;

    // If it looks like a phone number (digits only), format it
    if (/^\d+$/.test(value)) {
      // Limit phone to reasonable length
      if (value.length > 12) value = value.slice(0, 12);
    }

    setCredential(value);
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setPin(value);
  };

  const getCredentialHint = () => {
    if (!credential) {
      return 'Username or phone (07xx, 01xx, or 254xxx)';
    }

    // Check if it looks like a phone
    const isPhone = /^\d+$/.test(credential);
    if (isPhone) {
      if (credential.startsWith('07') || credential.startsWith('01')) {
        return `Local format: ${credential}`;
      } else if (credential.startsWith('254')) {
        return `International: +${credential}`;
      }
      return 'Phone or username';
    } else {
      return `Username: @${credential}`;
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!credential.trim()) {
      setError('Please enter username or phone number');
      return;
    }

    if (pin.length !== 6) {
      setError('PIN must be exactly 6 digits');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone: credential.trim(), // Backend handles both handle and phone
          pin,
          deviceInfo: {
            userAgent: navigator.userAgent,
          },
        }),
      });

      const data = (await response.json()) as LoginResponse;

      if (!response.ok) {
        setError(data.error || 'Login failed');
        setPin('');
        return;
      }

      if (!data.accessToken) {
        setError('No access token received');
        return;
      }

      // Store token
      localStorage.setItem('accessToken', data.accessToken);

      // Update app context
      await contextLogin(credential.trim(), pin);

      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
      setPin('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="w-14 h-14 rounded-3xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center shadow-lg">
            <Lock className="w-7 h-7 text-white" />
          </div>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-lg p-8 space-y-6">
          <div className="text-center space-y-1">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Beam Wallet</h1>
            <p className="text-slate-600 dark:text-slate-400">Secure P2P Money Transfer</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 flex gap-2">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Credential Input (Handle or Phone) */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-900 dark:text-white">
                Username or Phone
              </label>
              <input
                type="text"
                value={credential}
                onChange={handleCredentialChange}
                placeholder="john_doe or 0712345678"
                disabled={isLoading}
                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 disabled:opacity-50"
                autoComplete="username"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">{getCredentialHint()}</p>
            </div>

            {/* PIN Input */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-900 dark:text-white">
                6-Digit PIN
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={handlePinChange}
                  placeholder="••••••"
                  maxLength={6}
                  disabled={isLoading}
                  className="w-full px-4 py-3 text-center text-2xl font-bold tracking-widest border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 disabled:opacity-50"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  disabled={isLoading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-50"
                >
                  {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Numeric only, exactly 6 digits</p>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading || !credential.trim() || pin.length !== 6}
              className="w-full py-3 rounded-xl font-semibold transition flex items-center justify-center gap-2 mt-6"
              style={{
                backgroundColor:
                  isLoading || !credential.trim() || pin.length !== 6
                    ? '#cbd5e1'
                    : '#2563eb',
                color: '#ffffff',
                cursor:
                  isLoading || !credential.trim() || pin.length !== 6
                    ? 'not-allowed'
                    : 'pointer',
              }}
            >
              {isLoading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Logging in...
                </>
              ) : (
                'Login'
              )}
            </button>
          </form>

          {/* Signup Link */}
          <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
              Don't have an account?{' '}
              <a
                href="/signup"
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold"
              >
                Sign Up
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}