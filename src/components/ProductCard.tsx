import { Link } from 'react-router-dom';
import { formatBdt } from '../lib/pricing';
import { translations } from '../i18n/translations';
import { useStore } from '../store/useStore';
import type { ProductItem } from '../types/storefront';
import { CrochetArtwork } from './CrochetArtwork';

export function getProductStatusLabel(product: ProductItem, lang: 'en' | 'bn') {
  const t = translations[lang].product;
  const isReady =
    product.fulfilmentMode === 'stock' ||
    (product.fulfilmentMode === 'hybrid' && product.stockCount > 0);

  const statusText = isReady
    ? t.readyToShip
    : product.fulfilmentMode === 'stock' && product.stockCount === 0
      ? t.outOfStock
      : t.madeToOrder;

  const leadText = isReady
    ? lang === 'bn'
      ? product.readyLeadDaysBn
      : product.readyLeadDaysEn
    : lang === 'bn'
      ? product.customLeadDaysBn
      : product.customLeadDaysEn;

  return { isReady, statusText, leadText };
}

export function ProductCard({ product }: { product: ProductItem }) {
  const lang = useStore((s) => s.lang);
  const title = lang === 'bn' ? product.titleBn : product.titleEn;
  const subtitle = lang === 'bn' ? product.subtitleBn : product.subtitleEn;
  const { statusText, leadText } = getProductStatusLabel(product, lang);
  const t = translations[lang].product;

  return (
    <Link
      to={`/products/${product.slug}`}
      className="itoya-card group flex flex-col overflow-hidden p-3"
    >
      <div className="aspect-[4/3] w-full overflow-hidden rounded-[14px] bg-[#F6DFE8]/45">
        <div className="w-full h-full transition-transform duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]">
          <CrochetArtwork
            artworkKey={product.artworkKey}
            imageUrl={product.imageUrl}
            alt={title}
            className="w-full h-full"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-3 px-1 pb-1">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#70886F]">
          <span className="font-bold">{statusText}</span>
          <span aria-hidden="true">·</span>
          <span>{leadText}</span>
          {product.customisable && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#6F5A52]">{t.customisable}</span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 font-display text-[21px] font-semibold leading-snug text-[#604C45] group-hover:text-[#1D3528] transition-colors">
          {title}
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-[#6F5A52] line-clamp-2">
          {subtitle}
        </p>

        <div className="mt-auto pt-3 flex items-baseline justify-between border-t border-dashed border-[#DCC1B8]/70">
          <span className="text-[15px] font-bold text-[#604C45] tabular-nums">
            {formatBdt(product.priceBdt, lang)}
          </span>
          {product.stockCount > 0 && product.fulfilmentMode !== 'made_to_order' && (
            <span className="text-xs text-[#6F5A52] tabular-nums">
              {product.stockCount} {t.leftInStudio}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
