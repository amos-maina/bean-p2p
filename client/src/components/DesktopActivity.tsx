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

interface DesktopActivityProps {
  transactions: Transaction[];
  isLoading: boolean;
  error: string;
  onRefresh: () => void;
}

export function DesktopActivity({ isLoading, error, onRefresh }: DesktopActivityProps) {
  const { filter, setFilter, grouped, totalIn, totalOut } = useTransactions();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Activity</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Your full transaction history</p>
        </div>
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
        >
          {isLoading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-400 mb-1">Total received</p>
          <p className="text-xl font-bold text-emerald-500">KSh {totalIn.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-400 mb-1">Total sent</p>
          <p className="text-xl font-bold text-rose-400">KSh {totalOut.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-400 mb-1">Fees paid</p>
          <p className="text-xl font-bold">KSh 0</p>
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
        <div className="rounded-2xl bg-red-50 dark:bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500" />
          <p className="mt-3 text-sm text-slate-400">Loading transactions...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.keys(grouped).length === 0 ? (
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
              <p className="text-slate-400">No transactions yet</p>
            </div>
          ) : (
            Object.entries(grouped).map(([date, txs]) => (
              <div key={date}>
                <p className="text-xs text-slate-400 font-medium mb-2 px-1">{date}</p>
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
