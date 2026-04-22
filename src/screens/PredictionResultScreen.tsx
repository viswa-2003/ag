import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { PriceChart } from '../components/PriceChart';
import { AdvisoryCard } from '../components/AdvisoryCard';
import { MarketCard } from '../components/MarketCard';
import { getAdvisoryForCommodity } from '../data/advisories';
import { useMarket } from '../context/MarketContext';
import { HomeStackParamList } from '../types';

type ScreenRouteProp = RouteProp<HomeStackParamList, 'PredictionResult'>;

export const PredictionResultScreen: React.FC = () => {
  const route = useRoute<ScreenRouteProp>();
  const navigation = useNavigation();
  const { commodity } = route.params;
  const { markets: allMarkets } = useMarket();

  const predictions = commodity.predictions;
  const history = commodity.history;
  const advisory = getAdvisoryForCommodity(commodity.id);
  const markets = allMarkets
    .filter(m => m.prices && m.prices[commodity.id])
    .sort((a, b) => b.prices[commodity.id] - a.prices[commodity.id])
    .slice(0, 3);

  const lastPred = predictions[predictions.length - 1];
  const firstPred = predictions[0];
  const predRange = lastPred && firstPred
    ? `₹${Math.min(firstPred.price, lastPred.price).toLocaleString()} — ₹${Math.max(firstPred.price, lastPred.price).toLocaleString()}`
    : `₹${commodity.currentPrice.toLocaleString()}`;

  const predChange = lastPred
    ? ((lastPred.price - commodity.currentPrice) / commodity.currentPrice) * 100
    : 0;
  const trend = predChange > 1 ? 'Rising' : predChange < -1 ? 'Falling' : 'Stable';
  const trendColor = trend === 'Rising' ? Colors.success : trend === 'Falling' ? Colors.danger : Colors.warning;
  const trendIcon = trend === 'Rising' ? '📈' : trend === 'Falling' ? '📉' : '➡️';

  const avgConfidence = predictions.length > 0
    ? Math.round(predictions.reduce((s, p) => s + p.confidence, 0) / predictions.length)
    : 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={['#2E7D32', '#4CAF50', '#A5D6A7']}
          style={styles.header}
        >
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>

          <View style={styles.cropInfo}>
            <Text style={styles.cropIcon}>{commodity.icon}</Text>
            <Text style={styles.cropName}>{commodity.name}</Text>
            <Text style={styles.cropMeta}>{commodity.category} • {commodity.unit}</Text>
          </View>

          {/* BIG Price Prediction */}
          <View style={styles.predictionBox}>
            <Text style={styles.predLabel}>7-Day Price Prediction</Text>
            <Text style={styles.predPrice}>{predRange}</Text>
            <View style={[styles.trendBadge, { backgroundColor: `${trendColor}20` }]}>
              <Text style={{ fontSize: 16 }}>{trendIcon}</Text>
              <Text style={[styles.trendText, { color: trendColor }]}>
                {trend} • {predChange >= 0 ? '+' : ''}{predChange.toFixed(1)}%
              </Text>
            </View>
          </View>

          {/* Confidence */}
          <View style={styles.confidenceRow}>
            <Text style={styles.confLabel}>AI Confidence</Text>
            <View style={styles.confBar}>
              <View style={[styles.confFill, { width: `${avgConfidence}%` }]} />
            </View>
            <Text style={styles.confValue}>{avgConfidence}%</Text>
          </View>
        </LinearGradient>

        {/* Best Time to Sell */}
        {advisory && (
          <View style={styles.bestSellBox}>
            <Ionicons name="time" size={20} color={Colors.accent} />
            <View style={styles.bestSellInfo}>
              <Text style={styles.bestSellTitle}>⭐ Best Time to Sell</Text>
              <Text style={styles.bestSellText}>{advisory.message}</Text>
            </View>
          </View>
        )}

        {/* Chart */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Price Trend</Text>
          <PriceChart history={history} predictions={predictions} />
        </View>

        {/* Advisory */}
        {advisory && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>💡 Smart Advisory</Text>
            <AdvisoryCard advisory={advisory} />
          </View>
        )}

        {/* Top Markets */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏪 Best Markets</Text>
          {markets.map((m) => (
            <MarketCard key={m.id} market={m} commodityId={commodity.id} />
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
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
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.md,
  },
  cropInfo: { alignItems: 'center', marginBottom: Spacing.xl },
  cropIcon: { fontSize: 48, marginBottom: Spacing.sm },
  cropName: { color: '#fff', fontSize: Typography.h1, fontWeight: Typography.bold },
  cropMeta: { color: 'rgba(255,255,255,0.8)', fontSize: Typography.body, marginTop: 2 },
  predictionBox: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  predLabel: { color: 'rgba(255,255,255,0.85)', fontSize: Typography.bodySmall, marginBottom: Spacing.sm },
  predPrice: { color: '#fff', fontSize: 32, fontWeight: Typography.bold, marginBottom: Spacing.md },
  trendBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full, gap: Spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  trendText: { fontSize: Typography.body, fontWeight: Typography.bold },
  confidenceRow: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: Spacing.lg, gap: Spacing.sm,
  },
  confLabel: { color: 'rgba(255,255,255,0.7)', fontSize: Typography.caption, width: 80 },
  confBar: {
    flex: 1, height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 3,
  },
  confFill: { height: 6, backgroundColor: '#fff', borderRadius: 3 },
  confValue: { color: '#fff', fontSize: Typography.bodySmall, fontWeight: Typography.semiBold, width: 40, textAlign: 'right' },
  bestSellBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.warningBg,
    borderRadius: BorderRadius.md, padding: Spacing.lg,
    marginHorizontal: Spacing.xl, marginTop: Spacing.xl,
    borderWidth: 1, borderColor: '#F59E0B30', gap: Spacing.md,
  },
  bestSellInfo: { flex: 1 },
  bestSellTitle: { color: '#92400E', fontSize: Typography.body, fontWeight: Typography.bold },
  bestSellText: { color: Colors.textSecondary, fontSize: Typography.bodySmall, marginTop: 2 },
  section: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl },
  sectionTitle: {
    color: Colors.textPrimary, fontSize: Typography.h3, fontWeight: Typography.bold, marginBottom: Spacing.md,
  },
});
