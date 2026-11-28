import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { AlpanaFlourish, CrochetArtwork } from '../components/CrochetArtwork';
import { ProductCard } from '../components/ProductCard';
import { useCatalog } from '../contexts/CatalogContext';
import { translations } from '../i18n/translations';
import { formatBdt } from '../lib/pricing';
import { useStore } from '../store/useStore';

export function HomePage() {
  const lang = useStore((s) => s.lang);
  const { collections, products, settings, loading } = useCatalog();
  const t = translations[lang];

  const featuredProducts = products.filter((p) => p.featured).slice(0, 4);
  const displayProducts =
    featuredProducts.length >= 4 ? featuredProducts : products.slice(0, 4);

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
          className="rounded-[24px] bg-[#F6DFE8]/75 border border-[#DCC1B8] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
        >
          <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center">
            <p className="text-xs font-bold tracking-wide text-[#70886F]">
              {t.hero.kicker}
            </p>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold leading-[1.12] tracking-tight text-[#604C45]">
              {t.hero.title}
            </h1>
            <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#6F5A52] max-w-xl">
              {t.hero.subtitle}
            </p>
            <p className="mt-3 font-handwritten text-2xl text-[#70886F]">
              {t.hero.whisper}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/collections/flower-bouquets"
                className="itoya-btn-primary px-6 py-3 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/gift-finder"
                className="itoya-btn-secondary px-6 py-3 text-sm whitespace-nowrap shrink-0"
              >
                {t.hero.secondaryCta}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[280px] lg:min-h-[420px] p-5 sm:p-8 flex items-center justify-center bg-[#FFF9F0]/60 border-t lg:border-t-0 lg:border-l border-dashed border-[#DCC1B8]">
            <div className="w-full h-full max-h-[380px] rounded-[20px] overflow-hidden border border-[#DCC1B8]">
              <CrochetArtwork
                artworkKey="hero-garden"
                alt="Sun-dappled crochet tulip keepsake bouquet in Dhaka"
                className="w-full h-full"
              />
            </div>
          </div>
        </motion.div>

        {/* Values Strip */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: t.values.v1Title, desc: t.values.v1Desc },
            { title: t.values.v2Title, desc: t.values.v2Desc },
            { title: t.values.v3Title, desc: t.values.v3Desc },
          ].map((val, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-[#EDE3D5]/55 border border-[#DCC1B8] px-5 py-4"
            >
              <h2 className="font-display text-xl font-semibold text-[#604C45]">
                {val.title}
              </h2>
              <p className="mt-1 text-sm text-[#6F5A52] leading-relaxed">
                {val.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Shop by Collection */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#604C45]">
              {t.home.collectionsHeading}
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[#6F5A52]">
              {t.home.collectionsSub}
            </p>
          </div>
          <AlpanaFlourish className="w-36 h-6 hidden sm:block" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {collections.map((col) => {
            const name = lang === 'bn' ? col.nameBn : col.nameEn;
            const tagline = lang === 'bn' ? col.taglineBn : col.taglineEn;
            return (
              <Link
                key={col.slug}
                to={`/collections/${col.slug}`}
                className="itoya-card group p-3 flex flex-col"
              >
                <div className="aspect-[4/3] rounded-[14px] overflow-hidden bg-[#F6DFE8]/40">
                  <div className="w-full h-full transition-transform duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]">
                    <CrochetArtwork
                      artworkKey={col.artworkKey}
                      alt={name}
                      className="w-full h-full"
                    />
                  </div>
                </div>
                <div className="pt-3 px-1 pb-1">
                  <p className="text-xs text-[#70886F] truncate">{tagline}</p>
                  <h3 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#604C45] group-hover:text-[#1D3528]">
                    {name}
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Fresh Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-[40px] font-semibold text-[#604C45]">
              {t.home.arrivalsHeading}
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[#6F5A52]">
              {t.home.arrivalsSub}
            </p>
          </div>
          <Link
            to="/collections/flower-bouquets"
            className="text-sm font-bold text-[#70886F] hover:text-[#1D3528] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            {t.home.viewAll} →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-[20px] bg-[#EDE3D5]/50 border border-[#DCC1B8] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {displayProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Studio Story & Heritage Editorial Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[24px] bg-[#EDE3D5]/60 border border-[#DCC1B8] p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <AlpanaFlourish className="w-32 h-5 mb-4" />
              <h2 className="font-display text-3xl font-semibold text-[#604C45]">
                {t.home.storyHeading}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#6F5A52]">
                {t.home.storyBody}
              </p>
            </div>
            <div className="mt-6">
              <Link
                to="/our-story"
                className="itoya-btn-secondary inline-block px-5 py-2.5 text-sm"
              >
                {t.home.storyCta}
              </Link>
            </div>
          </div>

          <div className="rounded-[24px] bg-[#F2CEDB]/45 border border-[#DCC1B8] p-8 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-[#70886F]">
                {lang === 'bn'
                  ? `ঢাকা ডেলিভারি ${formatBdt(settings.dhakaDeliveryFee, lang)} · ঢাকার বাইরে ${formatBdt(settings.outsideDhakaDeliveryFee, lang)}`
                  : `Dhaka delivery ${formatBdt(settings.dhakaDeliveryFee, lang)} · Outside Dhaka ${formatBdt(settings.outsideDhakaDeliveryFee, lang)}`}
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#604C45]">
                {t.home.heritageHeading}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#6F5A52]">
                {t.home.heritageBody}
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-dashed border-[#DCC1B8] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#604C45]">
                  {t.home.customHeading}
                </h3>
                <p className="text-sm text-[#6F5A52] mt-1">{t.home.customBody}</p>
              </div>
              <Link
                to="/custom-order"
                className="itoya-btn-primary px-5 py-2.5 text-sm whitespace-nowrap shrink-0"
              >
                {t.home.customCta}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Authentic Studio Guestbook Note (No invented reviews) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-[24px] kantha-stitch-box bg-[#FFF9F0] p-8 text-center max-w-3xl mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#604C45]">
            {t.home.notesHeading}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#6F5A52] leading-relaxed">
            {t.home.notesBody}
          </p>
        </div>
      </section>
    </div>
  );
}
