import { count } from 'drizzle-orm';
import { db } from './index.ts';
import { collections, products, storeSettings } from './schema.ts';
import { COLLECTIONS_SEED, PRODUCTS_SEED } from './seedData.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeedIfEmpty(): Promise<void> {
  const existingSettings = await db.select({ value: count() }).from(storeSettings);
  if (Number(existingSettings[0]?.value || 0) === 0) {
    await db
      .insert(storeSettings)
      .values({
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
      })
      .onConflictDoNothing();
  }

  const existingCollections = await db.select({ value: count() }).from(collections);
  if (Number(existingCollections[0]?.value || 0) === 0) {
    for (const col of COLLECTIONS_SEED) {
      await db.insert(collections).values(col).onConflictDoNothing();
    }
  }

  const existingProducts = await db.select({ value: count() }).from(products);
  if (Number(existingProducts[0]?.value || 0) === 0) {
    for (const prod of PRODUCTS_SEED) {
      await db.insert(products).values(prod).onConflictDoNothing();
    }
  }
}
