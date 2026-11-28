import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { translations } from '../i18n/translations';
import {
  calculateOrderTotals,
  formatBdt,
  normalizeBdPhone,
  PaymentMethod,
  PaymentSplitMode,
  resolveLineFulfilment,
} from '../lib/pricing';
import { useStore } from '../store/useStore';

interface ConfirmedOrderState {
  orderNumber: string;
  totalBdt: number;
  advanceDueBdt?: number;
  remainingCodBdt?: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  codSmsConfirmed?: boolean;
  sandboxSmsCode?: string;
}

export function CheckoutPage() {
  const {
    lang,
    bag,
    deliveryZone,
    setDeliveryZone,
    clearBag,
  } = useStore();
  const { settings, refreshCatalog } = useCatalog();
  const { getFreshToken, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const t = translations[lang];

  const [customerName, setCustomerName] = useState(profile?.name || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || '');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bkash');
  const [paymentSplit, setPaymentSplit] = useState<PaymentSplitMode>('advance');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrderState | null>(null);

  // COD SMS verification state
  const [codCodeInput, setCodCodeInput] = useState('');
  const [codVerifying, setCodVerifying] = useState(false);
  const [codMessage, setCodMessage] = useState<string | null>(null);

  // If redirected back from gateway callback
  const returnedOrderNum = searchParams.get('order');
  const returnedPaymentOutcome = searchParams.get('payment');

  useEffect(() => {
    if (profile?.name && !customerName) setCustomerName(profile.name);
    if (profile?.email && !customerEmail) setCustomerEmail(profile.email);
  }, [profile, customerName, customerEmail]);

  const resolvedLines = bag.map((item) => {
    try {
      const res = resolveLineFulfilment(
        item.fulfilmentMode,
        item.stockCount,
        item.quantity,
        item.readyLeadDaysEn,
        item.readyLeadDaysBn,
        item.customLeadDaysEn,
        item.customLeadDaysBn,
      );
      return { item, res };
    } catch {
      return {
        item,
        res: {
          fulfilmentType: 'made_to_order' as const,
          stockToDecrement: 0,
          leadTimeEn: item.customLeadDaysEn,
          leadTimeBn: item.customLeadDaysBn,
        },
      };
    }
  });

  const hasMadeToOrder = resolvedLines.some(
    (l) => l.res.fulfilmentType === 'made_to_order',
  );

  useEffect(() => {
    if (hasMadeToOrder && paymentMethod === 'cod') {
      setPaymentMethod('bkash');
    }
  }, [hasMadeToOrder, paymentMethod]);

  const totals =
    bag.length > 0
      ? calculateOrderTotals({
          items: resolvedLines.map(({ item, res }) => ({
            unitPriceBdt: item.priceBdt,
            quantity: item.quantity,
            giftWrap: item.giftWrap,
            fulfilmentType: res.fulfilmentType,
          })),
          deliveryZone,
          paymentMethod: hasMadeToOrder && paymentMethod === 'cod' ? 'bkash' : paymentMethod,
          paymentSplit,
          settings,
        })
      : null;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const normalized = normalizeBdPhone(customerPhone);
    if (!normalized) {
      setErrorMsg(t.checkout.phoneHint);
      return;
    }
    if (bag.length === 0) {
      setErrorMsg(t.bag.emptyTitle);
      return;
    }

    setSubmitting(true);
    try {
      const token = await getFreshToken();
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          customerName,
          customerPhone: normalized,
          customerEmail,
          deliveryZone,
          deliveryAddress,
          paymentMethod,
          paymentSplit,
          giftMessage,
          items: bag.map((b) => ({
            productId: b.productId,
            quantity: b.quantity,
            selectedColor: b.selectedColor,
            customNote: b.customNote,
            giftWrap: b.giftWrap,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Checkout failed.');
      }

      clearBag();
      await refreshCatalog();

      if (data.paymentSession?.gatewayUrl) {
        const url: string = data.paymentSession.gatewayUrl;
        if (url.startsWith('/')) {
          navigate(url);
        } else {
          window.location.href = url;
        }
        return;
      }

      setConfirmedOrder(data.order);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmedOrder) return;
    setCodVerifying(true);
    setCodMessage(null);
    try {
      const res = await fetch('/api/orders/cod-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: confirmedOrder.orderNumber,
          phone: customerPhone,
          code: codCodeInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid code');
      setConfirmedOrder({
        ...confirmedOrder,
        codSmsConfirmed: true,
        orderStatus: data.orderStatus,
        paymentStatus: data.paymentStatus,
      });
      setCodMessage(
        lang === 'bn'
          ? 'ক্যাশ অন ডেলিভারি নিশ্চিত হয়েছে!'
          : 'COD confirmed! Our studio is preparing your parcel.',
      );
    } catch (err: any) {
      setCodMessage(err?.message || 'Code check failed');
    } finally {
      setCodVerifying(false);
    }
  };

  // Gateway redirect confirmation view
  if (returnedOrderNum && !confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-8 sm:p-10 text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 text-[#70886F] mx-auto" />
          <h1 className="font-display text-4xl font-semibold text-[#604C45]">
            {returnedPaymentOutcome === 'success'
              ? t.checkout.confirmedTitle
              : returnedPaymentOutcome === 'cancel'
                ? 'Payment cancelled'
                : 'Payment needs attention'}
          </h1>
          <p className="text-base text-[#6F5A52]">
            {lang === 'bn' ? 'অর্ডার নম্বর:' : 'Order number:'}{' '}
            <strong className="text-[#604C45] tabular-nums">{returnedOrderNum}</strong>
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to={`/track-order?order=${encodeURIComponent(returnedOrderNum)}`}
              className="itoya-btn-primary px-6 py-3 text-sm"
            >
              {t.checkout.trackLink}
            </Link>
            <Link to="/" className="itoya-btn-secondary px-6 py-3 text-sm">
              {lang === 'bn' ? 'হোমপেজে যান' : 'Back to boutique'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // COD or immediate order confirmation view
  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-8 space-y-5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-[#70886F] shrink-0" />
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#604C45]">
                {t.checkout.confirmedTitle}
              </h1>
              <p className="text-sm text-[#6F5A52]">
                Order <strong className="tabular-nums">{confirmedOrder.orderNumber}</strong> ·{' '}
                Total <strong className="tabular-nums">{formatBdt(confirmedOrder.totalBdt, lang)}</strong>
              </p>
            </div>
          </div>

          {confirmedOrder.paymentMethod === 'cod' && !confirmedOrder.codSmsConfirmed && (
            <form
              onSubmit={handleVerifyCod}
              className="rounded-2xl bg-[#F6DFE8]/65 border border-[#DCC1B8] p-5 space-y-4"
            >
              <h2 className="font-display text-2xl font-semibold text-[#604C45]">
                {t.checkout.codVerifyTitle}
              </h2>
              <p className="text-sm text-[#6F5A52]">{t.checkout.codVerifyBody}</p>
              {confirmedOrder.sandboxSmsCode && (
                <p className="text-xs text-[#1D3528] bg-[#C6E2CE]/60 rounded-xl px-3.5 py-2">
                  Sandbox SMS preview code:{' '}
                  <strong className="tabular-nums">{confirmedOrder.sandboxSmsCode}</strong>
                </p>
              )}
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={codCodeInput}
                  onChange={(e) => setCodCodeInput(e.target.value)}
                  placeholder="4-digit code"
                  className="w-36 rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm font-bold tracking-widest tabular-nums"
                />
                <button
                  type="submit"
                  disabled={codVerifying}
                  className="itoya-btn-primary px-5 py-2.5 text-sm cursor-pointer"
                >
                  {t.checkout.verifyCodBtn}
                </button>
              </div>
              {codMessage && <p className="text-sm font-bold text-[#1D3528]">{codMessage}</p>}
            </form>
          )}

          {confirmedOrder.codSmsConfirmed && (
            <div className="rounded-xl bg-[#C6E2CE]/45 border border-[#A3B99C] px-4 py-3 text-sm text-[#1D3528]">
              {codMessage || 'COD verified & confirmed!'}
            </div>
          )}

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to={`/track-order?order=${encodeURIComponent(confirmedOrder.orderNumber)}`}
              className="itoya-btn-primary px-6 py-2.5 text-sm"
            >
              {t.checkout.trackLink}
            </Link>
            <Link to="/" className="itoya-btn-secondary px-6 py-2.5 text-sm">
              {lang === 'bn' ? 'আরও দেখুন' : 'Continue browsing'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (bag.length === 0 || !totals) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-semibold text-[#604C45]">
          {t.bag.emptyTitle}
        </h1>
        <Link
          to="/collections/flower-bouquets"
          className="itoya-btn-primary inline-block px-7 py-3 text-sm"
        >
          {t.bag.browseBtn}
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#604C45]">
          {t.checkout.title}
        </h1>
        <p className="mt-1 text-sm sm:text-base text-[#6F5A52]">
          {t.checkout.subtitle}
        </p>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-6 rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 sm:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="chk-name" className="text-sm font-bold text-[#604C45] block">
                {t.checkout.fullName}
              </label>
              <input
                id="chk-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="chk-phone" className="text-sm font-bold text-[#604C45] block">
                {t.checkout.phone}
              </label>
              <input
                id="chk-phone"
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm tabular-nums"
              />
              <p className="text-xs text-[#6F5A52]">{t.checkout.phoneHint}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="chk-email" className="text-sm font-bold text-[#604C45] block">
              {t.checkout.email}
            </label>
            <input
              id="chk-email"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-2">
            <span className="text-sm font-bold text-[#604C45] block">
              {t.bag.deliveryZone}
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDeliveryZone('dhaka')}
                className={`py-3 px-4 rounded-xl text-sm font-bold border text-left transition-colors cursor-pointer ${
                  deliveryZone === 'dhaka'
                    ? 'bg-[#C6E2CE] text-[#1D3528] border-[#70886F]'
                    : 'bg-[#FFF9F0] text-[#6F5A52] border-[#DCC1B8]'
                }`}
              >
                <div>{t.bag.dhakaOption}</div>
                <div className="text-xs tabular-nums mt-0.5">
                  {formatBdt(settings.dhakaDeliveryFee, lang)}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryZone('outside_dhaka')}
                className={`py-3 px-4 rounded-xl text-sm font-bold border text-left transition-colors cursor-pointer ${
                  deliveryZone === 'outside_dhaka'
                    ? 'bg-[#C6E2CE] text-[#1D3528] border-[#70886F]'
                    : 'bg-[#FFF9F0] text-[#6F5A52] border-[#DCC1B8]'
                }`}
              >
                <div>{t.bag.outsideOption}</div>
                <div className="text-xs tabular-nums mt-0.5">
                  {formatBdt(settings.outsideDhakaDeliveryFee, lang)}
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="chk-address" className="text-sm font-bold text-[#604C45] block">
              {t.checkout.address}
            </label>
            <textarea
              id="chk-address"
              rows={3}
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder={t.checkout.addressPlaceholder}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="chk-gift-msg" className="text-sm font-bold text-[#604C45] block">
              {t.checkout.giftMessage}
            </label>
            <textarea
              id="chk-gift-msg"
              rows={2}
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder={t.checkout.giftMessagePlaceholder}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Payment Methods */}
          <div className="space-y-3 pt-2 border-t border-dashed border-[#DCC1B8]">
            <span className="text-sm font-bold text-[#604C45] block">
              {t.checkout.paymentMethod}
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { id: 'bkash', label: t.checkout.bkash, disabled: false },
                  { id: 'nagad', label: t.checkout.nagad, disabled: false },
                  { id: 'card', label: t.checkout.card, disabled: false },
                  { id: 'cod', label: t.checkout.cod, disabled: hasMadeToOrder },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={m.disabled}
                  onClick={() => setPaymentMethod(m.id)}
                  className={`py-3 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    paymentMethod === m.id
                      ? 'bg-[#C6E2CE] text-[#1D3528] border-[#70886F]'
                      : 'bg-[#FFF9F0] text-[#604C45] border-[#DCC1B8]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {hasMadeToOrder && (
              <div className="space-y-2.5 pt-2">
                <p className="text-xs text-[#6F5A52]">{t.checkout.codDisabledNote}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentSplit('advance')}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer ${
                      paymentSplit === 'advance'
                        ? 'bg-[#F6DFE8] border-[#604C45] text-[#604C45]'
                        : 'bg-[#FFF9F0] border-[#DCC1B8] text-[#6F5A52]'
                    }`}
                  >
                    {t.checkout.payAdvance} ({settings.advancePercent}%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentSplit('full')}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer ${
                      paymentSplit === 'full'
                        ? 'bg-[#F6DFE8] border-[#604C45] text-[#604C45]'
                        : 'bg-[#FFF9F0] border-[#DCC1B8] text-[#6F5A52]'
                    }`}
                  >
                    {t.checkout.payFull}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary Right */}
        <aside className="lg:col-span-5 rounded-[24px] bg-[#EDE3D5]/60 border border-[#DCC1B8] p-6 sm:p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-semibold text-[#604C45]">
            {lang === 'bn' ? 'পার্সেল সারসংক্ষেপ' : 'Parcel summary'}
          </h2>

          <div className="space-y-3 border-b border-dashed border-[#DCC1B8] pb-4">
            {resolvedLines.map(({ item, res }) => (
              <div key={item.lineKey} className="flex justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-[#604C45]">
                    {lang === 'bn' ? item.titleBn : item.titleEn} × {item.quantity}
                  </p>
                  <p className="text-xs text-[#6F5A52]">
                    {item.selectedColor} ·{' '}
                    {res.fulfilmentType === 'ready'
                      ? t.product.readyToShip
                      : t.product.madeToOrder}
                    {item.giftWrap ? ` · ${t.bag.giftWrappedTag}` : ''}
                  </p>
                </div>
                <span className="font-bold tabular-nums shrink-0">
                  {formatBdt(
                    item.priceBdt * item.quantity +
                      (item.giftWrap ? settings.giftWrapPrice * item.quantity : 0),
                    lang,
                  )}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#6F5A52]">{t.bag.subtotal}</span>
              <span className="font-bold tabular-nums">
                {formatBdt(totals.subtotalBdt, lang)}
              </span>
            </div>
            {totals.giftWrapTotalBdt > 0 && (
              <div className="flex justify-between">
                <span className="text-[#6F5A52]">{t.bag.giftWrap}</span>
                <span className="font-bold tabular-nums">
                  {formatBdt(totals.giftWrapTotalBdt, lang)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#6F5A52]">{t.bag.delivery}</span>
              <span className="font-bold tabular-nums">
                {formatBdt(totals.deliveryFeeBdt, lang)}
              </span>
            </div>
            <div className="flex justify-between text-base pt-2 border-t border-dashed border-[#DCC1B8]">
              <span className="font-bold">{t.bag.total}</span>
              <span className="font-bold tabular-nums">
                {formatBdt(totals.totalBdt, lang)}
              </span>
            </div>
            {paymentMethod !== 'cod' && (
              <div className="pt-2 rounded-xl bg-[#FFF9F0] border border-[#DCC1B8] p-3 text-xs space-y-1">
                <div className="flex justify-between font-bold text-[#1D3528]">
                  <span>{lang === 'bn' ? 'এখন পরিশোধযোগ্য' : 'Due now via gateway'}</span>
                  <span className="tabular-nums">
                    {formatBdt(totals.advanceDueBdt, lang)}
                  </span>
                </div>
                {totals.remainingCodBdt > 0 && (
                  <div className="flex justify-between text-[#6F5A52]">
                    <span>{t.bag.codRemaining}</span>
                    <span className="tabular-nums">
                      {formatBdt(totals.remainingCodBdt, lang)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-[#BA1A1A]/10 border border-[#BA1A1A] px-4 py-3 text-xs font-bold text-[#BA1A1A]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="itoya-btn-primary w-full py-3.5 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>{submitting ? t.checkout.placing : t.checkout.placeOrder}</span>
          </button>
        </aside>
      </form>
    </div>
  );
}
