import { WeatherData } from '../types';

export const weatherData: WeatherData = {
  temperature: 32,
  condition: 'Partly Cloudy',
  humidity: 65,
  icon: '⛅',
  forecast: 'Light rain expected in 2 days. Temperature to drop to 28°C.',
  priceImpact: 'Vegetable prices may rise 5-8% due to rain disrupting supply chains. Grain prices stable.',
  impactLevel: 'negative',
};

export function getWeatherForState(state: string): WeatherData {
  const variations: Record<string, Partial<WeatherData>> = {
    Maharashtra: { temperature: 34, condition: 'Sunny', icon: '☀️', humidity: 55, impactLevel: 'positive', priceImpact: 'Good harvest expected. Prices may stabilize.' },
    Punjab: { temperature: 28, condition: 'Clear', icon: '🌤', humidity: 45, impactLevel: 'positive', priceImpact: 'Wheat harvest season approaching. Expect gradual price drop.' },
    Karnataka: { temperature: 30, condition: 'Scattered Showers', icon: '🌦', humidity: 70, impactLevel: 'negative', priceImpact: 'Rain may delay harvest. Short-term price increase likely.' },
    'Tamil Nadu': { temperature: 33, condition: 'Hot & Humid', icon: '🌡️', humidity: 75, impactLevel: 'neutral', priceImpact: 'Normal seasonal pattern. No significant impact expected.' },
    Gujarat: { temperature: 36, condition: 'Hot', icon: '☀️', humidity: 40, impactLevel: 'neutral', priceImpact: 'Dry conditions stable. Cotton and groundnut prices holding.' },
  };
  
  return { ...weatherData, ...variations[state] };
}
