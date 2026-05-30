import { useAppContext } from '../context/AppContext';

/** Encapsulates all state and helpers for the Send flow. */
export const useSend = () => {
  const {
    selectedContact, setSelectedContact,
    amount, setAmount,
    sendSuccess, handleSend,
    setActiveTab,
  } = useAppContext();

  const handleKey = (key: string) => {
    if (key === 'C') { setAmount('0'); return; }
    if (key === '<') {
      setAmount(prev => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    setAmount(prev => {
      const next = prev === '0' ? key : prev + key;
      return next.length > 7 ? prev : next;
    });
  };

  const quickAmounts = [500, 1000, 2500, 5000];
  const keypadKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '<'];

  const formattedAmount = Number(amount).toLocaleString();
  const canSend = amount !== '0' && !!selectedContact;

  return {
    selectedContact, setSelectedContact,
    amount, formattedAmount, canSend,
    sendSuccess, handleSend,
    handleKey, quickAmounts, keypadKeys,
    goHome: () => setActiveTab('home'),
  };
};
