import { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { getTransactions } from '../api/client';
import { MobileActivity } from '../components/MobileActivity';
import { DesktopActivity } from '../components/DesktopActivity';

export function Activity() {
  const { transactions, loadTransactions } = useAppContext();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    loadTransactionsData();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const loadTransactionsData = async () => {
    try {
      setIsLoading(true);
      setError('');
      await loadTransactions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transactions');
    } finally {
      setIsLoading(false);
    }
  };

  if (isMobile) {
    return <MobileActivity transactions={transactions} isLoading={isLoading} error={error} onRefresh={loadTransactionsData} />;
  }

  return <DesktopActivity transactions={transactions} isLoading={isLoading} error={error} onRefresh={loadTransactionsData} />;
}
