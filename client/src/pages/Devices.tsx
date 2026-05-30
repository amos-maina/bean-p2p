import React, { useState, useEffect } from 'react';
import { Smartphone, Trash2, Shield, Clock, Loader, AlertCircle, Check } from 'lucide-react';
import { getStoredAccessToken } from '../api/client';

interface Device {
  id: number;
  name: string;
  hasBiometric: boolean;
  isTrusted: boolean;
  lastUsed?: string;
}

export function Devices() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState<number | null>(null);

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    try {
      setIsLoading(true);
      const token = getStoredAccessToken();
      if (!token) return;

      const res = await fetch('http://localhost:3000/settings', {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setDevices(data.devices.list);
      }
    } catch (err) {
      setError('Failed to load devices');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveDevice = async (deviceId: number) => {
    if (!window.confirm('Remove this device? You\'ll need to log in again on that device.')) {
      return;
    }

    setRemovingId(deviceId);

    try {
      const token = getStoredAccessToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch(`http://localhost:3000/devices/${deviceId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (res.ok) {
        setDevices(devices.filter((d) => d.id !== deviceId));
      } else {
        setError('Failed to remove device');
      }
    } catch (err) {
      setError('Failed to remove device');
    } finally {
      setRemovingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 p-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Trusted Devices</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage devices that have access to your account</p>
      </div>

      {/* Content */}
      <div className="p-4">
        {error && (
          <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        <div className="max-w-2xl mx-auto space-y-4">
          {devices.length === 0 ? (
            <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl">
              <Smartphone className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-gray-600 dark:text-gray-400">No devices found</p>
            </div>
          ) : (
            devices.map((device) => (
              <div
                key={device.id}
                className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                      <Smartphone className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 dark:text-white">{device.name}</h3>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {device.isTrusted && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full text-xs font-medium">
                            <Shield className="w-3 h-3" /> Trusted
                          </span>
                        )}
                        {device.hasBiometric && (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-xs font-medium">
                            <Check className="w-3 h-3" /> Biometric enabled
                          </span>
                        )}
                      </div>
                      {device.lastUsed && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Last used: {new Date(device.lastUsed).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleRemoveDevice(device.id)}
                    disabled={removingId === device.id}
                    className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 transition flex-shrink-0"
                  >
                    {removingId === device.id ? (
                      <Loader className="w-5 h-5 animate-spin" />
                    ) : (
                      <Trash2 className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Info */}
        <div className="max-w-2xl mx-auto mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-4 space-y-2">
          <h3 className="font-semibold text-blue-900 dark:text-blue-100">About Trusted Devices</h3>
          <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
            <li>• Trusted devices don't require PIN entry for low-value transfers</li>
            <li>• Remove a device if it's lost or stolen to protect your account</li>
            <li>• Biometric unlock works only on devices you've enabled it for</li>
            <li>• You can trust a device again by logging in with your PIN</li>
          </ul>
        </div>
      </div>
    </div>
  );
}