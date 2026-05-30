import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { biometricLogin, setStoredAccessToken } from '../api/client';
import { authenticateWithBiometric, getBiometricType } from '../utils/webauthn';
import { Fingerprint, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react';

interface BiometricLoginProps {
  deviceId: number;
  credentialIds: string[];
  onCancel: () => void;
}

export function BiometricLogin({ deviceId, credentialIds, onCancel }: BiometricLoginProps) {
  const navigate = useNavigate();
  const { login: contextLogin } = useAppContext();

  const [step, setStep] = useState<'ready' | 'authenticating' | 'success' | 'error'>('ready');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const biometricType = getBiometricType();
  const biometricLabel = biometricType === 'fingerprint' ? 'Fingerprint' : 'Face ID';

  const handleAuthenticate = async () => {
    setIsLoading(true);
    setError('');

    try {
      setStep('authenticating');

      // Get biometric assertion from browser
      const assertion = await authenticateWithBiometric(credentialIds);

      // Verify on backend
      const result = await biometricLogin(
        deviceId,
        assertion.credentialId,
        assertion.clientDataJSON,
        assertion.authenticatorData,
        assertion.signature
      );

      if (!result.accessToken) {
        throw new Error('No access token received');
      }

      // Store token
      setStoredAccessToken(result.accessToken);

      setStep('success');

      // Navigate after 2 seconds
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Biometric authentication failed';
      setError(errorMsg);
      setStep('error');
    } finally {
      setIsLoading(false);
    }
  };

  // Ready
  if (step === 'ready') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl shadow-lg p-8 space-y-6">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="w-24 h-24 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Fingerprint className="w-12 h-12 text-blue-600" />
            </div>
          </div>

          {/* Title */}
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Unlock with {biometricLabel}</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Fast and secure biometric login
            </p>
          </div>

          {/* Button */}
          <button
            onClick={handleAuthenticate}
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-4 rounded-xl transition text-lg"
          >
            {isLoading ? 'Authenticating...' : `Use ${biometricLabel}`}
          </button>

          {/* Or separator */}
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-300 dark:bg-gray-600" />
            <p className="text-sm text-gray-500">or</p>
            <div className="h-px flex-1 bg-gray-300 dark:bg-gray-600" />
          </div>

          {/* Back to PIN */}
          <button
            onClick={onCancel}
            className="w-full flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to PIN Login
          </button>

          {/* Info */}
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            You can manage {biometricLabel} in Settings
          </p>
        </div>
      </div>
    );
  }

  // Authenticating
  if (step === 'authenticating') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white dark:bg-slate-800 rounded-3xl shadow-lg p-8 space-y-6">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="relative w-24 h-24 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Fingerprint className="w-12 h-12 text-blue-600 animate-pulse" />
            </div>
          </div>

          {/* Message */}
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Authenticating...</h1>
            <p className="text-gray-600 dark:text-gray-400">
              {biometricType === 'fingerprint'
                ? 'Please place your finger on the sensor'
                : 'Please look at the camera'}
            </p>
          </div>

          {/* Info */}
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-900 dark:text-blue-100">
              Hold your device steady and keep your {biometricType === 'fingerprint' ? 'finger' : 'face'} still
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
          {/* Icon */}
          <div className="flex justify-center">
            <div className="w-24 h-24 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center animate-bounce">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
          </div>

          {/* Message */}
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Authenticated!</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Logging you in...
            </p>
          </div>

          {/* Info */}
          <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
            <p className="text-sm text-green-900 dark:text-green-100">
              Your {biometricType} was recognized
            </p>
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
          {/* Icon */}
          <div className="flex justify-center">
            <div className="w-24 h-24 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <AlertCircle className="w-12 h-12 text-red-600" />
            </div>
          </div>

          {/* Error */}
          <div className="text-center space-y-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Authentication Failed</h1>
            <p className="text-gray-600 dark:text-gray-400">{error}</p>
          </div>

          {/* Info */}
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-900 dark:text-blue-100">
              Make sure you're using the correct {biometricLabel}
            </p>
          </div>

          {/* Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleAuthenticate}
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition"
            >
              {isLoading ? 'Trying...' : `Try Again`}
            </button>

            <button
              onClick={onCancel}
              className="w-full flex items-center justify-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 rounded-xl transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to PIN Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}