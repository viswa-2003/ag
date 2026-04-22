import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  FlatList,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { QuickActionCard } from '../components/QuickActionCard';
import { WeatherCard } from '../components/WeatherCard';
import { AdvisoryCard } from '../components/AdvisoryCard';
import { CommodityCard } from '../components/CommodityCard';
import { Advisory } from '../types';

import { weatherData } from '../data/weather';
import { getLiveWeatherAndLocation } from '../services/weatherService';

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { commodities, refreshing, refreshData } = useMarket();

  const topCrops = [...commodities]
    .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
    .slice(0, 6);

  const [weather, setWeather] = useState(weatherData);

  useEffect(() => {
    let mounted = true;
    getLiveWeatherAndLocation().then(data => {
      if (mounted && data) setWeather(data);
    });
    return () => { mounted = false; };
  }, []);

  // ── Dynamic Alerts from live commodity price changes ──────────
  const liveAlerts = useMemo(() => {
    return commodities
      .filter(c => Math.abs(c.changePercent) >= 1)
      .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
      .slice(0, 4)
      .map(c => {
        const isUp = c.changePercent > 0;
        return {
          id: c.id,
          title: isUp
            ? `${c.name} +${c.changePercent.toFixed(1)}%`
            : `${c.name} ${c.changePercent.toFixed(1)}%`,
          message: isUp
            ? `Now ₹${c.currentPrice.toLocaleString()} ${c.unit}, up from ₹${c.previousPrice.toLocaleString()}`
            : `Now ₹${c.currentPrice.toLocaleString()} ${c.unit}, down from ₹${c.previousPrice.toLocaleString()}`,
          type: isUp ? 'price_up' : 'price_down',
        };
      });
  }, [commodities]);

  // ── Dynamic Smart Advisory from live commodity prices ─────────
  const liveAdvisories = useMemo((): Advisory[] => {
    return commodities
      .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
      .slice(0, 5)
      .map(c => {
        let action: 'sell' | 'hold' | 'buy';
        let message: string;
        let reason: string;

        if (c.changePercent >= 5) {
          action = 'sell';
          message = 'Sell now — prices near peak';
          reason = `${c.name} up ${c.changePercent.toFixed(1)}% vs last session. Prices at high level; consider selling before correction.`;
        } else if (c.changePercent >= 1) {
          action = 'hold';
          message = 'Hold — momentum building';
          reason = `${c.name} gaining +${c.changePercent.toFixed(1)}%. Prices trending up; holding may yield better returns in 1–2 weeks.`;
        } else if (c.changePercent <= -5) {
          action = 'buy';
          message = 'Good time to buy at low';
          reason = `${c.name} down ${c.changePercent.toFixed(1)}%. Prices at recent low; may recover when supply normalises.`;
        } else if (c.changePercent <= -1) {
          action = 'hold';
          message = 'Hold — avoid panic selling';
          reason = `${c.name} dipped ${c.changePercent.toFixed(1)}%. Temporary decline; market may recover within a week.`;
        } else {
          action = 'hold';
          message = 'Stable — monitor closely';
          reason = `${c.name} prices are stable at ₹${c.currentPrice.toLocaleString()} ${c.unit}. No major movement expected soon.`;
        }

        const confidence = Math.min(95, 65 + Math.abs(c.changePercent) * 3);

        return {
          id: `adv-${c.id}`,
          commodityId: c.id,
          commodityName: c.name,
          action,
          message,
          reason,
          confidence: Math.round(confidence),
          timeframe: action === 'sell' ? 'Immediate' : action === 'buy' ? 'This week' : '1–2 weeks',
        };
      });
  }, [commodities]);

  const today = new Date();
  const greeting = today.getHours() < 12 ? 'Good Morning' : today.getHours() < 17 ? 'Good Afternoon' : 'Good Evening';
  const dateStr = today.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshData} colors={[Colors.primary]} />
        }
      >
        {/* Header */}
        <LinearGradient
          colors={['#2E7D32', '#4CAF50', '#A5D6A7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>
                {greeting}, {user?.displayName?.split(' ')[0] || 'Farmer'} 👨‍🌾
              </Text>
              <Text style={styles.date}>{dateStr}</Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('Alerts')}>
                <Ionicons name="notifications-outline" size={22} color="#fff" />
                {liveAlerts.length > 0 && <View style={styles.notifDot} />}
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.navigate('Profile')}>
                <View style={styles.headerAvatar}>
                  <Text style={styles.headerAvatarText}>
                    {user?.displayName?.charAt(0)?.toUpperCase() || 'F'}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActions}>
            <QuickActionCard icon="search" label="Check Price" color={Colors.primary} onPress={() => navigation.navigate('CropSelect')} />
            <QuickActionCard icon="storefront-outline" label="Markets" color={Colors.accent} onPress={() => navigation.navigate('Market')} />
            <QuickActionCard icon="analytics-outline" label="Predict" color={Colors.info} onPress={() => navigation.navigate('Predictions')} />
          </View>
        </LinearGradient>

        {/* Weather */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🌤 Weather & Impact</Text>
          <WeatherCard weather={weather} />
        </View>

        {/* Top Crops */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🔥 Today's Top Crops</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Market')}>
              <Text style={styles.seeAll}>See All →</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={topCrops}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <CommodityCard
                commodity={item}
                compact
                onPress={() =>
                  navigation.navigate('Market', {
                    screen: 'CommodityDetail',
                    params: { commodity: item },
                  })
                }
              />
            )}
          />
        </View>

        {/* Smart Advisory — driven by live prices */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💡 Smart Advisory</Text>
          {liveAdvisories.slice(0, 3).map((adv) => (
            <AdvisoryCard key={adv.id} advisory={adv} />
          ))}
        </View>

        {/* Recent Alerts — driven by live price changes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📢 Recent Alerts</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Alerts')}>
              <Text style={styles.seeAll}>View All →</Text>
            </TouchableOpacity>
          </View>
          {liveAlerts.length > 0 ? (
            liveAlerts.map((alert) => (
              <View key={alert.id} style={styles.alertMini}>
                <View style={[styles.alertIconBox, { backgroundColor: alert.type === 'price_up' ? Colors.successBg : Colors.dangerBg }]}>
                  <Ionicons
                    name={alert.type === 'price_up' ? 'trending-up' : 'trending-down'}
                    size={16}
                    color={alert.type === 'price_up' ? Colors.success : Colors.danger}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.alertMiniTitle} numberOfLines={1}>{alert.title}</Text>
                  <Text style={styles.alertMiniText} numberOfLines={1}>{alert.message}</Text>
                </View>
                <View style={[styles.alertBadge, { backgroundColor: alert.type === 'price_up' ? Colors.successBg : Colors.dangerBg }]}>
                  <Text style={[styles.alertBadgeText, { color: alert.type === 'price_up' ? Colors.success : Colors.danger }]}>
                    {alert.type === 'price_up' ? '▲ UP' : '▼ DOWN'}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.noAlerts}>
              <Ionicons name="checkmark-circle-outline" size={32} color={Colors.success} />
              <Text style={styles.noAlertsText}>All prices stable today</Text>
            </View>
          )}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
      <TouchableOpacity 
        style={styles.chatbotFab} 
        onPress={() => navigation.navigate('Chatbot')}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={[Colors.primary, Colors.primaryDark]}
          style={styles.chatbotFabContent}
        >
          <Ionicons name="chatbubble-ellipses" size={26} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingTop: 50,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    borderBottomLeftRadius: BorderRadius.xl,
    borderBottomRightRadius: BorderRadius.xl,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  greeting: { color: 'rgba(255,255,255,0.9)', fontSize: Typography.bodySmall, fontWeight: Typography.medium },
  date: { color: '#fff', fontSize: Typography.h2, fontWeight: Typography.bold, marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerIconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center', alignItems: 'center',
  },
  headerAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center',
  },
  headerAvatarText: { color: Colors.primary, fontSize: 13, fontWeight: Typography.bold },
  notifDot: {
    position: 'absolute', top: 10, right: 10,
    width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.danger,
    borderWidth: 1, borderColor: '#fff'
  },
  quickActions: { flexDirection: 'row', gap: Spacing.md },
  section: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.h3,
    fontWeight: Typography.bold,
    marginBottom: Spacing.md,
  },
  seeAll: {
    color: Colors.primary,
    fontSize: Typography.bodySmall,
    fontWeight: Typography.medium,
    marginBottom: Spacing.md,
  },
  alertMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  alertIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertMiniTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.bodySmall,
    fontWeight: Typography.semiBold,
  },
  alertMiniText: {
    color: Colors.textSecondary,
    fontSize: Typography.caption,
    marginTop: 2,
  },
  alertBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  alertBadgeText: {
    fontSize: 10,
    fontWeight: Typography.bold,
  },
  noAlerts: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  noAlertsText: {
    color: Colors.textMuted,
    fontSize: Typography.bodySmall,
  },
  chatbotFab: {
    position: 'absolute', bottom: 30, right: 20,
    width: 60, height: 60, borderRadius: 30,
    elevation: 8, shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10,
  },
  chatbotFabContent: {
    flex: 1, borderRadius: 30, justifyContent: 'center', alignItems: 'center',
  },
});
