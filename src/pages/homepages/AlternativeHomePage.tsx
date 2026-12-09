import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../../components/SafeImage';
import { HERO_ASSETS, LISTING_ASSETS } from '../../config/assets';
import { formatPrice, STYLE_BUNDLE_OPTIONS } from '../../domain/catalog';

export function AlternativeHomePage() {
  return (
    <div>
      {/* SECTION 1: Underground Zine Dark Editorial Poster Split (Hero Left, Offset Copy Right) */}
      <section className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:pt-12">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          {/* Left Tall Editorial Poster Frame */}
          <div className="lg:col-span-6">
            <div className="relative h-full border border-[#5B496B] bg-[#151119] p-2">
              {/* Subtle corner spiderweb filigree */}
              <svg
                aria-hidden="true"
                viewBox="0 0 60 60"
                className="pointer-events-none absolute right-2 top-2 z-10 h-12 w-12 opacity-65"
              >
                <path
                  d="M60 0 L0 0 M60 0 L15 26 M60 0 L34 45 M60 0 L60 60"
                  stroke="#D2CADB"
                  strokeWidth="0.9"
                />
                <path
                  d="M42 0 Q44 12 60 18 M24 0 Q28 24 60 36"
                  fill="none"
                  stroke="#D2CADB"
                  strokeWidth="0.8"
                />
              </svg>
              <div className="aspect-[3/4] w-full overflow-hidden bg-[#0C0A0E] lg:h-full lg:aspect-auto">
                <SafeImage
                  src={HERO_ASSETS.alternative.src}
                  alt={HERO_ASSETS.alternative.alt}
                  loading="eager"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>
          </div>

          {/* Right Offset Zine Manifesto Stack */}
          <div className="flex flex-col justify-between border border-[#352C3F] bg-[#151119] p-6 sm:p-10 lg:col-span-6">
            <div>
              <p
                className="text-xs uppercase tracking-[0.22em] text-[#D18098]"
                style={{ fontFamily: '"Oswald", sans-serif' }}
              >
                Alternative Archive · Goth · Punk · Grunge · Emo
              </p>

              <h1 className="font-theme-display mt-4 text-3xl font-bold leading-[1.12] tracking-wide text-[#F2EDF6] sm:text-4xl lg:text-[2.85rem]">
                Worn leather, dark plaid, mesh, and silver hardware—curated for you.
              </h1>

              {/* Tarnished silver chain rule divider */}
              <div className="my-6 flex items-center gap-2" aria-hidden="true">
                <div className="h-px flex-1 bg-[#4B3E59]" />
                <span className="h-1.5 w-3 rounded-full border border-[#9E8FB0]" />
                <span className="h-1.5 w-3 rounded-full border border-[#A61C42]" />
                <span className="h-1.5 w-3 rounded-full border border-[#9E8FB0]" />
                <div className="h-px flex-1 bg-[#4B3E59]" />
              </div>

              <p className="text-base leading-relaxed text-[#CFC5D9] tracking-[0.01em]">
                Real alternative fashion sourced piece by piece from vintage and thrifted finds—never
                costume clichés. Tell us whether you lean goth, grunge, punk, or emo, and we build
                your bundle around your exact fits and hard no-gos.
              </p>
            </div>

            <div className="mt-8">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/shop/alternative-style-bundle"
                  className="theme-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                >
                  <span>Shop Alternative Bundle</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/shop/outfit-bundle"
                  className="inline-flex items-center border border-[#6D587F] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#F2EDF6] transition-colors hover:bg-[#231B2B] whitespace-nowrap"
                >
                  Build Complete Outfits
                </Link>
              </div>

              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[#352C3F] pt-5 text-xs">
                <div>
                  <dt className="text-[#9C8FA8]">Curation Window</dt>
                  <dd className="font-tabular mt-1 font-semibold text-[#F2EDF6]">21 Days</dd>
                </div>
                <div>
                  <dt className="text-[#9C8FA8]">Shipping</dt>
                  <dd className="mt-1 font-semibold text-[#F2EDF6]">Free</dd>
                </div>
                <div>
                  <dt className="text-[#9C8FA8]">Starting At</dt>
                  <dd className="font-tabular mt-1 font-semibold text-[#F2EDF6]">$75 Style · $12 Acc.</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Dark Plaid Band — Style Bundles vs. Outfit Bundles */}
      <section className="alt-plaid-bg border-y border-[#3E314A] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="border border-[#4B3D59] bg-[#141018]/95 p-7">
              <p
                className="text-xs uppercase tracking-[0.2em] text-[#D18098]"
                style={{ fontFamily: '"Oswald", sans-serif' }}
              >
                01. Wardrobe Expansion
              </p>
              <h2 className="font-theme-display mt-2 text-2xl font-bold text-[#F2EDF6]">
                Alternative Style Bundle
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#CFC5D9]">
                Individual curated clothing pieces (band tees, distressed denim, plaid trousers,
                layers, jackets) plus silver/dark accessories to mix into your daily rotation.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#2F2638] pt-4 text-xs sm:grid-cols-4">
                {STYLE_BUNDLE_OPTIONS.map((opt) => (
                  <div key={opt.id} className="border border-[#352C3F] bg-[#0F0C12] p-2.5">
                    <div className="font-semibold text-[#F2EDF6]">{opt.label}</div>
                    <div className="font-tabular mt-0.5 text-[#D18098]">{formatPrice(opt.priceCents)}</div>
                    <div className="mt-1 text-[11px] text-[#9C8FA8]">
                      {opt.clothingCount}c · {opt.accessoryCount}a
                    </div>
                  </div>
                ))}
              </div>
              <Link
                to="/shop/alternative-style-bundle"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F2EDF6] underline underline-offset-4 hover:text-[#D18098]"
              >
                <span>Select tier &amp; details</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="border border-[#4B3D59] bg-[#141018]/95 p-7">
              <p
                className="text-xs uppercase tracking-[0.2em] text-[#D18098]"
                style={{ fontFamily: '"Oswald", sans-serif' }}
              >
                02. Head-to-Toe Looks
              </p>
              <h2 className="font-theme-display mt-2 text-2xl font-bold text-[#F2EDF6]">
                Coordinated Outfit Bundles
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#CFC5D9]">
                1, 2, or 3 complete styled outfits ($100 / $150 / $200). Keep it pure Alternative or
                blend goth/grunge with Fairy or Y2K influences—with up to 5 inspiration photos per
                outfit.
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#2F2638] pt-4 text-xs">
                <div className="border border-[#352C3F] bg-[#0F0C12] p-2.5">
                  <div className="font-semibold text-[#F2EDF6]">1 Outfit</div>
                  <div className="font-tabular mt-0.5 text-[#D18098]">$100</div>
                </div>
                <div className="border border-[#352C3F] bg-[#0F0C12] p-2.5">
                  <div className="font-semibold text-[#F2EDF6]">2 Outfits</div>
                  <div className="font-tabular mt-0.5 text-[#D18098]">$150</div>
                </div>
                <div className="border border-[#352C3F] bg-[#0F0C12] p-2.5">
                  <div className="font-semibold text-[#F2EDF6]">3 Outfits</div>
                  <div className="font-tabular mt-0.5 text-[#D18098]">$200</div>
                </div>
              </div>
              <Link
                to="/shop/outfit-bundle"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#F2EDF6] underline underline-offset-4 hover:text-[#D18098]"
              >
                <span>Configure your outfits</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Curated Alternative Visuals & Accessories */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="grid gap-8 md:grid-cols-12">
          <Link
            to="/shop/alternative-style-bundle"
            className="group border border-[#352C3F] bg-[#151119] transition-colors hover:border-[#6D587F] md:col-span-7"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#0E0B11]">
              <SafeImage
                src={LISTING_ASSETS.altStyle1.src}
                alt={LISTING_ASSETS.altStyle1.alt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between p-5">
              <div>
                <h3 className="font-theme-display text-lg font-bold text-[#F2EDF6] group-hover:underline">
                  Alternative Style Bundle
                </h3>
                <p className="mt-1 text-xs text-[#9C8FA8]">
                  Inspiration lookbook · Individually sourced pieces
                </p>
              </div>
              <span className="font-tabular text-sm font-semibold text-[#D18098]">$75 – $250</span>
            </div>
          </Link>

          <Link
            to="/shop/alternative-accessory-bundle"
            className="group border border-[#352C3F] bg-[#151119] transition-colors hover:border-[#6D587F] md:col-span-5"
          >
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#0E0B11]">
              <SafeImage
                src={LISTING_ASSETS.accessoriesAltFairy.src}
                alt={LISTING_ASSETS.accessoriesAltFairy.alt}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between p-5">
              <div>
                <h3 className="font-theme-display text-lg font-bold text-[#F2EDF6] group-hover:underline">
                  Alternative Accessory Bundle
                </h3>
                <p className="mt-1 text-xs text-[#9C8FA8]">
                  Silver rings, chains &amp; hardware · 1–10 pieces
                </p>
              </div>
              <span className="font-tabular text-sm font-semibold text-[#D18098]">$12 – $75</span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
