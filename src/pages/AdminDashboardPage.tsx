import React, { useCallback, useEffect, useState } from 'react';
import { Printer, Plus, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { formatBdt } from '../lib/pricing';
import type { ProductItem, StoreSettings } from '../types/storefront';

const ORDER_STATUSES = [
  'Placed',
  'Confirmed',
  'In making',
  'Packed',
  'Handed to courier',
  'Delivered',
  'Cancelled',
  'Refund requested',
] as const;

type AdminTab = 'orders' | 'products' | 'custom' | 'settings';

export function AdminDashboardPage() {
  const { firebaseUser, profile, loading: authLoading, signInWithGoogle, getFreshToken } =
    useAuth();
  const { collections, refreshCatalog } = useCatalog();

  const [tab, setTab] = useState<AdminTab>('orders');
  const [data, setData] = useState<{
    summary: any;
    orders: any[];
    products: ProductItem[];
    customOrders: any[];
    settings: StoreSettings;
    notifications: any[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [printOrder, setPrintOrder] = useState<any | null>(null);

  // Product modal state
  const [editingProduct, setEditingProduct] = useState<Partial<ProductItem> | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadAdminOverview = useCallback(async () => {
    if (!firebaseUser || profile?.role !== 'owner') return;
    setLoading(true);
    setError(null);
    try {
      const token = await getFreshToken();
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to load admin data.');
      setData(json);
      setSettingsDraft(json.settings);
    } catch (err: any) {
      setError(err?.message || 'Error loading dashboard');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, profile?.role, getFreshToken]);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-sm text-[#6F5A52]">
        Checking studio access...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-8 text-center space-y-5">
          <h1 className="font-display text-4xl font-semibold text-[#604C45]">
            itoya Studio Admin
          </h1>
          <p className="text-sm text-[#6F5A52]">
            Sign in with the owner Google account to manage orders, stock, and
            custom commissions.
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="itoya-btn-primary px-7 py-3 text-sm cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  if (profile?.role !== 'owner') {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-8 text-center space-y-3">
          <h1 className="font-display text-3xl font-semibold text-[#604C45]">
            Owner access required
          </h1>
          <p className="text-sm text-[#6F5A52]">
            Signed in as <strong>{firebaseUser.email}</strong>, which does not
            have owner permissions.
          </p>
        </div>
      </div>
    );
  }

  const updateOrderStatus = async (orderId: number, orderStatus: string) => {
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      showToast(
        orderStatus === 'Handed to courier' && json.order?.trackingCode
          ? `Courier booked · Tracking ${json.order.trackingCode}`
          : `Order updated to ${orderStatus}`,
      );
      await loadAdminOverview();
    } catch (err: any) {
      setError(err?.message || 'Unable to update order status');
    }
  };

  const adjustStock = async (prod: ProductItem, delta: number) => {
    const nextStock = Math.max(0, prod.stockCount + delta);
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/admin/products/${prod.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ stockCount: nextStock }),
      });
      if (!res.ok) throw new Error('Stock update failed');
      showToast(`${prod.titleEn} stock set to ${nextStock}`);
      await Promise.all([loadAdminOverview(), refreshCatalog()]);
    } catch (err: any) {
      setError(err?.message || 'Unable to update stock');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    try {
      const token = await getFreshToken();
      const isNew = !editingProduct.id;
      const endpoint = isNew
        ? '/api/admin/products'
        : `/api/admin/products/${editingProduct.id}`;

      const payload = {
        slug: editingProduct.slug,
        collectionSlug: editingProduct.collectionSlug || 'flower-bouquets',
        titleEn: editingProduct.titleEn,
        titleBn: editingProduct.titleBn || editingProduct.titleEn,
        subtitleEn: editingProduct.subtitleEn,
        subtitleBn: editingProduct.subtitleBn || editingProduct.subtitleEn,
        descriptionEn: editingProduct.descriptionEn,
        descriptionBn: editingProduct.descriptionBn || editingProduct.descriptionEn,
        priceBdt: Number(editingProduct.priceBdt),
        fulfilmentMode: editingProduct.fulfilmentMode || 'hybrid',
        stockCount: Number(editingProduct.stockCount ?? 0),
        readyLeadDaysEn: editingProduct.readyLeadDaysEn || '1–2 days',
        readyLeadDaysBn: editingProduct.readyLeadDaysBn || '১–২ দিন',
        customLeadDaysEn: editingProduct.customLeadDaysEn || '3–5 days',
        customLeadDaysBn: editingProduct.customLeadDaysBn || '৩–৫ দিন',
        materialEn: editingProduct.materialEn || '100% combed milk cotton yarn',
        materialBn: editingProduct.materialBn || '১০০% মিল্ক কটন সুতা',
        dimensionsEn: editingProduct.dimensionsEn || 'Handcrafted standard size',
        dimensionsBn: editingProduct.dimensionsBn || 'হাতে তৈরি স্ট্যান্ডার্ড মাপ',
        customisable: Boolean(editingProduct.customisable ?? true),
        colorsJson:
          editingProduct.colorsJson ||
          JSON.stringify([
            { nameEn: 'Blush & Cream', nameBn: 'ব্লাশ ও ক্রিম', hex: '#F2CEDB' },
          ]),
        giftTagsJson:
          editingProduct.giftTagsJson ||
          JSON.stringify({
            recipients: ['friend', 'partner'],
            occasions: ['birthday', 'just-because'],
            budgetTier: '1000-1500',
          }),
        artworkKey: editingProduct.artworkKey || 'tulip-bouquet',
        imageUrl: editingProduct.imageUrl || null,
        featured: Boolean(editingProduct.featured),
        active: editingProduct.active ?? true,
      };

      const res = await fetch(endpoint, {
        method: isNew ? 'POST' : 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save product');
      setEditingProduct(null);
      showToast('Product saved');
      await Promise.all([loadAdminOverview(), refreshCatalog()]);
    } catch (err: any) {
      setError(err?.message || 'Unable to save product');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleProductImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    if (file.size > 1_100_000) {
      setError('Image must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditingProduct({ ...editingProduct, imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    setSavingSettings(true);
    try {
      const token = await getFreshToken();
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          dhakaDeliveryFee: Number(settingsDraft.dhakaDeliveryFee),
          outsideDhakaDeliveryFee: Number(settingsDraft.outsideDhakaDeliveryFee),
          giftWrapPrice: Number(settingsDraft.giftWrapPrice),
          advancePercent: Number(settingsDraft.advancePercent),
          readyLeadTimeEn: settingsDraft.readyLeadTimeEn,
          readyLeadTimeBn: settingsDraft.readyLeadTimeBn,
          customLeadTimeEn: settingsDraft.customLeadTimeEn,
          customLeadTimeBn: settingsDraft.customLeadTimeBn,
          wearablesLeadTimeEn: settingsDraft.wearablesLeadTimeEn,
          wearablesLeadTimeBn: settingsDraft.wearablesLeadTimeBn,
          logoUrl: settingsDraft.logoUrl || null,
          instagramHandle: (settingsDraft.instagramHandle || '_.itoya').replace(/^@/, ''),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save settings');
      showToast('Store settings saved');
      await Promise.all([loadAdminOverview(), refreshCatalog()]);
    } catch (err: any) {
      setError(err?.message || 'Unable to update settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const updateCustomStatus = async (id: number, status: string, studioNotes: string) => {
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/admin/custom-orders/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, studioNotes }),
      });
      if (!res.ok) throw new Error('Update failed');
      showToast('Custom inquiry updated');
      await loadAdminOverview();
    } catch (err: any) {
      setError(err?.message || 'Unable to update custom order');
    }
  };

  const filteredOrders =
    data?.orders.filter((o) =>
      statusFilter === 'ALL' ? true : o.orderStatus === statusFilter,
    ) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Print Packing Slip View */}
      {printOrder && (
        <div className="fixed inset-0 z-50 bg-[#FFF9F0] p-6 sm:p-10 overflow-y-auto">
          <div className="no-print max-w-2xl mx-auto flex justify-between items-center mb-6">
            <button
              type="button"
              onClick={() => window.print()}
              className="itoya-btn-primary px-5 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print packing slip & gift card</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintOrder(null)}
              className="itoya-btn-secondary px-4 py-2 text-sm cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="max-w-2xl mx-auto space-y-8">
            <div className="border border-[#604C45] rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-start border-b border-dashed border-[#604C45] pb-3">
                <div>
                  <h2 className="font-display text-3xl font-semibold">itoya</h2>
                  <p className="text-xs">Handcrafted in Dhaka · Packing Slip</p>
                </div>
                <div className="text-right text-xs tabular-nums">
                  <p className="font-bold text-sm">{printOrder.orderNumber}</p>
                  <p>{new Date(printOrder.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="text-sm space-y-1">
                <p>
                  <strong>Recipient:</strong> {printOrder.customerName} (
                  {printOrder.customerPhone})
                </p>
                <p>
                  <strong>Address:</strong> {printOrder.deliveryAddress}
                </p>
                <p>
                  <strong>COD to collect:</strong>{' '}
                  <span className="tabular-nums">
                    {formatBdt(printOrder.remainingCodBdt, 'en')}
                  </span>
                </p>
              </div>
              <div className="border-t border-dashed border-[#604C45] pt-3 space-y-1.5 text-sm">
                {printOrder.items?.map((item: any) => (
                  <div key={item.id} className="flex justify-between">
                    <span>
                      {item.titleEn} ({item.selectedColor}) × {item.quantity}
                      {item.giftWrap ? ' [Gift Wrap]' : ''}
                      {item.customNote ? ` — Note: ${item.customNote}` : ''}
                    </span>
                    <span className="tabular-nums">
                      {formatBdt(item.unitPriceBdt * item.quantity, 'en')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {printOrder.giftMessage && (
              <div className="border-2 border-dashed border-[#D6A1B1] rounded-2xl p-8 text-center space-y-3 bg-[#FFF9F0]">
                <p className="font-handwritten text-2xl text-[#70886F]">
                  A little magic, made by hand
                </p>
                <p className="font-display text-2xl italic text-[#604C45]">
                  “{printOrder.giftMessage}”
                </p>
                <p className="text-xs text-[#6F5A52]">— packed with care by itoya</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#604C45]">
            Studio Admin
          </h1>
          <p className="text-xs text-[#6F5A52]">{profile.email}</p>
        </div>
        <button
          type="button"
          onClick={loadAdminOverview}
          className="itoya-btn-secondary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {toast && (
        <div className="no-print rounded-xl bg-[#C6E2CE] text-[#1D3528] px-4 py-2.5 text-sm font-bold">
          {toast}
        </div>
      )}

      {error && (
        <div className="no-print rounded-xl bg-[#BA1A1A]/10 border border-[#BA1A1A] px-4 py-2.5 text-sm font-bold text-[#BA1A1A]">
          {error}
        </div>
      )}

      {/* Sales Summary Strip */}
      {data && (
        <div className="no-print grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-2xl bg-[#FFF9F0] border border-[#DCC1B8] p-4">
            <p className="text-xs text-[#6F5A52]">Total Revenue</p>
            <p className="mt-1 text-xl font-bold tabular-nums">
              {formatBdt(data.summary.totalRevenueBdt, 'en')}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9F0] border border-[#DCC1B8] p-4">
            <p className="text-xs text-[#6F5A52]">Collected Online</p>
            <p className="mt-1 text-xl font-bold tabular-nums">
              {formatBdt(data.summary.totalPaidBdt, 'en')}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9F0] border border-[#DCC1B8] p-4">
            <p className="text-xs text-[#6F5A52]">Active Studio Orders</p>
            <p className="mt-1 text-xl font-bold tabular-nums">
              {data.summary.pendingOrdersCount} / {data.summary.totalOrders}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9F0] border border-[#DCC1B8] p-4">
            <p className="text-xs text-[#6F5A52]">Custom Inbox (New)</p>
            <p className="mt-1 text-xl font-bold tabular-nums">
              {data.summary.newCustomRequests}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-dashed border-[#DCC1B8] pb-3">
        {(
          [
            { id: 'orders', label: 'Orders' },
            { id: 'products', label: 'Products & Stock' },
            { id: 'custom', label: 'Custom Inbox' },
            { id: 'settings', label: 'Delivery & Advance Settings' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-[#C6E2CE] text-[#1D3528]'
                : 'bg-[#EDE3D5]/60 text-[#6F5A52] hover:bg-[#F6DFE8]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && !data && (
        <p className="text-sm text-[#6F5A52]">Loading studio records...</p>
      )}

      {/* ORDERS TAB */}
      {data && tab === 'orders' && (
        <div className="no-print space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#6F5A52]">Filter status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#DCC1B8] bg-[#FFF9F0] px-3 py-1.5 text-xs font-bold"
            >
              <option value="ALL">All ({data.orders.length})</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCC1B8] p-8 text-center text-sm text-[#6F5A52]">
              No orders in this filter yet.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#70886F] font-bold">
                        {order.paymentMethod.toUpperCase()} · {order.paymentStatus}
                        {order.hasMadeToOrder ? ' · Contains Made-to-order' : ''}
                      </p>
                      <h3 className="font-display text-2xl font-semibold tabular-nums">
                        {order.orderNumber} — {order.customerName}
                      </h3>
                      <p className="text-xs text-[#6F5A52]">
                        {order.customerPhone} · {order.deliveryZone} ·{' '}
                        {order.deliveryAddress}
                      </p>
                    </div>

                    <div className="text-right tabular-nums text-sm">
                      <p className="font-bold">{formatBdt(order.totalBdt, 'en')}</p>
                      <p className="text-xs text-[#6F5A52]">
                        Paid {formatBdt(order.paidAmountBdt, 'en')} · COD{' '}
                        {formatBdt(order.remainingCodBdt, 'en')}
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-[#6F5A52] space-y-1 border-t border-dashed border-[#DCC1B8] pt-2.5">
                    {order.items?.map((item: any) => (
                      <div key={item.id}>
                        • {item.titleEn} ({item.selectedColor}) × {item.quantity} [
                        {item.fulfilmentType}]
                        {item.customNote ? ` — "${item.customNote}"` : ''}
                      </div>
                    ))}
                    {order.trackingCode && (
                      <div className="text-[#1D3528] font-bold pt-1">
                        Courier: {order.courierProvider} · Consignment{' '}
                        {order.consignmentId} · Tracking {order.trackingCode}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-[#6F5A52]">
                        Status:
                      </label>
                      <select
                        value={order.orderStatus}
                        onChange={(e) =>
                          updateOrderStatus(order.id, e.target.value)
                        }
                        className="rounded-xl border border-[#DCC1B8] bg-[#FFF9F0] px-3 py-1.5 text-xs font-bold"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPrintOrder(order)}
                      className="itoya-btn-secondary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Packing slip</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PRODUCTS TAB */}
      {data && tab === 'products' && (
        <div className="no-print space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#6F5A52]">
              Placeholder seed items are marked below until edited or replaced by
              the owner.
            </p>
            <button
              type="button"
              onClick={() =>
                setEditingProduct({
                  slug: '',
                  collectionSlug: collections[0]?.slug || 'flower-bouquets',
                  titleEn: '',
                  titleBn: '',
                  subtitleEn: '',
                  subtitleBn: '',
                  descriptionEn: '',
                  descriptionBn: '',
                  priceBdt: 1000,
                  fulfilmentMode: 'hybrid',
                  stockCount: 3,
                  readyLeadDaysEn: '1–2 days',
                  readyLeadDaysBn: '১–২ দিন',
                  customLeadDaysEn: '3–5 days',
                  customLeadDaysBn: '৩–৫ দিন',
                  materialEn: '100% combed milk cotton yarn',
                  materialBn: '১০০% মিল্ক কটন সুতা',
                  dimensionsEn: 'Height 25 cm',
                  dimensionsBn: 'উচ্চতা ২৫ সেমি',
                  customisable: true,
                  artworkKey: 'tulip-bouquet',
                  featured: false,
                  active: true,
                })
              }
              className="itoya-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add product</span>
            </button>
          </div>

          <div className="space-y-3">
            {data.products.map((prod) => (
              <div
                key={prod.id}
                className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[#70886F] font-bold">
                    {prod.collectionSlug} · {prod.fulfilmentMode}
                    {prod.isPlaceholderSeed ? ' · Placeholder Seed' : ''}
                    {!prod.active ? ' · Inactive' : ''}
                  </p>
                  <h3 className="font-display text-2xl font-semibold">
                    {prod.titleEn}
                  </h3>
                  <p className="text-sm font-bold tabular-nums">
                    {formatBdt(prod.priceBdt, 'en')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {prod.fulfilmentMode !== 'made_to_order' && (
                    <div className="inline-flex items-center border border-[#DCC1B8] rounded-full bg-[#EDE3D5]/40">
                      <button
                        type="button"
                        onClick={() => adjustStock(prod, -1)}
                        className="px-3 py-1 text-xs font-bold cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2 text-xs font-bold tabular-nums">
                        Stock: {prod.stockCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustStock(prod, 1)}
                        className="px-3 py-1 text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setEditingProduct(prod)}
                    className="itoya-btn-secondary px-4 py-1.5 text-xs cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Product Edit / Create Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#604C45]/40 flex items-center justify-center p-4">
          <div className="bg-[#FFF9F0] border border-[#DCC1B8] rounded-[24px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-dashed border-[#DCC1B8] pb-3">
              <h2 className="font-display text-2xl font-semibold">
                {editingProduct.id ? 'Edit product' : 'New handmade product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-1.5 rounded-full hover:bg-[#EDE3D5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1">Title (EN)</label>
                  <input
                    required
                    value={editingProduct.titleEn || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, titleEn: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Title (BN)</label>
                  <input
                    value={editingProduct.titleBn || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, titleBn: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1">URL Slug</label>
                  <input
                    required
                    value={editingProduct.slug || ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                      })
                    }
                    className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Collection</label>
                  <select
                    value={editingProduct.collectionSlug || 'flower-bouquets'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        collectionSlug: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2 bg-[#FFF9F0]"
                  >
                    {collections.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Price (BDT)</label>
                  <input
                    type="number"
                    required
                    min={50}
                    value={editingProduct.priceBdt ?? 1000}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        priceBdt: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2 tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1">
                    Fulfilment Mode
                  </label>
                  <select
                    value={editingProduct.fulfilmentMode || 'hybrid'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        fulfilmentMode: e.target.value as any,
                      })
                    }
                    className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2 bg-[#FFF9F0]"
                  >
                    <option value="stock">Ready stock only</option>
                    <option value="made_to_order">Made to order only</option>
                    <option value="hybrid">Hybrid (stock → made to order)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Stock Count</label>
                  <input
                    type="number"
                    min={0}
                    value={editingProduct.stockCount ?? 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stockCount: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1">Custom Lead</label>
                  <input
                    value={editingProduct.customLeadDaysEn || '3–5 days'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        customLeadDaysEn: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">Subtitle (EN)</label>
                <input
                  required
                  value={editingProduct.subtitleEn || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, subtitleEn: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2"
                />
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">
                  Description (EN)
                </label>
                <textarea
                  rows={3}
                  required
                  value={editingProduct.descriptionEn || ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      descriptionEn: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2"
                />
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">
                  Product Photo (optional upload, &lt; 1MB)
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleProductImageUpload}
                  className="text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.featured)}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        featured: e.target.checked,
                      })
                    }
                  />
                  Featured on homepage
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold">
                  <input
                    type="checkbox"
                    checked={editingProduct.active ?? true}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        active: e.target.checked,
                      })
                    }
                  />
                  Active in storefront
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="itoya-btn-secondary px-5 py-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="itoya-btn-primary px-6 py-2 text-xs cursor-pointer"
                >
                  {savingProduct ? 'Saving...' : 'Save product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOM INBOX TAB */}
      {data && tab === 'custom' && (
        <div className="no-print space-y-3">
          {data.customOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCC1B8] p-8 text-center text-sm text-[#6F5A52]">
              No custom requests yet.
            </div>
          ) : (
            data.customOrders.map((reqItem) => (
              <div
                key={reqItem.id}
                className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-5 space-y-3"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#70886F]">
                      {reqItem.referenceCode} · {reqItem.status.toUpperCase()}
                    </p>
                    <h3 className="font-display text-2xl font-semibold">
                      {reqItem.customerName} ({reqItem.customerPhone})
                    </h3>
                    <p className="text-xs text-[#6F5A52]">
                      {reqItem.occasion} · Palette: {reqItem.colorPalette} · Budget{' '}
                      {formatBdt(reqItem.budgetBdt, 'en')} · Needed by{' '}
                      {reqItem.deadlineDate}
                    </p>
                  </div>
                  <select
                    value={reqItem.status}
                    onChange={(e) =>
                      updateCustomStatus(
                        reqItem.id,
                        e.target.value,
                        reqItem.studioNotes || '',
                      )
                    }
                    className="rounded-xl border border-[#DCC1B8] bg-[#FFF9F0] px-3 py-1.5 text-xs font-bold self-start"
                  >
                    <option value="new">New</option>
                    <option value="quoted">Quoted</option>
                    <option value="accepted">Accepted</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <p className="text-sm text-[#604C45]">{reqItem.description}</p>
                {reqItem.referenceImageData && (
                  <img
                    src={reqItem.referenceImageData}
                    alt="Customer reference"
                    className="w-32 h-32 object-cover rounded-xl border border-[#DCC1B8]"
                  />
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* SETTINGS TAB */}
      {data && tab === 'settings' && settingsDraft && (
        <form
          onSubmit={handleSaveSettings}
          className="no-print max-w-2xl rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-2xl font-semibold">
            Delivery fees & advance rules
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="text-xs font-bold block mb-1">
                Inside Dhaka Delivery (BDT)
              </label>
              <input
                type="number"
                min={0}
                value={settingsDraft.dhakaDeliveryFee}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    dhakaDeliveryFee: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">
                Outside Dhaka Delivery (BDT)
              </label>
              <input
                type="number"
                min={0}
                value={settingsDraft.outsideDhakaDeliveryFee}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    outsideDhakaDeliveryFee: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">
                Gift Wrapping Fee (BDT)
              </label>
              <input
                type="number"
                min={0}
                value={settingsDraft.giftWrapPrice}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    giftWrapPrice: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">
                Made-to-Order Advance (%)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={settingsDraft.advancePercent}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    advancePercent: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-bold block mb-1">
                Instagram Username
              </label>
              <input
                type="text"
                value={settingsDraft.instagramHandle || '_.itoya'}
                onChange={(e) =>
                  setSettingsDraft({
                    ...settingsDraft,
                    instagramHandle: e.target.value.replace(/^@/, ''),
                  })
                }
                className="w-full rounded-xl border border-[#DCC1B8] px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2 space-y-2 pt-2 border-t border-dashed border-[#DCC1B8]">
              <label className="text-xs font-bold block">
                Boutique Logo (PNG, JPG, WebP, or SVG under 1MB)
              </label>
              <div className="flex flex-wrap items-center gap-4">
                {settingsDraft.logoUrl && (
                  <img
                    src={settingsDraft.logoUrl}
                    alt="Current boutique logo"
                    className="w-14 h-14 rounded-full object-cover border border-[#DCC1B8]"
                  />
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 1_000_000) {
                      setError('Logo image must be under 1 MB.');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setSettingsDraft({ ...settingsDraft, logoUrl: reader.result });
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="text-xs"
                />
                {settingsDraft.logoUrl && (
                  <button
                    type="button"
                    onClick={() => setSettingsDraft({ ...settingsDraft, logoUrl: null })}
                    className="text-xs font-bold text-[#BA1A1A] hover:underline cursor-pointer"
                  >
                    Remove logo
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="itoya-btn-primary px-6 py-2.5 text-sm cursor-pointer"
          >
            {savingSettings ? 'Saving...' : 'Save studio settings'}
          </button>
        </form>
      )}
    </div>
  );
}
