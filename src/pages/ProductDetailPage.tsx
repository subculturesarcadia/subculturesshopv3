import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Info } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useCart } from '../context/CartContext';
import { AESTHETIC_META, findProductBySlug, formatPrice } from '../domain/catalog';
import type { AestheticId } from '../domain/types';

const AESTHETIC_LIST: AestheticId[] = ['y2k', 'alternative', 'fairy'];

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem } = useCart();

  const product = slug ? findProductBySlug(slug) : undefined;
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [primaryAesthetic, setPrimaryAesthetic] = useState<AestheticId>('y2k');
  const [styleBlend, setStyleBlend] = useState<AestheticId[]>([]);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveImageIdx(0);
    setSelectedOptionId(product.options[0]?.id ?? '');
    setPrimaryAesthetic(product.aesthetic === 'blend' ? 'y2k' : product.aesthetic);
    setStyleBlend([]);
    setAddedFeedback(false);
  }, [product?.id]);

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-theme-display text-3xl font-bold">Bundle Not Found</h1>
        <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
          This listing could not be found. Browse our active Style, Outfit, and Accessory Bundles.
        </p>
        <Link
          to="/shop"
          className="theme-btn-primary mt-6 inline-flex items-center px-5 py-2.5 text-sm font-semibold"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const selectedOption =
    product.options.find((o) => o.id === selectedOptionId) ?? product.options[0];
  const isComingSoon = product.availability === 'coming_soon' || !selectedOption;
  const isOutfitBundle = product.family === 'outfit_bundle';

  const toggleBlend = (id: AestheticId) => {
    if (id === primaryAesthetic) return;
    setStyleBlend((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handlePrimaryChange = (id: AestheticId) => {
    setPrimaryAesthetic(id);
    setStyleBlend((prev) => prev.filter((x) => x !== id));
  };

  const handleAddToBag = () => {
    if (isComingSoon || !selectedOption) return;
    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      family: product.family,
      optionId: selectedOption.id,
      optionLabel: selectedOption.label,
      priceCents: selectedOption.priceCents,
      primaryAesthetic,
      styleBlend: isOutfitBundle ? styleBlend : [],
      outfitCount: selectedOption.outfitCount,
      clothingCount: selectedOption.clothingCount,
      accessoryCount: selectedOption.accessoryCount,
      imageSrc: product.images[0]?.src ?? '',
      quantity: 1,
    });
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2000);
  };

  const activeImage = product.images[activeImageIdx] ?? product.images[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <Link
        to="/shop"
        className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to All Bundles</span>
      </Link>

      <div className="mt-6 grid items-start gap-10 lg:grid-cols-12">
        {/* Left Gallery Column */}
        <div className="lg:col-span-6">
          <div className="theme-card overflow-hidden p-2">
            <div
              className="aspect-[4/4] w-full overflow-hidden sm:aspect-[4/3]"
              style={{ backgroundColor: 'var(--bg-surface-alt)' }}
            >
              {activeImage && (
                <SafeImage
                  src={activeImage.src}
                  alt={activeImage.alt}
                  loading="eager"
                  className="h-full w-full object-contain"
                />
              )}
            </div>
            {activeImage?.caption && (
              <p className="px-2 pt-2.5 pb-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                {activeImage.caption}
              </p>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View gallery photo ${idx + 1}`}
                  aria-pressed={idx === activeImageIdx}
                  className="h-16 w-16 shrink-0 overflow-hidden border transition-opacity"
                  style={{
                    borderColor: idx === activeImageIdx ? 'var(--accent)' : 'var(--border-subtle)',
                    borderWidth: idx === activeImageIdx ? '2px' : '1px',
                    borderRadius: 'var(--radius-btn)',
                    opacity: idx === activeImageIdx ? 1 : 0.72,
                  }}
                >
                  <SafeImage src={img.src} alt={img.alt} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Inspiration Disclaimer */}
          <div
            className="mt-5 flex items-start gap-2.5 border p-4 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              borderRadius: 'var(--radius-card)',
              color: 'var(--text-secondary)',
            }}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <p>{product.curationNotes}</p>
          </div>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="theme-card p-6 sm:p-8 lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
            {product.family === 'style_bundle'
              ? 'Style Bundle · Individual Wardrobe Pieces'
              : product.family === 'outfit_bundle'
                ? 'Outfit Bundles · Complete Coordinated Looks'
                : product.family === 'accessory_bundle'
                  ? 'Accessory Bundle · Jewelry & Finishing Pieces'
                  : 'Coming Soon'}
          </p>

          <h1 className="font-theme-display mt-2 text-3xl font-bold sm:text-4xl">{product.name}</h1>

          {selectedOption && (
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="font-tabular text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                {formatPrice(selectedOption.priceCents)}
              </span>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Free shipping · 21-day custom curation
              </span>
            </div>
          )}

          <p className="mt-4 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {product.description}
          </p>

          {/* Outfit Bundle: Primary Style + Blend Selection */}
          {isOutfitBundle && !isComingSoon && (
            <div className="mt-6 space-y-4 border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  1. Choose Primary Aesthetic
                </span>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {AESTHETIC_LIST.map((id) => {
                    const active = primaryAesthetic === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handlePrimaryChange(id)}
                        aria-pressed={active}
                        className="border px-3 py-2.5 text-sm font-semibold transition-colors"
                        style={{
                          borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                          borderRadius: 'var(--radius-btn)',
                        }}
                      >
                        {AESTHETIC_META[id].name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  2. Optional Aesthetic Blend (Mix subcultures)
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {AESTHETIC_LIST.filter((id) => id !== primaryAesthetic).map((id) => {
                    const blended = styleBlend.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleBlend(id)}
                        aria-pressed={blended}
                        className="border px-3.5 py-2 text-xs font-semibold transition-colors"
                        style={{
                          borderColor: blended ? 'var(--accent)' : 'var(--border-subtle)',
                          backgroundColor: blended ? 'var(--accent-soft)' : 'transparent',
                          borderRadius: 'var(--radius-btn)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {blended ? `✓ Blending ${AESTHETIC_META[id].name}` : `+ Blend ${AESTHETIC_META[id].name}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Tier / Outfit Count Selector */}
          {!isComingSoon && (
            <div className="mt-6 border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
              <span className="block text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {isOutfitBundle ? '3. Select Number of Complete Outfits' : 'Select Bundle Size Tier'}
              </span>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {product.options.map((opt) => {
                  const active = opt.id === selectedOption.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOptionId(opt.id)}
                      aria-pressed={active}
                      className="flex flex-col items-start border p-3.5 text-left transition-colors"
                      style={{
                        borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface-alt)',
                        borderRadius: 'var(--radius-btn)',
                      }}
                    >
                      <div className="flex w-full items-baseline justify-between gap-2">
                        <span className="text-sm font-bold">{opt.label}</span>
                        <span className="font-tabular text-sm font-bold" style={{ color: 'var(--accent)' }}>
                          {formatPrice(opt.priceCents)}
                        </span>
                      </div>
                      <span className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {opt.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
              {selectedOption.accessoryNote && (
                <p className="mt-2.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {selectedOption.accessoryNote}
                </p>
              )}
            </div>
          )}

          {/* Primary Add to Bag Action */}
          <div className="mt-6">
            {isComingSoon ? (
              <button
                type="button"
                disabled
                className="w-full cursor-not-allowed border py-3.5 text-sm font-semibold opacity-60"
                style={{
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              >
                Coming Soon — Not Available Yet
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAddToBag}
                className="theme-btn-primary w-full py-3.5 text-sm font-semibold"
              >
                {addedFeedback
                  ? 'Added to Your Bag!'
                  : `Add to Bag — ${formatPrice(selectedOption.priceCents)}`}
              </button>
            )}
          </div>

          {/* What's Included & Post-Checkout Process */}
          <div className="mt-6 border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              What&apos;s Included &amp; How It Works
            </h2>
            <ul className="mt-3 space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {product.whatsIncluded.map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs" style={{ color: 'var(--text-muted)' }}>
              Have questions about Style vs. Outfit Bundles?{' '}
              <Link to="/faq" className="underline hover:opacity-80">
                Read the FAQ
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
