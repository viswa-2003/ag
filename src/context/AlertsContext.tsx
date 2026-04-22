import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Alert, Vibration } from 'react-native';
import { PriceAlert } from '../types';

interface AlertsContextType {
  alerts: PriceAlert[];
  unreadCount: number;
  triggerAlert: (title: string, message: string, type: PriceAlert['type'], commodityId?: string) => void;
  markAsRead: (id: string) => void;
  toggleImportant: (id: string) => void;
}

const initialMockAlerts: PriceAlert[] = [
  { id: 'pa1', title: 'Tomato Prices Surge 10.5%', message: 'Tomato prices up sharply in major mandis due to supply shortage. Consider selling now.', type: 'price_up', timestamp: new Date(Date.now() - 30 * 60000).toISOString(), commodityId: '6', isImportant: false, read: false },
  { id: 'pa2', title: 'Best Time to Sell Wheat', message: 'Our AI predicts wheat prices will peak in next 2 weeks. Hold and sell at ₹2,450+.', type: 'best_sell', timestamp: new Date(Date.now() - 2 * 3600000).toISOString(), commodityId: '1', isImportant: true, read: false },
];

const AlertsContext = createContext<AlertsContextType>({
  alerts: [],
  unreadCount: 0,
  triggerAlert: () => {},
  markAsRead: () => {},
  toggleImportant: () => {},
});

export const useAlerts = () => useContext(AlertsContext);

export const AlertsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<PriceAlert[]>(initialMockAlerts);

  const triggerAlert = (title: string, message: string, type: PriceAlert['type'], commodityId?: string) => {
    // Create new alert object
    const newAlert: PriceAlert = {
      id: Date.now().toString(),
      title,
      message,
      type,
      commodityId,
      timestamp: new Date().toISOString(),
      isImportant: true,
      read: false,
    };

    // Add to top of local list
    setAlerts((prev) => [newAlert, ...prev]);

    // Trigger an in-app visible alert and vibrate so the user knows it happened
    Vibration.vibrate();
    Alert.alert(`🔔 ${title}`, message);
  };

  const markAsRead = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
  };

  const toggleImportant = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, isImportant: !a.isImportant } : a)));
  };

  const unreadCount = alerts.filter(a => !a.read).length;

  return (
    <AlertsContext.Provider value={{ alerts, unreadCount, triggerAlert, markAsRead, toggleImportant }}>
      {children}
    </AlertsContext.Provider>
  );
};
