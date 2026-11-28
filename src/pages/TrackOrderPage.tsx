import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Package, Truck } from 'lucide-react';
import { translations } from '../i18n/translations';
import { formatBdt } from '../lib/pricing';
import { useStore } from '../store/useStore';

const STEPS = [
  'Placed',
  'Confirmed',
  'In making',
  'Packed',
  'Handed to courier',
  'Delivered',
];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const lang = useStore((s) => s.lang);
  const t = translations[lang].track;

  const [orderNumber, setOrderNumber] = useState(
    searchParams.get('order') || '',
  );
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    order: any;
    items: any[];
  } | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?orderNumber=${encodeURIComponent(orderNumber.trim())}&phone=${encodeURIComponent(phone.trim())}`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.notFound);
      setResult(data);
    } catch (err: any) {
      setResult(null);
      setError(err?.message || t.notFound);
    } finally {
      setLoading(false);
    }
  };

  const activeIndex = result ? STEPS.indexOf(result.order.orderStatus) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-[24px] bg-[#EDE3D5]/60 border border-[#DCC1B8] p-7 sm:p-9">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#604C45]">
          {t.title}
        </h1>
        <p className="mt-2 text-base text-[#6F5A52]">{t.subtitle}</p>
      </div>

      <form
        onSubmit={handleTrack}
        className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5 space-y-1.5">
          <label htmlFor="trk-order" className="text-sm font-bold block">
            {t.orderNumber}
          </label>
          <input
            id="trk-order"
            type="text"
            required
            placeholder="ITY-26-1234"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm uppercase tabular-nums"
          />
        </div>
        <div className="sm:col-span-4 space-y-1.5">
          <label htmlFor="trk-phone" className="text-sm font-bold block">
            {t.phone}
          </label>
          <input
            id="trk-phone"
            type="tel"
            required
            placeholder="017XXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm tabular-nums"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="itoya-btn-primary w-full py-2.5 px-4 text-sm cursor-pointer"
          >
            {loading ? '...' : t.searchBtn}
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-2xl bg-[#BA1A1A]/10 border border-[#BA1A1A] p-4 text-sm font-bold text-[#BA1A1A]">
          {error}
        </div>
      )}

      {result && (
        <div className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-dashed border-[#DCC1B8] pb-4">
            <div>
              <p className="text-xs text-[#70886F] font-bold">
                {result.order.orderStatus}
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#604C45] tabular-nums">
                {result.order.orderNumber}
              </h2>
            </div>
            <div className="text-right text-sm">
              <p className="font-bold tabular-nums">
                {formatBdt(result.order.totalBdt, lang)}
              </p>
              <p className="text-xs text-[#6F5A52]">
                Paid: {formatBdt(result.order.paidAmountBdt, lang)} · Due on
                delivery: {formatBdt(result.order.remainingCodBdt, lang)}
              </p>
            </div>
          </div>

          {/* Step timeline */}
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            {STEPS.map((step, idx) => {
              const reached = activeIndex >= idx;
              return (
                <div
                  key={step}
                  className={`rounded-xl px-3 py-2.5 border text-center text-xs ${
                    reached
                      ? 'bg-[#C6E2CE]/65 border-[#70886F] text-[#1D3528] font-bold'
                      : 'bg-[#EDE3D5]/40 border-[#DCC1B8] text-[#6F5A52]'
                  }`}
                >
                  {step}
                </div>
              );
            })}
          </div>

          {result.order.trackingCode && (
            <div className="rounded-2xl bg-[#F6DFE8]/60 border border-[#DCC1B8] p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-[#70886F]" />
                <div>
                  <p className="font-bold text-[#604C45]">
                    {result.order.courierProvider || t.courierTitle}
                  </p>
                  <p className="text-xs text-[#6F5A52] tabular-nums">
                    {t.consignment}: {result.order.consignmentId} · {t.trackingCode}:{' '}
                    <strong>{result.order.trackingCode}</strong>
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#70886F]">
                {result.order.courierStatus || 'in_transit'}
              </span>
            </div>
          )}

          <div className="space-y-2.5">
            <h3 className="font-display text-xl font-semibold flex items-center gap-2">
              <Package className="w-4 h-4 text-[#70886F]" />
              <span>{lang === 'bn' ? 'পার্সেলের পণ্যসমূহ' : 'Items in parcel'}</span>
            </h3>
            {result.items.map((item) => (
              <div
                key={item.id}
                className="flex justify-between text-sm py-2 border-b border-dashed border-[#DCC1B8]/70"
              >
                <div>
                  <span className="font-bold">
                    {lang === 'bn' ? item.titleBn : item.titleEn}
                  </span>{' '}
                  × {item.quantity}
                  <span className="text-xs text-[#6F5A52] block">
                    {item.selectedColor} · {item.fulfilmentType} ({item.leadTimeText})
                  </span>
                </div>
                <span className="font-bold tabular-nums">
                  {formatBdt(item.unitPriceBdt * item.quantity, lang)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
