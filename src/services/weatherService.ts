import * as Location from 'expo-location';
import { WeatherData } from '../types';

const GOOGLE_API_KEY = 'AIzaSyAd5gy4bMJVJXcbj6ZjUFbTpWWtehQR-YQ';

export const getLiveWeatherAndLocation = async (): Promise<WeatherData | null> => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.log('Permission to access location was denied');
      return null;
    }

    const location = await Location.getCurrentPositionAsync({});
    const lat = location.coords.latitude;
    const lon = location.coords.longitude;

    // 1. Get location name from Google Maps Geocoding API
    const geoResponse = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lon}&key=${GOOGLE_API_KEY}`
    );
    const geoData = await geoResponse.json();
    let stateName = 'Unknown Location';
    
    if (geoData.results && geoData.results.length > 0) {
      // Try to find the administrative_area_level_1 (State) or locality (City)
      const addressComponents = geoData.results[0].address_components;
      const state = addressComponents.find((c: any) => c.types.includes('administrative_area_level_1'));
      if (state) {
        stateName = state.long_name;
      } else {
        const city = addressComponents.find((c: any) => c.types.includes('locality'));
        if (city) stateName = city.long_name;
      }
    }

    // 2. Get Weather from Open-Meteo (Free, no API key required)
    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=auto`
    );
    const weatherData = await weatherResponse.json();

    const current = weatherData.current;
    
    // Map WMO Weather codes
    let condition = 'Clear';
    let icon = '☀️';
    let priceImpactStatus: 'positive' | 'neutral' | 'negative' = 'neutral';
    let impactMessage = 'Normal weather conditions. No significant impact on crop prices expected.';

    const code = current.weather_code;
    if (code >= 1 && code <= 3) {
      condition = 'Cloudy';
      icon = '☁️';
    } else if (code >= 51 && code <= 67) {
      condition = 'Rain';
      icon = '🌧️';
      priceImpactStatus = 'positive';
      impactMessage = 'Good rainfall expected. This usually stabilizes vegetable prices and improves crop yields.';
    } else if (code >= 71 && code <= 82) {
      condition = 'Heavy Rain / Storm';
      icon = '⛈️';
      priceImpactStatus = 'negative';
      impactMessage = 'Heavy rainfall alert. May cause supply chain disruptions and local price spikes for perishables.';
    } else if (current.temperature_2m > 40) {
      condition = 'Heatwave';
      icon = '🔥';
      priceImpactStatus = 'negative';
      impactMessage = 'Extreme heat warning. May damage standing crops and increase vegetable prices rapidly.';
    }

    return {
      location: stateName,
      temperature: Math.round(current.temperature_2m),
      condition,
      humidity: current.relative_humidity_2m,
      icon,
      forecast: `Forecast for ${stateName}: ${condition} conditions expected.`,
      priceImpact: impactMessage,
      impactLevel: priceImpactStatus,
    } as WeatherData;
  } catch (error) {
    console.error('Error fetching live weather/location:', error);
    return null;
  }
};
