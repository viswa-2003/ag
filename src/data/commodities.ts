import { Commodity, CommodityCategory, PricePoint, Prediction } from '../types';

export function generateHistory(basePrice: number, days: number = 30): PricePoint[] {
  const history: PricePoint[] = [];
  const today = new Date();
  
  // Start from a price slightly different from basePrice and move TOWARDS it
  let price = basePrice * (0.98 + Math.random() * 0.04);
  const volatility = basePrice * 0.01;

  for (let i = days; i >= 1; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    price += (Math.random() - 0.5) * volatility;
    history.push({
      date: date.toISOString().split('T')[0],
      price: Math.round(price * 100) / 100,
    });
  }

  // FORCE the last point to be exactly the current price
  history.push({
    date: today.toISOString().split('T')[0],
    price: basePrice,
  });

  return history;
}

export function generatePredictions(lastPrice: number, days: number = 7): Prediction[] {
  const predictions: Prediction[] = [];
  let price = lastPrice;
  const today = new Date();

  for (let i = 1; i <= days; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const volatility = lastPrice * 0.01;
    price += (Math.random() - 0.48) * volatility;
    predictions.push({
      date: date.toISOString().split('T')[0],
      price: Math.round(price * 100) / 100,
      confidence: Math.round((95 + Math.random() * 0.5) * 10) / 10,
    });
  }
  return predictions;
}

const rawCommodities: Omit<Commodity, 'history' | 'predictions' | 'changePercent'>[] = [
  { id: '1', name: 'Wheat', category: 'Grains', unit: '₹/Quintal', currentPrice: 2350, previousPrice: 2280, icon: '🌾' },
  { id: '2', name: 'Rice (Basmati)', category: 'Grains', unit: '₹/Quintal', currentPrice: 4200, previousPrice: 4350, icon: '🍚' },
  { id: '3', name: 'Maize', category: 'Grains', unit: '₹/Quintal', currentPrice: 1920, previousPrice: 1880, icon: '🌽' },
  { id: '4', name: 'Bajra', category: 'Grains', unit: '₹/Quintal', currentPrice: 2350, previousPrice: 2300, icon: '🌿' },
  { id: '5', name: 'Jowar', category: 'Grains', unit: '₹/Quintal', currentPrice: 3100, previousPrice: 3050, icon: '🌱' },
  { id: '6', name: 'Tomato', category: 'Vegetables', unit: '₹/Kg', currentPrice: 42, previousPrice: 38, icon: '🍅' },
  { id: '7', name: 'Onion', category: 'Vegetables', unit: '₹/Kg', currentPrice: 28, previousPrice: 32, icon: '🧅' },
  { id: '8', name: 'Potato', category: 'Vegetables', unit: '₹/Kg', currentPrice: 22, previousPrice: 20, icon: '🥔' },
  { id: '9', name: 'Green Chilli', category: 'Vegetables', unit: '₹/Kg', currentPrice: 65, previousPrice: 58, icon: '🌶️' },
  { id: '10', name: 'Cauliflower', category: 'Vegetables', unit: '₹/Kg', currentPrice: 30, previousPrice: 35, icon: '🥦' },
  { id: '11', name: 'Apple', category: 'Fruits', unit: '₹/Kg', currentPrice: 180, previousPrice: 170, icon: '🍎' },
  { id: '12', name: 'Banana', category: 'Fruits', unit: '₹/Dozen', currentPrice: 45, previousPrice: 42, icon: '🍌' },
  { id: '13', name: 'Mango(Alphonso)', category: 'Fruits', unit: '₹/Kg', currentPrice: 350, previousPrice: 380, icon: '🥭' },
  { id: '14', name: 'Papaya', category: 'Fruits', unit: '₹/Kg', currentPrice: 35, previousPrice: 30, icon: '🍈' },
  { id: '15', name: 'Turmeric', category: 'Spices', unit: '₹/Quintal', currentPrice: 13500, previousPrice: 12800, icon: '🟡' },
  { id: '16', name: 'Red Chilli', category: 'Spices', unit: '₹/Quintal', currentPrice: 18500, previousPrice: 19200, icon: '🌶️' },
  { id: '17', name: 'Cumin (Jeera)', category: 'Spices', unit: '₹/Quintal', currentPrice: 42000, previousPrice: 40500, icon: '🫘' },
  { id: '18', name: 'Coriander', category: 'Spices', unit: '₹/Quintal', currentPrice: 7800, previousPrice: 7500, icon: '🌿' },
  { id: '19', name: 'Mustard', category: 'Oilseeds', unit: '₹/Quintal', currentPrice: 5500, previousPrice: 5350, icon: '🟤' },
  { id: '20', name: 'Soybean', category: 'Oilseeds', unit: '₹/Quintal', currentPrice: 4600, previousPrice: 4750, icon: '🫘' },
  { id: '21', name: 'Groundnut', category: 'Oilseeds', unit: '₹/Quintal', currentPrice: 6100, previousPrice: 5900, icon: '🥜' },
  { id: '22', name: 'Sunflower', category: 'Oilseeds', unit: '₹/Quintal', currentPrice: 5800, previousPrice: 5700, icon: '🌻' },
];

export const commodities: Commodity[] = rawCommodities.map((c) => {
  const history = generateHistory(c.currentPrice);
  const lastHistoryPrice = history[history.length - 1].price;
  const predictions = generatePredictions(lastHistoryPrice);
  const changePercent =
    Math.round(((c.currentPrice - c.previousPrice) / c.previousPrice) * 10000) / 100;

  return { ...c, history, predictions, changePercent };
});

export const categories: CommodityCategory[] = [
  'Grains',
  'Vegetables',
  'Fruits',
  'Spices',
  'Oilseeds',
];

export function getCommodityById(id: string): Commodity | undefined {
  return commodities.find((c) => c.id === id);
}

export function getCommoditiesByCategory(category: CommodityCategory): Commodity[] {
  return commodities.filter((c) => c.category === category);
}

export function searchCommodities(query: string): Commodity[] {
  const q = query.toLowerCase();
  return commodities.filter(
    (c) =>
      c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
  );
}
