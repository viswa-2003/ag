import { Advisory } from '../types';

export const advisories: Advisory[] = [
  {
    id: 'adv1', commodityId: '1', commodityName: 'Wheat',
    action: 'hold', message: 'Hold for 2 weeks',
    reason: 'Wheat prices expected to rise 3-5% as government procurement starts. Best window: April 5-15.',
    confidence: 82, timeframe: '2 weeks',
  },
  {
    id: 'adv2', commodityId: '6', commodityName: 'Tomato',
    action: 'sell', message: 'Sell now for best profit',
    reason: 'Tomato prices at seasonal peak due to supply shortage. New harvest arriving in 10 days will push prices down.',
    confidence: 88, timeframe: 'Immediate',
  },
  {
    id: 'adv3', commodityId: '7', commodityName: 'Onion',
    action: 'hold', message: 'Hold for 1 week',
    reason: 'Onion prices recovering after recent drop. Export demand increasing.',
    confidence: 74, timeframe: '1 week',
  },
  {
    id: 'adv4', commodityId: '15', commodityName: 'Turmeric',
    action: 'sell', message: 'Sell now — prices near peak',
    reason: 'Turmeric at highest level in 6 months. Strong export demand, but new season crop arriving soon.',
    confidence: 79, timeframe: 'This week',
  },
  {
    id: 'adv5', commodityId: '17', commodityName: 'Cumin (Jeera)',
    action: 'hold', message: 'Hold — prices still climbing',
    reason: 'Cumin shortage globally. Prices expected to rise further 3-4% before stabilizing.',
    confidence: 85, timeframe: '2-3 weeks',
  },
  {
    id: 'adv6', commodityId: '3', commodityName: 'Maize',
    action: 'sell', message: 'Sell before price drops',
    reason: 'Maize imports expected to increase. Current prices are above MSP. Good time to sell.',
    confidence: 71, timeframe: 'This week',
  },
  {
    id: 'adv7', commodityId: '20', commodityName: 'Soybean',
    action: 'hold', message: 'Wait for better prices',
    reason: 'Global soybean prices trending up. Indian market to follow in 1-2 weeks.',
    confidence: 68, timeframe: '2 weeks',
  },
  {
    id: 'adv8', commodityId: '21', commodityName: 'Groundnut',
    action: 'sell', message: 'Sell now — good returns',
    reason: 'Groundnut oil demand high. Current prices offer 12% above MSP.',
    confidence: 76, timeframe: 'Immediate',
  },
];

export function getAdvisoryForCommodity(commodityId: string): Advisory | undefined {
  return advisories.find((a) => a.commodityId === commodityId);
}

export function getTopAdvisories(count: number = 5): Advisory[] {
  return [...advisories].sort((a, b) => b.confidence - a.confidence).slice(0, count);
}
