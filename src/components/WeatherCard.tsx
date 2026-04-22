import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { WeatherData } from '../types';

interface Props {
  weather: WeatherData;
}

export const WeatherCard: React.FC<Props> = ({ weather }) => {
  if (!weather) return null;

  const impactColor =
    weather.impactLevel === 'positive' ? Colors.success :
    weather.impactLevel === 'negative' ? Colors.danger : Colors.warning;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.weatherIcon}>{weather.icon}</Text>
        <View style={styles.headerInfo}>
          {weather.location && (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.locationText}>{weather.location}</Text>
            </View>
          )}
          <Text style={styles.temp}>{weather.temperature}°C</Text>
          <Text style={styles.condition}>{weather.condition}</Text>
        </View>
        <View style={styles.humidityBox}>
          <Ionicons name="water-outline" size={14} color={Colors.info} />
          <Text style={styles.humidity}>{weather.humidity}%</Text>
        </View>
      </View>
      <View style={[styles.impactBox, { borderLeftColor: impactColor }]}>
        <View style={styles.impactHeader}>
          <Ionicons name="leaf-outline" size={14} color={impactColor} />
          <Text style={[styles.impactLabel, { color: impactColor }]}>Price Impact</Text>
        </View>
        <Text style={styles.impactText}>{weather.priceImpact}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  weatherIcon: { fontSize: 36, marginRight: Spacing.md },
  headerInfo: { flex: 1 },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
    gap: 4,
  },
  locationText: {
    color: Colors.textSecondary,
    fontSize: Typography.caption,
    fontWeight: Typography.medium,
  },
  temp: {
    color: Colors.textPrimary,
    fontSize: Typography.h1,
    fontWeight: Typography.bold,
  },
  condition: {
    color: Colors.textSecondary,
    fontSize: Typography.bodySmall,
  },
  humidityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(66,165,245,0.1)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    gap: 4,
  },
  humidity: {
    color: Colors.info,
    fontSize: Typography.bodySmall,
    fontWeight: Typography.semiBold,
  },
  impactBox: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: BorderRadius.sm,
    padding: Spacing.md,
    borderLeftWidth: 3,
  },
  impactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.xs,
  },
  impactLabel: {
    fontSize: Typography.label,
    fontWeight: Typography.semiBold,
  },
  impactText: {
    color: Colors.textSecondary,
    fontSize: Typography.bodySmall,
    lineHeight: 20,
  },
});
