import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { AESTHETIC_META, formatPrice } from '../domain/catalog';
import { SafeImage } from './SafeImage';

export function CartDrawer() {
  const { items, drawerOpen, setDrawerOpen, updateQuantity, removeItem, subtotalCents } = useCart();

  if (!drawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <h2 className="font-theme-display text-lg font-semibold">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 items-center justify-center rounded-md border transition-colors hover:opacity-80"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-theme-body text-sm" style={{ color: 'var(--text-secondary)' }}>
                Your bag is currently empty.
              </p>
              <Link
                to="/shop"
                onClick={() => setDrawerOpen(false)}
                className="theme-btn-primary mt-5 inline-flex items-center px-5 py-2.5 text-sm font-semibold whitespace-nowrap"
              >
                Explore Bundles
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.cartItemId}
                  className="theme-card flex gap-3.5 p-3.5"
                >
                  <div className="h-20 w-16 shrink-0 overflow-hidden rounded-sm">
                    <SafeImage
                      src={item.imageSrc}
                      alt={item.productName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/shop/${item.productSlug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="truncate text-sm font-semibold hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <span className="font-tabular shrink-0 text-sm font-semibold">
                        {formatPrice(item.priceCents * item.quantity)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {item.optionLabel} · {AESTHETIC_META[item.primaryAesthetic].name}
                      {item.styleBlend.length > 0
                        ? ` + ${item.styleBlend.map((s) => AESTHETIC_META[s].name).join(' / ')}`
                        : ''}
                    </p>
                    <div className="mt-3 flex items-center justify-between">
                      <div
                        className="inline-flex items-center border"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          borderRadius: 'var(--radius-btn)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartItemId, -1)}
                          aria-label={`Decrease quantity of ${item.productName}`}
                          className="flex h-8 w-8 items-center justify-center hover:opacity-75"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-tabular w-7 text-center text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartItemId, 1)}
                          aria-label={`Increase quantity of ${item.productName}`}
                          className="flex h-8 w-8 items-center justify-center hover:opacity-75"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.cartItemId)}
                        aria-label={`Remove ${item.productName} from bag`}
                        className="inline-flex items-center gap-1 text-xs hover:underline"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div
            className="border-t px-5 py-4"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div className="flex items-center justify-between text-sm">
              <span style={{ color: 'var(--text-secondary)' }}>Shipping</span>
              <span className="font-medium">Free</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-base font-semibold">
              <span>Subtotal</span>
              <span className="font-tabular">{formatPrice(subtotalCents)}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Your curation questionnaire opens right after checkout. All curated bundles are final sale (no refunds or exchanges).
            </p>
            <Link
              to="/checkout"
              onClick={() => setDrawerOpen(false)}
              className="theme-btn-primary mt-4 flex w-full items-center justify-center py-3 text-sm font-semibold"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
