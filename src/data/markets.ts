import { Market } from '../types';

export const markets: Market[] = [
  {
    id: 'm1', name: 'Azadpur Mandi', district: 'New Delhi', state: 'Delhi',
    distance: 5, prices: { '1': 2400, '6': 45, '7': 30, '8': 24, '11': 185, '15': 13800 },
  },
  {
    id: 'm2', name: 'Vashi APMC', district: 'Navi Mumbai', state: 'Maharashtra',
    distance: 12, prices: { '1': 2320, '6': 40, '7': 26, '8': 21, '11': 190, '15': 13600 },
  },
  {
    id: 'm3', name: 'Koyambedu Market', district: 'Chennai', state: 'Tamil Nadu',
    distance: 8, prices: { '1': 2380, '6': 48, '7': 35, '8': 23, '11': 175, '15': 13400 },
  },
  {
    id: 'm4', name: 'Yeshwanthpur APMC', district: 'Bangalore', state: 'Karnataka',
    distance: 15, prices: { '1': 2360, '6': 42, '7': 28, '8': 22, '11': 180, '15': 13500 },
  },
  {
    id: 'm5', name: 'Gultekdi Market', district: 'Pune', state: 'Maharashtra',
    distance: 20, prices: { '1': 2450, '6': 38, '7': 32, '8': 20, '11': 195, '15': 14000 },
    isHighest: true,
  },
  {
    id: 'm6', name: 'Lasalgaon Mandi', district: 'Nashik', state: 'Maharashtra',
    distance: 25, prices: { '1': 2300, '6': 35, '7': 22, '8': 19, '11': 170, '15': 13200 },
  },
  {
    id: 'm7', name: 'Unjha APMC', district: 'Mehsana', state: 'Gujarat',
    distance: 30, prices: { '1': 2340, '6': 41, '7': 29, '8': 22, '11': 178, '15': 13900 },
  },
  {
    id: 'm8', name: 'Khanna Mandi', district: 'Ludhiana', state: 'Punjab',
    distance: 18, prices: { '1': 2500, '6': 44, '7': 31, '8': 25, '11': 165, '15': 13100 },
  },
];

export function getMarketsForCommodity(commodityId: string): Market[] {
  return markets
    .filter((m) => m.prices[commodityId] !== undefined)
    .sort((a, b) => (b.prices[commodityId] || 0) - (a.prices[commodityId] || 0))
    .map((m, i) => ({ ...m, isHighest: i === 0 }));
}

export function getNearbyMarkets(): Market[] {
  return [...markets].sort((a, b) => a.distance - b.distance);
}
