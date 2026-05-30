import { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { Transaction } from '../types';

type FilterKey = 'all' | 'in' | 'out' | 'cashin' | 'cashout';

export const useTransactions = () => {
  const { transactions: allTx } = useAppContext(); // ← real data from context
  const [filter, setFilter] = useState<FilterKey>('all');

  const filtered = useMemo(
    () => (filter === 'all' ? allTx : allTx.filter((tx) => tx.type === filter)),
    [filter, allTx],
  );

  const grouped = useMemo(
    () =>
      filtered.reduce<Record<string, Transaction[]>>((acc, tx) => {
        (acc[tx.date] ??= []).push(tx);
        return acc;
      }, {}),
    [filtered],
  );

  const totalIn = useMemo(
    () => allTx.filter((t) => t.type === 'in' || t.type === 'cashin').reduce((s, t) => s + t.amount, 0),
    [allTx],
  );

  const totalOut = useMemo(
    () => allTx.filter((t) => t.type === 'out' || t.type === 'cashout').reduce((s, t) => s + t.amount, 0),
    [allTx],
  );

  const recent = useMemo(() => allTx.slice(0, 5), [allTx]);

  return { filter, setFilter, filtered, grouped, totalIn, totalOut, recent };
};