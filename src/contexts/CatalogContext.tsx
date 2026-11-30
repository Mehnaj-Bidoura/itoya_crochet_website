import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { CollectionItem, ProductItem, StoreSettings } from '../types/storefront';

interface CatalogContextValue {
  settings: StoreSettings;
  collections: CollectionItem[];
  products: ProductItem[];
  loading: boolean;
  error: string | null;
  refreshCatalog: () => Promise<void>;
}

const DEFAULT_SETTINGS: StoreSettings = {
  id: 1,
  key: 'default',
  dhakaDeliveryFee: 70,
  outsideDhakaDeliveryFee: 130,
  giftWrapPrice: 120,
  advancePercent: 50,
  readyLeadTimeEn: '1–2 days',
  readyLeadTimeBn: '১–২ দিন',
  customLeadTimeEn: '3–5 days',
  customLeadTimeBn: '৩–৫ দিন',
  wearablesLeadTimeEn: '7–10 days',
  wearablesLeadTimeBn: '৭–১০ দিন',
  logoUrl: null,
  instagramHandle: '_.itoya',
};

const CatalogContext = createContext<CatalogContextValue>({
  settings: DEFAULT_SETTINGS,
  collections: [],
  products: [],
  loading: true,
  error: null,
  refreshCatalog: async () => {},
});

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCatalog = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Unable to load boutique catalog');
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (Array.isArray(data.collections)) setCollections(data.collections);
      if (Array.isArray(data.products)) setProducts(data.products);
    } catch (err: any) {
      setError(err?.message || 'Unable to load catalog');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  return (
    <CatalogContext.Provider
      value={{ settings, collections, products, loading, error, refreshCatalog }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  return useContext(CatalogContext);
}
