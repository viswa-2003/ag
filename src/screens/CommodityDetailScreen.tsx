import React, { useState } from 'react';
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
import { MarketStackParamList } from '../types';
import { useAlerts } from '../context/AlertsContext';
import { TextInput, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';

type ScreenRouteProp = RouteProp<MarketStackParamList, 'CommodityDetail'>;

export const CommodityDetailScreen: React.FC = () => {
  const route = useRoute<ScreenRouteProp>();
  const navigation = useNavigation();
  const { commodity } = route.params;
  const { triggerAlert } = useAlerts();

  const [alertModalVisible, setAlertModalVisible] = useState(false);
  const [targetPrice, setTargetPrice] = useState('');

  const changePercent = commodity.changePercent || 0;
  const isUp = changePercent >= 0;
  const history = commodity.history || [];
  const predictions = commodity.predictions || [];

  const prices = history.map((p) => p.price);
  const min = prices.length > 0 ? Math.min(...prices) : 0;
  const max = prices.length > 0 ? Math.max(...prices) : 0;
  const avg = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;

  const lastPrediction = predictions.length > 0 ? predictions[predictions.length - 1] : undefined;
  const predictedChange = lastPrediction && commodity.currentPrice > 0
    ? ((lastPrediction.price - commodity.currentPrice) / commodity.currentPrice) * 100
    : 0;

  const handleSetAlert = () => {
    const price = parseFloat(targetPrice);
    if (isNaN(price) || price <= 0) {
      Alert.alert('Invalid Price', 'Please enter a valid target price.');
      return;
    }
    setAlertModalVisible(false);
    
    // Auto-triggering the alert for demonstration purposes (as requested in plan)
    // Normally, the backend or background service would compare currentPrice vs targetPrice.
    triggerAlert(
      `${commodity.name} Alert Triggered!`,
      `Price has reached your target of ₹${price.toLocaleString()}. Time to act!`,
      commodity.currentPrice < price ? 'price_up' : 'price_down',
      commodity.id
    );
    
    Alert.alert('Alert Set!', `A push notification will trigger testing simulating the price reaching ₹${price}.`);
    setTargetPrice('');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={['#2E7D32', '#4CAF50', '#A5D6A7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.topHeader}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.alertBtn} onPress={() => setAlertModalVisible(true)}>
              <Ionicons name="notifications-outline" size={20} color="#fff" />
              <Text style={styles.alertBtnText}>Set Alert</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.headerContent}>
            <Text style={styles.icon}>{commodity.icon}</Text>
            <View style={styles.headerInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.name}>{commodity.name}</Text>
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              </View>
              <Text style={styles.category}>{commodity.category} • {commodity.unit}</Text>
            </View>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.currentPrice}>₹{commodity.currentPrice.toLocaleString()}</Text>
            <View style={[styles.changeBadge, { backgroundColor: isUp ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.25)' }]}>
              <Ionicons
                name={isUp ? 'trending-up' : 'trending-down'}
                size={16}
                color="#fff"
              />
              <Text style={styles.changeText}>
                {isUp ? '+' : ''}{changePercent.toFixed(2)}%
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Chart */}
        <View style={styles.chartSection}>
          <Text style={styles.sectionTitle}>Price Trend (30D + 7D Forecast)</Text>
          <PriceChart history={history} predictions={predictions} />
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: Colors.dangerBg }]}>
            <Text style={styles.statLabel}>30D Low</Text>
            <Text style={[styles.statValue, { color: Colors.danger }]}>₹{min.toLocaleString()}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: Colors.successBg }]}>
            <Text style={styles.statLabel}>30D High</Text>
            <Text style={[styles.statValue, { color: Colors.success }]}>₹{max.toLocaleString()}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: Colors.infoBg }]}>
            <Text style={styles.statLabel}>30D Avg</Text>
            <Text style={styles.statValue}>₹{Math.round(avg).toLocaleString()}</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: Colors.warningBg }]}>
            <Text style={styles.statLabel}>7D Forecast</Text>
            <Text style={[styles.statValue, { color: predictedChange >= 0 ? Colors.success : Colors.danger }]}>
              {predictedChange >= 0 ? '+' : ''}{predictedChange.toFixed(1)}%
            </Text>
          </View>
        </View>

        {/* API Price Data */}
        <View style={styles.apiDataSection}>
          <Text style={styles.sectionTitle}>📈 Regional Live Prices (API)</Text>
          <View style={styles.apiDataCard}>
            <View style={styles.apiRow}>
               <Text style={styles.apiLabel}>Modal Price:</Text>
               <Text style={styles.apiValue}>₹{commodity.modalPrice ? commodity.modalPrice.toLocaleString() : '--'}</Text>
            </View>
            <View style={styles.apiRow}>
               <Text style={styles.apiLabel}>Average Price:</Text>
               <Text style={styles.apiValue}>₹{commodity.currentPrice.toLocaleString()}</Text>
            </View>
            <View style={[styles.apiRow, { borderBottomWidth: 0 }]}>
               <Text style={styles.apiLabel}>Price Range:</Text>
               <Text style={styles.apiValue}>
                 {commodity.minPrice && commodity.maxPrice 
                   ? `₹${commodity.minPrice.toLocaleString()} - ₹${commodity.maxPrice.toLocaleString()}` 
                   : '--'}
               </Text>
            </View>
          </View>
        </View>

        {/* Prediction Details */}
        <View style={styles.predSection}>
          <Text style={styles.sectionTitle}>📊 AI Prediction Breakdown</Text>
          {predictions.map((pred, i) => (
            <View key={i} style={styles.predRow}>
              <Text style={styles.predDate}>
                {new Date(pred.date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
              </Text>
              <Text style={styles.predPrice}>₹{pred.price.toLocaleString()}</Text>
              <View style={styles.confidenceBar}>
                <View style={[styles.confidenceFill, { width: `${pred.confidence}%` }]} />
              </View>
              <Text style={styles.predConfidence}>{pred.confidence}%</Text>
            </View>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Target Price Modal */}
      <Modal visible={alertModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%' }}>
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Set Price Alert</Text>
                <TouchableOpacity onPress={() => setAlertModalVisible(false)}>
                  <Ionicons name="close-circle" size={28} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalSubtitle}>Current {commodity.name} price: ₹{commodity.currentPrice}</Text>
              
              <View style={styles.inputBox}>
                <Text style={styles.currencyPrefix}>₹</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="Enter target price..."
                  keyboardType="numeric"
                  value={targetPrice}
                  onChangeText={setTargetPrice}
                  autoFocus
                />
              </View>

              <TouchableOpacity style={styles.saveAlertBtn} onPress={handleSetAlert}>
                <Text style={styles.saveAlertBtnText}>Save Target Alert</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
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
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  alertBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: Spacing.md, paddingVertical: 6,
    borderRadius: BorderRadius.full, gap: 6,
  },
  alertBtnText: { color: '#fff', fontSize: Typography.bodySmall, fontWeight: Typography.semiBold },
  headerContent: { flexDirection: 'row', alignItems: 'center' },
  icon: { fontSize: 42, marginRight: Spacing.md },
  headerInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  name: { color: '#fff', fontSize: Typography.h1, fontWeight: Typography.bold },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, gap: 4,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ADE80' },
  liveText: { color: '#fff', fontSize: 10, fontWeight: Typography.bold, letterSpacing: 0.5 },
  category: { color: 'rgba(255,255,255,0.8)', fontSize: Typography.body, marginTop: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.lg },
  currentPrice: { color: '#fff', fontSize: 36, fontWeight: Typography.bold, marginRight: Spacing.md },
  changeBadge: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  changeText: { fontSize: Typography.body, fontWeight: Typography.semiBold, marginLeft: Spacing.xs, color: '#fff' },
  chartSection: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl },
  sectionTitle: {
    color: Colors.textPrimary, fontSize: Typography.h3, fontWeight: Typography.bold, marginBottom: Spacing.md,
  },
  statsGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: Spacing.lg, marginTop: Spacing.xxl, gap: Spacing.sm,
  },
  statCard: {
    borderRadius: BorderRadius.md, padding: Spacing.lg, width: '48%',
    borderWidth: 1, borderColor: Colors.border, flexGrow: 1,
  },
  statLabel: { color: Colors.textMuted, fontSize: Typography.caption, marginBottom: Spacing.xs },
  statValue: { color: Colors.textPrimary, fontSize: Typography.h2, fontWeight: Typography.bold },
  predSection: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl },
  predRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: BorderRadius.sm,
    padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  predDate: { color: Colors.textSecondary, fontSize: Typography.bodySmall, width: 80 },
  predPrice: { color: Colors.textPrimary, fontSize: Typography.body, fontWeight: Typography.semiBold, width: 80 },
  confidenceBar: {
    flex: 1, height: 6, backgroundColor: Colors.inputBg, borderRadius: 3, marginHorizontal: Spacing.sm,
  },
  confidenceFill: { height: 6, backgroundColor: Colors.primary, borderRadius: 3 },
  predConfidence: { color: Colors.primary, fontSize: Typography.caption, width: 40, textAlign: 'right' },
  apiDataSection: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl },
  apiDataCard: { backgroundColor: Colors.card, borderRadius: BorderRadius.md, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border },
  apiRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  apiLabel: { color: Colors.textSecondary, fontSize: Typography.body },
  apiValue: { color: Colors.textPrimary, fontSize: Typography.body, fontWeight: Typography.semiBold },

  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: Spacing.xl },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: Typography.h2, fontWeight: Typography.bold, color: Colors.textPrimary },
  modalSubtitle: { fontSize: Typography.bodySmall, color: Colors.textSecondary, marginTop: Spacing.xs, marginBottom: Spacing.lg },
  inputBox: { 
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: '#F8FAFC', borderRadius: BorderRadius.md, 
    borderWidth: 1, borderColor: Colors.border, 
    paddingHorizontal: Spacing.md, paddingVertical: 12, marginBottom: Spacing.xl 
  },
  currencyPrefix: { fontSize: Typography.h3, color: Colors.textSecondary, marginRight: 8, fontWeight: Typography.bold },
  priceInput: { flex: 1, fontSize: Typography.h3, color: Colors.textPrimary, fontWeight: Typography.bold },
  saveAlertBtn: { 
    backgroundColor: Colors.primary, paddingVertical: 14, 
    borderRadius: BorderRadius.md, alignItems: 'center' 
  },
  saveAlertBtnText: { color: '#fff', fontSize: Typography.body, fontWeight: Typography.bold },
});
