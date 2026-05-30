import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Loader, Check, Eye, EyeOff, Lock } from 'lucide-react';
import { normalizePhoneToDigits, formatPhoneLocal } from '../utils/phone';

const API_BASE = 'http://localhost:3000';

interface SignupData {
  handle: string;
  phone: string;
  pin: string;
  confirmPin: string;
}

interface HandleCheckResponse {
  available: boolean;
  handle: string;
  error?: string;
}

export function Signup() {
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState<SignupData>({
    handle: '',
    phone: '',
    pin: '',
    confirmPin: '',
  });

  // UI state
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Handle validation state
  const [handleAvailable, setHandleAvailable] = useState<boolean | null>(null);
  const [handleChecking, setHandleChecking] = useState(false);
  const [handleError, setHandleError] = useState('');

  // Touched state for validation display
  const [touched, setTouched] = useState({
    handle: false,
    phone: false,
    pin: false,
    confirmPin: false,
  });

  // Check handle availability with debounce
  const checkHandleAvailability = useCallback(async (handle: string) => {
    if (!handle || handle.length < 3) {
      setHandleAvailable(null);
      setHandleError('');
      return;
    }

    // Validate format
    if (!/^[a-z0-9_]+$/.test(handle.toLowerCase())) {
      setHandleAvailable(false);
      setHandleError('Only lowercase letters, numbers, and underscores');
      return;
    }

    try {
      setHandleChecking(true);
      setHandleError('');

      const response = await fetch(`${API_BASE}/auth/check-handle/${encodeURIComponent(handle)}`, {
        method: 'GET',
      });

      const data = (await response.json()) as HandleCheckResponse;

      if (data.available) {
        setHandleAvailable(true);
        setHandleError('');
      } else {
        setHandleAvailable(false);
        setHandleError(data.error || 'Handle already taken');
      }
    } catch (err) {
      setHandleError('Failed to check availability');
    } finally {
      setHandleChecking(false);
    }
  }, []);

  // Debounced handle check
  useEffect(() => {
    const timer = setTimeout(() => {
      if (formData.handle && touched.handle) {
        checkHandleAvailability(formData.handle);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [formData.handle, touched.handle, checkHandleAvailability]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');

    // Accept Kenya (07xx, 01xx) or format starting with 254 or 07/01
    if (value.length > 0) {
      if (value.startsWith('254')) {
        if (value.length > 12) value = value.slice(0, 12);
      } else if (value.startsWith('07') || value.startsWith('01')) {
        if (value.length > 10) value = value.slice(0, 10);
      } else {
        // If just digits, limit to 10 (for local format)
        if (value.length > 10) value = value.slice(0, 10);
      }
    }

    setFormData((prev) => ({ ...prev, phone: value }));
  };

  const handlePinChange = (field: 'pin' | 'confirmPin', value: string) => {
    let cleaned = value.replace(/\D/g, '').slice(0, 6);
    setFormData((prev) => ({ ...prev, [field]: cleaned }));
  };

  const getPhoneHint = () => {
    if (!formData.phone) return 'Format: 07xx or 01xx (local) or 254xxxxxxxxx';

    const digits = formData.phone;
    if (digits.startsWith('07') || digits.startsWith('01')) {
      return `Local format: ${digits} (will be saved as 254${digits.slice(1)})`;
    } else if (digits.startsWith('254')) {
      return `International format: +${digits}`;
    }
    return 'Format: 07xx or 01xx (local)';
  };

  const validateForm = (): string => {
    if (!formData.handle || formData.handle.length < 3) {
      return 'Handle must be at least 3 characters';
    }

    if (!/^[a-z0-9_]+$/.test(formData.handle.toLowerCase())) {
      return 'Handle can only contain lowercase letters, numbers, and underscores';
    }

    if (!handleAvailable) {
      return 'Handle is not available';
    }

    if (!formData.phone) {
      return 'Phone number is required';
    }

    const phoneDigits = formData.phone;
    if (phoneDigits.length < 10) {
      return 'Phone number is incomplete';
    }

    if (!formData.pin || formData.pin.length !== 6) {
      return 'PIN must be exactly 6 digits';
    }

    if (formData.pin !== formData.confirmPin) {
      return 'PINs do not match';
    }

    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          handle: formData.handle.toLowerCase(),
          phone: formData.phone, // Send local format - backend will normalize
          pin: formData.pin,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Signup failed');
        return;
      }

      // Store token
      localStorage.setItem('accessToken', data.accessToken);

      setSuccess(true);
      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Success screen
  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-emerald-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center animate-pulse">
              <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Account Created!</h2>
          <p className="text-slate-600 dark:text-slate-400">Redirecting...</p>
        </div>
      </div>
    );
  }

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
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Create Account</h1>
            <p className="text-slate-600 dark:text-slate-400">Join Beam Wallet</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 flex gap-2">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Handle Input */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-900 dark:text-white">
                Username
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.handle}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      handle: e.target.value.toLowerCase(),
                    }));
                    setTouched((prev) => ({ ...prev, handle: true }));
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, handle: true }))}
                  placeholder="john_doe"
                  disabled={isLoading}
                  className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                />

                {/* Handle availability indicator */}
                {touched.handle && formData.handle && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {handleChecking ? (
                      <Loader className="w-5 h-5 text-blue-500 animate-spin" />
                    ) : handleAvailable ? (
                      <Check className="w-5 h-5 text-green-500" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                  </div>
                )}
              </div>

              {/* Handle hints */}
              {touched.handle && (
                <div className={`text-xs ${handleError ? 'text-red-600 dark:text-red-400' : handleAvailable ? 'text-green-600 dark:text-green-400' : 'text-slate-500 dark:text-slate-400'}`}>
                  {handleError
                    ? handleError
                    : handleAvailable
                      ? '✓ Username available'
                      : 'Lowercase letters, numbers, underscores only'}
                </div>
              )}
            </div>

            {/* Phone Input */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-900 dark:text-white">
                Phone Number
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={handlePhoneChange}
                onBlur={() => setTouched((prev) => ({ ...prev, phone: true }))}
                placeholder="0712345678"
                disabled={isLoading}
                className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">{getPhoneHint()}</p>
            </div>

            {/* PIN Input */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-900 dark:text-white">
                6-Digit PIN
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={formData.pin}
                  onChange={(e) => {
                    handlePinChange('pin', e.target.value);
                    setTouched((prev) => ({ ...prev, pin: true }));
                  }}
                  placeholder="••••••"
                  maxLength={6}
                  disabled={isLoading}
                  className="w-full px-4 py-3 text-center text-2xl font-bold tracking-widest border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  disabled={isLoading}
                >
                  {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Numeric only, exactly 6 digits</p>
            </div>

            {/* Confirm PIN Input */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-900 dark:text-white">
                Confirm PIN
              </label>
              <div className="relative">
                <input
                  type={showConfirmPin ? 'text' : 'password'}
                  value={formData.confirmPin}
                  onChange={(e) => {
                    handlePinChange('confirmPin', e.target.value);
                    setTouched((prev) => ({ ...prev, confirmPin: true }));
                  }}
                  placeholder="••••••"
                  maxLength={6}
                  disabled={isLoading}
                  className="w-full px-4 py-3 text-center text-2xl font-bold tracking-widest border-2 border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPin(!showConfirmPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  disabled={isLoading}
                >
                  {showConfirmPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* PIN Match Indicator */}
            {touched.confirmPin && formData.pin && formData.confirmPin && (
              <div
                className={`rounded-lg p-3 text-sm font-medium flex items-center gap-2 ${
                  formData.pin === formData.confirmPin
                    ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                    : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                }`}
              >
                {formData.pin === formData.confirmPin ? (
                  <>
                    <Check className="w-4 h-4" />
                    PINs match
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4" />
                    PINs do not match
                  </>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={
                isLoading ||
                !formData.handle ||
                !formData.phone ||
                formData.pin.length !== 6 ||
                formData.confirmPin.length !== 6 ||
                !handleAvailable
              }
              className="w-full py-3 rounded-xl font-semibold transition flex items-center justify-center gap-2 mt-6"
              style={{
                backgroundColor:
                  isLoading ||
                  !formData.handle ||
                  !formData.phone ||
                  formData.pin.length !== 6 ||
                  formData.confirmPin.length !== 6 ||
                  !handleAvailable
                    ? '#cbd5e1'
                    : '#2563eb',
                color: '#ffffff',
                cursor:
                  isLoading ||
                  !formData.handle ||
                  !formData.phone ||
                  formData.pin.length !== 6 ||
                  formData.confirmPin.length !== 6 ||
                  !handleAvailable
                    ? 'not-allowed'
                    : 'pointer',
              }}
            >
              {isLoading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          {/* Login Link */}
          <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
              Already have an account?{' '}
              <a
                href="/login"
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-semibold"
              >
                Login
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}