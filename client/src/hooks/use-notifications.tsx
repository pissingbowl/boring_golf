import { createContext, useContext, useState, useEffect, useCallback } from "react";

interface NotificationState {
  operationsHasChanges: boolean;
  lastSeenTimestamp: number | null;
}

interface NotificationContextType {
  operationsHasChanges: boolean;
  markOperationsSeen: () => void;
  triggerOperationsChange: () => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

const STORAGE_KEY = "boring-golf-notifications";

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<NotificationState>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return { operationsHasChanges: false, lastSeenTimestamp: null };
      }
    }
    return { operationsHasChanges: true, lastSeenTimestamp: null };
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const markOperationsSeen = useCallback(() => {
    setState(prev => ({
      ...prev,
      operationsHasChanges: false,
      lastSeenTimestamp: Date.now()
    }));
  }, []);

  const triggerOperationsChange = useCallback(() => {
    setState(prev => ({
      ...prev,
      operationsHasChanges: true
    }));
  }, []);

  return (
    <NotificationContext.Provider 
      value={{ 
        operationsHasChanges: state.operationsHasChanges, 
        markOperationsSeen,
        triggerOperationsChange
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
}
