import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { PriceAlert } from '../types';

interface Props {
  alert: PriceAlert;
  onToggleImportant?: () => void;
}

const typeConfig: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  price_up: { icon: 'trending-up', color: Colors.success },
  price_down: { icon: 'trending-down', color: Colors.danger },
  prediction: { icon: 'analytics', color: Colors.accent },
  best_sell: { icon: 'cash', color: Colors.success },
  weather: { icon: 'cloudy', color: Colors.info },
  market: { icon: 'storefront', color: Colors.warning },
};

export const AlertCard: React.FC<Props> = ({ alert, onToggleImportant }) => {
  const config = typeConfig[alert.type] || typeConfig.prediction;

  const timeAgo = (() => {
    const diff = Date.now() - new Date(alert.timestamp).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  })();

  return (
    <View style={[styles.card, !alert.read && styles.unread]}>
      <View style={[styles.iconBox, { backgroundColor: `${config.color}20` }]}>
        <Ionicons name={config.icon} size={20} color={config.color} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{alert.title}</Text>
        <Text style={styles.message} numberOfLines={2}>{alert.message}</Text>
        <Text style={styles.time}>{timeAgo}</Text>
      </View>
      <TouchableOpacity onPress={onToggleImportant} style={styles.starBtn}>
        <Ionicons
          name={alert.isImportant ? 'star' : 'star-outline'}
          size={18}
          color={alert.isImportant ? Colors.accent : Colors.textMuted}
        />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  unread: {
    borderLeftColor: Colors.primary,
    borderLeftWidth: 3,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  content: { flex: 1 },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.body,
    fontWeight: Typography.semiBold,
  },
  message: {
    color: Colors.textSecondary,
    fontSize: Typography.bodySmall,
    marginTop: 2,
  },
  time: {
    color: Colors.textMuted,
    fontSize: Typography.caption,
    marginTop: Spacing.xs,
  },
  starBtn: {
    padding: Spacing.xs,
    justifyContent: 'center',
  },
});
