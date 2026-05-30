import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { initiateWithdrawal, getBalance, getStoredAccessToken } from '../api/client';
import { ArrowUpRight, AlertCircle, CheckCircle, Loader, Phone, DollarSign, Info, Eye, EyeOff } from 'lucide-react';

export function Withdrawal() {
  const { user } = useAppContext();
  const [step, setStep] = useState<'amount' | 'phone' | 'pin' | 'confirm' | 'loading' | 'success' | 'error'>('amount');
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [successTx, setSuccessTx] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [balance, setBalance] = useState(0);
  const [loadingBalance, setLoadingBalance] = useState(true);

  const MIN_AMOUNT = 10;
  const MAX_AMOUNT = 150000;

  useEffect(() => {
    loadBalance();
  }, []);

  const loadBalance = async () => {
    try {
      const token = getStoredAccessToken();
      if (!token) return;

      const data = await getBalance(token);
      setBalance(data.amount);
    } catch (err) {
      console.error('Failed to load balance:', err);
    } finally {
      setLoadingBalance(false);
    }
  };

  const formatAmount = (value: string) => {
    const num = value.replace(/\D/g, '');
    return new Intl.NumberFormat('en-KE').format(Number(num));
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setAmount(value);
    setError('');
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 12) value = value.slice(0, 12);
    setPhone(value);
    setError('');
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 6) value = value.slice(0, 6);
    setPin(value);
    setError('');
  };

  const validateAmount = () => {
    const num = Number(amount);
    if (!amount) {
      setError('Please enter an amount');
      return false;
    }
    if (num < MIN_AMOUNT) {
      setError(`Minimum amount is KES ${MIN_AMOUNT}`);
      return false;
    }
    if (num > MAX_AMOUNT) {
      setError(`Maximum amount is KES ${MAX_AMOUNT.toLocaleString()}`);
      return false;
    }
    if (num > balance) {
      setError(`Insufficient balance. Available: KES ${balance.toLocaleString()}`);
      return false;
    }
    return true;
  };

  const validatePhone = () => {
    if (!phone) {
      setError('Please enter a phone number');
      return false;
    }
    if (phone.length < 10) {
      setError('Phone number must be at least 10 digits');
      return false;
    }
    return true;
  };

  const validatePin = () => {
    if (!pin) {
      setError('Please enter your PIN');
      return false;
    }
    if (pin.length !== 6) {
      setError('PIN must be exactly 6 digits');
      return false;
    }
    return true;
  };

  const handleAmountContinue = () => {
    if (validateAmount()) {
      setStep('phone');
    }
  };

  const handlePhoneContinue = () => {
    if (validatePhone()) {
      setStep('pin');
    }
  };

  const handlePinContinue = () => {
    if (validatePin()) {
      setStep('confirm');
    }
  };

  const handleInitiateWithdrawal = async () => {
    setError('');
    setIsLoading(true);
    setStep('loading');

    try {
      const token = getStoredAccessToken();
      if (!token) throw new Error('Not authenticated');

      // Format phone to +254xxxxxxxxx
      let formattedPhone = phone.replace(/^0/, '254');
      if (!formattedPhone.startsWith('+')) {
        formattedPhone = '+' + formattedPhone;
      }

      const result = await initiateWithdrawal(token, formattedPhone, Number(amount), pin);

      setSuccessTx(result.transaction);
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdrawal initiation failed');
      setStep('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setStep('amount');
    setAmount('');
    setPhone('');
    setPin('');
    setError('');
    setSuccessTx(null);
  };

  // Mobile layout
  if (window.innerWidth < 1024) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 pb-20">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Withdraw</h1>
              <p className="text-xs text-gray-600 dark:text-gray-400">Send money to M-Pesa</p>
            </div>
          </div>
          
          {!loadingBalance && (
            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3">
              <p className="text-xs text-amber-900 dark:text-amber-100">Available balance</p>
              <p className="text-lg font-bold text-amber-600">KES {balance.toLocaleString()}</p>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Amount Step */}
          {step === 'amount' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  How much do you want to withdraw?
                </label>

                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl text-gray-600 dark:text-gray-400">
                    KES
                  </span>
                  <input
                    type="text"
                    value={formatAmount(amount)}
                    onChange={handleAmountChange}
                    placeholder="0"
                    className="w-full pl-16 pr-4 py-4 text-3xl font-bold border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[100, 500, 1000, 5000].map((val) => (
                    <button
                      key={val}
                      onClick={() => setAmount(val.toString())}
                      className="py-2 px-3 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-600 dark:text-amber-300 rounded-lg text-sm font-semibold transition"
                    >
                      -KES {val.toLocaleString()}
                    </button>
                  ))}
                </div>

                <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
                  <p>Available: KES {balance.toLocaleString()}</p>
                  <p>Min: {MIN_AMOUNT} | Max: {MAX_AMOUNT.toLocaleString()}</p>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <button
                onClick={handleAmountContinue}
                disabled={!amount}
                className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white font-semibold py-4 rounded-xl transition"
              >
                Continue
              </button>
            </div>
          )}

          {/* Phone Step */}
          {step === 'phone' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Which M-Pesa phone number?
                </label>

                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="712345678"
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3 border border-amber-200 dark:border-amber-800 text-sm text-amber-900 dark:text-amber-100">
                  Money will be sent to this M-Pesa account
                </div>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <div className="space-y-2">
                <button
                  onClick={handlePhoneContinue}
                  disabled={!phone}
                  className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white font-semibold py-4 rounded-xl transition"
                >
                  Continue
                </button>
                <button
                  onClick={() => setStep('amount')}
                  className="w-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* PIN Step */}
          {step === 'pin' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Enter your 6-digit PIN
                </label>

                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={pin}
                    onChange={handlePinChange}
                    placeholder="••••••"
                    maxLength={6}
                    className="w-full px-4 py-4 text-2xl font-bold text-center border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-amber-500 tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 dark:text-gray-400"
                  >
                    {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800 text-sm text-blue-900 dark:text-blue-100">
                  Your PIN is required to confirm the withdrawal
                </div>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <div className="space-y-2">
                <button
                  onClick={handlePinContinue}
                  disabled={pin.length !== 6}
                  className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white font-semibold py-4 rounded-xl transition"
                >
                  Continue
                </button>
                <button
                  onClick={() => setStep('phone')}
                  className="w-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* Confirm Step */}
          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-6">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Confirm withdrawal</h2>

                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-gray-600 dark:text-gray-400">Amount</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      KES {Number(amount).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-gray-600 dark:text-gray-400">M-Pesa number</p>
                    <p className="text-gray-900 dark:text-white font-semibold">+254{phone.slice(-9)}</p>
                  </div>

                  <div className="flex justify-between items-center">
                    <p className="text-gray-600 dark:text-gray-400">Method</p>
                    <p className="text-gray-900 dark:text-white font-semibold">M-Pesa B2C</p>
                  </div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 text-sm text-blue-900 dark:text-blue-100">
                  <p className="font-semibold mb-1">Withdrawal process:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Money will be deducted from your Beam wallet</li>
                    <li>Money sent to your M-Pesa account</li>
                    <li>You'll receive notification on your phone</li>
                  </ol>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <div className="space-y-2">
                <button
                  onClick={handleInitiateWithdrawal}
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-4 rounded-xl transition"
                >
                  Withdraw KES {Number(amount).toLocaleString()}
                </button>
                <button
                  onClick={() => setStep('pin')}
                  className="w-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* Loading Step */}
          {step === 'loading' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center gap-6">
                <Loader className="w-12 h-12 text-amber-600 animate-spin" />
                <div className="text-center">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Processing withdrawal</h2>
                  <p className="text-gray-600 dark:text-gray-400 mt-2">Sending to M-Pesa...</p>
                </div>
              </div>
            </div>
          )}

          {/* Success Step */}
          {step === 'success' && successTx && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-6">
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center animate-bounce">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                </div>

                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Withdrawal sent!</h2>
                  <p className="text-gray-600 dark:text-gray-400">
                    Money is on its way to your M-Pesa
                  </p>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800 space-y-2">
                  <p className="text-sm font-semibold text-green-900 dark:text-green-100">Amount withdrawn</p>
                  <p className="text-2xl font-bold text-green-600">KES {successTx.amount.toLocaleString()}</p>
                </div>

                <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
                  <p>• Money deducted from your Beam wallet</p>
                  <p>• Sent to +254{phone.slice(-9)}</p>
                  <p>• Should arrive within a few seconds</p>
                </div>
              </div>

              <button
                onClick={handleReset}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-4 rounded-xl transition"
              >
                Done
              </button>
            </div>
          )}

          {/* Error Step */}
          {step === 'error' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-6">
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                    <AlertCircle className="w-8 h-8 text-red-600" />
                  </div>
                </div>

                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Withdrawal failed</h2>
                  <p className="text-gray-600 dark:text-gray-400">{error}</p>
                </div>

                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 text-sm text-red-900 dark:text-red-100">
                  Your balance has been restored. Please try again with a valid amount and phone number.
                </div>
              </div>

              <div className="space-y-2">
                <button
                  onClick={handleReset}
                  className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-4 rounded-xl transition"
                >
                  Try Again
                </button>
                <button
                  onClick={() => window.history.back()}
                  className="w-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
                >
                  Back
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Desktop layout
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <ArrowUpRight className="w-7 h-7 text-amber-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Withdraw funds</h1>
              <p className="text-gray-600 dark:text-gray-400">Send money to your M-Pesa account</p>
            </div>
          </div>

          {!loadingBalance && (
            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 border border-amber-200 dark:border-amber-800 mb-6">
              <p className="text-sm text-amber-900 dark:text-amber-100">Available balance</p>
              <p className="text-2xl font-bold text-amber-600">KES {balance.toLocaleString()}</p>
            </div>
          )}
        </div>

        {/* Steps indicator */}
        <div className="flex gap-2 mb-8">
          {['amount', 'phone', 'pin', 'confirm'].map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full ${
                ['amount', 'phone', 'pin', 'confirm'].indexOf(step) >= i
                  ? 'bg-amber-600'
                  : 'bg-gray-300 dark:bg-gray-600'
              }`}
            />
          ))}
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg">
          {/* Amount Step */}
          {step === 'amount' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                  How much do you want to withdraw?
                </label>

                <div className="relative mb-6">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-3xl text-gray-600 dark:text-gray-400">
                    KES
                  </span>
                  <input
                    type="text"
                    value={formatAmount(amount)}
                    onChange={handleAmountChange}
                    placeholder="0"
                    className="w-full pl-20 pr-4 py-4 text-4xl font-bold border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-4 gap-3 mb-6">
                  {[100, 500, 1000, 5000].map((val) => (
                    <button
                      key={val}
                      onClick={() => setAmount(val.toString())}
                      className="py-3 px-4 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-600 dark:text-amber-300 rounded-lg font-semibold transition"
                    >
                      -{val.toLocaleString()}
                    </button>
                  ))}
                </div>

                <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-6">
                  <span>Available: KES {balance.toLocaleString()}</span>
                  <span>Min: {MIN_AMOUNT} | Max: {MAX_AMOUNT.toLocaleString()}</span>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <button
                onClick={handleAmountContinue}
                disabled={!amount}
                className="w-full bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white font-semibold py-3 rounded-xl transition"
              >
                Continue
              </button>
            </div>
          )}

          {/* Phone Step */}
          {step === 'phone' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                  Which M-Pesa number will receive the funds?
                </label>

                <div className="relative mb-6">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="712345678"
                    className="w-full pl-12 pr-4 py-4 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
                  <p className="text-sm text-amber-900 dark:text-amber-100">
                    Money will be sent to this M-Pesa account number
                  </p>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handlePhoneContinue}
                  disabled={!phone}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white font-semibold py-3 rounded-xl transition"
                >
                  Continue
                </button>
                <button
                  onClick={() => setStep('amount')}
                  className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* PIN Step */}
          {step === 'pin' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">
                  Enter your 6-digit PIN
                </label>

                <div className="relative mb-6">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={pin}
                    onChange={handlePinChange}
                    placeholder="••••••"
                    maxLength={6}
                    className="w-full px-4 py-4 text-2xl font-bold text-center border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-amber-500 tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 dark:text-gray-400"
                  >
                    {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 mb-6">
                  <p className="text-sm text-blue-900 dark:text-blue-100">
                    Your PIN is required to confirm this withdrawal
                  </p>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handlePinContinue}
                  disabled={pin.length !== 6}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white font-semibold py-3 rounded-xl transition"
                >
                  Continue
                </button>
                <button
                  onClick={() => setStep('phone')}
                  className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* Confirm Step */}
          {step === 'confirm' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Confirm your withdrawal</h2>

              <div className="space-y-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg p-6">
                <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-600">
                  <p className="text-gray-600 dark:text-gray-400">Amount to withdraw</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    KES {Number(amount).toLocaleString()}
                  </p>
                </div>

                <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-600">
                  <p className="text-gray-600 dark:text-gray-400">M-Pesa number</p>
                  <p className="text-gray-900 dark:text-white font-semibold">+254{phone.slice(-9)}</p>
                </div>

                <div className="flex justify-between items-center">
                  <p className="text-gray-600 dark:text-gray-400">Payment method</p>
                  <p className="text-gray-900 dark:text-white font-semibold">M-Pesa B2C</p>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 text-sm text-blue-900 dark:text-blue-100">
                <p className="font-semibold mb-2">Withdrawal process:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Money will be deducted from your Beam wallet</li>
                  <li>Transferred to your M-Pesa account</li>
                  <li>You'll receive a confirmation on your phone</li>
                </ol>
              </div>

              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleInitiateWithdrawal}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3 rounded-xl transition"
                >
                  Withdraw KES {Number(amount).toLocaleString()}
                </button>
                <button
                  onClick={() => setStep('pin')}
                  className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {/* Loading */}
          {step === 'loading' && (
            <div className="flex flex-col items-center justify-center gap-6 py-12">
              <Loader className="w-12 h-12 text-amber-600 animate-spin" />
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Processing withdrawal</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">Sending money to M-Pesa...</p>
              </div>
            </div>
          )}

          {/* Success */}
          {step === 'success' && successTx && (
            <div className="text-center space-y-6 py-8">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center animate-bounce">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
              </div>

              <div>
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Withdrawal sent!</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Money is on its way to your M-Pesa account
                </p>
              </div>

              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-6 border border-green-200 dark:border-green-800">
                <p className="text-sm font-semibold text-green-900 dark:text-green-100 mb-2">Amount withdrawn</p>
                <p className="text-4xl font-bold text-green-600">KES {successTx.amount.toLocaleString()}</p>
              </div>

              <div className="text-left bg-gray-50 dark:bg-slate-700/50 rounded-lg p-4 text-sm text-gray-600 dark:text-gray-400 space-y-2">
                <p>✓ Money deducted from your Beam wallet</p>
                <p>✓ Sent to +254{phone.slice(-9)}</p>
                <p>✓ Should arrive within seconds</p>
              </div>

              <button
                onClick={handleReset}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3 rounded-xl transition"
              >
                Done
              </button>
            </div>
          )}

          {/* Error */}
          {step === 'error' && (
            <div className="text-center space-y-6 py-8">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                  <AlertCircle className="w-8 h-8 text-red-600" />
                </div>
              </div>

              <div>
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Withdrawal failed</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">{error}</p>
              </div>

              <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
                <p className="text-sm text-red-900 dark:text-red-100">
                  Your balance has been restored. Please try again with a different amount or phone number.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleReset}
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold py-3 rounded-xl transition"
                >
                  Try Again
                </button>
                <button
                  onClick={() => window.history.back()}
                  className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}