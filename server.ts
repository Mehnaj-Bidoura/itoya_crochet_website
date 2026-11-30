import dotenv from 'dotenv';
dotenv.config();

import express, { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  collections,
  customOrders,
  orderItems,
  orderNotifications,
  orders,
  paymentTransactions,
  products,
  storeSettings,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  calculateOrderTotals,
  normalizeBdPhone,
  resolveLineFulfilment,
} from './src/lib/pricing.ts';
import {
  AuthRequest,
  optionalAuth,
  requireAuth,
  requireOwner,
} from './src/middleware/auth.ts';
import { getCourierProvider } from './src/server/providers/courier.ts';
import { dispatchOrderNotification } from './src/server/providers/notifications.ts';
import { getPaymentProvider } from './src/server/providers/payment.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Simple in-memory rate limiter for checkout, SMS confirmation, payment, and custom-order endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'anon'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests right now. Please pause a moment and try again.',
      });
    }
    bucket.count += 1;
    next();
  };
}

async function getActiveSettings() {
  await ensureSeeded();
  const rows = await db
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.key, 'default'))
    .limit(1);
  if (rows.length > 0) return rows[0];
  return {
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
    updatedAt: new Date(),
  };
}

// Health
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Storefront bootstrap
app.get('/api/bootstrap', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const [settings, cols, prods] = await Promise.all([
      getActiveSettings(),
      db.select().from(collections).orderBy(collections.sortOrder),
      db
        .select()
        .from(products)
        .where(eq(products.active, true))
        .orderBy(products.id),
    ]);
    res.json({
      settings,
      collections: cols,
      products: prods,
      user: req.dbUser
        ? {
            uid: req.dbUser.uid,
            email: req.dbUser.email,
            name: req.dbUser.name,
            role: req.dbUser.role,
          }
        : null,
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load storefront catalog.' });
  }
});

// Auth sync profile
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  res.json({
    user: req.dbUser
      ? {
          uid: req.dbUser.uid,
          email: req.dbUser.email,
          name: req.dbUser.name,
          role: req.dbUser.role,
        }
      : null,
  });
});

// Collection detail
app.get('/api/collections/:slug', async (req, res) => {
  try {
    await ensureSeeded();
    const { slug } = req.params;
    const cols = await db
      .select()
      .from(collections)
      .where(eq(collections.slug, slug))
      .limit(1);
    if (cols.length === 0) {
      return res.status(404).json({ error: 'Collection not found.' });
    }
    const items = await db
      .select()
      .from(products)
      .where(eq(products.collectionSlug, slug))
      .orderBy(products.id);
    res.json({
      collection: cols[0],
      products: items.filter((p) => p.active),
    });
  } catch (error) {
    console.error('Collection fetch error:', error);
    res.status(500).json({ error: 'Unable to load collection.' });
  }
});

// Product detail
app.get('/api/products/:slug', async (req, res) => {
  try {
    await ensureSeeded();
    const { slug } = req.params;
    const rows = await db
      .select()
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);
    if (rows.length === 0 || !rows[0].active) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const settings = await getActiveSettings();
    res.json({ product: rows[0], settings });
  } catch (error) {
    console.error('Product fetch error:', error);
    res.status(500).json({ error: 'Unable to load product.' });
  }
});

// Order creation schema
const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(10).max(20),
  customerEmail: z.string().trim().email().optional().or(z.literal('')),
  deliveryZone: z.enum(['dhaka', 'outside_dhaka']),
  deliveryAddress: z.string().trim().min(8).max(400),
  paymentMethod: z.enum(['bkash', 'nagad', 'card', 'cod']),
  paymentSplit: z.enum(['full', 'advance']).optional().default('advance'),
  giftMessage: z.string().trim().max(350).optional().or(z.literal('')),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(20),
        selectedColor: z.string().trim().min(1).max(80),
        customNote: z.string().trim().max(240).optional().or(z.literal('')),
        giftWrap: z.boolean().default(false),
      }),
    )
    .min(1)
    .max(20),
});

app.post(
  '/api/orders',
  rateLimit(15, 60_000),
  optionalAuth,
  async (req: AuthRequest, res) => {
    try {
      const parsed = createOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid checkout fields.',
        });
      }

      const data = parsed.data;
      const normalizedPhone = normalizeBdPhone(data.customerPhone);
      if (!normalizedPhone) {
        return res.status(400).json({
          error: 'Please enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).',
        });
      }

      const settings = await getActiveSettings();
      const orderNumber = `ITY-${new Date().getFullYear().toString().slice(-2)}-${Math.floor(1000 + Math.random() * 9000)}${Date.now().toString().slice(-2)}`;

      const created = await db.transaction(async (tx) => {
        const productIds = Array.from(new Set(data.items.map((i) => i.productId)));
        // Row-level lock on requested products to prevent overselling
        const lockedRows = await tx
          .select()
          .from(products)
          .where(inArray(products.id, productIds))
          .for('update');

        const productMap = new Map(lockedRows.map((p) => [p.id, p]));
        const resolvedLines: Array<{
          product: (typeof lockedRows)[number];
          quantity: number;
          selectedColor: string;
          customNote: string | null;
          giftWrap: boolean;
          fulfilmentType: 'ready' | 'made_to_order';
          leadTimeText: string;
        }> = [];

        // Track cumulative ready stock reductions per product in case same product appears twice with different colors
        const remainingStockMap = new Map(
          lockedRows.map((p) => [p.id, p.stockCount]),
        );

        for (const item of data.items) {
          const prod = productMap.get(item.productId);
          if (!prod || !prod.active) {
            throw new Error('One of the items in your shopping bag is no longer available.');
          }
          const available = remainingStockMap.get(prod.id) ?? 0;
          const resolution = resolveLineFulfilment(
            prod.fulfilmentMode,
            available,
            item.quantity,
            prod.readyLeadDaysEn,
            prod.readyLeadDaysBn,
            prod.customLeadDaysEn,
            prod.customLeadDaysBn,
          );

          if (resolution.stockToDecrement > 0) {
            remainingStockMap.set(prod.id, available - resolution.stockToDecrement);
          }

          resolvedLines.push({
            product: prod,
            quantity: item.quantity,
            selectedColor: item.selectedColor,
            customNote: item.customNote ? item.customNote : null,
            giftWrap: item.giftWrap,
            fulfilmentType: resolution.fulfilmentType,
            leadTimeText: resolution.leadTimeEn,
          });
        }

        // Persist stock decrements
        for (const [prodId, newStock] of remainingStockMap.entries()) {
          const prev = productMap.get(prodId)!;
          if (newStock !== prev.stockCount) {
            await tx
              .update(products)
              .set({ stockCount: newStock, updatedAt: new Date() })
              .where(eq(products.id, prodId));
          }
        }

        const pricing = calculateOrderTotals({
          items: resolvedLines.map((l) => ({
            unitPriceBdt: l.product.priceBdt,
            quantity: l.quantity,
            giftWrap: l.giftWrap,
            fulfilmentType: l.fulfilmentType,
          })),
          deliveryZone: data.deliveryZone,
          paymentMethod: data.paymentMethod,
          paymentSplit: data.paymentSplit,
          settings: {
            dhakaDeliveryFee: settings.dhakaDeliveryFee,
            outsideDhakaDeliveryFee: settings.outsideDhakaDeliveryFee,
            giftWrapPrice: settings.giftWrapPrice,
            advancePercent: settings.advancePercent,
          },
        });

        const isCod = data.paymentMethod === 'cod';
        const codConfirmCode = isCod
          ? String(Math.floor(1000 + Math.random() * 9000))
          : null;

        const [insertedOrder] = await tx
          .insert(orders)
          .values({
            orderNumber,
            userUid: req.dbUser?.uid ?? null,
            customerName: data.customerName,
            customerPhone: normalizedPhone,
            customerEmail: data.customerEmail || null,
            deliveryZone: data.deliveryZone,
            deliveryAddress: data.deliveryAddress,
            paymentMethod: data.paymentMethod,
            paymentStatus: isCod ? 'cod_pending_sms' : 'pending',
            orderStatus: 'Placed',
            hasMadeToOrder: pricing.hasMadeToOrder,
            subtotalBdt: pricing.subtotalBdt,
            giftWrapTotalBdt: pricing.giftWrapTotalBdt,
            deliveryFeeBdt: pricing.deliveryFeeBdt,
            totalBdt: pricing.totalBdt,
            advanceDueBdt: pricing.advanceDueBdt,
            paidAmountBdt: 0,
            remainingCodBdt: pricing.remainingCodBdt,
            codSmsConfirmed: false,
            codConfirmCode,
            giftMessage: data.giftMessage || null,
          })
          .returning();

        for (const line of resolvedLines) {
          await tx.insert(orderItems).values({
            orderId: insertedOrder.id,
            productId: line.product.id,
            productSlug: line.product.slug,
            titleEn: line.product.titleEn,
            titleBn: line.product.titleBn,
            quantity: line.quantity,
            unitPriceBdt: line.product.priceBdt,
            selectedColor: line.selectedColor,
            customNote: line.customNote,
            giftWrap: line.giftWrap,
            fulfilmentType: line.fulfilmentType,
            leadTimeText: line.leadTimeText,
          });
        }

        return { order: insertedOrder, codConfirmCode };
      });

      const baseUrl =
        process.env.APP_URL?.replace(/\/$/, '') ||
        `${req.protocol}://${req.get('host')}`;

      if (data.paymentMethod === 'cod') {
        await dispatchOrderNotification({
          orderId: created.order.id,
          orderNumber: created.order.orderNumber,
          customerPhone: normalizedPhone,
          customerEmail: data.customerEmail || null,
          statusTag: 'COD SMS Verification',
          message: `itoya: Thank you ${data.customerName}! Your parcel ${created.order.orderNumber} (COD ৳${created.order.totalBdt}) is placed. Confirm with code ${created.codConfirmCode} before dispatch.`,
        });

        return res.status(201).json({
          order: {
            orderNumber: created.order.orderNumber,
            totalBdt: created.order.totalBdt,
            paymentMethod: created.order.paymentMethod,
            paymentStatus: created.order.paymentStatus,
            orderStatus: created.order.orderStatus,
            codSmsConfirmed: false,
            // Provided only when external SMS gateway is unconfigured so sandbox COD flow can be verified end-to-end
            sandboxSmsCode: process.env.BD_SMS_API_KEY
              ? undefined
              : created.codConfirmCode,
          },
        });
      }

      // Online gateway initiation (bKash, Nagad, Card)
      const provider = getPaymentProvider();
      const idempotencyKey = `INIT-${created.order.orderNumber}-${Date.now()}`;
      const session = await provider.initiatePayment({
        orderNumber: created.order.orderNumber,
        amountBdt: created.order.advanceDueBdt,
        customerName: created.order.customerName,
        customerPhone: normalizedPhone,
        customerEmail: created.order.customerEmail,
        paymentMethod: data.paymentMethod,
        callbackBaseUrl: baseUrl,
        idempotencyKey,
      });

      await db.insert(paymentTransactions).values({
        orderId: created.order.id,
        provider: session.provider,
        idempotencyKey,
        transactionId: session.transactionId,
        amountBdt: created.order.advanceDueBdt,
        status: 'INITIATED',
        rawPayloadJson: JSON.stringify(session.rawPayload),
      });

      return res.status(201).json({
        order: {
          orderNumber: created.order.orderNumber,
          totalBdt: created.order.totalBdt,
          advanceDueBdt: created.order.advanceDueBdt,
          remainingCodBdt: created.order.remainingCodBdt,
          paymentMethod: created.order.paymentMethod,
          paymentStatus: created.order.paymentStatus,
          orderStatus: created.order.orderStatus,
        },
        paymentSession: {
          provider: session.provider,
          mode: session.mode,
          gatewayUrl: session.gatewayUrl,
          transactionId: session.transactionId,
        },
      });
    } catch (error: any) {
      console.error('Order creation failed:', error);
      const message =
        typeof error?.message === 'string' &&
        (error.message.includes('stock') ||
          error.message.includes('Made-to-order') ||
          error.message.includes('shopping bag'))
          ? error.message
          : 'Unable to place your order right now. Please check your details.';
      res.status(400).json({ error: message });
    }
  },
);

// COD SMS confirmation step
const codConfirmSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  phone: z.string().trim().min(10).max(20),
  code: z.string().trim().length(4),
});

app.post(
  '/api/orders/cod-confirm',
  rateLimit(10, 60_000),
  async (req, res) => {
    try {
      const parsed = codConfirmSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Please enter the 4-digit SMS code.' });
      }
      const normalized = normalizeBdPhone(parsed.data.phone);
      if (!normalized) {
        return res.status(400).json({ error: 'Invalid Bangladesh mobile number.' });
      }

      const found = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, parsed.data.orderNumber))
        .limit(1);

      if (found.length === 0 || found[0].customerPhone !== normalized) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      const order = found[0];
      if (order.codSmsConfirmed) {
        return res.json({ confirmed: true, orderStatus: order.orderStatus });
      }
      if (order.codConfirmCode !== parsed.data.code) {
        return res.status(400).json({ error: 'Verification code does not match.' });
      }

      await db
        .update(orders)
        .set({
          codSmsConfirmed: true,
          paymentStatus: 'cod_confirmed',
          orderStatus: 'Confirmed',
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id));

      await dispatchOrderNotification({
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail,
        statusTag: 'Confirmed',
        message: `itoya: Order ${order.orderNumber} is confirmed! Our makers in Dhaka are preparing your parcel.`,
      });

      res.json({ confirmed: true, orderStatus: 'Confirmed', paymentStatus: 'cod_confirmed' });
    } catch (error) {
      console.error('COD confirm error:', error);
      res.status(500).json({ error: 'Failed to confirm COD order.' });
    }
  },
);

// Payment validation & idempotent settlement (used by sandbox gateway page & webhooks)
async function settleOrderPayment(params: {
  orderNumber: string;
  tranId: string;
  amount: number;
  method: string;
  sig?: string;
  outcome: 'success' | 'fail' | 'cancel';
  val_id?: string;
  rawPayload: Record<string, unknown>;
}) {
  const found = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, params.orderNumber))
    .limit(1);

  if (found.length === 0) {
    throw new Error('Order not found.');
  }
  const order = found[0];
  const idempotencyKey = `SETTLE-${params.tranId}-${params.outcome}`;

  // Idempotency guard: never double-process duplicate callbacks
  const existingTx = await db
    .select()
    .from(paymentTransactions)
    .where(eq(paymentTransactions.idempotencyKey, idempotencyKey))
    .limit(1);

  if (existingTx.length > 0) {
    return {
      alreadyProcessed: true,
      valid: existingTx[0].status === 'VALID',
      order,
    };
  }

  const provider = getPaymentProvider();
  const validation = await provider.validateTransaction(
    params.tranId,
    order.advanceDueBdt,
    {
      ...params.rawPayload,
      orderNumber: params.orderNumber,
      tranId: params.tranId,
      amount: params.amount,
      method: params.method,
      sig: params.sig,
      outcome: params.outcome,
      val_id: params.val_id,
    },
  );

  await db.insert(paymentTransactions).values({
    orderId: order.id,
    provider: provider.name,
    idempotencyKey,
    transactionId: params.tranId,
    amountBdt: validation.amountBdt,
    status: validation.status,
    rawPayloadJson: JSON.stringify(validation.rawPayload),
    verifiedAt: new Date(),
  });

  if (validation.valid) {
    const newPaid = Math.min(order.totalBdt, order.paidAmountBdt + validation.amountBdt);
    const newPaymentStatus =
      newPaid >= order.totalBdt ? 'paid' : 'advance_paid';
    const nextOrderStatus = order.orderStatus === 'Placed' ? 'Confirmed' : order.orderStatus;

    const [updatedOrder] = await db
      .update(orders)
      .set({
        paidAmountBdt: newPaid,
        remainingCodBdt: Math.max(0, order.totalBdt - newPaid),
        paymentStatus: newPaymentStatus,
        orderStatus: nextOrderStatus,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    await dispatchOrderNotification({
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      statusTag: 'Payment Confirmed',
      message: `itoya: Payment of ৳${validation.amountBdt} received for ${order.orderNumber}. Your handmade order is now confirmed.`,
    });

    return { alreadyProcessed: false, valid: true, order: updatedOrder };
  }

  const [failedOrder] = await db
    .update(orders)
    .set({
      paymentStatus: params.outcome === 'cancel' ? 'pending' : 'failed',
      updatedAt: new Date(),
    })
    .where(eq(orders.id, order.id))
    .returning();

  return { alreadyProcessed: false, valid: false, order: failedOrder };
}

app.post('/api/payments/validate', rateLimit(20, 60_000), async (req, res) => {
  try {
    const schema = z.object({
      orderNumber: z.string().trim().min(4),
      tranId: z.string().trim().min(4),
      amount: z.number().nonnegative(),
      method: z.string().trim().min(2),
      sig: z.string().optional(),
      outcome: z.enum(['success', 'fail', 'cancel']),
      val_id: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid payment payload.' });
    }
    const result = await settleOrderPayment({
      ...parsed.data,
      rawPayload: req.body as Record<string, unknown>,
    });
    res.json({
      valid: result.valid,
      alreadyProcessed: result.alreadyProcessed,
      orderNumber: result.order.orderNumber,
      paymentStatus: result.order.paymentStatus,
      orderStatus: result.order.orderStatus,
      paidAmountBdt: result.order.paidAmountBdt,
      remainingCodBdt: result.order.remainingCodBdt,
    });
  } catch (error: any) {
    console.error('Payment validation error:', error);
    res.status(400).json({ error: error?.message || 'Payment verification failed.' });
  }
});

// SSLCommerz redirect & IPN handlers
app.post('/api/payments/callback/:outcome', async (req, res) => {
  try {
    const outcomeParam = req.params.outcome;
    const outcome: 'success' | 'fail' | 'cancel' =
      outcomeParam === 'success'
        ? 'success'
        : outcomeParam === 'cancel'
          ? 'cancel'
          : 'fail';
    const body = req.body as Record<string, any>;
    const tranId = String(body.tran_id || '');
    const orderMatch = tranId.match(/SSLC-(ITY-[A-Z0-9-]+)-/);
    const orderNumber = String(body.value_a || orderMatch?.[1] || '');
    if (orderNumber && tranId) {
      await settleOrderPayment({
        orderNumber,
        tranId,
        amount: Math.round(Number(body.amount || 0)),
        method: String(body.card_type || 'gateway'),
        outcome,
        val_id: typeof body.val_id === 'string' ? body.val_id : undefined,
        rawPayload: body,
      });
    }
    res.redirect(`/checkout?order=${encodeURIComponent(orderNumber)}&payment=${outcome}`);
  } catch (error) {
    console.error('Gateway callback error:', error);
    res.redirect('/checkout?payment=fail');
  }
});

app.post('/api/payments/ipn', async (req, res) => {
  try {
    const body = req.body as Record<string, any>;
    const tranId = String(body.tran_id || '');
    const orderMatch = tranId.match(/SSLC-(ITY-[A-Z0-9-]+)-/);
    const orderNumber = String(body.value_a || orderMatch?.[1] || '');
    if (!orderNumber || !tranId) {
      return res.status(400).json({ error: 'Missing order reference' });
    }
    const statusStr = String(body.status || '').toUpperCase();
    const outcome: 'success' | 'fail' | 'cancel' =
      statusStr === 'VALID' || statusStr === 'VALIDATED'
        ? 'success'
        : statusStr === 'CANCELLED'
          ? 'cancel'
          : 'fail';
    await settleOrderPayment({
      orderNumber,
      tranId,
      amount: Math.round(Number(body.amount || 0)),
      method: String(body.card_type || 'gateway'),
      outcome,
      val_id: typeof body.val_id === 'string' ? body.val_id : undefined,
      rawPayload: body,
    });
    res.json({ received: true });
  } catch (error) {
    console.error('IPN error:', error);
    res.status(500).json({ error: 'IPN handling error' });
  }
});

// Track order (requires both orderNumber + BD phone)
app.get('/api/orders/track', async (req, res) => {
  try {
    const orderNumber = String(req.query.orderNumber || '').trim().toUpperCase();
    const rawPhone = String(req.query.phone || '').trim();
    const normalizedPhone = normalizeBdPhone(rawPhone);

    if (!orderNumber || !normalizedPhone) {
      return res.status(400).json({
        error: 'Please provide both your order number and 11-digit mobile number.',
      });
    }

    const found = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    if (found.length === 0 || found[0].customerPhone !== normalizedPhone) {
      return res.status(404).json({
        error: 'We could not find an order matching that number and phone.',
      });
    }

    const order = found[0];
    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    let courierTracking = null;
    if (order.consignmentId && order.trackingCode) {
      try {
        courierTracking = await getCourierProvider().getTrackingStatus(
          order.consignmentId,
          order.trackingCode,
        );
      } catch {
        // Return stored courier status if live API unreachable
      }
    }

    res.json({
      order: {
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        deliveryZone: order.deliveryZone,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
        subtotalBdt: order.subtotalBdt,
        giftWrapTotalBdt: order.giftWrapTotalBdt,
        deliveryFeeBdt: order.deliveryFeeBdt,
        totalBdt: order.totalBdt,
        paidAmountBdt: order.paidAmountBdt,
        remainingCodBdt: order.remainingCodBdt,
        codSmsConfirmed: order.codSmsConfirmed,
        courierProvider: order.courierProvider,
        consignmentId: order.consignmentId,
        trackingCode: order.trackingCode,
        courierStatus: courierTracking?.deliveryStatus || order.courierStatus,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
      items,
    });
  } catch (error) {
    console.error('Track order error:', error);
    res.status(500).json({ error: 'Unable to track order.' });
  }
});

// Logged-in customer account orders
app.get('/api/account/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userUid, req.dbUser!.uid))
      .orderBy(desc(orders.createdAt));

    const orderIds = userOrders.map((o) => o.id);
    const items =
      orderIds.length > 0
        ? await db
            .select()
            .from(orderItems)
            .where(inArray(orderItems.orderId, orderIds))
        : [];

    res.json({
      orders: userOrders.map((o) => ({
        ...o,
        codConfirmCode: undefined,
        items: items.filter((i) => i.orderId === o.id),
      })),
    });
  } catch (error) {
    console.error('Account orders error:', error);
    res.status(500).json({ error: 'Unable to load your orders.' });
  }
});

// Custom order commission inquiry
const customOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(10).max(20),
  customerEmail: z.string().trim().email().optional().or(z.literal('')),
  occasion: z.string().trim().min(2).max(120),
  colorPalette: z.string().trim().min(2).max(160),
  budgetBdt: z.number().int().min(300).max(100000),
  deadlineDate: z.string().trim().min(4).max(40),
  description: z.string().trim().min(10).max(1500),
  referenceImageData: z
    .string()
    .max(1_600_000)
    .regex(/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/)
    .optional()
    .or(z.literal('')),
});

app.post('/api/custom-orders', rateLimit(10, 60_000), async (req, res) => {
  try {
    const parsed = customOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your custom order details.',
      });
    }
    const normalizedPhone = normalizeBdPhone(parsed.data.customerPhone);
    if (!normalizedPhone) {
      return res.status(400).json({
        error: 'Please enter a valid 11-digit Bangladesh mobile number.',
      });
    }

    const referenceCode = `CUST-${Math.floor(1000 + Math.random() * 9000)}`;
    const [created] = await db
      .insert(customOrders)
      .values({
        referenceCode,
        customerName: parsed.data.customerName,
        customerPhone: normalizedPhone,
        customerEmail: parsed.data.customerEmail || null,
        occasion: parsed.data.occasion,
        colorPalette: parsed.data.colorPalette,
        budgetBdt: parsed.data.budgetBdt,
        deadlineDate: parsed.data.deadlineDate,
        description: parsed.data.description,
        referenceImageData: parsed.data.referenceImageData || null,
        status: 'new',
      })
      .returning();

    res.status(201).json({
      referenceCode: created.referenceCode,
      createdAt: created.createdAt,
    });
  } catch (error) {
    console.error('Custom order error:', error);
    res.status(500).json({ error: 'Unable to submit custom request.' });
  }
});

// ================= ADMIN ROUTES (OWNER ONLY) =================

app.get(
  '/api/admin/overview',
  requireAuth,
  requireOwner,
  async (_req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const [allOrders, allItems, allProducts, allCustom, settings, notifs] =
        await Promise.all([
          db.select().from(orders).orderBy(desc(orders.createdAt)),
          db.select().from(orderItems),
          db.select().from(products).orderBy(products.id),
          db.select().from(customOrders).orderBy(desc(customOrders.createdAt)),
          getActiveSettings(),
          db
            .select()
            .from(orderNotifications)
            .orderBy(desc(orderNotifications.createdAt))
            .limit(40),
        ]);

      const activeOrders = allOrders.filter((o) => o.orderStatus !== 'Cancelled');
      const totalRevenueBdt = activeOrders.reduce((acc, o) => acc + o.totalBdt, 0);
      const totalPaidBdt = activeOrders.reduce((acc, o) => acc + o.paidAmountBdt, 0);
      const pendingOrdersCount = allOrders.filter((o) =>
        ['Placed', 'Confirmed', 'In making', 'Packed'].includes(o.orderStatus),
      ).length;

      res.json({
        summary: {
          totalOrders: allOrders.length,
          pendingOrdersCount,
          totalRevenueBdt,
          totalPaidBdt,
          newCustomRequests: allCustom.filter((c) => c.status === 'new').length,
          lowStockProducts: allProducts.filter(
            (p) => p.active && p.fulfilmentMode !== 'made_to_order' && p.stockCount <= 2,
          ).length,
        },
        orders: allOrders.map((o) => ({
          ...o,
          items: allItems.filter((i) => i.orderId === o.id),
        })),
        products: allProducts,
        customOrders: allCustom,
        settings,
        notifications: notifs,
      });
    } catch (error) {
      console.error('Admin overview error:', error);
      res.status(500).json({ error: 'Unable to load admin overview.' });
    }
  },
);

const productUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  collectionSlug: z.string().trim().min(2),
  titleEn: z.string().trim().min(2).max(140),
  titleBn: z.string().trim().min(1).max(140),
  subtitleEn: z.string().trim().min(2).max(200),
  subtitleBn: z.string().trim().min(1).max(200),
  descriptionEn: z.string().trim().min(5).max(2000),
  descriptionBn: z.string().trim().min(1).max(2000),
  priceBdt: z.number().int().min(50).max(200000),
  fulfilmentMode: z.enum(['stock', 'made_to_order', 'hybrid']),
  stockCount: z.number().int().min(0).max(9999),
  readyLeadDaysEn: z.string().trim().min(1).max(40),
  readyLeadDaysBn: z.string().trim().min(1).max(40),
  customLeadDaysEn: z.string().trim().min(1).max(40),
  customLeadDaysBn: z.string().trim().min(1).max(40),
  materialEn: z.string().trim().min(2).max(300),
  materialBn: z.string().trim().min(1).max(300),
  dimensionsEn: z.string().trim().min(2).max(200),
  dimensionsBn: z.string().trim().min(1).max(200),
  customisable: z.boolean(),
  colorsJson: z.string().min(2),
  giftTagsJson: z.string().min(2),
  artworkKey: z.string().trim().min(2),
  imageUrl: z
    .string()
    .max(1_800_000)
    .optional()
    .nullable(),
  featured: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
});

app.post(
  '/api/admin/products',
  requireAuth,
  requireOwner,
  async (req: AuthRequest, res) => {
    try {
      const parsed = productUpsertSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid product fields.',
        });
      }
      const [created] = await db
        .insert(products)
        .values({
          ...parsed.data,
          imageUrl: parsed.data.imageUrl || null,
          isPlaceholderSeed: false,
        })
        .returning();
      res.status(201).json({ product: created });
    } catch (error: any) {
      console.error('Create product error:', error);
      res.status(400).json({
        error:
          error?.code === '23505'
            ? 'A product with that slug already exists.'
            : 'Unable to create product.',
      });
    }
  },
);

app.patch(
  '/api/admin/products/:id',
  requireAuth,
  requireOwner,
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid product ID.' });
      }
      const partialSchema = productUpsertSchema.partial();
      const parsed = partialSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid product update.',
        });
      }
      const [updated] = await db
        .update(products)
        .set({
          ...parsed.data,
          isPlaceholderSeed: false,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'Product not found.' });
      }
      res.json({ product: updated });
    } catch (error) {
      console.error('Update product error:', error);
      res.status(500).json({ error: 'Unable to update product.' });
    }
  },
);

const ORDER_STATUS_VALUES = [
  'Placed',
  'Confirmed',
  'In making',
  'Packed',
  'Handed to courier',
  'Delivered',
  'Cancelled',
  'Refund requested',
] as const;

app.patch(
  '/api/admin/orders/:id/status',
  requireAuth,
  requireOwner,
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid order ID.' });
      }
      const schema = z.object({
        orderStatus: z.enum(ORDER_STATUS_VALUES),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid order status.' });
      }

      const found = await db
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);
      if (found.length === 0) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      const order = found[0];
      const nextStatus = parsed.data.orderStatus;

      let courierPatch: {
        courierProvider?: string;
        consignmentId?: string;
        trackingCode?: string;
        courierStatus?: string;
      } = {};

      if (nextStatus === 'Handed to courier' && !order.consignmentId) {
        const shipment = await getCourierProvider().createShipment({
          orderNumber: order.orderNumber,
          recipientName: order.customerName,
          recipientPhone: order.customerPhone,
          recipientAddress: order.deliveryAddress,
          codAmountBdt: order.remainingCodBdt,
          note: order.giftMessage,
        });
        courierPatch = {
          courierProvider: shipment.provider,
          consignmentId: shipment.consignmentId,
          trackingCode: shipment.trackingCode,
          courierStatus: shipment.courierStatus,
        };
      }

      const [updated] = await db
        .update(orders)
        .set({
          orderStatus: nextStatus,
          ...courierPatch,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id))
        .returning();

      const trackingNote = updated.trackingCode
        ? ` Tracking code: ${updated.trackingCode}.`
        : '';

      await dispatchOrderNotification({
        orderId: updated.id,
        orderNumber: updated.orderNumber,
        customerPhone: updated.customerPhone,
        customerEmail: updated.customerEmail,
        statusTag: nextStatus,
        message: `itoya: Your parcel ${updated.orderNumber} is now "${nextStatus}".${trackingNote}`,
      });

      res.json({ order: updated });
    } catch (error) {
      console.error('Order status update error:', error);
      res.status(500).json({ error: 'Unable to update order status.' });
    }
  },
);

app.patch(
  '/api/admin/custom-orders/:id',
  requireAuth,
  requireOwner,
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Invalid custom order ID.' });
      }
      const schema = z.object({
        status: z.enum(['new', 'quoted', 'accepted', 'archived']),
        studioNotes: z.string().max(1000).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid custom order update.' });
      }
      const [updated] = await db
        .update(customOrders)
        .set({
          status: parsed.data.status,
          studioNotes: parsed.data.studioNotes ?? null,
        })
        .where(eq(customOrders.id, id))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'Custom order not found.' });
      }
      res.json({ customOrder: updated });
    } catch (error) {
      console.error('Custom order update error:', error);
      res.status(500).json({ error: 'Unable to update custom order.' });
    }
  },
);

app.patch(
  '/api/admin/settings',
  requireAuth,
  requireOwner,
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        dhakaDeliveryFee: z.number().int().min(0).max(2000),
        outsideDhakaDeliveryFee: z.number().int().min(0).max(3000),
        giftWrapPrice: z.number().int().min(0).max(2000),
        advancePercent: z.number().int().min(10).max(100),
        readyLeadTimeEn: z.string().trim().min(1).max(50),
        readyLeadTimeBn: z.string().trim().min(1).max(50),
        customLeadTimeEn: z.string().trim().min(1).max(50),
        customLeadTimeBn: z.string().trim().min(1).max(50),
        wearablesLeadTimeEn: z.string().trim().min(1).max(50),
        wearablesLeadTimeBn: z.string().trim().min(1).max(50),
        logoUrl: z
          .string()
          .max(1_600_000)
          .regex(/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/)
          .optional()
          .nullable()
          .or(z.literal('')),
        instagramHandle: z.string().trim().min(1).max(60).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid settings values.' });
      }
      await ensureSeeded();
      const [updated] = await db
        .update(storeSettings)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(storeSettings.key, 'default'))
        .returning();
      res.json({ settings: updated });
    } catch (error) {
      console.error('Settings update error:', error);
      res.status(500).json({ error: 'Unable to update settings.' });
    }
  },
);

// Sitemap & Robots for SEO
app.get('/robots.txt', (req, res) => {
  const baseUrl =
    process.env.APP_URL?.replace(/\/$/, '') ||
    `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

app.get('/sitemap.xml', async (req, res) => {
  try {
    await ensureSeeded();
    const baseUrl =
      process.env.APP_URL?.replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host')}`;
    const [cols, prods] = await Promise.all([
      db.select({ slug: collections.slug }).from(collections),
      db.select({ slug: products.slug }).from(products).where(eq(products.active, true)),
    ]);
    const staticPaths = [
      '',
      '/custom-order',
      '/gift-finder',
      '/our-story',
      '/care-and-faq',
      '/track-order',
    ];
    const urls = [
      ...staticPaths.map((p) => `${baseUrl}${p}`),
      ...cols.map((c) => `${baseUrl}/collections/${c.slug}`),
      ...prods.map((p) => `${baseUrl}/products/${p.slug}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch {
    res.status(500).send('');
  }
});

// Mount Vite dev middleware or serve static dist in production
async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`itoya server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
