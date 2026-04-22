export interface PricePoint {
  date: string;
  price: number;
}

export interface Prediction {
  date: string;
  price: number;
  confidence: number;
}

export interface Commodity {
  id: string;
  name: string;
  category: CommodityCategory;
  unit: string;
  currentPrice: number;
  previousPrice: number;
  changePercent: number;
  modalPrice?: number;
  minPrice?: number;
  maxPrice?: number;
  history: PricePoint[];
  predictions: Prediction[];
  icon: string;
}

export type CommodityCategory =
  | 'Grains'
  | 'Vegetables'
  | 'Fruits'
  | 'Spices'
  | 'Oilseeds'
  | 'Other';

export interface Market {
  id: string;
  name: string;
  district: string;
  state: string;
  distance: number; // km
  prices: Record<string, number>; // commodityId -> price
  isHighest?: boolean;
}

export interface WeatherData {
  location?: string;
  temperature: number;
  condition: string;
  humidity: number;
  icon: string;
  forecast: string;
  priceImpact: string;
  impactLevel: 'positive' | 'negative' | 'neutral';
}

export interface Advisory {
  id: string;
  commodityId: string;
  commodityName: string;
  action: 'hold' | 'sell' | 'buy';
  message: string;
  reason: string;
  confidence: number;
  timeframe: string;
}

export interface PriceAlert {
  id: string;
  title: string;
  message: string;
  type: 'price_up' | 'price_down' | 'prediction' | 'best_sell' | 'weather' | 'market';
  timestamp: string;
  commodityId?: string;
  isImportant: boolean;
  read: boolean;
}

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Signup: undefined;
};

export type RootTabParamList = {
  Home: undefined;
  Market: undefined;
  Predictions: undefined;
  Alerts: undefined;
};

export type HomeStackParamList = {
  Dashboard: undefined;
  CropSelect: undefined;
  PredictionResult: { commodity: Commodity };
  Profile: undefined;
  Chatbot: undefined;
};

export type MarketStackParamList = {
  MarketList: undefined;
  CommodityDetail: { commodity: Commodity };
};
