import React from 'react';
import { Eye, EyeOff, Sun, Moon, Zap } from 'lucide-react';
import { TabKey } from '../types';
import { useAppContext } from '../context/AppContext';

interface MobileHeaderProps {
  activeTab: TabKey;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({ activeTab }) => {
  const { user, balanceHidden, toggleBalanceHidden, theme, toggleTheme } = useAppContext();

  return (
    <header className="flex-shrink-0 px-5 pt-5 pb-3 flex items-center justify-between">
      <div>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <p className="font-bold text-sm">Beam</p>
        </div>
        <p className="text-[0.65rem] text-slate-400 mt-0.5">Hello, {user?.handle || 'User'} 👋</p>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggleBalanceHidden}
          className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-500"
        >
          {balanceHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-500"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-blue-400/30 to-emerald-400/30 border border-blue-300/30 flex items-center justify-center font-bold text-blue-400 text-sm">
          {user?.handle?.[0]?.toUpperCase() || 'U'}
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-slate-100 dark:border-slate-800" />
        </div>
      </div>
    </header>
  );
};
