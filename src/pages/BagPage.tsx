import { Link } from 'react-router-dom';
import { Gift, Minus, Plus, Trash2 } from 'lucide-react';
import { CrochetArtwork } from '../components/CrochetArtwork';
import { useCatalog } from '../contexts/CatalogContext';
import { translations } from '../i18n/translations';
import { calculateOrderTotals, formatBdt, resolveLineFulfilment } from '../lib/pricing';
import { useStore } from '../store/useStore';

export function BagPage() {
  const {
    lang,
    bag,
    deliveryZone,
    setDeliveryZone,
    updateQty,
    toggleLineGiftWrap,
    removeFromBag,
  } = useStore();
  const { settings } = useCatalog();
  const t = translations[lang];

  if (bag.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-semibold text-[#604C45]">
          {t.bag.emptyTitle}
        </h1>
        <p className="text-base text-[#6F5A52]">{t.bag.emptyBody}</p>
        <Link
          to="/collections/flower-bouquets"
          className="itoya-btn-primary inline-block px-7 py-3 text-sm mt-2"
        >
          {t.bag.browseBtn}
        </Link>
      </div>
    );
  }

  const resolvedItems = bag.map((item) => {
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
      return { item, res, error: null as string | null };
    } catch (err: any) {
      return {
        item,
        res: {
          fulfilmentType: 'made_to_order' as const,
          stockToDecrement: 0,
          leadTimeEn: item.customLeadDaysEn,
          leadTimeBn: item.customLeadDaysBn,
        },
        error: err?.message || 'Stock limit exceeded',
      };
    }
  });

  const totals = calculateOrderTotals({
    items: resolvedItems.map(({ item, res }) => ({
      unitPriceBdt: item.priceBdt,
      quantity: item.quantity,
      giftWrap: item.giftWrap,
      fulfilmentType: res.fulfilmentType,
    })),
    deliveryZone,
    paymentMethod: 'bkash',
    paymentSplit: 'advance',
    settings,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#604C45]">
        {t.bag.title}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          {resolvedItems.map(({ item, res, error }) => {
            const title = lang === 'bn' ? item.titleBn : item.titleEn;
            const lead = lang === 'bn' ? res.leadTimeBn : res.leadTimeEn;
            return (
              <div
                key={item.lineKey}
                className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-4 sm:p-5 flex flex-col sm:flex-row gap-4"
              >
                <div className="w-full sm:w-28 aspect-[4/3] sm:aspect-square rounded-[14px] overflow-hidden border border-[#DCC1B8]/70 shrink-0">
                  <CrochetArtwork
                    artworkKey={item.artworkKey}
                    imageUrl={item.imageUrl}
                    alt={title}
                    className="w-full h-full"
                  />
                </div>

                <div className="flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#70886F] font-bold">
                        {res.fulfilmentType === 'ready'
                          ? t.product.readyToShip
                          : t.product.madeToOrder}{' '}
                        · {lead}
                      </p>
                      <Link
                        to={`/products/${item.slug}`}
                        className="font-display text-2xl font-semibold text-[#604C45] hover:underline"
                      >
                        {title}
                      </Link>
                      <p className="text-xs text-[#6F5A52] mt-0.5">
                        {item.selectedColor}
                      </p>
                      {item.customNote && (
                        <p className="text-xs text-[#70886F] mt-1">
                          “{item.customNote}”
                        </p>
                      )}
                      {error && (
                        <p className="text-xs font-bold text-[#BA1A1A] mt-1">
                          {error}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromBag(item.lineKey)}
                      className="text-[#6F5A52] hover:text-[#BA1A1A] p-1.5 cursor-pointer"
                      aria-label={t.bag.remove}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-dashed border-[#DCC1B8]/70">
                    <div className="flex items-center gap-4">
                      <div className="inline-flex items-center border border-[#DCC1B8] rounded-full bg-[#FFF9F0]">
                        <button
                          type="button"
                          onClick={() => updateQty(item.lineKey, item.quantity - 1)}
                          className="p-2 px-3 hover:bg-[#EDE3D5] rounded-l-full cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.lineKey, item.quantity + 1)}
                          className="p-2 px-3 hover:bg-[#EDE3D5] rounded-r-full cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <label className="inline-flex items-center gap-1.5 text-xs text-[#6F5A52] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.giftWrap}
                          onChange={() => toggleLineGiftWrap(item.lineKey)}
                          className="accent-[#70886F]"
                        />
                        <Gift className="w-3.5 h-3.5 text-[#D6A1B1]" />
                        <span>
                          {t.bag.giftWrap} (+{formatBdt(settings.giftWrapPrice, lang)})
                        </span>
                      </label>
                    </div>

                    <span className="text-base font-bold text-[#604C45] tabular-nums">
                      {formatBdt(
                        item.priceBdt * item.quantity +
                          (item.giftWrap ? settings.giftWrapPrice * item.quantity : 0),
                        lang,
                      )}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4 rounded-[24px] bg-[#EDE3D5]/60 border border-[#DCC1B8] p-6 space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-bold text-[#604C45] block">
              {t.bag.deliveryZone}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDeliveryZone('dhaka')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  deliveryZone === 'dhaka'
                    ? 'bg-[#C6E2CE] text-[#1D3528] border-[#70886F]'
                    : 'bg-[#FFF9F0] text-[#6F5A52] border-[#DCC1B8]'
                }`}
              >
                {t.bag.dhakaOption}
                <div className="tabular-nums mt-0.5">
                  {formatBdt(settings.dhakaDeliveryFee, lang)}
                </div>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryZone('outside_dhaka')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  deliveryZone === 'outside_dhaka'
                    ? 'bg-[#C6E2CE] text-[#1D3528] border-[#70886F]'
                    : 'bg-[#FFF9F0] text-[#6F5A52] border-[#DCC1B8]'
                }`}
              >
                {t.bag.outsideOption}
                <div className="tabular-nums mt-0.5">
                  {formatBdt(settings.outsideDhakaDeliveryFee, lang)}
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-2.5 text-sm border-t border-dashed border-[#DCC1B8] pt-4">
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
          </div>

          {totals.hasMadeToOrder && (
            <div className="rounded-xl bg-[#F6DFE8]/70 border border-[#DCC1B8] p-3.5 text-xs space-y-1">
              <div className="flex justify-between font-bold text-[#604C45]">
                <span>
                  {t.bag.advanceEstimate} ({settings.advancePercent}%)
                </span>
                <span className="tabular-nums">
                  {formatBdt(totals.advanceDueBdt, lang)}
                </span>
              </div>
              <div className="flex justify-between text-[#6F5A52]">
                <span>{t.bag.codRemaining}</span>
                <span className="tabular-nums">
                  {formatBdt(totals.remainingCodBdt, lang)}
                </span>
              </div>
            </div>
          )}

          <Link
            to="/checkout"
            className="itoya-btn-primary w-full py-3 text-center text-sm block"
          >
            {t.bag.proceedCheckout}
          </Link>
        </aside>
      </div>
    </div>
  );
}
