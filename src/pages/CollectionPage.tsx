import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlpanaFlourish } from '../components/CrochetArtwork';
import { ProductCard } from '../components/ProductCard';
import { useCatalog } from '../contexts/CatalogContext';
import { translations } from '../i18n/translations';
import { useStore } from '../store/useStore';

type FilterKind = 'all' | 'ready' | 'made_to_order' | 'customisable';

export function CollectionPage() {
  const { slug } = useParams<{ slug: string }>();
  const lang = useStore((s) => s.lang);
  const { collections, products, loading } = useCatalog();
  const [filter, setFilter] = useState<FilterKind>('all');
  const t = translations[lang];

  const activeCollection = collections.find((c) => c.slug === slug);
  const collectionProducts = useMemo(() => {
    const base = slug
      ? products.filter((p) => p.collectionSlug === slug)
      : products;

    if (filter === 'ready') {
      return base.filter(
        (p) =>
          p.fulfilmentMode === 'stock' ||
          (p.fulfilmentMode === 'hybrid' && p.stockCount > 0),
      );
    }
    if (filter === 'made_to_order') {
      return base.filter(
        (p) =>
          p.fulfilmentMode === 'made_to_order' ||
          (p.fulfilmentMode === 'hybrid' && p.stockCount === 0),
      );
    }
    if (filter === 'customisable') {
      return base.filter((p) => p.customisable);
    }
    return base;
  }, [products, slug, filter]);

  const heading = activeCollection
    ? lang === 'bn'
      ? activeCollection.nameBn
      : activeCollection.nameEn
    : t.nav.collections;
  const desc = activeCollection
    ? lang === 'bn'
      ? activeCollection.descriptionBn
      : activeCollection.descriptionEn
    : '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Collection Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-dashed border-[#DCC1B8] pb-4">
        {collections.map((c) => {
          const isActive = c.slug === slug;
          return (
            <Link
              key={c.slug}
              to={`/collections/${c.slug}`}
              className={`px-4 py-2 rounded-full text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#C6E2CE] text-[#1D3528]'
                  : 'bg-[#EDE3D5]/60 text-[#6F5A52] hover:bg-[#F6DFE8]'
              }`}
            >
              {lang === 'bn' ? c.nameBn : c.nameEn}
            </Link>
          );
        })}
      </div>

      {/* Collection Header */}
      <div className="rounded-[24px] bg-[#F6DFE8]/60 border border-[#DCC1B8] p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold text-[#70886F]">
            {activeCollection
              ? lang === 'bn'
                ? activeCollection.taglineBn
                : activeCollection.taglineEn
              : ''}
          </p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-semibold text-[#604C45]">
            {heading}
          </h1>
          {desc && (
            <p className="mt-3 text-base text-[#6F5A52] leading-relaxed">{desc}</p>
          )}
        </div>
        <AlpanaFlourish className="w-40 h-7 shrink-0 hidden md:block" />
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter collection"
          className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-[#EDE3D5]/70 rounded-full border border-[#DCC1B8]"
        >
          {(
            [
              { id: 'all', labelEn: 'All pieces', labelBn: 'সবগুলো' },
              { id: 'ready', labelEn: t.product.readyToShip, labelBn: t.product.readyToShip },
              { id: 'made_to_order', labelEn: t.product.madeToOrder, labelBn: t.product.madeToOrder },
              { id: 'customisable', labelEn: t.product.customisable, labelBn: t.product.customisable },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#FFF9F0] text-[#604C45] shadow-xs'
                  : 'text-[#6F5A52] hover:text-[#604C45]'
              }`}
            >
              {lang === 'bn' ? tab.labelBn : tab.labelEn}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#6F5A52] tabular-nums">
          {collectionProducts.length}{' '}
          {lang === 'bn' ? 'টি হাতে তৈরি পণ্য' : 'handmade treasures'}
        </p>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-[20px] bg-[#EDE3D5]/50 border border-[#DCC1B8] animate-pulse"
            />
          ))}
        </div>
      ) : collectionProducts.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[#DCC1B8] p-12 text-center space-y-3">
          <p className="font-display text-2xl text-[#604C45]">
            {lang === 'bn'
              ? 'এই ফিল্টারে এখনো কোনো পণ্য নেই'
              : 'No pieces match this filter right now'}
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="itoya-btn-secondary px-5 py-2 text-sm cursor-pointer"
          >
            {lang === 'bn' ? 'সব দেখুন' : 'Show all pieces'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {collectionProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
