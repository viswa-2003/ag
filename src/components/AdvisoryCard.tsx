import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { Advisory } from '../types';

interface Props {
  advisory: Advisory;
}

export const AdvisoryCard: React.FC<Props> = ({ advisory }) => {
  const config = {
    hold: { color: Colors.warning, icon: 'time-outline' as const, bg: 'rgba(255,167,38,0.12)' },
    sell: { color: Colors.success, icon: 'cash-outline' as const, bg: 'rgba(76,175,80,0.12)' },
    buy: { color: Colors.info, icon: 'cart-outline' as const, bg: 'rgba(66,165,245,0.12)' },
  }[advisory.action];

  return (
    <View style={[styles.card, { borderLeftColor: config.color }]}>
      <View style={styles.headerRow}>
        <View style={[styles.actionBadge, { backgroundColor: config.bg }]}>
          <Ionicons name={config.icon} size={16} color={config.color} />
          <Text style={[styles.actionText, { color: config.color }]}>
            {advisory.action.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.commodity}>{advisory.commodityName}</Text>
      </View>
      <Text style={styles.message}>{advisory.message}</Text>
      <Text style={styles.reason}>{advisory.reason}</Text>
      <View style={styles.footer}>
        <View style={styles.confidenceRow}>
          <View style={styles.confidenceBar}>
            <View style={[styles.confidenceFill, { width: `${advisory.confidence}%`, backgroundColor: config.color }]} />
          </View>
          <Text style={styles.confidenceText}>{advisory.confidence}%</Text>
        </View>
        <Text style={styles.timeframe}>⏱ {advisory.timeframe}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    marginBottom: Spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  actionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: 4,
    marginRight: Spacing.sm,
  },
  actionText: {
    fontSize: Typography.label,
    fontWeight: Typography.bold,
  },
  commodity: {
    color: Colors.textPrimary,
    fontSize: Typography.body,
    fontWeight: Typography.semiBold,
  },
  message: {
    color: Colors.accent,
    fontSize: Typography.h3,
    fontWeight: Typography.bold,
    marginBottom: Spacing.xs,
  },
  reason: {
    color: Colors.textSecondary,
    fontSize: Typography.bodySmall,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: Spacing.md,
  },
  confidenceBar: {
    flex: 1,
    height: 4,
    backgroundColor: Colors.inputBg,
    borderRadius: 2,
    marginRight: Spacing.sm,
  },
  confidenceFill: {
    height: 4,
    borderRadius: 2,
  },
  confidenceText: {
    color: Colors.textMuted,
    fontSize: Typography.caption,
  },
  timeframe: {
    color: Colors.textMuted,
    fontSize: Typography.caption,
  },
});
