import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { HERO_ASSETS, LISTING_ASSETS } from '../../config/assets';
import { useCart } from '../../context/CartContext';
import { findProductBySlug, formatPrice, STYLE_BUNDLE_OPTIONS } from '../../domain/catalog';

export function Y2KHomePage() {
  const { addItem } = useCart();
  const [selectedTierId, setSelectedTierId] = useState(STYLE_BUNDLE_OPTIONS[1].id);
  const y2kProduct = findProductBySlug('y2k-style-bundle')!;
  const selectedTier = STYLE_BUNDLE_OPTIONS.find((o) => o.id === selectedTierId) ?? STYLE_BUNDLE_OPTIONS[1];

  const handleQuickAdd = () => {
    addItem({
      productId: y2kProduct.id,
      productSlug: y2kProduct.slug,
      productName: y2kProduct.name,
      family: y2kProduct.family,
      optionId: selectedTier.id,
      optionLabel: selectedTier.label,
      priceCents: selectedTier.priceCents,
      primaryAesthetic: 'y2k',
      styleBlend: [],
      outfitCount: 0,
      clothingCount: selectedTier.clothingCount,
      accessoryCount: selectedTier.accessoryCount,
      imageSrc: y2kProduct.images[0].src,
      quantity: 1,
    });
  };

  return (
    <div>
      {/* SECTION 1: 2000s Pop-Fashion Magazine Cover Split */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:pt-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-[#B50060]">
              Issue 01 · Y2K &amp; McBling Curation Studio
            </p>
            <h1 className="font-theme-display mt-3 text-4xl font-bold italic leading-[1.08] text-[#2A091C] sm:text-5xl lg:text-[3.4rem]">
              Pink glam, low-rise denim, and hand-sourced 2000s staples.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5C2142]">
              Every Y2K bundle is individually thrifted and curated around your exact sizes,
              favorite silhouettes, and personal no-gos—never a random mystery box.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/shop/y2k-style-bundle"
                className="theme-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold whitespace-nowrap"
              >
                <span>Shop Y2K Style Bundle</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/shop/outfit-bundle"
                className="inline-flex items-center gap-1.5 border border-[#D94696] bg-white px-5 py-3 text-sm font-semibold text-[#9E0054] transition-colors hover:bg-[#FCE0EF] whitespace-nowrap"
                style={{ borderRadius: 'var(--radius-btn)' }}
              >
                Explore Complete Outfit Bundles
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#F1B6D6] pt-5 text-xs font-medium text-[#7A355B]">
              <span>Free Shipping</span>
              <span aria-hidden="true">·</span>
              <span>21-Day Custom Curation</span>
              <span aria-hidden="true">·</span>
              <span>Two-Stage Style Questionnaire</span>
            </div>
          </div>

          {/* Right Angled Glossy Magazine Frame */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {/* Decorative offset blush backing */}
              <div
                aria-hidden="true"
                className="absolute -bottom-3 -right-3 inset-0 rounded-2xl border border-[#F1A3CE] bg-[#FCD8EC]"
              />
              <figure className="relative overflow-hidden rounded-2xl border-2 border-white bg-white p-2.5 shadow-[0_14px_34px_rgba(212,0,114,0.16)] sm:rotate-[1deg]">
                <div className="aspect-[3/4] w-full overflow-hidden rounded-xl">
                  <SafeImage
                    src={HERO_ASSETS.y2k.src}
                    alt={HERO_ASSETS.y2k.alt}
                    loading="eager"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <figcaption className="mt-2.5 flex items-center justify-between px-1 text-xs text-[#7A355B]">
                  <span className="font-semibold italic">Y2K Editorial Mood</span>
                  <span>Thrifted &amp; vintage · Inspiration only</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Interactive Y2K Tier Selector Ribbon */}
      <section className="border-y border-[#F1B6D6] bg-white/85 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold text-[#B50060]">Y2K Style Bundle Tiers</p>
              <h2 className="font-theme-display mt-1 text-2xl font-bold italic text-[#2A091C] sm:text-3xl">
                Pick your bundle size
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#5C2142]">
              One listing with four tiers—curated as individual mix-and-match Y2K clothing pieces
              and sparkly accessories for your wardrobe.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STYLE_BUNDLE_OPTIONS.map((tier) => {
              const active = tier.id === selectedTier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setSelectedTierId(tier.id)}
                  aria-pressed={active}
                  className="flex flex-col items-start justify-between rounded-xl border p-5 text-left transition-all"
                  style={{
                    backgroundColor: active ? '#FFF0F8' : '#FFFFFF',
                    borderColor: active ? '#D40072' : '#F1B6D6',
                    boxShadow: active ? '0 8px 20px rgba(212,0,114,0.14)' : 'none',
                  }}
                >
                  <div className="flex w-full items-baseline justify-between gap-2">
                    <span className="text-base font-bold text-[#2A091C]">{tier.label}</span>
                    <span className="font-tabular text-lg font-bold text-[#D40072]">
                      {formatPrice(tier.priceCents)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#5C2142]">
                    {tier.clothingCount} clothing pieces + {tier.accessoryCount}{' '}
                    {tier.accessoryCount === 1 ? 'accessory' : 'accessories'}
                  </p>
                  <span className="mt-4 text-xs font-semibold text-[#B50060]">
                    {active ? 'Selected tier' : 'Select tier'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#F1B6D6] bg-[#FFF4FA] px-5 py-4">
            <div className="text-sm text-[#2A091C]">
              <span className="font-bold">Y2K Style Bundle — {selectedTier.label}</span>
              <span className="mx-2 text-[#C47BA3]" aria-hidden="true">·</span>
              <span>{selectedTier.subtitle}</span>
              <span className="mx-2 text-[#C47BA3]" aria-hidden="true">·</span>
              <span className="font-tabular font-bold text-[#D40072]">
                {formatPrice(selectedTier.priceCents)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/shop/y2k-style-bundle"
                className="text-sm font-semibold text-[#9E0054] hover:underline whitespace-nowrap"
              >
                View full details
              </Link>
              <button
                type="button"
                onClick={handleQuickAdd}
                className="theme-btn-primary px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                Add {selectedTier.label} to Bag
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Scrapbook Inspiration + Outfit & Accessories Spotlight */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="theme-card flex flex-col justify-between p-6 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold text-[#B50060]">How Your Bundle Is Curated</p>
              <h2 className="font-theme-display mt-2 text-2xl font-bold italic text-[#2A091C]">
                Style Bundles vs. Outfit Bundles
              </h2>
              <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#5C2142]">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D40072]" aria-hidden="true" />
                  <span>
                    <strong className="text-[#2A091C]">Style Bundles ($75–$250):</strong> Versatile
                    individual Y2K tops, denim, skirts, and accessories meant to expand your closet.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D40072]" aria-hidden="true" />
                  <span>
                    <strong className="text-[#2A091C]">Outfit Bundles ($100–$200):</strong> 1, 2, or
                    3 complete coordinated looks styled head-to-toe—blend Y2K with Alternative or
                    Fairy if you want.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D40072]" aria-hidden="true" />
                  <span>
                    <strong className="text-[#2A091C]">Y2K Accessories ($12–$75):</strong> Rhinestone
                    jewelry, heart chains, belts, and clips—no clothing sizes needed.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/shop/outfit-bundle"
                className="theme-btn-primary inline-flex items-center px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                Customize Outfit Bundle
              </Link>
              <Link
                to="/shop/y2k-accessory-bundle"
                className="inline-flex items-center border border-[#D94696] bg-white px-4 py-2.5 text-sm font-semibold text-[#9E0054] hover:bg-[#FCE0EF] whitespace-nowrap"
                style={{ borderRadius: 'var(--radius-btn)' }}
              >
                Shop Y2K Accessories
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            <Link
              to="/shop/y2k-style-bundle"
              className="theme-card group flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-white">
                <SafeImage
                  src={LISTING_ASSETS.y2kStyle1.src}
                  alt={LISTING_ASSETS.y2kStyle1.alt}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-[#844569]">Inspiration Lookbook</p>
                <h3 className="mt-1 text-base font-bold text-[#2A091C] group-hover:underline">
                  Y2K Style Bundle
                </h3>
                <p className="font-tabular mt-1 text-sm font-semibold text-[#D40072]">
                  $75 – $250 · 4 tiers
                </p>
              </div>
            </Link>

            <Link
              to="/shop/y2k-accessory-bundle"
              className="theme-card group flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-white">
                <SafeImage
                  src={LISTING_ASSETS.accessoriesY2K.src}
                  alt={LISTING_ASSETS.accessoriesY2K.alt}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-[#844569]">Jewelry &amp; Finishing Pieces</p>
                <h3 className="mt-1 text-base font-bold text-[#2A091C] group-hover:underline">
                  Y2K Accessory Bundle
                </h3>
                <p className="font-tabular mt-1 text-sm font-semibold text-[#D40072]">
                  $12 – $75 · 1 to 10 pieces
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
