import React from 'react';
import './src/i18n';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import { AuthProvider } from './src/context/AuthContext';
import { MarketProvider } from './src/context/MarketContext';
import { AlertsProvider } from './src/context/AlertsContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      <AuthProvider>
        <MarketProvider>
          <AlertsProvider>
            <AppNavigator />
          </AlertsProvider>
        </MarketProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
