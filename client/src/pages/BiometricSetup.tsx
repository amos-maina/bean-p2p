import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerBiometricCredential } from '../api/client';
import { registerBiometric, getBiometricType } from '../utils/webauthn';
import { Fingerprint, AlertCircle, CheckCircle, Loader } from 'lucide-react';

interface BiometricSetupProps {
  deviceId: number;
  accessToken: string;
  onSuccess: () => void;
}

export function BiometricSetup({ deviceId, accessToken, onSuccess }: BiometricSetupProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState<'intro' | 'registering' | 'success' | 'error'>('intro');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const biometricType = getBiometricType();
  const biometricLabel = biometricType === 'fingerprint' ? 'Fingerprint' : 'Face ID';
  const biometricPrompt = biometricType === 'fingerprint'
    ? 'Please place your finger on the sensor'
    : 'Please look at the camera';
  const biometricSetupInfo = biometricType === 'fingerprint'
    ? 'You will be asked to scan your finger on this device'
    : 'You will be asked to show your face on this device';

  const handleRegister = async () => {
    setIsLoading(true);
    setError('');

    try {
      setStep('registering');

      const biometricData = await registerBiometric(1, 'alice', 'Alice');

      await registerBiometricCredential(
        accessToken,
        deviceId,
        biometricData.credentialId,
        biometricData.publicKey
      );

      setStep('success');

      setTimeout(() => {
        onSuccess();
        navigate('/');
      }, 2000);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Biometric registration failed';
      setError(errorMsg);
      setStep('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    onSuccess();
    navigate('/');
  };

  // Intro
  if (step === 'intro') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl shadow-lg p-8 space-y-6">
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Fingerprint className="w-10 h-10 text-blue-600" />
            </div>
          </div>

          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Add {biometricLabel}</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Faster login without entering PIN every time
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-700 dark:text-gray-300">Login in 3 seconds</p>
            </div>
            <div className="flex gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-700 dark:text-gray-300">Only on this device</p>
            </div>
            <div className="flex gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-700 dark:text-gray-300">Your fingerprint stays private</p>
            </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-900 dark:text-blue-100">{biometricSetupInfo}</p>
          </div>

          <div className="space-y-3">
            <button
              onClick={handleRegister}
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition"
            >
              Set Up {biometricLabel}
            </button>
            <button
              onClick={handleSkip}
              disabled={isLoading}
              className="w-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition disabled:opacity-50"
            >
              Skip for Now
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Registering
  if (step === 'registering') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl shadow-lg p-8 space-y-6">
          <div className="flex justify-center">
            <Loader className="w-24 h-24 text-blue-600 animate-spin" />
          </div>
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Setting up {biometricLabel}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">{biometricPrompt}</p>
          </div>
          <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-800">
            <p className="text-sm text-yellow-900 dark:text-yellow-100">
              Do not move your device. This may take a few seconds.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Success
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl shadow-lg p-8 space-y-6">
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center animate-bounce">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
          </div>
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{biometricLabel} Added!</h1>
            <p className="text-gray-600 dark:text-gray-400">
              You can now login with {biometricLabel} on this device
            </p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800 space-y-2">
            <div className="flex gap-2">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-900 dark:text-green-100">Ready for next time</p>
            </div>
            <div className="flex gap-2">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-900 dark:text-green-100">Redirecting...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error
  if (step === 'error') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl shadow-lg p-8 space-y-6">
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <AlertCircle className="w-10 h-10 text-red-600" />
            </div>
          </div>
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Setup Failed</h1>
            <p className="text-gray-600 dark:text-gray-400">{error}</p>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 space-y-2">
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">Try:</p>
            <ul className="text-sm text-blue-900 dark:text-blue-100 space-y-1 list-disc list-inside">
              <li>Ensure biometric is enabled on device</li>
              <li>Try again in a few moments</li>
              <li>You can set it up later from Settings</li>
            </ul>
          </div>
          <div className="space-y-3">
            <button
              onClick={handleRegister}
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition"
            >
              {isLoading ? 'Trying...' : 'Try Again'}
            </button>
            <button
              onClick={handleSkip}
              className="w-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
            >
              Continue without Biometric
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}