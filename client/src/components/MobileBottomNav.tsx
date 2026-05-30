import React from 'react';
import { Home, ArrowUpRight, Clock, Settings } from 'lucide-react';
import { TabKey } from '../types';
import { useNavigate } from 'react-router-dom';

const NAV_ITEMS: { key: TabKey; label: string; icon: React.ReactNode; badge?: boolean }[] = [
  { key: 'home',     label: 'Home',     icon: <Home         className="w-5 h-5" /> },
  { key: 'send',     label: 'Send',     icon: <ArrowUpRight  className="w-5 h-5" /> },
  { key: 'activity', label: 'Activity', icon: <Clock        className="w-5 h-5" />, badge: true },
  { key: 'settings', label: 'Settings', icon: <Settings     className="w-5 h-5" /> },
];

interface MobileBottomNavProps {
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ activeTab, setActiveTab }) => {
  const navigate = useNavigate();

  const handleTabClick = (tab: TabKey) => {
    setActiveTab(tab);
    navigate(`/${tab === 'home' ? '' : tab}`);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl">
      <div className="flex items-center">
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === activeTab;
          return (
            <button
              key={item.key}
              onClick={() => handleTabClick(item.key)}
              className={`flex-1 flex flex-col items-center py-3 gap-1 transition-all relative ${
                isActive ? 'text-blue-500' : 'text-slate-400'
              }`}
            >
              {item.badge && (
                <span className="absolute top-2 right-[calc(50%-10px)] w-2 h-2 bg-rose-500 rounded-full" />
              )}
              <span className={`transition-transform ${isActive ? 'scale-110' : ''}`}>
                {item.icon}
              </span>
              <span className="text-[0.6rem] font-semibold">{item.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full bg-blue-500" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
