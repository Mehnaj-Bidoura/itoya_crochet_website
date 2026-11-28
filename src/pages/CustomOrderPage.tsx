import React, { useState } from 'react';
import { CheckCircle2, Upload } from 'lucide-react';
import { translations } from '../i18n/translations';
import { normalizeBdPhone } from '../lib/pricing';
import { useStore } from '../store/useStore';

export function CustomOrderPage() {
  const lang = useStore((s) => s.lang);
  const t = translations[lang].customOrder;

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [occasion, setOccasion] = useState('Birthday gift');
  const [colorPalette, setColorPalette] = useState('Blush pink, cream & soft sage');
  const [budgetBdt, setBudgetBdt] = useState('1500');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [description, setDescription] = useState('');
  const [referenceImageData, setReferenceImageData] = useState<string>('');
  const [imageName, setImageName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [referenceCode, setReferenceCode] = useState<string | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_100_000) {
      setError('Please choose an image smaller than 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReferenceImageData(reader.result);
        setImageName(file.name);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const normalized = normalizeBdPhone(customerPhone);
    if (!normalized) {
      setError('Please enter a valid 11-digit Bangladesh mobile number (01XXXXXXXXX).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/custom-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone: normalized,
          customerEmail,
          occasion,
          colorPalette,
          budgetBdt: Number(budgetBdt) || 1000,
          deadlineDate,
          description,
          referenceImageData,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit request.');
      setReferenceCode(data.referenceCode);
    } catch (err: any) {
      setError(err?.message || 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (referenceCode) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-8 sm:p-10 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#70886F] mx-auto" />
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#604C45]">
            {t.successTitle}
          </h1>
          <p className="text-sm text-[#6F5A52]">
            Reference code:{' '}
            <strong className="text-[#604C45] tabular-nums">{referenceCode}</strong>
          </p>
          <p className="text-sm text-[#6F5A52] max-w-md mx-auto">
            {lang === 'bn'
              ? 'আমাদের স্টুডিও থেকে ২৪ ঘণ্টার মধ্যে আপনার সাথে যোগাযোগ করা হবে।'
              : 'Our makers in Dhaka will review your sketch and message you within 24 hours with a yarn quote and timeline.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-[24px] bg-[#F6DFE8]/65 border border-[#DCC1B8] p-7 sm:p-9">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#604C45]">
          {t.title}
        </h1>
        <p className="mt-2 text-base text-[#6F5A52] leading-relaxed">
          {t.subtitle}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-[24px] bg-[#FFF9F0] border border-[#DCC1B8] p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="co-name" className="text-sm font-bold block">
              {translations[lang].checkout.fullName}
            </label>
            <input
              id="co-name"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="co-phone" className="text-sm font-bold block">
              {translations[lang].checkout.phone}
            </label>
            <input
              id="co-phone"
              type="tel"
              required
              placeholder="017XXXXXXXX"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="co-occasion" className="text-sm font-bold block">
              {t.occasion}
            </label>
            <input
              id="co-occasion"
              type="text"
              required
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="co-palette" className="text-sm font-bold block">
              {t.palette}
            </label>
            <input
              id="co-palette"
              type="text"
              required
              value={colorPalette}
              onChange={(e) => setColorPalette(e.target.value)}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="co-budget" className="text-sm font-bold block">
              {t.budget}
            </label>
            <input
              id="co-budget"
              type="number"
              min={300}
              required
              value={budgetBdt}
              onChange={(e) => setBudgetBdt(e.target.value)}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="co-deadline" className="text-sm font-bold block">
              {t.deadline}
            </label>
            <input
              id="co-deadline"
              type="date"
              required
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="co-email" className="text-sm font-bold block">
              Email (optional)
            </label>
            <input
              id="co-email"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="co-desc" className="text-sm font-bold block">
            {t.description}
          </label>
          <textarea
            id="co-desc"
            rows={4}
            required
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tell us the flowers, character, dimensions, or keepsake details you are picturing..."
            className="w-full rounded-[12px] border border-[#DCC1B8] bg-[#FFF9F0] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="space-y-2">
          <span className="text-sm font-bold block">{t.refImage}</span>
          <label className="flex items-center gap-3 rounded-[12px] border border-dashed border-[#DCC1B8] bg-[#EDE3D5]/40 px-4 py-3 text-sm text-[#6F5A52] cursor-pointer hover:bg-[#F6DFE8]/40">
            <Upload className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {imageName || 'Choose reference image (PNG, JPG, WebP)'}
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFile}
              className="hidden"
            />
          </label>
          {referenceImageData && (
            <img
              src={referenceImageData}
              alt="Custom request reference preview"
              className="w-32 h-32 object-cover rounded-xl border border-[#DCC1B8]"
            />
          )}
        </div>

        {error && (
          <p className="text-xs font-bold text-[#BA1A1A]">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="itoya-btn-primary px-7 py-3 text-sm cursor-pointer"
        >
          {submitting ? 'Sending...' : t.submit}
        </button>
      </form>
    </div>
  );
}
