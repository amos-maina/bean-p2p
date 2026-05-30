import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { initiateDeposit, getStoredAccessToken } from '../api/client';
import { ArrowDownLeft, AlertCircle, CheckCircle, Loader, Phone, DollarSign, Info } from 'lucide-react';

export function Deposit() {
  const { user } = useAppContext();
  const [step, setStep] = useState<'amount' | 'phone' | 'confirm' | 'loading' | 'success' | 'error'>('amount');
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [successTx, setSuccessTx] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const MIN_AMOUNT = 10;
  const MAX_AMOUNT = 150000;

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

  const handleAmountContinue = () => {
    if (validateAmount()) {
      setStep('phone');
    }
  };

  const handlePhoneContinue = () => {
    if (validatePhone()) {
      setStep('confirm');
    }
  };

  const handleInitiateDeposit = async () => {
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

      const result = await initiateDeposit(token, formattedPhone, Number(amount));

      setSuccessTx(result.transaction);
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deposit initiation failed');
      setStep('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setStep('amount');
    setAmount('');
    setPhone('');
    setError('');
    setSuccessTx(null);
  };

  // Mobile layout
  if (window.innerWidth < 1024) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 pb-20">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Deposit</h1>
              <p className="text-xs text-gray-600 dark:text-gray-400">Add funds to your wallet</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Amount Step */}
          {step === 'amount' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  How much do you want to deposit?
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
                    className="w-full pl-16 pr-4 py-4 text-3xl font-bold border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[100, 500, 1000, 5000].map((val) => (
                    <button
                      key={val}
                      onClick={() => setAmount(val.toString())}
                      className="py-2 px-3 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-300 rounded-lg text-sm font-semibold transition"
                    >
                      +KES {val.toLocaleString()}
                    </button>
                  ))}
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-800 flex gap-2">
                  <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-900 dark:text-blue-100">
                    <p className="font-semibold">Deposit limits</p>
                    <p>Min: KES {MIN_AMOUNT} | Max: KES {MAX_AMOUNT.toLocaleString()}</p>
                  </div>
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
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-4 rounded-xl transition"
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
                  Which phone number?
                </label>

                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="712345678"
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3 border border-amber-200 dark:border-amber-800">
                  <p className="text-sm text-amber-900 dark:text-amber-100">
                    Enter the M-Pesa phone number where you'll receive the STK prompt
                  </p>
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
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-4 rounded-xl transition"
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

          {/* Confirm Step */}
          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 space-y-6">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Confirm deposit</h2>

                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-gray-600 dark:text-gray-400">Amount</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      KES {Number(amount).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-700">
                    <p className="text-gray-600 dark:text-gray-400">Phone</p>
                    <p className="text-gray-900 dark:text-white font-semibold">+254{phone.slice(-9)}</p>
                  </div>

                  <div className="flex justify-between items-center">
                    <p className="text-gray-600 dark:text-gray-400">Method</p>
                    <p className="text-gray-900 dark:text-white font-semibold">M-Pesa STK</p>
                  </div>
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 text-sm text-blue-900 dark:text-blue-100">
                  <p className="font-semibold mb-1">What happens next:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>You'll see an M-Pesa prompt on your phone</li>
                    <li>Enter your M-Pesa PIN to confirm</li>
                    <li>Money will be added to your Beam wallet</li>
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
                  onClick={handleInitiateDeposit}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-xl transition"
                >
                  Deposit KES {Number(amount).toLocaleString()}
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

          {/* Loading Step */}
          {step === 'loading' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center gap-6">
                <div className="relative w-16 h-16">
                  <Loader className="w-16 h-16 text-blue-600 animate-spin" />
                </div>
                <div className="text-center">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Processing deposit</h2>
                  <p className="text-gray-600 dark:text-gray-400 mt-2">Initiating M-Pesa payment...</p>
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
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Deposit initiated!</h2>
                  <p className="text-gray-600 dark:text-gray-400">
                    Check your phone for the M-Pesa prompt
                  </p>
                </div>

                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800 space-y-2">
                  <p className="text-sm font-semibold text-green-900 dark:text-green-100">Amount</p>
                  <p className="text-2xl font-bold text-green-600">KES {successTx.amount.toLocaleString()}</p>
                </div>

                <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
                  <p>• You should see an M-Pesa prompt on your phone shortly</p>
                  <p>• Enter your M-Pesa PIN to complete the payment</p>
                  <p>• Your balance will update once M-Pesa confirms</p>
                </div>
              </div>

              <button
                onClick={handleReset}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-xl transition"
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
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Deposit failed</h2>
                  <p className="text-gray-600 dark:text-gray-400">{error}</p>
                </div>

                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
                  <p className="text-sm text-red-900 dark:text-red-100">
                    Please check your M-Pesa account and try again
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  onClick={handleReset}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-xl transition"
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
          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <ArrowDownLeft className="w-7 h-7 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Deposit funds</h1>
              <p className="text-gray-600 dark:text-gray-400">Add money to your Beam wallet</p>
            </div>
          </div>
        </div>

        {/* Steps indicator */}
        <div className="flex gap-2 mb-8">
          {['amount', 'phone', 'confirm'].map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full ${
                ['amount', 'phone', 'confirm'].indexOf(step) >= i
                  ? 'bg-blue-600'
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
                  How much do you want to deposit?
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
                    className="w-full pl-20 pr-4 py-4 text-4xl font-bold border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-4 gap-3">
                  {[100, 500, 1000, 5000].map((val) => (
                    <button
                      key={val}
                      onClick={() => setAmount(val.toString())}
                      className="py-3 px-4 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-300 rounded-lg font-semibold transition"
                    >
                      +{val.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 flex gap-3">
                <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-900 dark:text-blue-100">
                  <p className="font-semibold">Deposit limits</p>
                  <p>Minimum: KES {MIN_AMOUNT} | Maximum: KES {MAX_AMOUNT.toLocaleString()}</p>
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
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition"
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
                  Which phone number will receive the M-Pesa prompt?
                </label>

                <div className="relative mb-6">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="712345678"
                    className="w-full pl-12 pr-4 py-4 border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
                  <p className="text-sm text-amber-900 dark:text-amber-100">
                    This is the M-Pesa number where you'll receive the payment prompt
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
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition"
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

          {/* Confirm Step */}
          {step === 'confirm' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Confirm your deposit</h2>

              <div className="space-y-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg p-6">
                <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-600">
                  <p className="text-gray-600 dark:text-gray-400">Amount</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">
                    KES {Number(amount).toLocaleString()}
                  </p>
                </div>

                <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-600">
                  <p className="text-gray-600 dark:text-gray-400">Phone number</p>
                  <p className="text-gray-900 dark:text-white font-semibold">+254{phone.slice(-9)}</p>
                </div>

                <div className="flex justify-between items-center">
                  <p className="text-gray-600 dark:text-gray-400">Payment method</p>
                  <p className="text-gray-900 dark:text-white font-semibold">M-Pesa STK</p>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 text-sm text-blue-900 dark:text-blue-100">
                <p className="font-semibold mb-2">What happens next:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>An M-Pesa prompt will appear on your phone</li>
                  <li>Enter your 4-digit M-Pesa PIN to confirm</li>
                  <li>Funds will be added to your Beam wallet immediately</li>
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
                  onClick={handleInitiateDeposit}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition"
                >
                  Deposit KES {Number(amount).toLocaleString()}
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

          {/* Loading */}
          {step === 'loading' && (
            <div className="flex flex-col items-center justify-center gap-6 py-12">
              <Loader className="w-12 h-12 text-blue-600 animate-spin" />
              <div className="text-center">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Processing deposit</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">Initiating M-Pesa payment...</p>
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
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Deposit initiated!</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                  Check your phone for the M-Pesa prompt
                </p>
              </div>

              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-6 border border-green-200 dark:border-green-800">
                <p className="text-sm font-semibold text-green-900 dark:text-green-100 mb-2">Deposit amount</p>
                <p className="text-4xl font-bold text-green-600">KES {successTx.amount.toLocaleString()}</p>
              </div>

              <div className="text-left bg-gray-50 dark:bg-slate-700/50 rounded-lg p-4 text-sm text-gray-600 dark:text-gray-400 space-y-2">
                <p>✓ M-Pesa prompt will arrive shortly on your phone</p>
                <p>✓ Enter your M-Pesa PIN to complete payment</p>
                <p>✓ Balance updates once M-Pesa confirms (usually instant)</p>
              </div>

              <button
                onClick={handleReset}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition"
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
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Deposit failed</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-2">{error}</p>
              </div>

              <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
                <p className="text-sm text-red-900 dark:text-red-100">
                  Please check your M-Pesa account and try again with a different amount or phone number
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleReset}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition"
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