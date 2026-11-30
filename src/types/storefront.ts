export interface StoreSettings {
  id: number;
  key: string;
  dhakaDeliveryFee: number;
  outsideDhakaDeliveryFee: number;
  giftWrapPrice: number;
  advancePercent: number;
  readyLeadTimeEn: string;
  readyLeadTimeBn: string;
  customLeadTimeEn: string;
  customLeadTimeBn: string;
  wearablesLeadTimeEn: string;
  wearablesLeadTimeBn: string;
  logoUrl?: string | null;
  instagramHandle?: string;
}

export interface CollectionItem {
  id: number;
  slug: string;
  houseGroup: string;
  nameEn: string;
  nameBn: string;
  taglineEn: string;
  taglineBn: string;
  descriptionEn: string;
  descriptionBn: string;
  artworkKey: string;
  sortOrder: number;
}

export interface ProductItem {
  id: number;
  slug: string;
  collectionSlug: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  priceBdt: number;
  fulfilmentMode: 'stock' | 'made_to_order' | 'hybrid';
  stockCount: number;
  readyLeadDaysEn: string;
  readyLeadDaysBn: string;
  customLeadDaysEn: string;
  customLeadDaysBn: string;
  materialEn: string;
  materialBn: string;
  dimensionsEn: string;
  dimensionsBn: string;
  customisable: boolean;
  colorsJson: string;
  giftTagsJson: string;
  artworkKey: string;
  imageUrl?: string | null;
  featured: boolean;
  active: boolean;
  isPlaceholderSeed: boolean;
}
