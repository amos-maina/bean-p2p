import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Smartphone, Fingerprint, Clock, Trash2, LogOut, AlertCircle, CheckCircle } from 'lucide-react';

export function ManageDevices() {
  const { user } = useAppContext();
  const [devices, setDevices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showLogoutAllConfirm, setShowLogoutAllConfirm] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('accessToken');
      if (!token) return;

      const res = await fetch('http://localhost:3000/devices', {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to load devices');

      const data = await res.json();
      setDevices(data.devices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load devices');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteDevice = async (deviceId: number) => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) return;

      const res = await fetch(`http://localhost:3000/devices/${deviceId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to remove device');

      setSuccessMessage('Device removed');
      setDevices(devices.filter(d => d.id !== deviceId));
      setDeletingId(null);

      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove device');
    }
  };

  const handleLogoutAll = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) return;

      const res = await fetch('http://localhost:3000/devices/logout-all', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to logout');

      setSuccessMessage('Logged out from all devices');
      // Clear localStorage and redirect to login
      localStorage.removeItem('accessToken');
      localStorage.removeItem('deviceId');
      setTimeout(() => window.location.href = '/login', 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to logout');
    }
  };

  const handleRemoveBiometric = async (deviceId: number) => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) return;

      const res = await fetch(`http://localhost:3000/devices/${deviceId}/biometric`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Failed to remove biometric');

      setSuccessMessage('Biometric removed');
      await loadDevices();
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove biometric');
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Manage Devices</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Control trusted devices and biometric authentication
        </p>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800 flex gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-700 dark:text-green-300">{successMessage}</p>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 flex gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400">Total Devices</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {devices.length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400">Trusted Devices</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">
            {devices.filter(d => d.isTrusted).length}
          </p>
        </div>
      </div>

      {/* Devices List */}
      <div className="space-y-3">
        <h2 className="font-semibold text-gray-900 dark:text-white">Your Devices</h2>

        {devices.length === 0 ? (
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-8 text-center border border-gray-200 dark:border-gray-700">
            <Smartphone className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 dark:text-gray-400">No trusted devices yet</p>
          </div>
        ) : (
          devices.map(device => (
            <div
              key={device.id}
              className="bg-white dark:bg-slate-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 space-y-3"
            >
              {/* Device Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  <Smartphone className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white">{device.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {device.isTrusted ? (
                        <span className="text-xs px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">
                          ✓ Trusted
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full">
                          Not Trusted
                        </span>
                      )}
                      {device.hasBiometric && (
                        <span className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full flex items-center gap-1">
                          <Fingerprint className="w-3 h-3" /> Biometric
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Device Info */}
              <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1 pl-8">
                {device.lastUsed && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Last used: {new Date(device.lastUsed).toLocaleDateString()}
                  </div>
                )}
                {device.isTrusted && device.daysRemaining !== undefined && (
                  <div>
                    Trust expires in {device.daysRemaining} days
                  </div>
                )}
              </div>

              {/* Device Actions */}
              <div className="flex gap-2 pl-8">
                {device.hasBiometric && (
                  <button
                    onClick={() => handleRemoveBiometric(device.id)}
                    className="text-xs px-3 py-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded transition"
                  >
                    Remove Biometric
                  </button>
                )}
                <button
                  onClick={() => setDeletingId(device.id)}
                  className="text-xs px-3 py-1 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300 rounded transition flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              </div>

              {/* Confirm Delete */}
              {deletingId === device.id && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded p-3 pl-8 space-y-2">
                  <p className="text-sm text-red-700 dark:text-red-300">
                    Remove this device? You'll need to login again.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDeleteDevice(device.id)}
                      className="text-xs px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded transition"
                    >
                      Remove
                    </button>
                    <button
                      onClick={() => setDeletingId(null)}
                      className="text-xs px-3 py-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded transition"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Danger Zone */}
      <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
        <h2 className="font-semibold text-red-600 dark:text-red-400 mb-3">Danger Zone</h2>

        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800 space-y-3">
          <div>
            <p className="font-medium text-red-900 dark:text-red-100">Logout from All Devices</p>
            <p className="text-sm text-red-700 dark:text-red-300 mt-1">
              You'll be logged out from all devices. You'll need to login again everywhere.
            </p>
          </div>

          {!showLogoutAllConfirm ? (
            <button
              onClick={() => setShowLogoutAllConfirm(true)}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded transition flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Logout All Devices
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-red-900 dark:text-red-100 font-medium">Are you sure?</p>
              <div className="flex gap-2">
                <button
                  onClick={handleLogoutAll}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded transition"
                >
                  Yes, Logout
                </button>
                <button
                  onClick={() => setShowLogoutAllConfirm(false)}
                  className="px-4 py-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-700 text-gray-900 dark:text-white font-semibold rounded transition"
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