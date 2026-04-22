import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, Dimensions, RefreshControl, TouchableOpacity } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { useMarket } from '../context/MarketContext';

const screenWidth = Dimensions.get('window').width;

export const PredictionScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { commodities, refreshing, refreshData, selectedState, selectedDistrict } = useMarket();

  const [activeFilter, setActiveFilter] = React.useState<'all' | 'up' | 'down' | 'high'>('all');

  const locationLabel = useMemo(() => {
    if (!selectedState) return 'National (India)';
    return selectedDistrict ? `${selectedDistrict}, ${selectedState}` : selectedState;
  }, [selectedState, selectedDistrict]);

  const filteredTop = useMemo(() => {
    let list = commodities.map((c) => {
      const lastPred = c.predictions[c.predictions.length - 1];
      const predChange = lastPred
        ? ((lastPred.price - c.currentPrice) / c.currentPrice) * 100
        : 0;
      const avgConfidence =
        c.predictions.reduce((sum, p) => sum + p.confidence, 0) / c.predictions.length;
      return {
        ...c,
        predictedPrice: lastPred?.price ?? c.currentPrice,
        predictedChange: predChange,
        avgConfidence: Math.round(avgConfidence * 10) / 10,
      };
    });

    if (activeFilter === 'up') list = list.filter(c => c.predictedChange > 0);
    if (activeFilter === 'down') list = list.filter(c => c.predictedChange < 0);
    if (activeFilter === 'high') list = list.filter(c => c.avgConfidence >= 85);

    return list.sort((a, b) => Math.abs(b.predictedChange) - Math.abs(a.predictedChange)).slice(0, 15);
  }, [commodities, activeFilter]);

  const barData = {
    labels: filteredTop.slice(0, 5).map((c) => c.name.split(' ')[0]),
    datasets: [
      {
        data: filteredTop.slice(0, 5).map((c) => Math.round(Math.abs(c.predictedChange) * 10) / 10),
      },
    ],
  };

  const hasChartData = barData.datasets[0].data.length > 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshData} />}
      >
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.title}>Predictions</Text>
            <View style={styles.locationBadge}>
              <Ionicons name="location" size={12} color={Colors.primary} />
              <Text style={styles.locationText} numberOfLines={1}>{locationLabel}</Text>
            </View>
          </View>
          <Text style={styles.subtitle}>AI-powered price forecasts for the next 7 days</Text>
        </View>

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chipContent}>
          <TouchableOpacity 
            style={[styles.chip, activeFilter === 'all' && styles.chipActive]} 
            onPress={() => setActiveFilter('all')}
          >
            <Text style={[styles.chipText, activeFilter === 'all' && styles.chipTextActive]}>All Crops</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.chip, activeFilter === 'up' && styles.chipActive]} 
            onPress={() => setActiveFilter('up')}
          >
            <Ionicons name="trending-up" size={14} color={activeFilter === 'up' ? '#fff' : Colors.success} style={{ marginRight: 4 }} />
            <Text style={[styles.chipText, activeFilter === 'up' && styles.chipTextActive]}>Trending Up</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.chip, activeFilter === 'down' && styles.chipActive]} 
            onPress={() => setActiveFilter('down')}
          >
            <Ionicons name="trending-down" size={14} color={activeFilter === 'down' ? '#fff' : Colors.danger} style={{ marginRight: 4 }} />
            <Text style={[styles.chipText, activeFilter === 'down' && styles.chipTextActive]}>Down Only</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.chip, activeFilter === 'high' && styles.chipActive]} 
            onPress={() => setActiveFilter('high')}
          >
            <Ionicons name="shield-checkmark" size={14} color={activeFilter === 'high' ? '#fff' : Colors.info} style={{ marginRight: 4 }} />
            <Text style={[styles.chipText, activeFilter === 'high' && styles.chipTextActive]}>High Conf.</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: Colors.successBg, borderLeftColor: Colors.success }]}>
            <Ionicons name="trending-up" size={18} color={Colors.success} />
            <Text style={styles.summaryValue}>
              {filteredTop.filter((c) => c.predictedChange > 0).length}
            </Text>
            <Text style={styles.summaryLabel}>Expected Rise</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: Colors.dangerBg, borderLeftColor: Colors.danger }]}>
            <Ionicons name="trending-down" size={18} color={Colors.danger} />
            <Text style={styles.summaryValue}>
              {filteredTop.filter((c) => c.predictedChange < 0).length}
            </Text>
            <Text style={styles.summaryLabel}>Expected Fall</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: Colors.infoBg, borderLeftColor: Colors.info }]}>
            <Ionicons name="sparkles" size={18} color={Colors.info} />
            <Text style={styles.summaryValue}>
              {filteredTop.length > 0 
                ? Math.round(filteredTop.reduce((s, c) => s + c.avgConfidence, 0) / filteredTop.length) 
                : 0}%
            </Text>
            <Text style={styles.summaryLabel}>Avg Conf.</Text>
          </View>
        </View>

        {/* Bar Chart */}
        {hasChartData && (
          <View style={styles.chartSection}>
            <Text style={styles.sectionTitle}>Volatility Impact (%)</Text>
            <BarChart
              data={barData}
              width={screenWidth - 40}
              height={180}
              yAxisLabel=""
              yAxisSuffix="%"
              chartConfig={{
                backgroundColor: Colors.card,
                backgroundGradientFrom: Colors.card,
                backgroundGradientTo: Colors.card,
                decimalPlaces: 1,
                color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
                barPercentage: 0.7,
                propsForBackgroundLines: {
                  strokeDasharray: '4',
                  stroke: Colors.border,
                },
              }}
              style={styles.chart}
              showValuesOnTopOfBars={true}
              fromZero={true}
            />
          </View>
        )}

        {/* Prediction Cards */}
        <View style={styles.predList}>
          <Text style={styles.sectionTitle}>Smart Intelligence Reports</Text>
          {filteredTop.length > 0 ? filteredTop.map((item) => {
            const isUp = item.predictedChange >= 0;
            const confColor = item.avgConfidence > 80 ? Colors.success : item.avgConfidence > 60 ? Colors.warning : Colors.danger;
            return (
              <TouchableOpacity
                key={item.id}
                style={styles.predCard}
                onPress={() => navigation.navigate('Market', {
                  screen: 'CommodityDetail',
                  params: { commodity: item }
                })}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cropInfo}>
                    <Text style={styles.predIcon}>{item.icon}</Text>
                    <View>
                      <Text style={styles.predName}>{item.name}</Text>
                      <Text style={styles.predCategory}>{item.category} • {item.unit.split('/')[1]}</Text>
                    </View>
                  </View>
                  <View style={[styles.trendBadge, { backgroundColor: isUp ? Colors.successBg : Colors.dangerBg }]}>
                    <Ionicons name={isUp ? 'trending-up' : 'trending-down'} size={12} color={isUp ? Colors.success : Colors.danger} />
                    <Text style={[styles.trendBadgeText, { color: isUp ? Colors.success : Colors.danger }]}>
                      {isUp ? '+' : ''}{item.predictedChange.toFixed(1)}%
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.pricePoint}>
                    <Text style={styles.priceLabel}>Current</Text>
                    <Text style={styles.priceValue}>₹{item.currentPrice.toLocaleString()}</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={16} color={Colors.border} />
                  <View style={styles.pricePoint}>
                    <Text style={styles.priceLabel}>Forecast</Text>
                    <Text style={[styles.priceValue, { color: Colors.primary }]}>₹{Math.round(item.predictedPrice).toLocaleString()}</Text>
                  </View>
                  <View style={styles.confSection}>
                    <View style={styles.confRow}>
                      <Text style={styles.confLabel}>Confidence</Text>
                      <Text style={[styles.confValue, { color: confColor }]}>{item.avgConfidence}%</Text>
                    </View>
                    <View style={styles.confBar}>
                      <View style={[styles.confFill, { width: `${item.avgConfidence}%`, backgroundColor: confColor }]} />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={48} color={Colors.border} />
              <Text style={styles.emptyText}>No predictions match this filter</Text>
            </View>
          )}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingTop: 50, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.sm,
  },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  title: { color: Colors.textPrimary, fontSize: Typography.h1, fontWeight: Typography.bold },
  locationBadge: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.infoBg,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: BorderRadius.full,
    maxWidth: '45%', gap: 4,
  },
  locationText: { color: Colors.info, fontSize: 11, fontWeight: Typography.semiBold },
  subtitle: { color: Colors.textSecondary, fontSize: Typography.bodySmall },
  
  // Chips
  chipScroll: { marginTop: Spacing.md, maxHeight: 45 },
  chipContent: { paddingHorizontal: Spacing.xl, gap: Spacing.sm },
  chip: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.card,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: BorderRadius.full,
    borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { color: Colors.textSecondary, fontSize: Typography.caption, fontWeight: Typography.medium },
  chipTextActive: { color: '#fff', fontWeight: Typography.bold },

  summaryRow: {
    flexDirection: 'row', paddingHorizontal: Spacing.xl, marginTop: Spacing.lg, gap: Spacing.sm,
  },
  summaryCard: {
    flex: 1, borderRadius: BorderRadius.md, padding: Spacing.sm,
    alignItems: 'center', borderLeftWidth: 3,
    borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  summaryValue: {
    color: Colors.textPrimary, fontSize: Typography.h3, fontWeight: Typography.bold, marginTop: 4,
  },
  summaryLabel: {
    color: Colors.textMuted, fontSize: 10, marginTop: 2, textAlign: 'center',
  },
  chartSection: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xl },
  sectionTitle: {
    color: Colors.textPrimary, fontSize: Typography.h3, fontWeight: Typography.bold, marginBottom: Spacing.sm,
  },
  chart: { borderRadius: BorderRadius.lg, backgroundColor: Colors.card, paddingRight: 40 },
  predList: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xl },
  
  predCard: {
    backgroundColor: Colors.card, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  cropInfo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  predIcon: { fontSize: 26 },
  predName: { color: Colors.textPrimary, fontSize: Typography.body, fontWeight: Typography.bold },
  predCategory: { color: Colors.textMuted, fontSize: Typography.caption },
  trendBadge: { 
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: BorderRadius.sm 
  },
  trendBadgeText: { fontSize: 12, fontWeight: Typography.bold },
  
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  pricePoint: { flex: 1 },
  priceLabel: { color: Colors.textMuted, fontSize: 10, textTransform: 'uppercase', marginBottom: 2 },
  priceValue: { color: Colors.textPrimary, fontSize: Typography.body, fontWeight: Typography.bold },
  
  confSection: { flex: 2 },
  confRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  confLabel: { color: Colors.textMuted, fontSize: 10 },
  confValue: { fontSize: 10, fontWeight: Typography.bold },
  confBar: { height: 4, backgroundColor: Colors.inputBg, borderRadius: 2, overflow: 'hidden' },
  confFill: { height: '100%', borderRadius: 2 },

  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: Colors.textMuted, marginTop: Spacing.md, fontSize: Typography.bodySmall },
});
