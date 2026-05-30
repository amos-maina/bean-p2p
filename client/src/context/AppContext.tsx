import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getStoredToken, setStoredToken, clearStoredToken, getCurrentUser } from '../api/client';
import type { UserResponse } from '../api/client';
import { useNavigate } from 'react-router-dom';

export type TabKey = 'home' | 'send' | 'activity' | 'settings' | 'withdraw'| 'deposit';
export type Theme = 'light' | 'dark';


export interface Contact {
  id: string;
  name: string;
  handle: string;
  avatarColor: string;
  phone: string;
  lastSent?: string;
  isFavorite?: boolean;
}

export interface Transaction {
  id: number;
  type: 'out' | 'in' | 'cashin' | 'cashout';
  name: string;
  handle: string;
  amount: number;
  time: string;
  date: string;
  status: 'completed' | 'pending' | 'failed';
  note?: string;
}

interface AppContextType {
  // Authentication
  user: UserResponse | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, pin: string) => Promise<void>;
  logout: () => void;

  // Navigation
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;

  // Theme
  theme: Theme;
  toggleTheme: () => void;

  // Balance visibility
  balanceHidden: boolean;
  toggleBalanceHidden: () => void;

  // Send flow
  selectedContact: Contact | null;
  setSelectedContact: (contact: Contact | null) => void;
  amount: string;
  setAmount: (amount: string) => void;
  sendSuccess: boolean;
  handleSend: () => Promise<void>;

  // Contacts
  contacts: Contact[];

  // Transactions
  transactions: Transaction[];
  loadTransactions: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Authentication
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Navigation
  const [activeTab, setActiveTab] = useState<TabKey>('home');

  // Theme
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === 'undefined') return 'dark';
    const stored = window.localStorage.getItem('beam-theme');
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('beam-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  // Balance visibility
  const [balanceHidden, setBalanceHidden] = useState(false);
  const toggleBalanceHidden = () => setBalanceHidden((v) => !v);

  // Send flow
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [amount, setAmount] = useState('0');
  const [sendSuccess, setSendSuccess] = useState(false);

  // Contacts & Transactions
  const [contacts] = useState<Contact[]>([
    {
      id: '1',
      name: 'Jane Doe',
      handle: 'jane_doe',
      avatarColor: 'bg-pink-500',
      phone: '+254712345679',
      isFavorite: true,
    },
    {
      id: '2',
      name: 'John Smith',
      handle: 'john_smith',
      avatarColor: 'bg-blue-500',
      phone: '+254712345680',
    },
  ]);

  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // ============================================================================
  // Authentication
  // ============================================================================

  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      loadUser(token);
    } else {
      setIsLoading(false);
    }
  }, []);

  const loadUser = async (token: string) => {
    try {
      const userData = await getCurrentUser(token);
      setUser(userData);
    } catch (error) {
      console.error('Failed to load user:', error);
      clearStoredToken();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (identifier: string, pin: string) => {
    try {
      setIsLoading(true);
      const { user: userData, accessToken } = await import('../api/client').then((m) =>
        m.login(identifier, pin)
      );
      setStoredToken(accessToken);
      setUser(userData as UserResponse);
      setActiveTab('home');
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    clearStoredToken();
    setUser(null);
    setActiveTab('home');
    setSelectedContact(null);
    setAmount('0');
  };

  // ============================================================================
  // Transactions
  // ============================================================================

  const loadTransactions = useCallback(async () => {
    if (!user) return;
    try {
      const token = getStoredToken();
      if (!token) return;
      const { getTransactions } = await import('../api/client');
      const data = await getTransactions(token, 1, 50);
      const converted: Transaction[] = data.transactions.map((tx) => ({
        id: tx.id,
        type: (tx.type === 'transfer'
          ? tx.fromHandle === user.handle ? 'out' : 'in'
          : tx.type === 'cashin' ? 'cashin' : 'cashout') as 'out' | 'in' | 'cashin' | 'cashout',
        name: tx.fromHandle === user.handle ? tx.toHandle || 'Unknown' : tx.fromHandle || 'Unknown',
        handle: tx.fromHandle === user.handle ? tx.toHandle || 'unknown' : tx.fromHandle || 'unknown',
        amount: tx.amount,
        time: new Date(tx.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        date: new Date(tx.createdAt).toLocaleDateString(),
        status: (tx.status as 'completed' | 'pending' | 'failed') || 'pending',
        note: tx.note,
      }));
      setTransactions(converted);
    } catch (error) {
      console.error('Failed to load transactions:', error);
    }
  }, [user]);

  // ============================================================================
  // Send flow
  // ============================================================================

  const handleSend = async () => {
    if (!selectedContact || amount === '0') {
      console.error('Invalid send parameters');
      return;
    }
    try {
      setSendSuccess(true);
      setTimeout(() => {
        setAmount('0');
        setSelectedContact(null);
        setSendSuccess(false);
        setActiveTab('activity');
      }, 2000);
    } catch (error) {
      console.error('Send failed:', error);
    }
  };

  const value: AppContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    logout,
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
    balanceHidden,
    toggleBalanceHidden,
    selectedContact,
    setSelectedContact,
    amount,
    setAmount,
    sendSuccess,
    handleSend,
    contacts,
    transactions,
    loadTransactions,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
}
