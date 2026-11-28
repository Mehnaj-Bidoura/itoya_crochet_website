import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Gift, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { CrochetArtwork } from '../components/CrochetArtwork';
import { getProductStatusLabel } from '../components/ProductCard';
import { useCatalog } from '../contexts/CatalogContext';
import type { ColorOption } from '../db/seedData';
import { translations } from '../i18n/translations';
import { formatBdt, resolveLineFulfilment } from '../lib/pricing';
import { useStore } from '../store/useStore';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { products, collections, settings, loading } = useCatalog();
  const lang = useStore((s) => s.lang);
  const addToBag = useStore((s) => s.addToBag);
  const t = translations[lang];

  const product = products.find((p) => p.slug === slug);
  const collection = collections.find((c) => c.slug === product?.collectionSlug);

  const colors: ColorOption[] = useMemo(() => {
    if (!product) return [];
    try {
      return JSON.parse(product.colorsJson) as ColorOption[];
    } catch {
      return [{ nameEn: 'Natural Cream', nameBn: 'ক্রিম', hex: '#EDE3D5' }];
    }
  }, [product]);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [customNote, setCustomNote] = useState('');
  const [giftWrap, setGiftWrap] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setSelectedColorIdx(0);
    setQuantity(1);
    setCustomNote('');
    setGiftWrap(false);
    setJustAdded(false);
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-96 rounded-[24px] bg-[#EDE3D5]/50 border border-[#DCC1B8] animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-4xl font-semibold">
          {lang === 'bn' ? 'পণ্যটি খুঁজে পাওয়া যায়নি' : 'Treasure not found'}
        </h1>
        <Link to="/" className="itoya-btn-primary inline-block px-6 py-2.5 text-sm">
          {lang === 'bn' ? 'হোমপেজে ফিরে যান' : 'Return to boutique'}
        </Link>
      </div>
    );
  }

  const title = lang === 'bn' ? product.titleBn : product.titleEn;
  const subtitle = lang === 'bn' ? product.subtitleBn : product.subtitleEn;
  const description = lang === 'bn' ? product.descriptionBn : product.descriptionEn;
  const material = lang === 'bn' ? product.materialBn : product.materialEn;
  const dimensions = lang === 'bn' ? product.dimensionsBn : product.dimensionsEn;
  const { isReady, statusText, leadText } = getProductStatusLabel(product, lang);

  const activeColor = colors[selectedColorIdx] || colors[0];
  const colorLabel = activeColor
    ? lang === 'bn'
      ? activeColor.nameBn
      : activeColor.nameEn
    : 'Default';

  let liveResolution;
  let qtyError: string | null = null;
  try {
    liveResolution = resolveLineFulfilment(
      product.fulfilmentMode,
      product.stockCount,
      quantity,
      product.readyLeadDaysEn,
      product.readyLeadDaysBn,
      product.customLeadDaysEn,
      product.customLeadDaysBn,
    );
  } catch (err: any) {
    qtyError = err?.message || 'Unavailable quantity';
  }

  const handleAdd = () => {
    if (qtyError) return;
    addToBag({
      productId: product.id,
      slug: product.slug,
      titleEn: product.titleEn,
      titleBn: product.titleBn,
      priceBdt: product.priceBdt,
      quantity,
      selectedColor: colorLabel,
      customNote: product.customisable ? customNote : '',
      giftWrap,
      artworkKey: product.artworkKey,
      imageUrl: product.imageUrl,
      fulfilmentMode: product.fulfilmentMode,
      stockCount: product.stockCount,
      readyLeadDaysEn: product.readyLeadDaysEn,
      readyLeadDaysBn: product.readyLeadDaysBn,
      customLeadDaysEn: product.customLeadDaysEn,
      customLeadDaysBn: product.customLeadDaysBn,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  // Product JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.titleEn,
    description: product.descriptionEn,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: product.priceBdt,
      availability:
        product.fulfilmentMode === 'stock' && product.stockCount === 0
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-24 lg:pb-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#6F5A52] mb-6 flex items-center gap-2">
        <Link to="/" className="hover:underline">
          itoya
        </Link>
        <span aria-hidden="true">/</span>
        {collection && (
          <>
            <Link to={`/collections/${collection.slug}`} className="hover:underline">
              {lang === 'bn' ? collection.nameBn : collection.nameEn}
            </Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="text-[#604C45] font-bold truncate">{title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Sticky Gallery Left */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] rounded-[24px] overflow-hidden border border-[#DCC1B8] bg-[#F6DFE8]/40">
            <CrochetArtwork
              artworkKey={product.artworkKey}
              imageUrl={product.imageUrl}
              alt={title}
              className="w-full h-full"
            />
          </div>
          <div className="rounded-2xl bg-[#EDE3D5]/55 border border-[#DCC1B8] px-5 py-4 flex items-start gap-3 text-xs text-[#6F5A52]">
            <ShieldCheck className="w-4 h-4 text-[#70886F] shrink-0 mt-0.5" />
            <span>{t.product.advancePolicy}</span>
          </div>
        </div>

        {/* Contiguous Purchase Module Right */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-dashed border-[#DCC1B8] pb-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-[#70886F]">{statusText}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#6F5A52]">{leadText}</span>
              {isReady && product.stockCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#6F5A52] tabular-nums">
                    {product.stockCount} {t.product.leftInStudio}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#604C45]">
              {title}
            </h1>
            <p className="text-base text-[#6F5A52]">{subtitle}</p>

            <div className="pt-2 flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-bold text-[#604C45] tabular-nums">
                {formatBdt(product.priceBdt, lang)}
              </span>
              {liveResolution?.fulfilmentType === 'made_to_order' &&
                product.fulfilmentMode === 'hybrid' &&
                quantity > product.stockCount && (
                  <span className="text-xs text-[#70886F]">
                    ({lang === 'bn'
                      ? `পরিমাণ ${product.stockCount}-এর বেশি হওয়ায় মেইড টু অর্ডার (${leadText})`
                      : `Switched to made to order (${liveResolution.leadTimeEn}) for qty ${quantity}`})
                  </span>
                )}
            </div>
          </div>

          <p className="text-base leading-relaxed text-[#604C45]">{description}</p>

          {/* Yarn Colour Picker */}
          {colors.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-[#604C45]">
                  {t.product.choosePalette}
                </span>
                <span className="text-[#6F5A52]">{colorLabel}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {colors.map((c, idx) => {
                  const selected = idx === selectedColorIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedColorIdx(idx)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#604C45] bg-[#F6DFE8]'
                          : 'border-[#DCC1B8] bg-[#FFF9F0] hover:bg-[#EDE3D5]/50'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-[#604C45]/30 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{lang === 'bn' ? c.nameBn : c.nameEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Customisation Note */}
          {product.customisable && (
            <div className="space-y-1.5">
              <label
                htmlFor="custom-note"
                className="block text-sm font-bold text-[#604C45]"
              >
                {t.product.customNoteLabel}
              </label>
              <textarea
                id="custom-note"
                rows={2}
                maxLength={240}
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder={t.product.customNotePlaceholder}
                className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm text-[#604C45] placeholder:text-[#6F5A52]/60"
              />
            </div>
          )}

          {/* Gift Wrap Add-on */}
          <label className="flex items-center justify-between gap-3 rounded-[16px] border border-[#DCC1B8] bg-[#F6DFE8]/45 px-4 py-3 cursor-pointer">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(e) => setGiftWrap(e.target.checked)}
                className="w-4 h-4 accent-[#70886F]"
              />
              <span className="text-sm font-bold text-[#604C45] flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-[#D6A1B1]" />
                {t.product.giftWrapLabel}
              </span>
            </div>
            <span className="text-sm font-bold text-[#604C45] tabular-nums shrink-0">
              +{formatBdt(settings.giftWrapPrice, lang)}
            </span>
          </label>

          {/* Quantity & Add to Bag */}
          {qtyError && (
            <p className="text-sm font-bold text-[#BA1A1A]">{qtyError}</p>
          )}

          <div className="flex items-center gap-4 pt-1">
            <div className="inline-flex items-center border border-[#DCC1B8] rounded-full bg-[#FFF9F0] h-12">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-4 h-full hover:bg-[#EDE3D5] rounded-l-full cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-3 text-sm font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="px-4 h-full hover:bg-[#EDE3D5] rounded-r-full cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={Boolean(qtyError)}
              onClick={handleAdd}
              className="itoya-btn-primary flex-1 h-12 px-6 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>{t.product.addedToast}</span>
                </>
              ) : (
                <span>{t.product.addToBag}</span>
              )}
            </button>
          </div>

          {/* Craft Specifications */}
          <div className="pt-4 border-t border-dashed border-[#DCC1B8] space-y-3 text-sm">
            <div className="grid grid-cols-3 gap-2">
              <span className="font-bold text-[#604C45]">{t.product.materials}</span>
              <span className="col-span-2 text-[#6F5A52]">{material}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-bold text-[#604C45]">{t.product.dimensions}</span>
              <span className="col-span-2 text-[#6F5A52]">{dimensions}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-bold text-[#604C45]">{t.product.prepTime}</span>
              <span className="col-span-2 text-[#6F5A52]">
                {statusText} ({leadText})
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-bold text-[#604C45] flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-[#70886F]" />
                {t.product.deliveryInfo}
              </span>
              <span className="col-span-2 text-[#6F5A52] tabular-nums">
                {t.product.deliveryCopyDhaka} {formatBdt(settings.dhakaDeliveryFee, lang)} ·{' '}
                {t.product.deliveryCopyOutside}{' '}
                {formatBdt(settings.outsideDhakaDeliveryFee, lang)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Sticky Mobile Buy Bar (<= 15% mobile height) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-[#FFF9F0]/95 backdrop-blur-sm border-t border-[#DCC1B8] px-4 py-2.5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#6F5A52] truncate max-w-[160px]">{title}</p>
          <p className="text-base font-bold text-[#604C45] tabular-nums">
            {formatBdt(product.priceBdt, lang)}
          </p>
        </div>
        <button
          type="button"
          disabled={Boolean(qtyError)}
          onClick={handleAdd}
          className="itoya-btn-primary px-5 py-2.5 text-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          {justAdded ? t.product.addedToast : t.product.addToBag}
        </button>
      </div>
    </div>
  );
}
