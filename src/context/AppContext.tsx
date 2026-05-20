'use client';

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { User } from '@/lib/types';

interface AppContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  notification: { message: string; type: string };
  showNotification: (message: string, type?: string) => void;
  clearNotification: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [notification, setNotification] = useState({ message: '', type: '' });

  const showNotification = useCallback((message: string, type = 'info') => {
    setNotification({ message, type });
  }, []);

  const clearNotification = useCallback(() => {
    setNotification({ message: '', type: '' });
  }, []);

  return (
    <AppContext.Provider value={{ user, setUser, notification, showNotification, clearNotification }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
