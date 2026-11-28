import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DeliveryZone } from '../lib/pricing';
import type { Lang } from '../i18n/translations';

export interface BagItem {
  lineKey: string;
  productId: number;
  slug: string;
  titleEn: string;
  titleBn: string;
  priceBdt: number;
  quantity: number;
  selectedColor: string;
  customNote: string;
  giftWrap: boolean;
  artworkKey: string;
  imageUrl?: string | null;
  fulfilmentMode: string;
  stockCount: number;
  readyLeadDaysEn: string;
  readyLeadDaysBn: string;
  customLeadDaysEn: string;
  customLeadDaysBn: string;
}

interface BoutiqueState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  bag: BagItem[];
  bagDrawerOpen: boolean;
  setBagDrawerOpen: (open: boolean) => void;
  deliveryZone: DeliveryZone;
  setDeliveryZone: (zone: DeliveryZone) => void;
  addToBag: (item: Omit<BagItem, 'lineKey'>) => void;
  updateQty: (lineKey: string, quantity: number) => void;
  toggleLineGiftWrap: (lineKey: string) => void;
  removeFromBag: (lineKey: string) => void;
  clearBag: () => void;
}

export const useStore = create<BoutiqueState>()(
  persist(
    (set) => ({
      lang: 'en',
      setLang: (lang) => set({ lang }),
      toggleLang: () =>
        set((state) => ({ lang: state.lang === 'en' ? 'bn' : 'en' })),
      bag: [],
      bagDrawerOpen: false,
      setBagDrawerOpen: (open) => set({ bagDrawerOpen: open }),
      deliveryZone: 'dhaka',
      setDeliveryZone: (deliveryZone) => set({ deliveryZone }),
      addToBag: (incoming) =>
        set((state) => {
          const lineKey = `${incoming.productId}::${incoming.selectedColor}::${incoming.customNote.trim()}::${incoming.giftWrap ? 'wrap' : 'plain'}`;
          const existing = state.bag.find((b) => b.lineKey === lineKey);
          if (existing) {
            return {
              bag: state.bag.map((b) =>
                b.lineKey === lineKey
                  ? { ...b, quantity: Math.min(20, b.quantity + incoming.quantity) }
                  : b,
              ),
              bagDrawerOpen: true,
            };
          }
          return {
            bag: [...state.bag, { ...incoming, lineKey }],
            bagDrawerOpen: true,
          };
        }),
      updateQty: (lineKey, quantity) =>
        set((state) => ({
          bag:
            quantity <= 0
              ? state.bag.filter((b) => b.lineKey !== lineKey)
              : state.bag.map((b) =>
                  b.lineKey === lineKey
                    ? { ...b, quantity: Math.min(20, quantity) }
                    : b,
                ),
        })),
      toggleLineGiftWrap: (lineKey) =>
        set((state) => ({
          bag: state.bag.map((b) =>
            b.lineKey === lineKey ? { ...b, giftWrap: !b.giftWrap } : b,
          ),
        })),
      removeFromBag: (lineKey) =>
        set((state) => ({
          bag: state.bag.filter((b) => b.lineKey !== lineKey),
        })),
      clearBag: () => set({ bag: [] }),
    }),
    {
      name: 'itoya-boutique-bag-v1',
      partialize: (state) => ({
        lang: state.lang,
        bag: state.bag,
        deliveryZone: state.deliveryZone,
      }),
    },
  ),
);
