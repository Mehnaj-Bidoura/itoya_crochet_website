import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name'),
  role: text('role').notNull().default('customer'), // 'customer' | 'owner'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const storeSettings = pgTable('store_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  dhakaDeliveryFee: integer('dhaka_delivery_fee').notNull().default(70),
  outsideDhakaDeliveryFee: integer('outside_dhaka_delivery_fee').notNull().default(130),
  giftWrapPrice: integer('gift_wrap_price').notNull().default(120),
  advancePercent: integer('advance_percent').notNull().default(50),
  readyLeadTimeEn: text('ready_lead_time_en').notNull().default('1–2 days'),
  readyLeadTimeBn: text('ready_lead_time_bn').notNull().default('১–২ দিন'),
  customLeadTimeEn: text('custom_lead_time_en').notNull().default('3–5 days'),
  customLeadTimeBn: text('custom_lead_time_bn').notNull().default('৩–৫ দিন'),
  wearablesLeadTimeEn: text('wearables_lead_time_en').notNull().default('7–10 days'),
  wearablesLeadTimeBn: text('wearables_lead_time_bn').notNull().default('৭–১০ দিন'),
  logoUrl: text('logo_url'),
  instagramHandle: text('instagram_handle').notNull().default('_.itoya'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const collections = pgTable('collections', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  houseGroup: text('house_group').notNull(), // 'bloom-garden' | 'heritage-tales' | 'tiny-treasures' | 'gift-atelier'
  nameEn: text('name_en').notNull(),
  nameBn: text('name_bn').notNull(),
  taglineEn: text('tagline_en').notNull(),
  taglineBn: text('tagline_bn').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionBn: text('description_bn').notNull(),
  artworkKey: text('artwork_key').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  collectionSlug: text('collection_slug').notNull(),
  titleEn: text('title_en').notNull(),
  titleBn: text('title_bn').notNull(),
  subtitleEn: text('subtitle_en').notNull(),
  subtitleBn: text('subtitle_bn').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionBn: text('description_bn').notNull(),
  priceBdt: integer('price_bdt').notNull(),
  fulfilmentMode: text('fulfilment_mode').notNull().default('hybrid'), // 'stock' | 'made_to_order' | 'hybrid'
  stockCount: integer('stock_count').notNull().default(0),
  readyLeadDaysEn: text('ready_lead_days_en').notNull().default('1–2 days'),
  readyLeadDaysBn: text('ready_lead_days_bn').notNull().default('১–২ দিন'),
  customLeadDaysEn: text('custom_lead_days_en').notNull().default('3–5 days'),
  customLeadDaysBn: text('custom_lead_days_bn').notNull().default('৩–৫ দিন'),
  materialEn: text('material_en').notNull(),
  materialBn: text('material_bn').notNull(),
  dimensionsEn: text('dimensions_en').notNull(),
  dimensionsBn: text('dimensions_bn').notNull(),
  customisable: boolean('customisable').notNull().default(true),
  colorsJson: text('colors_json').notNull(),
  giftTagsJson: text('gift_tags_json').notNull(),
  artworkKey: text('artwork_key').notNull(),
  imageUrl: text('image_url'),
  featured: boolean('featured').notNull().default(false),
  active: boolean('active').notNull().default(true),
  isPlaceholderSeed: boolean('is_placeholder_seed').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  userUid: text('user_uid'),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email'),
  deliveryZone: text('delivery_zone').notNull(), // 'dhaka' | 'outside_dhaka'
  deliveryAddress: text('delivery_address').notNull(),
  paymentMethod: text('payment_method').notNull(), // 'bkash' | 'nagad' | 'card' | 'cod'
  paymentStatus: text('payment_status').notNull().default('pending'),
  orderStatus: text('order_status').notNull().default('Placed'),
  hasMadeToOrder: boolean('has_made_to_order').notNull().default(false),
  subtotalBdt: integer('subtotal_bdt').notNull(),
  giftWrapTotalBdt: integer('gift_wrap_total_bdt').notNull().default(0),
  deliveryFeeBdt: integer('delivery_fee_bdt').notNull(),
  totalBdt: integer('total_bdt').notNull(),
  advanceDueBdt: integer('advance_due_bdt').notNull().default(0),
  paidAmountBdt: integer('paid_amount_bdt').notNull().default(0),
  remainingCodBdt: integer('remaining_cod_bdt').notNull().default(0),
  codSmsConfirmed: boolean('cod_sms_confirmed').notNull().default(false),
  codConfirmCode: text('cod_confirm_code'),
  courierProvider: text('courier_provider'),
  consignmentId: text('consignment_id'),
  trackingCode: text('tracking_code'),
  courierStatus: text('courier_status'),
  giftMessage: text('gift_message'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id)
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  productSlug: text('product_slug').notNull(),
  titleEn: text('title_en').notNull(),
  titleBn: text('title_bn').notNull(),
  quantity: integer('quantity').notNull(),
  unitPriceBdt: integer('unit_price_bdt').notNull(),
  selectedColor: text('selected_color').notNull(),
  customNote: text('custom_note'),
  giftWrap: boolean('gift_wrap').notNull().default(false),
  fulfilmentType: text('fulfilment_type').notNull(), // 'ready' | 'made_to_order'
  leadTimeText: text('lead_time_text').notNull(),
});

export const paymentTransactions = pgTable('payment_transactions', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id)
    .notNull(),
  provider: text('provider').notNull(),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  transactionId: text('transaction_id').notNull(),
  amountBdt: integer('amount_bdt').notNull(),
  status: text('status').notNull(),
  rawPayloadJson: text('raw_payload_json').notNull(),
  verifiedAt: timestamp('verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderNotifications = pgTable('order_notifications', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id)
    .notNull(),
  channel: text('channel').notNull(), // 'email' | 'sms'
  recipient: text('recipient').notNull(),
  statusTag: text('status_tag').notNull(),
  message: text('message').notNull(),
  providerStatus: text('provider_status').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customOrders = pgTable('custom_orders', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email'),
  occasion: text('occasion').notNull(),
  colorPalette: text('color_palette').notNull(),
  budgetBdt: integer('budget_bdt').notNull(),
  deadlineDate: text('deadline_date').notNull(),
  description: text('description').notNull(),
  referenceImageData: text('reference_image_data'),
  status: text('status').notNull().default('new'), // 'new' | 'quoted' | 'accepted' | 'archived'
  studioNotes: text('studio_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  payments: many(paymentTransactions),
  notifications: many(orderNotifications),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const paymentTransactionsRelations = relations(paymentTransactions, ({ one }) => ({
  order: one(orders, {
    fields: [paymentTransactions.orderId],
    references: [orders.id],
  }),
}));

export const orderNotificationsRelations = relations(orderNotifications, ({ one }) => ({
  order: one(orders, {
    fields: [orderNotifications.orderId],
    references: [orders.id],
  }),
}));
