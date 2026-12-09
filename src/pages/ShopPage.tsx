import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { formatPrice, PRODUCTS } from '../domain/catalog';
import type { ProductFamily } from '../domain/types';

type FilterTab = 'all' | 'style_bundle' | 'outfit_bundle' | 'accessory_bundle';

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All Bundles' },
  { id: 'style_bundle', label: 'Style Bundles' },
  { id: 'outfit_bundle', label: 'Outfit Bundles' },
  { id: 'accessory_bundle', label: 'Accessory Bundles' },
];

export function ShopPage() {
  const [filter, setFilter] = useState<FilterTab>('all');

  const activeProducts = PRODUCTS.filter((p) => p.availability === 'active');
  const comingSoonProducts = PRODUCTS.filter((p) => p.availability === 'coming_soon');

  const visibleProducts =
    filter === 'all'
      ? activeProducts
      : activeProducts.filter((p) => p.family === (filter as ProductFamily));

  const getPriceRange = (options: (typeof PRODUCTS)[number]['options']) => {
    if (options.length === 0) return 'Coming Soon';
    const min = Math.min(...options.map((o) => o.priceCents));
    const max = Math.max(...options.map((o) => o.priceCents));
    return min === max ? formatPrice(min) : `${formatPrice(min)} – ${formatPrice(max)}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header & Style vs Outfit Distinction */}
      <div className="max-w-3xl">
        <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--accent)' }}>
          SUBCULTURES Catalog
        </p>
        <h1 className="font-theme-display mt-2 text-3xl font-bold sm:text-4xl">
          Custom-Curated Fashion Bundles
        </h1>
        <p className="mt-3 text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Every bundle is sourced individually around your post-purchase questionnaire—primarily
          vintage and thrifted pieces, with new items occasionally included. Listing photos show
          aesthetic inspiration, not guaranteed exact pieces.
        </p>
      </div>

      {/* Clear Distinction Strip: Style Bundles vs. Outfit Bundles */}
      <div
        className="mt-8 grid gap-4 border-y py-6 md:grid-cols-2"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h2 className="text-sm font-bold">Style Bundles ($75 – $250)</h2>
          <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            A collection of individual clothing pieces and accessories built around one aesthetic
            (Y2K, Alternative, or Fairy) to expand your wardrobe. Choose Mini, Small, Medium, or
            Large inside each style listing.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-bold">Outfit Bundles ($100 – $200)</h2>
          <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            1, 2, or 3 complete head-to-toe coordinated outfits styled to wear together. Pick a main
            aesthetic or blend multiple aesthetics, with up to 5 inspiration uploads per outfit.
          </p>
        </div>
      </div>

      {/* Interactive Category Filter Tabs */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter product categories"
          className="inline-flex flex-wrap items-center gap-1.5 border p-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            borderRadius: 'var(--radius-btn)',
          }}
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className="px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-contrast)' : 'var(--text-secondary)',
                  borderRadius: 'calc(var(--radius-btn) - 2px)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Showing {visibleProducts.length} active listing{visibleProducts.length === 1 ? '' : 's'} · Free shipping
        </p>
      </div>

      {/* Active Product Grid */}
      <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {visibleProducts.map((product) => (
          <article
            key={product.id}
            className="theme-card group flex flex-col overflow-hidden transition-transform duration-150 hover:-translate-y-0.5"
          >
            <Link to={`/shop/${product.slug}`} className="block">
              <div
                className="aspect-[4/3] w-full overflow-hidden"
                style={{
                  backgroundColor:
                    product.family === 'style_bundle' ? '#FFFFFF' : 'var(--bg-surface-alt)',
                }}
              >
                <SafeImage
                  src={product.images[0]?.src ?? ''}
                  alt={product.images[0]?.alt ?? product.name}
                  className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.02] ${
                    product.family === 'style_bundle' ? 'object-contain p-1.5' : 'object-cover'
                  }`}
                />
              </div>
            </Link>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {product.family === 'style_bundle'
                    ? 'Style Bundle · 4 selectable tiers'
                    : product.family === 'outfit_bundle'
                      ? 'Coordinated Outfits · Blend aesthetics'
                      : 'Accessory Bundle · 4 selectable sizes'}
                </p>
                <h2 className="font-theme-display mt-1 text-xl font-bold">
                  <Link to={`/shop/${product.slug}`} className="hover:underline">
                    {product.name}
                  </Link>
                </h2>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {product.shortTagline}
                </p>
              </div>

              <div
                className="mt-5 flex items-center justify-between border-t pt-4"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span className="font-tabular text-base font-bold" style={{ color: 'var(--accent)' }}>
                  {getPriceRange(product.options)}
                </span>
                <Link
                  to={`/shop/${product.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline whitespace-nowrap"
                >
                  <span>Select options</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Coming Soon Themed Bundles Section (Explicitly Non-Purchasable) */}
      {comingSoonProducts.length > 0 && (
        <section
          aria-labelledby="coming-soon-heading"
          className="mt-14 border-t pt-10"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                Upcoming Releases
              </p>
              <h2 id="coming-soon-heading" className="font-theme-display mt-1 text-2xl font-bold">
                Themed Bundles — Coming Soon
              </h2>
            </div>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Preview only · Not open for purchase yet
            </span>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {comingSoonProducts.map((teaser) => (
              <div
                key={teaser.id}
                className="theme-card grid overflow-hidden sm:grid-cols-5"
              >
                <div
                  className="aspect-[4/3] sm:col-span-2 sm:aspect-auto"
                  style={{ backgroundColor: 'var(--bg-surface-alt)' }}
                >
                  <SafeImage
                    src={teaser.images[0]?.src ?? ''}
                    alt={teaser.images[0]?.alt ?? teaser.name}
                    className="h-full w-full object-cover opacity-80"
                  />
                </div>
                <div className="flex flex-col justify-between p-5 sm:col-span-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                      Coming Soon
                    </p>
                    <h3 className="font-theme-display mt-1 text-xl font-bold">{teaser.name}</h3>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {teaser.description}
                    </p>
                  </div>
                  <div className="mt-4">
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="cursor-not-allowed border px-4 py-2 text-xs font-semibold opacity-60"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        borderRadius: 'var(--radius-btn)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      Coming Soon — Unavailable
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
