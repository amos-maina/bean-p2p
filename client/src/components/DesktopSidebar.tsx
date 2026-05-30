import React from 'react';
import { Home, ArrowUpRight, ArrowDownLeft,PlusCircle, Clock, Settings, Sun, Moon, LogOut, Zap, Check } from 'lucide-react';
import { TabKey } from '../context/AppContext';
import { useAppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';

const NAV_ITEMS: { key: TabKey; label: string; icon: React.ReactNode; badge?: boolean }[] = [
  { key: 'home',     label: 'Home',       icon: <Home         className="w-5 h-5" /> },
  { key: 'send',     label: 'Send Money', icon: <ArrowUpRight  className="w-5 h-5" /> },
  { key: 'deposit',     label: 'Deposit Money', icon: <PlusCircle  className="w-5 h-5" /> },
  { key: 'withdraw',     label: 'Withdraw Money', icon: <ArrowDownLeft  className="w-5 h-5" /> },
  { key: 'activity', label: 'Activity',   icon: <Clock        className="w-5 h-5" />, badge: true },
  { key: 'settings', label: 'Settings',   icon: <Settings     className="w-5 h-5" /> },
];

interface DesktopSidebarProps {
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({ activeTab, setActiveTab }) => {
  const { user, logout, theme, toggleTheme } = useAppContext();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-64 flex-shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 flex flex-col min-h-screen sticky top-0">
   <div className="px-1 py-1 border-b border-slate-100 dark:border-slate-800">
    <div className="flex items-center gap-3">
      <div className="w-[5.7rem] h-[5.7rem] overflow-hidden">
        <img
          src="/logo.png"
          alt="Beam Logo"
          className="w-full h-full object-contain"
        />
      </div>
      <div>
        <p className="font-bold text-base tracking-tight">Bean</p>
        <p className="text-[0.75rem] text-slate-400 tracking-wide">
          Yours for the Taking
        </p>
        <p className="text-[0.75rem] text-slate-400 tracking-wide">
          Absolutely Free!
        </p>
      </div>
    </div>
  </div>



   

      {/* User card */}
      <div className="px-4 py-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60">
          <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-400/30 to-emerald-400/30 border border-blue-300/30 flex items-center justify-center font-bold text-blue-400">
            {user?.handle?.[0]?.toUpperCase() || 'U'}
            <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white dark:border-slate-800 flex items-center justify-center">
              <Check className="w-2 h-2 text-white" strokeWidth={3} />
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">{user?.handle || 'User'}</p>
            <p className="text-[0.65rem] text-slate-400 truncate">
              @{user?.handle || 'user'} · {user?.kycStatus === 'verified' ? 'KYC Verified' : 'Not Verified'}
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === activeTab;
          return (
            <button
              key={item.key}
              onClick={() => {
                setActiveTab(item.key);
                navigate(`/${item.key === 'home' ? '' : item.key}`);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.icon}
              {item.label}
              {item.badge && (
                <span className="ml-auto w-5 h-5 rounded-full bg-rose-500 text-white text-[0.6rem] flex items-center justify-center font-bold">
                  3
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom controls */}
      <div className="px-4 py-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
};
