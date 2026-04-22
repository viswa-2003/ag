import React, { useState, useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import {
  AuthStackParamList,
  RootTabParamList,
  MarketStackParamList,
  HomeStackParamList,
} from '../types';

// Auth Screens
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';

// Main Screens
import { HomeScreen } from '../screens/HomeScreen';
import { CropSelectScreen } from '../screens/CropSelectScreen';
import { PredictionResultScreen } from '../screens/PredictionResultScreen';
import { MarketScreen } from '../screens/MarketScreen';
import { CommodityDetailScreen } from '../screens/CommodityDetailScreen';
import { PredictionScreen } from '../screens/PredictionScreen';
import { AlertsScreen } from '../screens/AlertsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { ChatbotScreen } from '../screens/ChatbotScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const MarketStack = createNativeStackNavigator<MarketStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();

function AuthNavigator({ initialRoute }: { initialRoute: keyof AuthStackParamList }) {
  return (
    <AuthStack.Navigator 
      screenOptions={{ headerShown: false }} 
      initialRouteName={initialRoute}
    >
      <AuthStack.Screen name="Onboarding" component={OnboardingScreen} />
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
    </AuthStack.Navigator>
  );
}

function HomeStackNavigator() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Dashboard" component={HomeScreen} />
      <HomeStack.Screen name="CropSelect" component={CropSelectScreen} />
      <HomeStack.Screen name="PredictionResult" component={PredictionResultScreen} />
      <HomeStack.Screen name="Profile" component={ProfileScreen} />
      <HomeStack.Screen name="Chatbot" component={ChatbotScreen} />
    </HomeStack.Navigator>
  );
}

function MarketStackNavigator() {
  return (
    <MarketStack.Navigator screenOptions={{ headerShown: false }}>
      <MarketStack.Screen name="MarketList" component={MarketScreen} />
      <MarketStack.Screen name="CommodityDetail" component={CommodityDetailScreen} />
    </MarketStack.Navigator>
  );
}

const getTabIcon = (route: string, focused: boolean) => {
  const icons: Record<string, { active: any; inactive: any }> = {
    Home: { active: 'home', inactive: 'home-outline' },
    Market: { active: 'storefront', inactive: 'storefront-outline' },
    Predictions: { active: 'analytics', inactive: 'analytics-outline' },
    Alerts: { active: 'notifications', inactive: 'notifications-outline' },
  };
  return icons[route]?.[focused ? 'active' : 'inactive'] || 'ellipse';
};

function MainNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          const iconName = getTabIcon(route.name, focused);
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.tabBarBg,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 65,
          elevation: 0,
        },
        tabBarLabelStyle: {
          fontSize: Typography.caption,
          fontWeight: Typography.medium,
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeStackNavigator} />
      <Tab.Screen name="Market" component={MarketStackNavigator} />
      <Tab.Screen name="Predictions" component={PredictionScreen} />
      <Tab.Screen name="Alerts" component={AlertsScreen} />
    </Tab.Navigator>
  );
}

export const AppNavigator: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState<boolean | null>(null);

  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        const value = await AsyncStorage.getItem('hasSeenOnboarding');
        setShowOnboarding(value !== 'true');
      } catch (e) {
        setShowOnboarding(false);
      }
    };
    checkOnboarding();
  }, []);

  if (authLoading || showOnboarding === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? (
        <MainNavigator />
      ) : (
        <AuthNavigator initialRoute={showOnboarding ? 'Onboarding' : 'Login'} />
      )}
    </NavigationContainer>
  );
};
