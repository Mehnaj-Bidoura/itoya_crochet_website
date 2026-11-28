import { describe, expect, it } from 'vitest';
import {
  calculateOrderTotals,
  normalizeBdPhone,
  resolveLineFulfilment,
} from '../src/lib/pricing';

const SETTINGS = {
  dhakaDeliveryFee: 70,
  outsideDhakaDeliveryFee: 130,
  giftWrapPrice: 120,
  advancePercent: 50,
};

describe('itoya pricing & fulfilment rules', () => {
  it('resolves hybrid product to ready when stock is available, and made_to_order when out of stock', () => {
    const ready = resolveLineFulfilment(
      'hybrid',
      4,
      2,
      '1–2 days',
      '১–২ দিন',
      '3–5 days',
      '৩–৫ দিন',
    );
    expect(ready.fulfilmentType).toBe('ready');
    expect(ready.stockToDecrement).toBe(2);

    const custom = resolveLineFulfilment(
      'hybrid',
      0,
      1,
      '1–2 days',
      '১–২ দিন',
      '3–5 days',
      '৩–৫ দিন',
    );
    expect(custom.fulfilmentType).toBe('made_to_order');
    expect(custom.stockToDecrement).toBe(0);
    expect(custom.leadTimeEn).toBe('3–5 days');
  });

  it('rejects ordering more than ready stock for stock-only products', () => {
    expect(() =>
      resolveLineFulfilment('stock', 2, 3, '1–2 days', '১–২ দিন', '3–5 days', '৩–৫ দিন'),
    ).toThrow(/Only 2 piece/);
  });

  it('allows full COD for ready-stock-only orders and calculates Dhaka vs outside-Dhaka fees', () => {
    const res = calculateOrderTotals({
      items: [
        {
          unitPriceBdt: 1350,
          quantity: 1,
          giftWrap: true,
          fulfilmentType: 'ready',
        },
      ],
      deliveryZone: 'dhaka',
      paymentMethod: 'cod',
      settings: SETTINGS,
    });
    expect(res.subtotalBdt).toBe(1350);
    expect(res.giftWrapTotalBdt).toBe(120);
    expect(res.deliveryFeeBdt).toBe(70);
    expect(res.totalBdt).toBe(1540);
    expect(res.advanceDueBdt).toBe(0);
    expect(res.remainingCodBdt).toBe(1540);
  });

  it('enforces 50% advance payment and blocks pure COD for made-to-order items', () => {
    expect(() =>
      calculateOrderTotals({
        items: [
          {
            unitPriceBdt: 980,
            quantity: 1,
            giftWrap: false,
            fulfilmentType: 'made_to_order',
          },
        ],
        deliveryZone: 'outside_dhaka',
        paymentMethod: 'cod',
        settings: SETTINGS,
      }),
    ).toThrow(/advance payment/);

    const bkashAdvance = calculateOrderTotals({
      items: [
        {
          unitPriceBdt: 980,
          quantity: 1,
          giftWrap: false,
          fulfilmentType: 'made_to_order',
        },
      ],
      deliveryZone: 'outside_dhaka',
      paymentMethod: 'bkash',
      paymentSplit: 'advance',
      settings: SETTINGS,
    });
    expect(bkashAdvance.totalBdt).toBe(1110);
    expect(bkashAdvance.advanceDueBdt).toBe(555);
    expect(bkashAdvance.remainingCodBdt).toBe(555);
  });

  it('normalizes valid Bangladesh mobile numbers and rejects invalid ones', () => {
    expect(normalizeBdPhone('+880 1712-345678')).toBe('01712345678');
    expect(normalizeBdPhone('8801911223344')).toBe('01911223344');
    expect(normalizeBdPhone('01234567890')).toBeNull();
  });
});
