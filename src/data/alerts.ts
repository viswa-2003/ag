import { Alert } from '../types';

export const alerts: Alert[] = [
  {
    id: 'a1',
    title: 'Tomato Prices Surge',
    message: 'Tomato prices up 10.5% in major mandis due to supply shortage.',
    type: 'price_up',
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    commodityId: '6',
  },
  {
    id: 'a2',
    title: 'Onion Price Drop',
    message: 'Onion prices decline 12.5% as new harvest reaches markets.',
    type: 'price_down',
    timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    commodityId: '7',
  },
  {
    id: 'a3',
    title: 'Wheat Forecast Positive',
    message: 'AI model predicts 3.1% price increase for wheat in next 7 days.',
    type: 'prediction',
    timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    commodityId: '1',
  },
  {
    id: 'a4',
    title: 'Cumin Hits Record High',
    message: 'Jeera prices reach ₹42,000/Quintal amid strong export demand.',
    type: 'price_up',
    timestamp: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    commodityId: '17',
  },
  {
    id: 'a5',
    title: 'Soybean Forecast',
    message: 'Soybean predicted to fall 2.8% as global oilseed supply improves.',
    type: 'prediction',
    timestamp: new Date(Date.now() - 1000 * 60 * 480).toISOString(),
    commodityId: '20',
  },
];

export function getTimeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
