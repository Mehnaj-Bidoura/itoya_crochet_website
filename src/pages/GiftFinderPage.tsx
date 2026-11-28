import { useMemo, useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import { useCatalog } from '../contexts/CatalogContext';
import type { GiftTags } from '../db/seedData';
import { translations } from '../i18n/translations';
import { useStore } from '../store/useStore';

export function GiftFinderPage() {
  const lang = useStore((s) => s.lang);
  const { products } = useCatalog();
  const t = translations[lang].giftFinder;

  const [recipient, setRecipient] = useState<string | null>(null);
  const [occasion, setOccasion] = useState<string | null>(null);
  const [budget, setBudget] = useState<string | null>(null);

  const matchedProducts = useMemo(() => {
    const scored = products.map((p) => {
      let tags: GiftTags = { recipients: [], occasions: [], budgetTier: '1000-1500' };
      try {
        tags = JSON.parse(p.giftTagsJson) as GiftTags;
      } catch {
        // default fallback
      }
      let score = 0;
      if (recipient && tags.recipients.includes(recipient)) score += 3;
      if (occasion && tags.occasions.includes(occasion)) score += 2;
      if (budget) {
        if (budget === 'under-1000' && p.priceBdt <= 1000) score += 3;
        if (budget === '1000-1500' && p.priceBdt > 900 && p.priceBdt <= 1600) score += 3;
        if (budget === 'above-1500' && p.priceBdt >= 1200) score += 3;
      }
      return { product: p, score };
    });

    return scored
      .filter((s) => s.score > 0 || (!recipient && !occasion && !budget))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((s) => s.product);
  }, [products, recipient, occasion, budget]);

  const recipients = [
    { id: 'partner', en: 'Partner / Spouse', bn: 'প্রিয়জন / জীবনসঙ্গী' },
    { id: 'friend', en: 'Close Friend', bn: 'প্রিয় বন্ধু' },
    { id: 'mother', en: 'Mother / Ammu', bn: 'মা / আম্মু' },
    { id: 'sibling', en: 'Sister / Brother', bn: 'ভাই / বোন' },
    { id: 'self', en: 'A treat for myself', bn: 'নিজের জন্য' },
  ];

  const occasions = [
    { id: 'birthday', en: 'Birthday', bn: 'জন্মদিন' },
    { id: 'anniversary', en: 'Anniversary', bn: 'বার্ষিকী' },
    { id: 'pohela', en: 'Pohela Boishakh / Falgun', bn: 'পহেলা বৈশাখ / ফাল্গুন' },
    { id: 'eid', en: 'Eid Gift', bn: 'ঈদ উপহার' },
    { id: 'just-because', en: 'Just because', bn: 'এমনিতেই ভালোবাসায়' },
  ];

  const budgets = [
    { id: 'under-1000', en: 'Under ৳ 1,000', bn: '৳ ১,০০০ এর মধ্যে' },
    { id: '1000-1500', en: '৳ 1,000 – ৳ 1,500', bn: '৳ ১,০০০ – ৳ ১,৫০০' },
    { id: 'above-1500', en: '৳ 1,500+', bn: '৳ ১,৫০০+' },
  ];

  const hasSelection = Boolean(recipient || occasion || budget);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="rounded-[24px] bg-[#F6DFE8]/65 border border-[#DCC1B8] p-7 sm:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#604C45]">
            {t.title}
          </h1>
          <p className="mt-2 text-base text-[#6F5A52] max-w-2xl">{t.subtitle}</p>
        </div>
        {hasSelection && (
          <button
            type="button"
            onClick={() => {
              setRecipient(null);
              setOccasion(null);
              setBudget(null);
            }}
            className="itoya-btn-secondary px-4 py-2 text-xs self-start sm:self-auto cursor-pointer"
          >
            {t.reset}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold">{t.q1}</h2>
          <div className="flex flex-wrap gap-2">
            {recipients.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRecipient(recipient === r.id ? null : r.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  recipient === r.id
                    ? 'bg-[#C6E2CE] text-[#1D3528] border-[#70886F]'
                    : 'bg-[#FFF9F0] text-[#6F5A52] border-[#DCC1B8] hover:bg-[#EDE3D5]/50'
                }`}
              >
                {lang === 'bn' ? r.bn : r.en}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold">{t.q2}</h2>
          <div className="flex flex-wrap gap-2">
            {occasions.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setOccasion(occasion === o.id ? null : o.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  occasion === o.id
                    ? 'bg-[#C6E2CE] text-[#1D3528] border-[#70886F]'
                    : 'bg-[#FFF9F0] text-[#6F5A52] border-[#DCC1B8] hover:bg-[#EDE3D5]/50'
                }`}
              >
                {lang === 'bn' ? o.bn : o.en}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[20px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold">{t.q3}</h2>
          <div className="flex flex-wrap gap-2">
            {budgets.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBudget(budget === b.id ? null : b.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  budget === b.id
                    ? 'bg-[#C6E2CE] text-[#1D3528] border-[#70886F]'
                    : 'bg-[#FFF9F0] text-[#6F5A52] border-[#DCC1B8] hover:bg-[#EDE3D5]/50'
                }`}
              >
                {lang === 'bn' ? b.bn : b.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <h2 className="font-display text-3xl font-semibold text-[#604C45]">
          {t.resultsHeading}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {matchedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
