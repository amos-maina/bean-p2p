import { useTransactions } from '../hooks/useTransactions';
import { TxRow } from './TxRow';
import type { Transaction } from '../context/AppContext';

type FilterKey = 'all' | 'in' | 'out' | 'cashin' | 'cashout';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all',     label: 'All'      },
  { key: 'in',      label: 'Received' },
  { key: 'out',     label: 'Sent'     },
  { key: 'cashin',  label: 'Cash in'  },
  { key: 'cashout', label: 'Cash out' },
];

interface MobileActivityProps {
  transactions: Transaction[];
  isLoading: boolean;
  error: string;
  onRefresh: () => void;
}

export function MobileActivity({ isLoading, error, onRefresh }: MobileActivityProps) {
  const { filter, setFilter, grouped, totalIn, totalOut } = useTransactions();

  return (
    <div className="px-4 space-y-4">
      <div>
        <h2 className="text-xl font-bold">Activity</h2>
        <p className="text-xs text-slate-400 mt-0.5">Your transaction history</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-center">
          <p className="text-[0.6rem] text-slate-400">Received</p>
          <p className="text-sm font-bold text-emerald-500 mt-0.5">KSh {(totalIn / 1000).toFixed(1)}k</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-center">
          <p className="text-[0.6rem] text-slate-400">Sent</p>
          <p className="text-sm font-bold text-rose-400 mt-0.5">KSh {(totalOut / 1000).toFixed(1)}k</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-center">
          <p className="text-[0.6rem] text-slate-400">Fees</p>
          <p className="text-sm font-bold mt-0.5">KSh 0</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium flex-shrink-0 transition-all ${
              filter === f.key
                ? 'bg-blue-500 text-white'
                : 'border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-blue-400'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 dark:bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500" />
          <p className="mt-2 text-sm text-slate-400">Loading...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.keys(grouped).length === 0 ? (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
              <p className="text-slate-400 text-sm">No transactions yet</p>
            </div>
          ) : (
            Object.entries(grouped).map(([date, txs]) => (
              <div key={date}>
                <p className="text-xs text-slate-400 font-medium mb-2">{date}</p>
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {txs.map((tx) => <TxRow key={tx.id} tx={tx} />)}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
