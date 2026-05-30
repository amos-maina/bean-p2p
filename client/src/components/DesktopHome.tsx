import { ArrowUpRight, ArrowDownLeft, Plus, TrendingUp, Zap, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useTransactions } from '../hooks/useTransactions';
import { TxRow } from './TxRow';
import { getBalance } from '../api/client';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function DesktopHome() {
  const { user, balanceHidden, toggleBalanceHidden, contacts, setActiveTab } = useAppContext();
  const { recent, totalIn } = useTransactions();
  const [balance, setBalance] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    loadBalance();
  }, [user]);

  const loadBalance = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) return;
      const data = await getBalance(token);
      setBalance(data.amount);
    } catch (error) {
      console.error('Failed to load balance:', error);
    }
  };

  const formattedBalance = balanceHidden
    ? 'KSh ••••••'
    : `KSh ${balance.toLocaleString()}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Good morning, {user?.handle} 👋</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Nairobi, KE</p>
      </div>

      {/* Balance + stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 rounded-3xl bg-gradient-to-br from-blue-600 via-blue-500 to-emerald-500 p-6 text-white shadow-xl shadow-blue-500/30 relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-10"
            style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, white 1px, transparent 1px)', backgroundSize: '24px 24px' }}
          />
          <div className="relative">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-medium text-blue-100">Available balance</p>
              <button onClick={toggleBalanceHidden} className="text-blue-200 hover:text-white transition-colors">
                {balanceHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-4xl font-bold tracking-tight">{formattedBalance}</p>
            <div className="flex items-center gap-2 mt-5">
              <button
                onClick={() => { setActiveTab('send'); navigate('/send'); }}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 backdrop-blur px-4 py-2 rounded-full text-sm font-medium transition-all"
              >
                <ArrowUpRight className="w-4 h-4" /> Send
              </button>

              <button 
              onClick={() => { setActiveTab('withdraw'); navigate('/withdraw'); }}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur px-4 py-2 rounded-full text-sm font-medium border border-white/20 transition-all">
                <ArrowDownLeft className="w-4 h-4" /> Withdraw
              </button>

              <button 
              onClick={() => { setActiveTab('deposit'); navigate('/deposit'); }}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur px-3 py-2 rounded-full text-sm font-medium border border-white/20 transition-all">
                <Plus className="w-4 h-4" /> Add money
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">This month</p>
            </div>
            <p className="text-lg font-bold text-emerald-500">+KSh {totalIn.toLocaleString()}</p>
            <p className="text-xs text-slate-400 mt-0.5">received</p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Fees saved</p>
            </div>
            <p className="text-lg font-bold">KSh 0</p>
            <p className="text-xs text-slate-400 mt-0.5">Free forever on Beam</p>
          </div>
        </div>
      </div>

      {/* Recent people */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Recent people</h2>
          <button className="text-xs text-blue-400 flex items-center gap-1">
            View all <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-6 gap-3">
          {contacts.map((c) => (
            <button
              key={c.id}
              onClick={() => { setActiveTab('send'); navigate('/send'); }}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400/50 transition-all"
            >
              <span className={`w-10 h-10 rounded-2xl ${c.avatarColor} flex items-center justify-center font-semibold text-white text-sm`}>
                {c.name[0]}
              </span>
              <span className="text-xs font-medium truncate w-full text-center">{c.name}</span>
              {c.lastSent && <span className="text-[0.6rem] text-slate-400 truncate w-full text-center">{c.lastSent}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Recent transactions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-sm">Recent activity</h2>
          <button
            onClick={() => { setActiveTab('activity'); navigate('/activity'); }}
            className="text-xs text-blue-400 flex items-center gap-1"
          >
            See all <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {recent.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-400 text-center">No transactions yet</p>
          ) : (
            recent.map((tx) => <TxRow key={tx.id} tx={tx} />)
          )}
        </div>
      </div>
    </div>
  );
}
