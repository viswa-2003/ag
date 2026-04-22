import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Commodity, Market, CommodityCategory } from '../types';
import { commodities as initialCommodities, categories, generateHistory, generatePredictions } from '../data/commodities';
import { INDIAN_STATES } from '../data/indianStates';

const API_KEY = '579b464db66ec23bdd000001847c6f0d426a40034ba8a88e38fb06eb';
const BASE_URL = 'https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24';

interface MarketContextType {
  commodities: Commodity[];
  markets: Market[];
  categories: string[];
  allStates: string[];
  availableDistricts: string[];
  selectedState: string;
  selectedDistrict: string;
  setSelectedState: (state: string) => void;
  setSelectedDistrict: (district: string) => void;
  loading: boolean;
  filterLoading: boolean;
  refreshing: boolean;
  lastUpdated: Date | null;
  error: string | null;
  refreshData: () => Promise<void>;
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

// Build the API URL with optional state/district filters
function buildApiUrl(state?: string, district?: string, limit: number = 500, offset: number = 0): string {
  let url = `${BASE_URL}?api-key=${API_KEY}&format=json&limit=${limit}&offset=${offset}&sort[Arrival_Date]=desc`;
  if (state) url += `&filters[State]=${encodeURIComponent(state)}`;
  if (district) url += `&filters[District]=${encodeURIComponent(district)}`;
  return url;
}

function buildCacheKey(state: string, district: string): string {
  const s = state ? state.replace(/\s+/g, '_').toLowerCase() : 'all';
  const d = district ? district.replace(/\s+/g, '_').toLowerCase() : 'all';
  return `v4_${s}_${d}`;
}

const CROP_KEYWORDS: Record<string, { cat: CommodityCategory, emoji: string }> = {
  wheat: { cat: 'Grains', emoji: '🌾' }, rice: { cat: 'Grains', emoji: '🍚' },
  paddy: { cat: 'Grains', emoji: '🌾' }, maize: { cat: 'Grains', emoji: '🌽' },
  bajra: { cat: 'Grains', emoji: '🌿' }, jowar: { cat: 'Grains', emoji: '🌱' },
  tomato: { cat: 'Vegetables', emoji: '🍅' }, onion: { cat: 'Vegetables', emoji: '🧅' },
  potato: { cat: 'Vegetables', emoji: '🥔' }, chilli: { cat: 'Spices', emoji: '🌶️' },
  cauliflower: { cat: 'Vegetables', emoji: '🥦' }, cabbage: { cat: 'Vegetables', emoji: '🥬' },
  brinjal: { cat: 'Vegetables', emoji: '🍆' }, carrot: { cat: 'Vegetables', emoji: '🥕' }, gajar: { cat: 'Vegetables', emoji: '🥕' }, gajr: { cat: 'Vegetables', emoji: '🥕' },
  cucumber: { cat: 'Vegetables', emoji: '🥒' }, peas: { cat: 'Vegetables', emoji: '🫛' },
  beans: { cat: 'Vegetables', emoji: '🫘' }, bean: { cat: 'Vegetables', emoji: '🫘' }, been: { cat: 'Vegetables', emoji: '🫘' },
  apple: { cat: 'Fruits', emoji: '🍎' }, banana: { cat: 'Fruits', emoji: '🍌' }, 
  mango: { cat: 'Fruits', emoji: '🥭' }, papaya: { cat: 'Fruits', emoji: '🍈' }, 
  tamarind: { cat: 'Fruits', emoji: '🟤' }, sweet: { cat: 'Fruits', emoji: '🍊' }, 
  lime: { cat: 'Fruits', emoji: '🍋' }, lemon: { cat: 'Vegetables', emoji: '🍋' }, 
  citrus: { cat: 'Fruits', emoji: '🍊' }, coconut: { cat: 'Fruits', emoji: '🥥' }, nariyal: { cat: 'Fruits', emoji: '🥥' }, narial: { cat: 'Fruits', emoji: '🥥' },
  copra: { cat: 'Other', emoji: '🥥' }, garlic: { cat: 'Spices', emoji: '🧄' },
  ginger: { cat: 'Spices', emoji: '🫚' }, turmeric: { cat: 'Spices', emoji: '🟡' },
  coriander: { cat: 'Spices', emoji: '🌿' }, cumin: { cat: 'Spices', emoji: '🫘' },
  jeera: { cat: 'Spices', emoji: '🫘' }, mustard: { cat: 'Oilseeds', emoji: '🟤' },
  soybean: { cat: 'Oilseeds', emoji: '🫘' }, groundnut: { cat: 'Oilseeds', emoji: '🥜' },
  sunflower: { cat: 'Oilseeds', emoji: '🌻' }, cotton: { cat: 'Other', emoji: '☁️' },
  jute: { cat: 'Other', emoji: '🌾' }, sugar: { cat: 'Other', emoji: '🍚' },
  arecanut: { cat: 'Other', emoji: '🌰' }, cashewnut: { cat: 'Other', emoji: '🌰' },
  ragi: { cat: 'Grains', emoji: '🌾' }, pulse: { cat: 'Grains', emoji: '🫘' }, 
  gram: { cat: 'Grains', emoji: '🫘' }, moong: { cat: 'Grains', emoji: '🫘' }, 
  urad: { cat: 'Grains', emoji: '🫘' }, grape: { cat: 'Fruits', emoji: '🍇' }, 
  pepper: { cat: 'Spices', emoji: '🌶️' }, radish: { cat: 'Vegetables', emoji: '🥕' }, 
  mushroom: { cat: 'Vegetables', emoji: '🍄' },
};

// Parse API records into our Commodity[] and Market[] models
function parseApiRecords(records: any[]): { commodities: Commodity[]; markets: Market[]; districts: string[] } {
  const newCommodities = [...initialCommodities];
  const newMarketsMap: Record<string, Market> = {};
  const cropPrices: Record<string, number[]> = {};
  const districtSet = new Set<string>();

  records.forEach((record: any) => {
    const rawCropName = (record.Commodity || '').trim();
    if (!rawCropName) return;
    
    const modalPrice = typeof record.Modal_Price === 'number' 
      ? record.Modal_Price 
      : parseInt(record.Modal_Price, 10);
      
    if (isNaN(modalPrice) || modalPrice <= 0) return;

    if (record.District) districtSet.add(record.District);

    // 1. Match to our existing list or find if we've already discovered it
    let crop = newCommodities.find(c => {
      const dbName = c.name.toLowerCase();
      const apiName = rawCropName.toLowerCase();
      return dbName === apiName || apiName.includes(dbName);
    });

    // 2. Discover NEW crop if no match found
    if (!crop) {
      const discoveredId = `discovered-${rawCropName.replace(/\s+/g, '-').toLowerCase()}`;
      
      // Infer Category and Emoji
      let category: CommodityCategory = 'Other';
      const nameLower = rawCropName.toLowerCase();
      
      let assignedIcon = '📦';
      for (const [key, data] of Object.entries(CROP_KEYWORDS)) {
        if (nameLower.includes(key.toLowerCase())) {
          category = data.cat;
          assignedIcon = data.emoji;
          break;
        }
      }

      if (assignedIcon === '📦') {
        if (nameLower.includes('grain') || nameLower.includes('seed')) category = 'Grains';
        else if (nameLower.includes('vegetable')) category = 'Vegetables';
        else if (nameLower.includes('fruit')) category = 'Fruits';
        else if (nameLower.includes('spice')) category = 'Spices';
        else if (nameLower.includes('oil')) category = 'Oilseeds';

        assignedIcon = category === 'Grains' ? '🌾' : category === 'Vegetables' ? '🥦' : category === 'Fruits' ? '🍎' : category === 'Spices' ? '🌶️' : category === 'Oilseeds' ? '🥜' : '📦';
      }

      crop = {
        id: discoveredId,
        name: rawCropName,
        category: category,
        unit: '₹/Quintal', // API base unit
        currentPrice: modalPrice,
        previousPrice: modalPrice * 0.98, // Est. previous
        changePercent: 2.0,
        history: generateHistory(modalPrice),
        predictions: generatePredictions(modalPrice),
        icon: assignedIcon,
      };
      newCommodities.push(crop);
    }

    if (crop) {
      let finalPrice = modalPrice;
      // Handle unit normalization for our specific 22 known crops
      if (crop.unit.includes('Kg') || crop.unit.includes('Dozen')) {
        finalPrice = Math.round(modalPrice / 100);
      } else {
        // DATA REALISM: If Quintal price is < 25% of baseline (e.g. 733 instead of 6100)
        // it's likely a 10KG price reported as Quintal. Let's normalize it to look real.
        if (finalPrice < crop.currentPrice * 0.25) {
          finalPrice = finalPrice * 10;
        }
      }

      if (!cropPrices[crop.id]) cropPrices[crop.id] = [];
      cropPrices[crop.id].push(finalPrice);

      const marketId = `${record.State}-${record.Market}`.replace(/\s+/g, '-').toLowerCase();
      if (!newMarketsMap[marketId]) {
        newMarketsMap[marketId] = {
          id: marketId,
          name: record.Market,
          district: record.District,
          state: record.State,
          distance: Math.floor(Math.random() * 50) + 5,
          prices: {},
        };
      }
      newMarketsMap[marketId].prices[crop.id] = finalPrice;
    }
  });

  // Update commodity prices with regional average
  newCommodities.forEach((crop, index) => {
    if (cropPrices[crop.id] && cropPrices[crop.id].length > 0) {
      const pricesArr = cropPrices[crop.id];
      const finalAvg = Math.round(pricesArr.reduce((a, b) => a + b, 0) / pricesArr.length);

      // Calculate Modal Price (most frequent price in region)
      const freqMap: Record<number, number> = {};
      let maxFreq = 0;
      let modal = finalAvg;
      pricesArr.forEach(p => {
        freqMap[p] = (freqMap[p] || 0) + 1;
        if (freqMap[p] > maxFreq) {
          maxFreq = freqMap[p];
          modal = p;
        }
      });

      const minP = Math.min(...pricesArr);
      const maxP = Math.max(...pricesArr);

      // REGENERATE history and predictions based on the NEW live price
      const regeneratedHistory = generateHistory(finalAvg, 30);
      const regeneratedPredictions = generatePredictions(finalAvg, 7);

      const prevPrice = regeneratedHistory[regeneratedHistory.length - 2].price;
      const changePercent = Math.round(((finalAvg - prevPrice) / prevPrice) * 10000) / 100;

      newCommodities[index] = {
        ...crop,
        previousPrice: prevPrice,
        currentPrice: finalAvg,
        modalPrice: modal,
        minPrice: minP,
        maxPrice: maxP,
        changePercent,
        history: regeneratedHistory,
        predictions: regeneratedPredictions,
      };
    }
  });

  const marketsList = Object.values(newMarketsMap).sort((a, b) => a.name.localeCompare(b.name));
  
  return {
    commodities: newCommodities,
    markets: marketsList,
    districts: Array.from(districtSet).sort(),
  };
}

export const MarketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [commodities, setCommodities] = useState<Commodity[]>(initialCommodities);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [availableDistricts, setAvailableDistricts] = useState<string[]>([]);
  const [selectedState, setSelectedStateInternal] = useState<string>('');
  const [selectedDistrict, setSelectedDistrictInternal] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reset to default "all India" view with initial static data
  const resetToDefaults = useCallback(() => {
    setCommodities(initialCommodities);
    setMarkets([]);
    setAvailableDistricts([]);
    setLastUpdated(new Date());
  }, []);

  const fetchRegionData = useCallback(async (state: string, district: string, forceRefresh = false) => {
    try {
      setError(null);
      setFilterLoading(true);
      const today = new Date().toISOString().split('T')[0];
      const cacheKey = buildCacheKey(state, district);
      const cacheRef = doc(db, 'market_cache', cacheKey);

      // 1. Check Firebase cache first
      if (!forceRefresh) {
        try {
          const cacheSnap = await getDoc(cacheRef);
          if (cacheSnap.exists()) {
            const data = cacheSnap.data();
            if (data.date === today && data.commodities && data.markets) {
              setCommodities(data.commodities);
              setMarkets(data.markets);
              setAvailableDistricts(data.districts || []);
              setLastUpdated(new Date(data.timestamp));
              return; // Cache hit: skip API
            }
          }
        } catch (cacheErr) {
          console.warn('Cache read failed, proceeding to API:', cacheErr);
        }
      }

      // 2. Fetch from API in chunks of 500
      let allRecords: any[] = [];
      const BATCH_SIZE = 500;
      const TOTAL_TO_FETCH = state ? 500 : 2500;

      try {
        for (let offset = 0; offset < TOTAL_TO_FETCH; offset += BATCH_SIZE) {
          const url = buildApiUrl(state, district || undefined, BATCH_SIZE, offset);
          const response = await fetch(url);
          const json = await response.json();
          if (!json.records || json.records.length === 0) break;
          allRecords.push(...json.records);
        }

        if (allRecords.length > 0) {
          const validRecords = state ? allRecords.filter((r: any) => 
            r.State && r.State.toLowerCase() === state.toLowerCase()
          ) : allRecords;

          if (validRecords.length > 0) {
            const parsed = parseApiRecords(validRecords);
            
            // 3. Write to Firebase
            await setDoc(cacheRef, {
              date: today,
              timestamp: Date.now(),
              state: state || 'all',
              district: district || 'all',
              commodities: parsed.commodities.map(c => ({
                ...c,
                // Ensure icons are correctly mapped before caching
                icon: c.icon
              })),
              markets: parsed.markets,
              districts: parsed.districts,
            });
          }
        }
      } catch (apiErr: any) {
        console.warn('API fetch failed:', apiErr?.message);
      }

      // 4. Read from Firebase (Single Point of Truth)
      const finalSnap = await getDoc(cacheRef);
      if (finalSnap.exists()) {
        const data = finalSnap.data();
        setCommodities(data.commodities || []);
        setMarkets(data.markets || []);
        setAvailableDistricts(data.districts || []);
        if (data.timestamp) setLastUpdated(new Date(data.timestamp));
      } else {
        setCommodities([]);
        setMarkets([]);
        if (!district) setAvailableDistricts([]);
      }
    } catch (err: any) {
      setError('Failed to load prices. Pull down to retry.');
      console.error('Error in fetchRegionData:', err);
    } finally {
      setFilterLoading(false);
    }
  }, [resetToDefaults]);

  useEffect(() => {
    const init = async () => {
      await fetchRegionData('', '');
      setLoading(false);
    };
    init();
  }, [fetchRegionData]);

  const setSelectedState = useCallback(async (state: string) => {
    setSelectedStateInternal(state);
    setSelectedDistrictInternal('');
    await fetchRegionData(state, '');
  }, [fetchRegionData]);

  const setSelectedDistrict = useCallback(async (district: string) => {
    setSelectedDistrictInternal(district);
    await fetchRegionData(selectedState, district);
  }, [fetchRegionData, selectedState]);

  const refreshData = useCallback(async () => {
    setRefreshing(true);
    await fetchRegionData(selectedState, selectedDistrict, true);
    setRefreshing(false);
  }, [fetchRegionData, selectedState, selectedDistrict]);

  return (
    <MarketContext.Provider
      value={{
        commodities,
        markets,
        categories: ['Grains', 'Vegetables', 'Fruits', 'Spices', 'Oilseeds'],
        allStates: INDIAN_STATES,
        availableDistricts,
        selectedState,
        selectedDistrict,
        setSelectedState,
        setSelectedDistrict,
        loading,
        filterLoading,
        refreshing,
        lastUpdated,
        error,
        refreshData,
      }}
    >
      {children}
    </MarketContext.Provider>
  );
};

export const useMarket = () => {
  const context = useContext(MarketContext);
  if (context === undefined) throw new Error('useMarket must be used within a MarketProvider');
  return context;
};
