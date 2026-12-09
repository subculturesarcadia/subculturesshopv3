import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { HERO_ASSETS, LISTING_ASSETS } from '../../config/assets';
import { formatPrice, STYLE_BUNDLE_OPTIONS } from '../../domain/catalog';

export function FairyHomePage() {
  return (
    <div>
      {/* SECTION 1: Centered Botanical Arch & Pressed Field Journal Composition */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6 lg:pt-7">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* Left Field Journal Marginalia */}
          <div className="order-2 space-y-6 lg:order-1 lg:col-span-3">
            <div className="border-t border-[#4B5844] pt-4">
              <p className="text-xs tracking-wider text-[#9FB68C]">01. Palette &amp; Texture</p>
              <p className="mt-2 text-sm leading-relaxed text-[#CFC5B1]">
                Muted forest green, mossy knits, walnut brown, distressed floral mesh, dusty mauve,
                and faded antique cream.
              </p>
            </div>
            <div className="border-t border-[#4B5844] pt-4">
              <p className="text-xs tracking-wider text-[#9FB68C]">02. Worn-In Craft</p>
              <p className="mt-2 text-sm leading-relaxed text-[#CFC5B1]">
                Fairy grunge meets soft goth and earthy vintage—shadowy, lived-in pieces rather than
                polished costume trends.
              </p>
            </div>
          </div>

          {/* Center Tall Arched Woodland Portrait */}
          <div className="order-1 flex flex-col items-center text-center lg:order-2 lg:col-span-6">
            <div className="relative w-full max-w-[300px] rounded-t-[160px] border border-[#6C805E]/70 bg-[#1D231B] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
              <div className="aspect-[3/4] w-full overflow-hidden rounded-t-[150px]">
                <SafeImage
                  src={HERO_ASSETS.fairy.src}
                  alt={HERO_ASSETS.fairy.alt}
                  loading="eager"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>

            {/* Delicate moth ornament */}
            <svg width="38" height="22" viewBox="0 0 42 24" aria-hidden="true" className="mt-4 opacity-80">
              <path
                d="M21 3v18M21 9.5C15 2.5 5 4 6 11.5c.6 5 7 6 15 2M21 9.5c6-7 16-5.5 15 2-.6 5-7 6-15 2"
                fill="rgba(127,150,110,0.22)"
                stroke="#DDD4BE"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            </svg>

            <h1 className="font-theme-display mt-2.5 text-3xl font-medium italic leading-[1.14] text-[#EEE7D7] sm:text-4xl lg:text-[2.5rem]">
              Earthy layers, worn vintage lace, and quiet woodland edge.
            </h1>

            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/shop/fairy-style-bundle"
                className="theme-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                <span>Shop Fairy Style Bundle</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/shop/outfit-bundle"
                className="inline-flex items-center border border-[#7B8F6B] bg-[#1D231B] px-5 py-2.5 text-sm font-medium text-[#EEE7D7] transition-colors hover:bg-[#283125] whitespace-nowrap"
                style={{ borderRadius: 'var(--radius-btn)' }}
              >
                Blend in an Outfit Bundle
              </Link>
            </div>
          </div>

          {/* Right Field Journal Marginalia */}
          <div className="order-3 space-y-6 lg:col-span-3">
            <div className="border-t border-[#4B5844] pt-4">
              <p className="text-xs tracking-wider text-[#C09CA8]">03. Tailored Sourcing</p>
              <p className="mt-2 text-sm leading-relaxed text-[#CFC5B1]">
                Complete our post-purchase questionnaire with your sizes, fits, no-gos, and optional
                mood photos or Pinterest boards.
              </p>
            </div>
            <div className="border-t border-[#4B5844] pt-4">
              <p className="text-xs tracking-wider text-[#C09CA8]">04. Delivery</p>
              <p className="mt-2 text-sm leading-relaxed text-[#CFC5B1]">
                Free shipping on every order, hand-sourced within 21 calendar days.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Staggered Fairy Collage Showcase & Tier Breakdown */}
      <section className="border-y border-[#374232] bg-[#1A2018] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="grid grid-cols-2 gap-4 lg:col-span-6">
              <div className="overflow-hidden rounded-md border border-[#45523F] bg-[#141813] p-1.5">
                <div className="aspect-[3/4] overflow-hidden rounded-sm">
                  <SafeImage
                    src={LISTING_ASSETS.fairyStyle1.src}
                    alt={LISTING_ASSETS.fairyStyle1.alt}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="mt-6 overflow-hidden rounded-md border border-[#45523F] bg-[#141813] p-1.5">
                <div className="aspect-[3/4] overflow-hidden rounded-sm">
                  <SafeImage
                    src={LISTING_ASSETS.fairyStyle2.src}
                    alt={LISTING_ASSETS.fairyStyle2.alt}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs tracking-wider text-[#9FB68C]">Fairy Style Bundle</p>
              <h2 className="font-theme-display mt-2 text-2xl font-medium italic text-[#EEE7D7] sm:text-3xl">
                Curated for feminine, unisex, or layered earthy wardrobes
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#CFC5B1]">
                Whether you gravitate toward lace-up camis and patchwork maxi skirts or olive cargos
                and distressed hoodies, your questionnaire tells us exactly where on the fairy-grunge
                spectrum to source.
              </p>

              <div className="mt-6 divide-y divide-[#333E2F] border-y border-[#333E2F]">
                {STYLE_BUNDLE_OPTIONS.map((opt) => (
                  <div key={opt.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <span className="font-semibold text-[#EEE7D7]">{opt.label}</span>
                      <span className="ml-3 text-xs text-[#9E9684]">{opt.subtitle}</span>
                    </div>
                    <span className="font-tabular font-semibold text-[#B4CAA1]">
                      {formatPrice(opt.priceCents)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/shop/fairy-style-bundle"
                  className="theme-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
                >
                  <span>Choose Fairy Bundle Tier</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Blended Outfit Bundles & Fairy Accessories */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <Link
            to="/shop/outfit-bundle"
            className="theme-card group flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
          >
            <div className="aspect-[4/3] overflow-hidden bg-[#141813]">
              <SafeImage
                src={LISTING_ASSETS.outfitLookbook.src}
                alt={LISTING_ASSETS.outfitLookbook.alt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <p className="text-xs text-[#C09CA8]">Complete Coordinated Looks · $100 – $200</p>
              <h3 className="font-theme-display mt-1.5 text-xl font-medium italic text-[#EEE7D7] group-hover:underline">
                Outfit Bundles (Blend Fairy + Alternative or Y2K)
              </h3>
              <p className="mt-2 text-sm text-[#CFC5B1]">
                Order 1, 2, or 3 complete outfits styled to wear together, with up to 5 inspiration
                photos per individual outfit.
              </p>
            </div>
          </Link>

          <Link
            to="/shop/fairy-accessory-bundle"
            className="theme-card group flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
          >
            <div className="aspect-[4/3] overflow-hidden bg-[#141813]">
              <SafeImage
                src={LISTING_ASSETS.accessoriesAltFairy.src}
                alt={LISTING_ASSETS.accessoriesAltFairy.alt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-6">
              <p className="text-xs text-[#9FB68C]">Moth Pendants, Crystals &amp; Wings · $12 – $75</p>
              <h3 className="font-theme-display mt-1.5 text-xl font-medium italic text-[#EEE7D7] group-hover:underline">
                Fairy Accessory Bundle
              </h3>
              <p className="mt-2 text-sm text-[#CFC5B1]">
                Choose 1, 3, 5, or 10 earthy jewelry and wearable details curated around your pierced
                ear preferences and favorite tones.
              </p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
