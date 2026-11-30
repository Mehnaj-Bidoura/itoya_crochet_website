import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { translations } from '../i18n/translations';
import { calculateOrderTotals, formatBdt, resolveLineFulfilment } from '../lib/pricing';
import { useStore } from '../store/useStore';
import { CrochetArtwork, JamdaniBorder } from './CrochetArtwork';

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    lang,
    toggleLang,
    bag,
    bagDrawerOpen,
    setBagDrawerOpen,
    deliveryZone,
    setDeliveryZone,
    updateQty,
    removeFromBag,
  } = useStore();
  const { settings } = useCatalog();
  const { profile } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const t = translations[lang];

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBagDrawerOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setBagDrawerOpen]);

  let drawerPricing = {
    subtotalBdt: 0,
    giftWrapTotalBdt: 0,
    deliveryFeeBdt: 0,
    totalBdt: 0,
    hasMadeToOrder: false,
  };
  if (bag.length > 0) {
    try {
      const priced = calculateOrderTotals({
        items: bag.map((item) => {
          const res = resolveLineFulfilment(
            item.fulfilmentMode,
            item.stockCount,
            item.quantity,
            item.readyLeadDaysEn,
            item.readyLeadDaysBn,
            item.customLeadDaysEn,
            item.customLeadDaysBn,
          );
          return {
            unitPriceBdt: item.priceBdt,
            quantity: item.quantity,
            giftWrap: item.giftWrap,
            fulfilmentType: res.fulfilmentType,
          };
        }),
        deliveryZone,
        paymentMethod: 'bkash',
        settings,
      });
      drawerPricing = priced;
    } catch {
      drawerPricing.subtotalBdt = bag.reduce(
        (sum, i) => sum + i.priceBdt * i.quantity,
        0,
      );
      drawerPricing.totalBdt = drawerPricing.subtotalBdt;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F0] text-[#604C45]">
      {/* Slim announcement & language bar */}
      <div className="no-print h-9 bg-[#F6DFE8] border-b border-[#DCC1B8]/70 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between text-xs text-[#604C45]">
          <span className="truncate">{t.announcement}</span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="font-bold hover:text-[#1D3528] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Toggle English or Bangla"
            >
              {lang === 'en' ? 'বাংলা' : 'English'}
            </button>
            <span aria-hidden="true" className="text-[#DCC1B8]">
              ·
            </span>
            <Link
              to="/account"
              className="hover:underline whitespace-nowrap shrink-0"
            >
              {profile ? profile.name?.split(' ')[0] || t.nav.account : t.nav.account}
            </Link>
            {profile?.role === 'owner' && (
              <>
                <span aria-hidden="true" className="text-[#DCC1B8]">
                  ·
                </span>
                <Link
                  to="/admin"
                  className="font-bold text-[#1D3528] hover:underline whitespace-nowrap shrink-0"
                >
                  {t.nav.admin}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main 3-zone Header */}
      <header className="no-print sticky top-0 z-30 bg-[#FFF9F0]/95 backdrop-blur-sm border-b border-[#DCC1B8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-full hover:bg-[#EDE3D5] transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-display text-3xl font-semibold tracking-tight text-[#604C45] whitespace-nowrap shrink-0"
            >
              {settings.logoUrl && (
                <img
                  src={settings.logoUrl}
                  alt="itoya logo"
                  className="w-8 h-8 rounded-full object-cover border border-[#DCC1B8]"
                />
              )}
              <span>itoya</span>
            </Link>
          </div>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-bold text-[#6F5A52]"
          >
            <Link
              to="/collections/flower-bouquets"
              className="hover:text-[#604C45] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.nav.collections}
            </Link>
            <Link
              to="/gift-finder"
              className="hover:text-[#604C45] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.nav.giftFinder}
            </Link>
            <Link
              to="/custom-order"
              className="hover:text-[#604C45] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.nav.customOrder}
            </Link>
            <Link
              to="/our-story"
              className="hover:text-[#604C45] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.nav.ourStory}
            </Link>
            <Link
              to="/track-order"
              className="hover:text-[#604C45] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.nav.trackOrder}
            </Link>
          </nav>

          {/* Zone 3: 1 Primary Action (Shopping Bag) */}
          <button
            type="button"
            onClick={() => setBagDrawerOpen(true)}
            className="itoya-btn-primary px-4 py-2 text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t.nav.bag}</span>
            <span className="tabular-nums">({bagCount})</span>
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#604C45]/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FFF9F0] h-full p-6 border-r border-[#DCC1B8] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-dashed border-[#DCC1B8]">
              <span className="font-display text-2xl font-semibold">itoya</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-full hover:bg-[#EDE3D5]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="mt-6 flex flex-col gap-4 text-base font-bold">
              <Link to="/collections/flower-bouquets">{t.nav.collections}</Link>
              <Link to="/gift-finder">{t.nav.giftFinder}</Link>
              <Link to="/custom-order">{t.nav.customOrder}</Link>
              <Link to="/our-story">{t.nav.ourStory}</Link>
              <Link to="/track-order">{t.nav.trackOrder}</Link>
              <Link to="/care-and-faq">{t.nav.careFaq}</Link>
              <Link to="/bag">{t.nav.bag}</Link>
              <Link to="/account">{t.nav.account}</Link>
              {profile?.role === 'owner' && (
                <Link to="/admin" className="text-[#1D3528]">
                  {t.nav.admin}
                </Link>
              )}
            </nav>
          </aside>
        </div>
      )}

      {/* Slide-over Shopping Bag Drawer */}
      {bagDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={t.bag.title}
        >
          <div
            className="fixed inset-0 bg-[#604C45]/30"
            onClick={() => setBagDrawerOpen(false)}
          />
          <aside className="relative w-full max-w-md bg-[#FFF9F0] h-full border-l border-[#DCC1B8] flex flex-col shadow-xl">
            <div className="px-6 py-5 border-b border-dashed border-[#DCC1B8] flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#604C45]">
                {t.bag.title}
              </h2>
              <button
                type="button"
                onClick={() => setBagDrawerOpen(false)}
                className="p-2 rounded-full hover:bg-[#EDE3D5] transition-colors cursor-pointer"
                aria-label="Close shopping bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {bag.length === 0 ? (
                <div className="py-12 text-center space-y-4">
                  <p className="font-display text-2xl text-[#604C45]">
                    {t.bag.emptyTitle}
                  </p>
                  <p className="text-sm text-[#6F5A52]">{t.bag.emptyBody}</p>
                  <Link
                    to="/collections/flower-bouquets"
                    onClick={() => setBagDrawerOpen(false)}
                    className="itoya-btn-primary inline-block px-6 py-2.5 text-sm"
                  >
                    {t.bag.browseBtn}
                  </Link>
                </div>
              ) : (
                bag.map((item) => {
                  const title = lang === 'bn' ? item.titleBn : item.titleEn;
                  return (
                    <div
                      key={item.lineKey}
                      className="flex gap-3 pb-4 border-b border-dashed border-[#DCC1B8]/80"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-[#DCC1B8]/60">
                        <CrochetArtwork
                          artworkKey={item.artworkKey}
                          imageUrl={item.imageUrl}
                          alt={title}
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/products/${item.slug}`}
                            onClick={() => setBagDrawerOpen(false)}
                            className="font-display text-lg font-semibold leading-tight hover:underline"
                          >
                            {title}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeFromBag(item.lineKey)}
                            className="text-[#6F5A52] hover:text-[#BA1A1A] p-1 cursor-pointer"
                            aria-label={t.bag.remove}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#6F5A52] mt-0.5">
                          {item.selectedColor}
                          {item.giftWrap ? ` · ${t.bag.giftWrappedTag}` : ''}
                        </p>
                        {item.customNote && (
                          <p className="text-xs text-[#70886F] mt-0.5 truncate">
                            “{item.customNote}”
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#DCC1B8] rounded-full bg-[#FFF9F0]">
                            <button
                              type="button"
                              onClick={() => updateQty(item.lineKey, item.quantity - 1)}
                              className="p-1.5 px-2.5 hover:bg-[#EDE3D5] rounded-l-full cursor-pointer"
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
                              className="p-1.5 px-2.5 hover:bg-[#EDE3D5] rounded-r-full cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold tabular-nums">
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
                })
              )}
            </div>

            {bag.length > 0 && (
              <div className="p-6 bg-[#EDE3D5]/55 border-t border-[#DCC1B8] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#604C45]">{t.bag.deliveryZone}</span>
                  <div className="inline-flex rounded-full border border-[#DCC1B8] bg-[#FFF9F0] p-0.5">
                    <button
                      type="button"
                      onClick={() => setDeliveryZone('dhaka')}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        deliveryZone === 'dhaka'
                          ? 'bg-[#C6E2CE] text-[#1D3528]'
                          : 'text-[#6F5A52]'
                      }`}
                    >
                      {t.bag.dhakaOption} ({formatBdt(settings.dhakaDeliveryFee, lang)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryZone('outside_dhaka')}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        deliveryZone === 'outside_dhaka'
                          ? 'bg-[#C6E2CE] text-[#1D3528]'
                          : 'text-[#6F5A52]'
                      }`}
                    >
                      {t.bag.outsideOption} (
                      {formatBdt(settings.outsideDhakaDeliveryFee, lang)})
                    </button>
                  </div>
                </div>

                <div className="flex justify-between text-sm">
                  <span className="text-[#6F5A52]">{t.bag.total}</span>
                  <span className="text-base font-bold text-[#604C45] tabular-nums">
                    {formatBdt(drawerPricing.totalBdt, lang)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Link
                    to="/bag"
                    onClick={() => setBagDrawerOpen(false)}
                    className="itoya-btn-secondary py-2.5 text-center text-sm"
                  >
                    {t.nav.bag}
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setBagDrawerOpen(false)}
                    className="itoya-btn-primary py-2.5 text-center text-sm"
                  >
                    {t.bag.proceedCheckout}
                  </Link>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="no-print mt-20 bg-[#EDE3D5]/55 border-t border-[#DCC1B8]">
        <JamdaniBorder className="w-full h-3.5 opacity-80" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5">
              {settings.logoUrl && (
                <img
                  src={settings.logoUrl}
                  alt="itoya logo"
                  className="w-9 h-9 rounded-full object-cover border border-[#DCC1B8]"
                />
              )}
              <span className="font-display text-3xl font-semibold text-[#604C45]">
                itoya
              </span>
            </div>
            <p className="text-sm text-[#6F5A52] leading-relaxed">
              {t.footer.tagline}
            </p>
            <p className="font-handwritten text-xl text-[#70886F]">
              {t.hero.whisper}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-[#70886F]">
              <a
                href={`https://www.instagram.com/${(settings.instagramHandle || '_.itoya').replace(/^@/, '')}/`}
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#1D3528] hover:underline"
              >
                Instagram @{ (settings.instagramHandle || '_.itoya').replace(/^@/, '') }
              </a>
              <span aria-hidden="true" className="text-[#DCC1B8]">
                ·
              </span>
              <a
                href="https://www.tiktok.com/@_itoya"
                target="_blank"
                rel="noreferrer"
                className="hover:text-[#1D3528] hover:underline"
              >
                TikTok @_itoya
              </a>
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-display text-lg font-semibold text-[#604C45]">
              {t.footer.shop}
            </h3>
            <ul className="space-y-1.5 text-[#6F5A52]">
              <li>
                <Link to="/collections/flower-bouquets" className="hover:underline">
                  {lang === 'bn' ? 'ফুলের তোড়া' : 'Flower Bouquets'}
                </Link>
              </li>
              <li>
                <Link to="/collections/keychains-charms" className="hover:underline">
                  {lang === 'bn' ? 'কি-চেইন ও চার্ম' : 'Keychains & Charms'}
                </Link>
              </li>
              <li>
                <Link to="/collections/amigurumi" className="hover:underline">
                  {lang === 'bn' ? 'আমিগুরুমি পুতুল' : 'Amigurumi'}
                </Link>
              </li>
              <li>
                <Link to="/collections/wearables" className="hover:underline">
                  {lang === 'bn' ? 'পোশাক ও পাউচ' : 'Wearables & Pouches'}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-display text-lg font-semibold text-[#604C45]">
              {t.footer.help}
            </h3>
            <ul className="space-y-1.5 text-[#6F5A52]">
              <li>
                <Link to="/track-order" className="hover:underline">
                  {t.nav.trackOrder}
                </Link>
              </li>
              <li>
                <Link to="/care-and-faq" className="hover:underline">
                  {t.nav.careFaq}
                </Link>
              </li>
              <li>
                <Link to="/gift-finder" className="hover:underline">
                  {t.nav.giftFinder}
                </Link>
              </li>
              <li>
                <Link to="/custom-order" className="hover:underline">
                  {t.nav.customOrder}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-display text-lg font-semibold text-[#604C45]">
              {t.footer.studio}
            </h3>
            <ul className="space-y-1.5 text-[#6F5A52]">
              <li>
                <Link to="/our-story" className="hover:underline">
                  {t.nav.ourStory}
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:underline">
                  {t.nav.account}
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:underline">
                  {t.nav.admin}
                </Link>
              </li>
            </ul>
            <p className="pt-2 text-xs text-[#6F5A52] leading-relaxed">
              {t.footer.note}
            </p>
          </div>
        </div>
        <div className="border-t border-dashed border-[#DCC1B8] py-4 px-4 sm:px-6 text-xs text-[#6F5A52]">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>© {new Date().getFullYear()} itoya · Dhaka, Bangladesh</span>
            <span>bKash · Nagad · Visa / Mastercard · Cash on Delivery</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
