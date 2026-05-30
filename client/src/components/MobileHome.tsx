import { ArrowUpRight, ArrowDownLeft, Plus, QrCode, TrendingUp, Zap, ChevronRight } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useTransactions } from '../hooks/useTransactions';
import { TxRow } from './TxRow';
import { getBalance } from '../api/client';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function MobileHome() {
  const { user, balanceHidden, contacts, setActiveTab } = useAppContext();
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
    <div className="px-4 space-y-4">
      {/* Balance card */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-blue-500 to-emerald-500 p-5 text-white shadow-xl shadow-blue-500/30 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, white 1px, transparent 1px)', backgroundSize: '20px 20px' }}
        />
        <div className="relative">
          <p className="text-xs text-blue-100 mb-1">Available balance</p>
          <p className="text-3xl font-bold">{formattedBalance}</p>

          <div className="flex gap-2 mt-4">
            <button
              onClick={() => { setActiveTab('send'); navigate('/send'); }}
              className="flex-1 flex items-center justify-center gap-1.5 bg-white/20 hover:bg-white/30 backdrop-blur py-2.5 rounded-2xl text-xs font-semibold transition-all"
            >
              <ArrowUpRight className="w-3.5 h-3.5" /> Send
            </button>

            <button 
            onClick={() => { setActiveTab('deposit'); navigate('/deposit'); }}
            className="flex items-center justify-center px-3 py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur rounded-2xl border border-white/20 transition-all">
              <Plus className="w-3.5 h-3.5" /> Deposit
            </button>
            
            <button 
            onClick={() => { setActiveTab('withdraw'); navigate('/withdraw'); }}
            className="flex-1 flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 backdrop-blur py-2.5 rounded-2xl text-xs font-semibold border border-white/20 transition-all">
              <ArrowDownLeft className="w-3.5 h-3.5" /> Withdraw
            </button>
    
            <button className="flex items-center justify-center px-3 py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur rounded-2xl border border-white/20 transition-all">
              <QrCode className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[0.65rem] text-slate-400">This month</p>
          <p className="text-base font-bold text-emerald-500 mt-0.5">+KSh {(totalIn / 1000).toFixed(1)}k</p>
          <p className="text-[0.6rem] text-slate-400">received</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center gap-1 mb-0.5">
            <Zap className="w-3 h-3 text-amber-400" />
            <p className="text-[0.65rem] text-slate-400">Fees saved</p>
          </div>
          <p className="text-base font-bold">KSh 0</p>
          <p className="text-[0.6rem] text-slate-400">Free forever</p>
        </div>
      </div>

      {/* Recent people */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-sm font-semibold">Recent people</p>
          <button className="text-xs text-blue-400 flex items-center gap-1">
            All <ChevronRight className="w-3 h-3" />
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          <button className="flex flex-col items-center gap-1.5 flex-shrink-0">
            <span className="w-12 h-12 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center">
              <Plus className="w-4 h-4 text-slate-400" />
            </span>
            <span className="text-[0.65rem] text-slate-400">New</span>
          </button>
          {contacts.map((c) => (
            <button
              key={c.id}
              onClick={() => { setActiveTab('send'); navigate('/send'); }}
              className="flex flex-col items-center gap-1.5 flex-shrink-0"
            >
              <span className={`w-12 h-12 rounded-2xl ${c.avatarColor} flex items-center justify-center font-semibold text-white`}>
                {c.name[0]}
              </span>
              <span className="text-[0.65rem] text-slate-600 dark:text-slate-300 font-medium">{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-sm font-semibold">Recent activity</p>
          <button
            onClick={() => { setActiveTab('activity'); navigate('/activity'); }}
            className="text-xs text-blue-400 flex items-center gap-1"
          >
            All <ChevronRight className="w-3 h-3" />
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
