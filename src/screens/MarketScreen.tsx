import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  StatusBar,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { useMarket } from '../context/MarketContext';
import { CommodityCard } from '../components/CommodityCard';
import { MarketCard } from '../components/MarketCard';
import { SearchBar } from '../components/SearchBar';
import { CategoryChips } from '../components/CategoryChips';
import { MarketStackParamList } from '../types';

type NavigationProp = NativeStackNavigationProp<MarketStackParamList, 'MarketList'>;
type ViewMode = 'commodities' | 'markets';

export const MarketScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const {
    commodities, markets, categories, allStates, availableDistricts,
    selectedState, selectedDistrict, setSelectedState, setSelectedDistrict,
    loading, filterLoading, refreshing, refreshData, lastUpdated, error,
  } = useMarket();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('commodities');
  const [sortMarket, setSortMarket] = useState<'price' | 'distance'>('price');

  // Modal states
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [districtModalVisible, setDistrictModalVisible] = useState(false);
  const [modalSearch, setModalSearch] = useState('');

  // Filtered modal lists
  const filteredStates = useMemo(() => {
    if (!modalSearch.trim()) return allStates;
    const q = modalSearch.toLowerCase();
    return allStates.filter(s => s.toLowerCase().includes(q));
  }, [allStates, modalSearch]);

  const filteredDistricts = useMemo(() => {
    if (!modalSearch.trim()) return availableDistricts;
    const q = modalSearch.toLowerCase();
    return availableDistricts.filter(d => d.toLowerCase().includes(q));
  }, [availableDistricts, modalSearch]);

  // Filtered commodity list
  const filteredCommodities = useMemo(() => {
    let result = commodities;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(c => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q));
    }
    if (selectedCategory) result = result.filter(c => c.category === selectedCategory);
    return result;
  }, [commodities, search, selectedCategory]);

  // Sorted market list
  const sortedMarkets = useMemo(() => {
    if (sortMarket === 'price') {
      return [...markets].sort((a, b) =>
        Object.values(b.prices || {}).reduce((s, v) => s + v, 0) -
        Object.values(a.prices || {}).reduce((s, v) => s + v, 0)
      );
    }
    return [...markets].sort((a, b) => a.distance - b.distance);
  }, [markets, sortMarket]);

  const handleSelectState = (state: string) => {
    setStateModalVisible(false);
    setModalSearch('');
    setSelectedState(state);
  };

  const handleSelectDistrict = (district: string) => {
    setDistrictModalVisible(false);
    setModalSearch('');
    setSelectedDistrict(district);
  };

  // ─── Picker Modal ──────────────────────────────────────────────
  const renderPickerModal = (
    visible: boolean,
    onClose: () => void,
    title: string,
    data: string[],
    onSelect: (item: string) => void,
    currentValue: string,
  ) => (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={() => { onClose(); setModalSearch(''); }}>
              <Ionicons name="close-circle" size={28} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={styles.modalSearchBox}>
            <Ionicons name="search" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.modalSearchInput}
              placeholder={`Search ${title.toLowerCase()}...`}
              placeholderTextColor={Colors.textMuted}
              value={modalSearch}
              onChangeText={setModalSearch}
              selectionColor={Colors.primary}
              autoFocus
            />
          </View>

          {/* List */}
          <FlatList
            data={data}
            keyExtractor={(item) => item}
            renderItem={({ item }) => {
              const isSelected = item === currentValue;
              return (
                <TouchableOpacity
                  style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                  onPress={() => onSelect(item)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                    {item}
                  </Text>
                  {isSelected && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
                </TouchableOpacity>
              );
            }}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyText}>No results found</Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );

  // ─── Main Render ───────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🏪 Market Prices</Text>
        <Text style={styles.subtitle}>
          {lastUpdated
            ? `Updated: ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : 'Live mandi rates across India'}
        </Text>
      </View>

      {/* ── Region Selector ─────────────────────────────────────── */}
      <View style={styles.regionSelector}>
        <View style={styles.regionRow}>
          {/* State Dropdown */}
          <TouchableOpacity
            style={styles.dropdownBtn}
            onPress={() => setStateModalVisible(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="location" size={18} color={Colors.primary} />
            <Text style={styles.dropdownBtnText} numberOfLines={1}>
              {selectedState || 'Select State'}
            </Text>
            <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
          </TouchableOpacity>

          {/* District Dropdown */}
          <TouchableOpacity
            style={[styles.dropdownBtn, !selectedState && styles.dropdownBtnDisabled]}
            onPress={() => selectedState && setDistrictModalVisible(true)}
            activeOpacity={selectedState ? 0.7 : 1}
          >
            <Ionicons name="business" size={18} color={selectedState ? Colors.primary : Colors.textMuted} />
            <Text
              style={[styles.dropdownBtnText, !selectedState && styles.dropdownBtnTextDisabled]}
              numberOfLines={1}
            >
              {selectedDistrict || (selectedState ? 'All Districts' : 'Select State First')}
            </Text>
            <Ionicons name="chevron-down" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Active filter badges */}
        {selectedState ? (
          <View style={styles.activeBadgesRow}>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>📍 {selectedState}</Text>
              {selectedDistrict ? (
                <Text style={styles.activeBadgeText}> → {selectedDistrict}</Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={() => setSelectedState('')}
              style={styles.clearBtn}
            >
              <Ionicons name="close" size={14} color={Colors.danger} />
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* ── Loading / Error / Content ───────────────────────────── */}
      {loading && !refreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching market prices...</Text>
        </View>
      ) : (
        <>
          {/* Filter loading overlay */}
          {filterLoading && (
            <View style={styles.filterLoadingBar}>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.filterLoadingText}>Loading {selectedDistrict || selectedState} data...</Text>
            </View>
          )}

          {/* Error banner */}
          {error && (
            <View style={styles.errorBanner}>
              <Ionicons name="warning" size={16} color="#fff" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* View Tabs */}
          <View style={styles.tabContainer}>
            <View style={styles.tabRow}>
              <TouchableOpacity
                style={[styles.tab, viewMode === 'commodities' && styles.tabActive]}
                onPress={() => setViewMode('commodities')}
              >
                <Ionicons name="leaf" size={16} color={viewMode === 'commodities' ? '#fff' : Colors.textMuted} style={{ marginRight: 4 }} />
                <Text style={[styles.tabText, viewMode === 'commodities' && styles.tabTextActive]}>
                  Crops ({filteredCommodities.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tab, viewMode === 'markets' && styles.tabActive]}
                onPress={() => setViewMode('markets')}
              >
                <Ionicons name="storefront" size={16} color={viewMode === 'markets' ? '#fff' : Colors.textMuted} style={{ marginRight: 4 }} />
                <Text style={[styles.tabText, viewMode === 'markets' && styles.tabTextActive]}>
                  Markets ({sortedMarkets.length})
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Content */}
          {viewMode === 'commodities' ? (
            <>
              <View style={styles.searchBox}>
                <SearchBar value={search} onChangeText={setSearch} placeholder="Search crops..." />
              </View>
              <CategoryChips categories={categories} selected={selectedCategory} onSelect={setSelectedCategory} />
              <FlatList
                data={filteredCommodities}
                keyExtractor={(item) => item.id}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshData} colors={[Colors.primary]} />}
                renderItem={({ item }) => (
                  <CommodityCard
                    commodity={item}
                    onPress={() => navigation.navigate('CommodityDetail', { commodity: item })}
                  />
                )}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.empty}>
                    <Ionicons name="leaf-outline" size={56} color={Colors.border} />
                    <Text style={styles.emptyTitle}>No crops found</Text>
                    <Text style={styles.emptyText}>
                      {selectedState
                        ? `No price data available for ${selectedDistrict || selectedState}`
                        : 'Select a state to view crop prices'}
                    </Text>
                    {selectedState ? (
                      <TouchableOpacity onPress={() => setSelectedState('')} style={styles.resetBtn}>
                        <Text style={styles.resetBtnText}>Reset filters</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity onPress={() => setStateModalVisible(true)} style={styles.resetBtn}>
                        <Text style={styles.resetBtnText}>Select a State</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                }
              />
            </>
          ) : (
            <>
              <View style={styles.sortRow}>
                <Text style={styles.sortLabel}>Sort:</Text>
                <TouchableOpacity
                  style={[styles.sortBtn, sortMarket === 'distance' && styles.sortBtnActive]}
                  onPress={() => setSortMarket('distance')}
                >
                  <Text style={[styles.sortBtnText, sortMarket === 'distance' && styles.sortBtnTextActive]}>Nearest</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.sortBtn, sortMarket === 'price' && styles.sortBtnActive]}
                  onPress={() => setSortMarket('price')}
                >
                  <Text style={[styles.sortBtnText, sortMarket === 'price' && styles.sortBtnTextActive]}>Top Rated</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                data={sortedMarkets}
                keyExtractor={(item) => item.id}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshData} colors={[Colors.primary]} />}
                renderItem={({ item }) => <MarketCard market={item} />}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.empty}>
                    <Ionicons name="storefront-outline" size={56} color={Colors.border} />
                    <Text style={styles.emptyTitle}>No markets found</Text>
                    <Text style={styles.emptyText}>
                      {selectedState
                        ? `No active mandis in ${selectedDistrict || selectedState}`
                        : 'Select a state to browse mandis'}
                    </Text>
                  </View>
                }
              />
            </>
          )}
        </>
      )}

      {/* Modals */}
      {renderPickerModal(
        stateModalVisible,
        () => setStateModalVisible(false),
        'Select State',
        filteredStates,
        handleSelectState,
        selectedState,
      )}
      {renderPickerModal(
        districtModalVisible,
        () => setDistrictModalVisible(false),
        'Select District',
        filteredDistricts,
        handleSelectDistrict,
        selectedDistrict,
      )}
    </View>
  );
};

// ─── Styles ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingTop: 50,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.sm,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.h1,
    fontWeight: Typography.bold,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.bodySmall,
    marginTop: 2,
  },

  // ── Region Selector
  regionSelector: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    backgroundColor: '#F0FDF4',
    marginHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  regionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  dropdownBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  dropdownBtnDisabled: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  dropdownBtnText: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: Typography.bodySmall,
    fontWeight: Typography.medium,
  },
  dropdownBtnTextDisabled: {
    color: Colors.textMuted,
  },
  activeBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeBadgeText: {
    color: Colors.primary,
    fontSize: Typography.caption,
    fontWeight: Typography.semiBold,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.dangerBg,
  },
  clearBtnText: {
    color: Colors.danger,
    fontSize: Typography.caption,
    fontWeight: Typography.semiBold,
  },

  // ── Tabs
  tabContainer: {
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 10,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    color: Colors.textMuted,
    fontSize: Typography.bodySmall,
    fontWeight: Typography.medium,
  },
  tabTextActive: {
    color: '#fff',
    fontWeight: Typography.semiBold,
  },

  // ── Content
  searchBox: { paddingHorizontal: Spacing.xl, marginBottom: 4 },
  list: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: 100,
  },

  // ── Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 100,
  },
  loadingText: {
    marginTop: Spacing.md,
    color: Colors.textMuted,
    fontSize: Typography.bodySmall,
  },
  filterLoadingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 8,
    gap: 8,
    marginHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  filterLoadingText: {
    color: '#fff',
    fontSize: Typography.caption,
    fontWeight: Typography.semiBold,
  },

  // ── Error
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.danger,
    paddingVertical: 8,
    paddingHorizontal: Spacing.md,
    marginHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: 8,
  },
  errorText: {
    color: '#fff',
    fontSize: Typography.caption,
    fontWeight: Typography.medium,
  },

  // ── Sort
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  sortLabel: {
    color: Colors.textMuted,
    fontSize: Typography.bodySmall,
  },
  sortBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  sortBtnText: {
    color: Colors.textSecondary,
    fontSize: Typography.caption,
  },
  sortBtnTextActive: {
    color: '#fff',
    fontWeight: Typography.semiBold,
  },

  // ── Empty
  empty: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: Spacing.xl },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.body,
    fontWeight: Typography.semiBold,
    marginTop: Spacing.md,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: Typography.bodySmall,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 20,
  },
  resetBtn: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 10,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.full,
  },
  resetBtnText: {
    color: '#fff',
    fontWeight: Typography.bold,
    fontSize: Typography.bodySmall,
  },

  // ── Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: Typography.h2,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.inputBg,
    borderRadius: BorderRadius.md,
    marginHorizontal: Spacing.xl,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: Typography.body,
    color: Colors.textPrimary,
    padding: 0,
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalItemSelected: {
    backgroundColor: '#F0FDF4',
  },
  modalItemText: {
    fontSize: Typography.body,
    color: Colors.textPrimary,
  },
  modalItemTextSelected: {
    color: Colors.primary,
    fontWeight: Typography.semiBold,
  },
});
