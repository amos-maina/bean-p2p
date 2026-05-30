import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Download, Upload } from 'lucide-react';
import { Transaction } from '../types';

export const TxRow: React.FC<{ tx: Transaction }> = ({ tx }) => {
  const isPositive = tx.type === 'in' || tx.type === 'cashin';
  const isCash = tx.type === 'cashin' || tx.type === 'cashout';

  const iconBg = isPositive
    ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-500'
    : 'bg-rose-50 dark:bg-rose-500/10 text-rose-400';

  return (
    <div className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
      <span className={`w-9 h-9 rounded-2xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
        {tx.type === 'in'      && <ArrowDownLeft className="w-4 h-4" />}
        {tx.type === 'out'     && <ArrowUpRight  className="w-4 h-4" />}
        {tx.type === 'cashin'  && <Download      className="w-4 h-4" />}
        {tx.type === 'cashout' && <Upload        className="w-4 h-4" />}
      </span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-semibold truncate">{tx.name}</p>
          {tx.status === 'pending' && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/10 text-amber-500 text-[0.55rem] font-bold border border-amber-200 dark:border-amber-500/30 flex-shrink-0">
              PENDING
            </span>
          )}
          {tx.status === 'failed' && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-500 text-[0.55rem] font-bold border border-rose-200 dark:border-rose-500/30 flex-shrink-0">
              FAILED
            </span>
          )}
        </div>
        <p className="text-[0.65rem] text-slate-400 truncate">
          {tx.note ? `${tx.note} · ` : ''}
          {tx.time}
          {isCash ? ` · ${tx.handle}` : ''}
        </p>
      </div>

      <p className={`text-sm font-bold flex-shrink-0 ${
        tx.status === 'failed'
          ? 'text-slate-300 dark:text-slate-600 line-through'
          : isPositive
            ? 'text-emerald-500'
            : 'text-slate-700 dark:text-slate-200'
      }`}>
        {isPositive ? '+' : '-'}KSh {tx.amount.toLocaleString()}
      </p>
    </div>
  );
};
