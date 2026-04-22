import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { Commodity } from '../types';

interface Props {
  commodity: Commodity;
  onPress: () => void;
  compact?: boolean;
}

export const CommodityCard: React.FC<Props> = ({ commodity, onPress, compact }) => {
  const isUp = commodity.changePercent >= 0;

  if (compact) {
    return (
      <TouchableOpacity
        style={styles.compactCard}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <Text style={styles.icon}>{commodity.icon}</Text>
        <Text style={styles.compactName} numberOfLines={1}>
          {commodity.name}
        </Text>
        <Text style={styles.compactPrice}>
          ₹{commodity.currentPrice.toLocaleString()}
        </Text>
        <View
          style={[
            styles.badge,
            { backgroundColor: isUp ? 'rgba(76,175,80,0.15)' : 'rgba(239,83,80,0.15)' },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: isUp ? Colors.success : Colors.danger },
            ]}
          >
            {isUp ? '▲' : '▼'} {Math.abs(commodity.changePercent).toFixed(1)}%
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.leftSection}>
        <Text style={styles.iconLarge}>{commodity.icon}</Text>
        <View style={styles.info}>
          <Text style={styles.name}>{commodity.name}</Text>
          <Text style={styles.category}>{commodity.category}</Text>
        </View>
      </View>
      <View style={styles.rightSection}>
        <Text style={styles.price}>₹{commodity.currentPrice.toLocaleString()}</Text>
        <Text style={styles.unit}>per {commodity.unit}</Text>
        <View
          style={[
            styles.badge,
            { 
              backgroundColor: isUp ? '#F0FDF4' : '#FEF2F2',
              borderColor: isUp ? '#BBF7D0' : '#FECACA',
            },
          ]}
        >
          <Ionicons 
            name={isUp ? 'trending-up' : 'trending-down'} 
            size={12} 
            color={isUp ? Colors.success : Colors.danger} 
            style={{ marginRight: 4 }}
          />
          <Text
            style={[
              styles.badgeText,
              { color: isUp ? Colors.success : Colors.danger },
            ]}
          >
            {isUp ? '+' : ''}{commodity.changePercent.toFixed(1)}%
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconLarge: {
    fontSize: 32,
    marginRight: Spacing.md,
  },
  info: {
    flex: 1,
  },
  name: {
    color: Colors.textPrimary,
    fontSize: Typography.body,
    fontWeight: Typography.semiBold,
  },
  category: {
    color: Colors.textMuted,
    fontSize: Typography.caption,
    marginTop: 2,
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  price: {
    color: Colors.textPrimary,
    fontSize: Typography.h3,
    fontWeight: Typography.bold,
  },
  unit: {
    color: Colors.textMuted,
    fontSize: Typography.caption,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  badgeText: {
    fontSize: Typography.label,
    fontWeight: Typography.semiBold,
  },
  // Compact styles
  compactCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginRight: Spacing.md,
    alignItems: 'center',
    width: 120,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  icon: {
    fontSize: 28,
    marginBottom: Spacing.xs,
  },
  compactName: {
    color: Colors.textPrimary,
    fontSize: Typography.bodySmall,
    fontWeight: Typography.medium,
    marginBottom: Spacing.xs,
    textAlign: 'center',
  },
  compactPrice: {
    color: Colors.accent,
    fontSize: Typography.body,
    fontWeight: Typography.bold,
    marginBottom: Spacing.xs,
  },
});
