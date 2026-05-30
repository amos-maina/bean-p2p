import { useState, useEffect } from 'react';
import {
  ShieldCheck, QrCode, CreditCard, Phone, Globe, Lock,
  Smartphone, RefreshCw, Bell, WifiOff, HelpCircle,
  AlertCircle, Users, LogOut, Fingerprint, Moon, Sun, Check,
  Loader, Eye, EyeOff, Copy, Download, Share2,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { getStoredAccessToken } from '../api/client';
import { SettingsRow, SettingsToggle } from '../components/SettingsRows';
import { EditHandleModal, LinkPhoneModal } from '../components/SettingsModals';
import { useNavigate } from 'react-router-dom';
import { detectCarrier, normalizePhoneToDigits } from '../utils/phone';

export function Settings() {
  const { user, logout, theme, toggleTheme } = useAppContext();
  const navigate = useNavigate();

  // State
  const [balance, setBalance] = useState(0);
  const [handle, setHandle] = useState(user?.handle || '');
  const [linkedMpesa, setLinkedMpesa] = useState('');
  const [linkedMpesaRaw, setLinkedMpesaRaw] = useState('');
  const [linkedAirtel, setLinkedAirtel] = useState('');
  const [linkedAirtelRaw, setLinkedAirtelRaw] = useState('');
  const [notifs, setNotifs] = useState(true);
  const [biometrics, setBiometrics] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showPINModal, setShowPINModal] = useState(false);
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [pinSuccess, setPinSuccess] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [changingPin, setChangingPin] = useState(false);
  const [dailyLimit, setDailyLimit] = useState(150000);
  const [usedToday, setUsedToday] = useState(0);
  const [trustedDevices, setTrustedDevices] = useState(0);
  const [qrCode, setQrCode] = useState('');
  const [showQRModal, setShowQRModal] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [recoveryPhrase, setRecoveryPhrase] = useState('');

  // Modal states
  const [showEditHandle, setShowEditHandle] = useState(false);
  const [showLinkMpesa, setShowLinkMpesa] = useState(false);
  const [showLinkAirtel, setShowLinkAirtel] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    try {
      setIsLoading(true);
      const token = getStoredAccessToken();
      if (!token) return;

      // Fetch settings
      const settingsRes = await fetch('http://localhost:3000/settings', {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (settingsRes.ok) {
        const data = await settingsRes.json();
        setBalance(data.user.balance);
        setHandle(data.user.handle);
        setLinkedMpesa(data.user.linkedMpesa || '');
        setLinkedAirtel(data.user.linkedAirtel || '');
        
        // Store raw phone numbers for carrier detection
        if (data.user.linkedMpesa) {
          // Extract the last 4 digits and reconstruct for carrier detection
          // Masked format is like "+254 712 ••• 5678"
          // We need to reconstruct as 254712xxxx5678 to detect carrier
          const masked = data.user.linkedMpesa;
          setLinkedMpesaRaw(extractPhoneFromMasked(masked));
        }
        
        if (data.user.linkedAirtel) {
          const masked = data.user.linkedAirtel;
          setLinkedAirtelRaw(extractPhoneFromMasked(masked));
        }
        
        setTrustedDevices(data.devices.trusted);
      }

      // Fetch limits
      const limitsRes = await fetch('http://localhost:3000/settings/limits', {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (limitsRes.ok) {
        const limitsData = await limitsRes.json();
        setDailyLimit(limitsData.dailyLimit.amount);
        setUsedToday(limitsData.used.amount);
      }

      // Load preferences from localStorage
      const savedNotifs = localStorage.getItem('notificationsEnabled') !== 'false';
      const savedOffline = localStorage.getItem('offlineModeEnabled') === 'true';
      setNotifs(savedNotifs);
      setOfflineMode(savedOffline);

      // Generate QR code
      setQrCode(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(handle || 'beam')}`);

      // Load recovery phrase
      const saved = localStorage.getItem('recoveryPhrase');
      if (saved) {
        setRecoveryPhrase(saved);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper function to extract phone from masked format for carrier detection
  const extractPhoneFromMasked = (masked: string): string => {
    // Format: "+254 712 ••• 5678"
    const parts = masked.split(' ');
    if (parts.length >= 4) {
      const countryPart = parts[0].replace('+', ''); // "254"
      const prefixPart = parts[1]; // "712"
      const lastPart = parts[3]; // "5678"
      // Reconstruct as 254712xxx5678 for carrier detection
      return countryPart + prefixPart + '1235678'; // Using dummy middle digits for detection
    }
    return '';
  };

  const handleChangePIN = async () => {
    setPinError('');
    setPinSuccess('');

    if (!oldPin || !newPin || !confirmPin) {
      setPinError('All fields are required');
      return;
    }

    if (newPin.length !== 6 || !/^\d{6}$/.test(newPin)) {
      setPinError('New PIN must be exactly 6 digits');
      return;
    }

    if (newPin !== confirmPin) {
      setPinError('New PIN and confirmation do not match');
      return;
    }

    if (oldPin === newPin) {
      setPinError('New PIN must be different from current PIN');
      return;
    }

    setChangingPin(true);

    try {
      const token = getStoredAccessToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('http://localhost:3000/settings/change-pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ oldPin, newPin, confirmPin }),
      });

      if (!res.ok) {
        const error = await res.json();
        setPinError(error.error || 'Failed to change PIN');
        return;
      }

      setPinSuccess('PIN changed successfully!');
      setTimeout(() => {
        setShowPINModal(false);
        setOldPin('');
        setNewPin('');
        setConfirmPin('');
        setPinSuccess('');
      }, 2000);
    } catch (error) {
      setPinError(error instanceof Error ? error.message : 'Failed to change PIN');
    } finally {
      setChangingPin(false);
    }
  };

  const handleNotificationsChange = (value: boolean) => {
    setNotifs(value);
    localStorage.setItem('notificationsEnabled', String(value));
  };

  const handleOfflineModeChange = (value: boolean) => {
    setOfflineMode(value);
    localStorage.setItem('offlineModeEnabled', String(value));
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to sign out?')) {
      logout();
      navigate('/login');
    }
  };

  const handleManageDevices = () => {
    navigate('/devices');
  };

  const handleHelp = () => {
    navigate('/help');
  };

  const handleReportIssue = () => {
    navigate('/report-issue');
  };

  const handleShareReferral = () => {
    const referralLink = `${window.location.origin}/referral/${handle}`;
    navigator.share?.({
      title: 'Join Beam Wallet',
      text: `Join me on Beam Wallet - Send money instantly with M-Pesa!`,
      url: referralLink,
    }) || alert(`Share this link: ${referralLink}`);
  };

  const handleCopyQR = () => {
    navigator.clipboard.writeText(handle || '');
    alert('Copied to clipboard!');
  };

  const handleDownloadRecovery = () => {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(recoveryPhrase));
    element.setAttribute('download', 'beam-recovery-phrase.txt');
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const kycVerified = user?.kycStatus === 'verified';
  const remainingLimit = dailyLimit - usedToday;
  const limitPercentage = (usedToday / dailyLimit) * 100;

  // Get carrier for main phone number
  const userPhoneCarrier = user?.phone ? detectCarrier(user.phone) : null;

  // Get carriers for linked accounts
  const mpesaCarrier = linkedMpesaRaw ? detectCarrier(linkedMpesaRaw) : null;
  const airtelCarrier = linkedAirtelRaw ? detectCarrier(linkedAirtelRaw) : null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="px-4 space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Settings</h2>
        <p className="text-xs text-slate-400 mt-0.5">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center gap-4">
          <div className="relative w-14 h-14 rounded-3xl bg-gradient-to-br from-blue-400/30 to-emerald-400/30 border border-blue-300/30 flex items-center justify-center font-bold text-blue-400 text-xl">
            {handle?.[0]?.toUpperCase() || 'U'}
            <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-400 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center">
              <Check className="w-3 h-3 text-white" strokeWidth={3} />
            </span>
          </div>
          <div>
            <p className="font-bold text-gray-900 dark:text-white">@{handle}</p>
            <p className="text-xs text-slate-400">
              {user?.phone} {userPhoneCarrier && <span className="font-semibold">· {userPhoneCarrier}</span>}
            </p>
            <span
              className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[0.6rem] font-semibold border ${
                kycVerified
                  ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30'
                  : 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30'
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              {kycVerified ? 'KYC Verified' : 'Not Verified'}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-4">
          <button
            onClick={() => setShowEditHandle(true)}
            className="py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-gray-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Edit username
          </button>
          <button
            onClick={() => setShowQRModal(true)}
            className="py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-gray-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-1"
          >
            <QrCode className="w-3.5 h-3.5" /> My QR code
          </button>
        </div>
      </div>

      {/* Balance & Limits */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Wallet & limits</p>
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-400">Current balance</span>
            <span className="font-semibold text-gray-900 dark:text-white">KSh {balance.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-xs mb-2">
            <span className="text-slate-600 dark:text-slate-400">Daily send limit</span>
            <span className="font-semibold text-gray-900 dark:text-white">
              KSh {remainingLimit.toLocaleString()} / {dailyLimit.toLocaleString()}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all"
              style={{ width: `${Math.min(limitPercentage, 100)}%` }}
            />
          </div>
          <p className="text-[0.65rem] text-slate-500 dark:text-slate-400">
            Used {usedToday.toLocaleString()} KSh today
          </p>
        </div>
        <button
          onClick={loadSettings}
          className="text-xs text-blue-400 dark:text-blue-300 font-medium flex items-center gap-1 hover:text-blue-500 transition"
        >
          <RefreshCw className="w-3 h-3" /> Refresh
        </button>
        
        {/* Linked M-Pesa */}
        <SettingsRow
          icon={<CreditCard className="w-4 h-4" />}
          label="Linked M-Pesa"
          value={linkedMpesa || 'Not linked'}
          action={linkedMpesa ? 'Change' : 'Link'}
          onAction={() => setShowLinkMpesa(true)}
        />
        {linkedMpesa && mpesaCarrier && (
          <p className="text-xs text-slate-500 dark:text-slate-400 ml-11 -mt-2">
            {mpesaCarrier}
          </p>
        )}

        {/* Linked Airtel */}
        <SettingsRow
          icon={<Phone className="w-4 h-4" />}
          label="Linked Airtel Money"
          value={linkedAirtel || 'Not linked'}
          action={linkedAirtel ? 'Change' : 'Link'}
          onAction={() => setShowLinkAirtel(true)}
        />
        {linkedAirtel && airtelCarrier && (
          <p className="text-xs text-slate-500 dark:text-slate-400 ml-11 -mt-2">
            {airtelCarrier}
          </p>
        )}

        <SettingsRow icon={<Globe className="w-4 h-4" />} label="Currency" value="KSh (Kenyan Shilling)" />
      </div>

      {/* Security */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Security</p>
        <SettingsToggle
          icon={<Fingerprint className="w-4 h-4 text-blue-400" />}
          label="Biometric unlock"
          sub="Face ID / Fingerprint"
          value={biometrics}
          onChange={setBiometrics}
        />
        <SettingsRow
          icon={<Lock className="w-4 h-4" />}
          label="Change PIN"
          value="Update your 6-digit PIN"
          action="Change"
          onAction={() => setShowPINModal(true)}
        />
        <SettingsRow
          icon={<Smartphone className="w-4 h-4" />}
          label="Trusted devices"
          value={`${trustedDevices} device${trustedDevices !== 1 ? 's' : ''}`}
          action="Manage"
          onAction={handleManageDevices}
        />
        <SettingsRow
          icon={<RefreshCw className="w-4 h-4" />}
          label="Recovery phrase"
          value="Backed up"
          action="View"
          onAction={() => setShowRecoveryModal(true)}
        />
      </div>

      {/* Preferences */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Preferences</p>
        <SettingsToggle
          icon={<Bell className="w-4 h-4 text-amber-400" />}
          label="Push notifications"
          sub="Transfers, promotions & security"
          value={notifs}
          onChange={handleNotificationsChange}
        />
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition-colors"
        >
          <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500">
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </span>
          <div className="flex-1 text-left">
            <p className="text-sm font-medium text-gray-900 dark:text-white">Appearance</p>
            <p className="text-[0.65rem] text-slate-400">{theme === 'dark' ? 'Dark mode' : 'Light mode'}</p>
          </div>
          <span className="text-xs text-blue-400 font-medium">Switch</span>
        </button>
        <SettingsToggle
          icon={<WifiOff className="w-4 h-4 text-emerald-400" />}
          label="Offline mode"
          sub="Send via SMS codes when offline"
          value={offlineMode}
          onChange={handleOfflineModeChange}
        />
      </div>

      {/* Support */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Support</p>
        <SettingsRow
          icon={<HelpCircle className="w-4 h-4" />}
          label="Help & FAQ"
          value=""
          action="Open"
          onAction={handleHelp}
        />
        <SettingsRow
          icon={<AlertCircle className="w-4 h-4" />}
          label="Report an issue"
          value=""
          action="Open"
          onAction={handleReportIssue}
        />
        <SettingsRow
          icon={<Users className="w-4 h-4" />}
          label="Refer a friend"
          value="Earn KSh 200 per referral"
          action="Share"
          onAction={handleShareReferral}
        />
      </div>

      {/* Sign out */}
      <button
        onClick={handleLogout}
        className="w-full py-3.5 rounded-2xl border border-rose-200 dark:border-rose-500/30 text-rose-500 text-sm font-semibold hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors flex items-center justify-center gap-2 mb-2"
      >
        <LogOut className="w-4 h-4" /> Sign out
      </button>

      {/* Modals */}
      <EditHandleModal
        isOpen={showEditHandle}
        onClose={() => setShowEditHandle(false)}
        handle={handle}
        onSuccess={loadSettings}
      />

      <LinkPhoneModal
        isOpen={showLinkMpesa}
        onClose={() => setShowLinkMpesa(false)}
        provider="mpesa"
        currentValue={linkedMpesa}
        onSuccess={loadSettings}
      />

      <LinkPhoneModal
        isOpen={showLinkAirtel}
        onClose={() => setShowLinkAirtel(false)}
        provider="airtel"
        currentValue={linkedAirtel}
        onSuccess={loadSettings}
      />

      {/* QR Code Modal */}
      {showQRModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Your QR Code</h2>

            <div className="bg-slate-100 dark:bg-slate-700 rounded-2xl p-4 flex justify-center">
              <img src={qrCode} alt="QR Code" className="w-48 h-48" />
            </div>

            <div className="text-center space-y-1">
              <p className="text-sm text-gray-900 dark:text-white font-semibold">@{handle}</p>
              <p className="text-xs text-slate-500">Share this QR code for quick payments</p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleCopyQR}
                className="flex-1 py-2 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 text-sm font-semibold hover:bg-blue-200 dark:hover:bg-blue-900/50 transition flex items-center justify-center gap-2"
              >
                <Copy className="w-4 h-4" /> Copy
              </button>
              <button
                onClick={() => setShowQRModal(false)}
                className="flex-1 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-gray-900 dark:text-white text-sm font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PIN Change Modal */}
      {showPINModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Change PIN</h2>

            <div className="space-y-3">
              {/* Old PIN */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current PIN</label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={oldPin}
                    onChange={(e) => setOldPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    maxLength={6}
                    className="w-full px-3 py-2 text-lg font-bold text-center border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 dark:text-gray-400"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* New PIN */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New PIN</label>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  maxLength={6}
                  className="w-full px-3 py-2 text-lg font-bold text-center border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Confirm PIN */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Confirm New PIN</label>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  maxLength={6}
                  className="w-full px-3 py-2 text-lg font-bold text-center border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Error */}
            {pinError && (
              <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 border border-red-200 dark:border-red-800 flex gap-2">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                <p className="text-sm text-red-700 dark:text-red-300">{pinError}</p>
              </div>
            )}

            {/* Success */}
            {pinSuccess && (
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-800 flex gap-2">
                <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                <p className="text-sm text-green-700 dark:text-green-300">{pinSuccess}</p>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-2">
              <button
                onClick={handleChangePIN}
                disabled={changingPin || !oldPin || !newPin || !confirmPin}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2 rounded-lg transition flex items-center justify-center gap-2"
              >
                {changingPin ? <Loader className="w-4 h-4 animate-spin" /> : null}
                {changingPin ? 'Changing...' : 'Change PIN'}
              </button>
              <button
                onClick={() => {
                  setShowPINModal(false);
                  setOldPin('');
                  setNewPin('');
                  setConfirmPin('');
                  setPinError('');
                  setPinSuccess('');
                }}
                className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-2 rounded-lg transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recovery Phrase Modal */}
      {showRecoveryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Recovery Phrase</h2>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-3 border border-yellow-200 dark:border-yellow-800 flex gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                Keep this phrase safe. Never share it with anyone.
              </p>
            </div>

            <div className="bg-slate-100 dark:bg-slate-700 rounded-lg p-4 border-2 border-dashed border-slate-300 dark:border-slate-600">
              <p className="text-sm font-mono text-gray-900 dark:text-white text-center leading-relaxed">{recoveryPhrase}</p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleDownloadRecovery}
                className="flex-1 py-2 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 text-sm font-semibold hover:bg-blue-200 dark:hover:bg-blue-900/50 transition flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Download
              </button>
              <button
                onClick={() => setShowRecoveryModal(false)}
                className="flex-1 py-2 rounded-lg bg-slate-200 dark:bg-slate-700 text-gray-900 dark:text-white text-sm font-semibold hover:bg-slate-300 dark:hover:bg-slate-600 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}