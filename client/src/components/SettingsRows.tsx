import React from 'react';
import { ChevronRight } from 'lucide-react';

export const SettingsRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  action?: string;
  onAction?: () => void;
}> = ({ icon, label, value, action, onAction }) => (
  <div className="flex items-center gap-3 py-1.5">
    <span className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 flex-shrink-0">
      {icon}
    </span>
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium">{label}</p>
      {value && <p className="text-[0.65rem] text-slate-400 truncate">{value}</p>}
    </div>
    {action ? (
      <button onClick={onAction} className="text-xs text-blue-400 font-medium flex-shrink-0">
        {action}
      </button>
    ) : (
      <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 flex-shrink-0" />
    )}
  </div>
);

export const SettingsToggle: React.FC<{
  icon: React.ReactNode;
  label: string;
  sub: string;
  value: boolean;
  onChange: (v: boolean) => void;
}> = ({ icon, label, sub, value, onChange }) => (
  <div className="flex items-center gap-3 py-1.5">
    <span className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
      {icon}
    </span>
    <div className="flex-1">
      <p className="text-sm font-medium">{label}</p>
      <p className="text-[0.65rem] text-slate-400">{sub}</p>
    </div>
    <button
      onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
        value ? 'bg-blue-500' : 'bg-slate-200 dark:bg-slate-700'
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
          value ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  </div>
);
