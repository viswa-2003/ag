import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { useMarket } from '../context/MarketContext';
import { SearchBar } from '../components/SearchBar';
import { CategoryChips } from '../components/CategoryChips';
import { Commodity } from '../types';

export const CropSelectScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { commodities, categories } = useMarket();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const filtered = useMemo(() => {
    let result = commodities;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
      );
    }
    if (selectedCategory) {
      result = result.filter((c) => c.category === selectedCategory);
    }
    return result;
  }, [search, selectedCategory]);

  const handleSelect = (commodity: Commodity) => {
    navigation.navigate('PredictionResult', { commodity });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Select Crop</Text>
        <Text style={styles.subtitle}>Choose a crop to get price prediction</Text>
      </View>

      <View style={styles.searchBox}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search crops..." />
      </View>

      <CategoryChips
        categories={categories}
        selected={selectedCategory}
        onSelect={setSelectedCategory}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={3}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.cropCard}
            onPress={() => handleSelect(item)}
            activeOpacity={0.7}
          >
            <Text style={styles.cropIcon}>{item.icon}</Text>
            <Text style={styles.cropName} numberOfLines={1}>{item.name}</Text>
            <Text style={styles.cropPrice}>₹{item.currentPrice.toLocaleString()}</Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyText}>No crops found</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingTop: 50,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  backBtn: { marginBottom: Spacing.sm },
  backIcon: { color: Colors.primary, fontSize: 22, fontWeight: Typography.bold },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.h1,
    fontWeight: Typography.bold,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.bodySmall,
    marginTop: Spacing.xs,
  },
  searchBox: { paddingHorizontal: Spacing.xl },
  grid: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 30,
  },
  cropCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    margin: Spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 110,
    justifyContent: 'center',
  },
  cropIcon: { fontSize: 32, marginBottom: Spacing.xs },
  cropName: {
    color: Colors.textPrimary,
    fontSize: Typography.bodySmall,
    fontWeight: Typography.medium,
    textAlign: 'center',
  },
  cropPrice: {
    color: Colors.accent,
    fontSize: Typography.caption,
    fontWeight: Typography.semiBold,
    marginTop: 4,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.md },
  emptyText: { color: Colors.textMuted, fontSize: Typography.body },
});
