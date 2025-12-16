// Weilburg Market Konfigürasyonu
export const MARKETS = {
  rewe: {
    name: 'REWE',
    storeId: 'weilburg', // REWE mağaza ID'si
    baseUrl: 'https://shop.rewe.de',
    color: '#cc071e',
  },
  lidl: {
    name: 'Lidl',
    baseUrl: 'https://www.lidl.de',
    color: '#0050aa',
  },
  aldi: {
    name: 'Aldi Süd',
    baseUrl: 'https://www.aldi-sued.de',
    color: '#00005f',
  },
  herkules: {
    name: 'Herkules',
    baseUrl: 'https://www.herkules.de',
    color: '#e30613',
  },
} as const;

export type MarketKey = keyof typeof MARKETS;

export interface Product {
  barcode: string;
  name: string;
  brand?: string;
  category?: string;
  imageUrl?: string;
  prices: {
    [key in MarketKey]?: {
      price: number;
      currency: string;
      lastUpdated: Date;
      available: boolean;
    };
  };
}
