import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { Market } from '../types';
import { useMarket } from '../context/MarketContext';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  market: Market;
  commodityId?: string;
}

export const MarketCard: React.FC<Props> = ({ market, commodityId }) => {
  const { commodities } = useMarket();
  const [expanded, setExpanded] = React.useState(false);
  const price = commodityId ? market.prices[commodityId] : undefined;

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <TouchableOpacity 
      style={[styles.card, market.isHighest && styles.cardHighest]}
      onPress={toggleExpand}
      activeOpacity={0.8}
    >
      {market.isHighest && (
        <View style={styles.highestBadge}>
          <Ionicons name="trophy" size={12} color="#fff" />
          <Text style={styles.highestText}>BEST PRICE</Text>
        </View>
      )}
      <View style={styles.row}>
        <View style={styles.info}>
          <Text style={styles.name}>{market.name}</Text>
          <Text style={styles.location}>
            {market.district}, {market.state}
          </Text>
          <View style={styles.distanceRow}>
            <Ionicons name="location-outline" size={13} color={Colors.textMuted} />
            <Text style={styles.distance}>{market.distance} km away</Text>
          </View>
        </View>
        <View style={styles.rightAction}>
          {price !== undefined ? (
            <View style={styles.priceBox}>
              <Text style={styles.price}>₹{price.toLocaleString()}</Text>
            </View>
          ) : (
            <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={20} color={Colors.textMuted} />
          )}
        </View>
      </View>

      {expanded && (
        <View style={styles.details}>
          <View style={styles.divider} />
          <Text style={styles.detailTitle}>In-Market Prices:</Text>
          {Object.entries(market.prices).map(([id, p]) => {
            const crop = commodities.find(c => c.id === id);
            if (!crop) return null;
            return (
              <View key={id} style={styles.priceRow}>
                <View style={styles.cropInfo}>
                  <Text style={styles.cropIcon}>{crop.icon}</Text>
                  <Text style={styles.cropName}>{crop.name}</Text>
                </View>
                <Text style={styles.cropPrice}>₹{p.toLocaleString()}</Text>
              </View>
            );
          })}
          {Object.keys(market.prices).length === 0 && (
            <Text style={styles.noData}>No specific price data for this mandi</Text>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },
  cardHighest: {
    borderColor: Colors.accent,
    borderWidth: 2,
  },
  highestBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.sm,
    position: 'absolute',
    top: -10,
    right: Spacing.lg,
    gap: 4,
    zIndex: 1,
  },
  highestText: {
    color: '#000',
    fontSize: 9,
    fontWeight: Typography.bold,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  info: { flex: 1 },
  name: {
    color: Colors.textPrimary,
    fontSize: Typography.body,
    fontWeight: Typography.semiBold,
  },
  location: {
    color: Colors.textSecondary,
    fontSize: Typography.bodySmall,
    marginTop: 2,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing.xs,
  },
  distance: {
    color: Colors.textMuted,
    fontSize: Typography.caption,
  },
  priceBox: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    minWidth: 80,
    alignItems: 'center',
  },
  price: {
    color: Colors.success,
    fontSize: Typography.h3,
    fontWeight: Typography.bold,
  },
  rightAction: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    minWidth: 40,
  },
  details: {
    marginTop: Spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: Spacing.md,
  },
  detailTitle: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: Typography.semiBold,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  cropInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cropIcon: {
    fontSize: 16,
  },
  cropName: {
    fontSize: 14,
    color: Colors.textPrimary,
  },
  cropPrice: {
    fontSize: 14,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
  },
  noData: {
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 4,
  },
});
