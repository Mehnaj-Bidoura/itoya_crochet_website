export type FulfilmentMode = 'stock' | 'made_to_order' | 'hybrid';
export type DeliveryZone = 'dhaka' | 'outside_dhaka';
export type PaymentMethod = 'bkash' | 'nagad' | 'card' | 'cod';
export type PaymentSplitMode = 'full' | 'advance';

export interface PricingSettings {
  dhakaDeliveryFee: number;
  outsideDhakaDeliveryFee: number;
  giftWrapPrice: number;
  advancePercent: number;
}

export interface FulfilmentResolution {
  fulfilmentType: 'ready' | 'made_to_order';
  stockToDecrement: number;
  leadTimeEn: string;
  leadTimeBn: string;
}

export function resolveLineFulfilment(
  mode: string,
  stockCount: number,
  requestedQty: number,
  readyLeadEn: string,
  readyLeadBn: string,
  customLeadEn: string,
  customLeadBn: string,
): FulfilmentResolution {
  if (requestedQty < 1 || !Number.isInteger(requestedQty)) {
    throw new Error('Quantity must be a positive integer.');
  }

  if (mode === 'stock') {
    if (stockCount < requestedQty) {
      throw new Error(
        stockCount === 0
          ? 'This ready-to-ship piece is currently out of stock.'
          : `Only ${stockCount} piece(s) left in ready stock.`,
      );
    }
    return {
      fulfilmentType: 'ready',
      stockToDecrement: requestedQty,
      leadTimeEn: readyLeadEn,
      leadTimeBn: readyLeadBn,
    };
  }

  if (mode === 'made_to_order') {
    return {
      fulfilmentType: 'made_to_order',
      stockToDecrement: 0,
      leadTimeEn: customLeadEn,
      leadTimeBn: customLeadBn,
    };
  }

  // Hybrid: ready-to-ship while sufficient stock exists, otherwise made-to-order
  if (stockCount > 0 && requestedQty <= stockCount) {
    return {
      fulfilmentType: 'ready',
      stockToDecrement: requestedQty,
      leadTimeEn: readyLeadEn,
      leadTimeBn: readyLeadBn,
    };
  }

  return {
    fulfilmentType: 'made_to_order',
    stockToDecrement: 0,
    leadTimeEn: customLeadEn,
    leadTimeBn: customLeadBn,
  };
}

export interface PricedLineInput {
  unitPriceBdt: number;
  quantity: number;
  giftWrap: boolean;
  fulfilmentType: 'ready' | 'made_to_order';
}

export interface OrderPricingSummary {
  subtotalBdt: number;
  giftWrapTotalBdt: number;
  deliveryFeeBdt: number;
  totalBdt: number;
  hasMadeToOrder: boolean;
  advanceDueBdt: number;
  remainingCodBdt: number;
}

export function calculateOrderTotals(params: {
  items: PricedLineInput[];
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod;
  paymentSplit?: PaymentSplitMode;
  settings: PricingSettings;
}): OrderPricingSummary {
  const { items, deliveryZone, paymentMethod, paymentSplit = 'advance', settings } = params;

  if (items.length === 0) {
    throw new Error('Shopping bag cannot be empty.');
  }

  let subtotalBdt = 0;
  let giftWrapTotalBdt = 0;
  let hasMadeToOrder = false;

  for (const item of items) {
    subtotalBdt += item.unitPriceBdt * item.quantity;
    if (item.giftWrap) {
      giftWrapTotalBdt += settings.giftWrapPrice * item.quantity;
    }
    if (item.fulfilmentType === 'made_to_order') {
      hasMadeToOrder = true;
    }
  }

  const deliveryFeeBdt =
    deliveryZone === 'dhaka'
      ? settings.dhakaDeliveryFee
      : settings.outsideDhakaDeliveryFee;

  const totalBdt = subtotalBdt + giftWrapTotalBdt + deliveryFeeBdt;

  if (hasMadeToOrder && paymentMethod === 'cod') {
    throw new Error(
      `Made-to-order items require a ${settings.advancePercent}% advance payment via bKash, Nagad, or card.`,
    );
  }

  let advanceDueBdt = 0;
  let remainingCodBdt = 0;

  if (paymentMethod === 'cod') {
    advanceDueBdt = 0;
    remainingCodBdt = totalBdt;
  } else if (hasMadeToOrder && paymentSplit === 'advance') {
    advanceDueBdt = Math.round((totalBdt * settings.advancePercent) / 100);
    remainingCodBdt = totalBdt - advanceDueBdt;
  } else {
    advanceDueBdt = totalBdt;
    remainingCodBdt = 0;
  }

  return {
    subtotalBdt,
    giftWrapTotalBdt,
    deliveryFeeBdt,
    totalBdt,
    hasMadeToOrder,
    advanceDueBdt,
    remainingCodBdt,
  };
}

export function normalizeBdPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  let local = cleaned;
  if (local.startsWith('+880')) {
    local = '0' + local.slice(4);
  } else if (local.startsWith('880')) {
    local = '0' + local.slice(3);
  }
  if (!/^01[3-9]\d{8}$/.test(local)) {
    return null;
  }
  return local;
}

export function formatBdt(amount: number, lang: 'en' | 'bn' = 'en'): string {
  const formatted = new Intl.NumberFormat('en-US').format(amount);
  if (lang === 'bn') {
    const banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    const bnFormatted = formatted.replace(/\d/g, (d) => banglaDigits[Number(d)]);
    return `৳ ${bnFormatted}`;
  }
  return `৳ ${formatted}`;
}
