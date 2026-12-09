import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { AESTHETIC_META, formatPrice } from '../domain/catalog';
import { SafeImage } from '../components/SafeImage';

export function CheckoutPage() {
  const { items, subtotalCents, clearCart } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const wasCanceled = searchParams.get('canceled') === '1';

  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [stripeRedirectUrl, setStripeRedirectUrl] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [sameRecipient, setSameRecipient] = useState(true);
  const [recipientName, setRecipientName] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('US');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [orderCreated, setOrderCreated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const idempotencyKey = useMemo(
    () => `chk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    [],
  );

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { stripeConfigured?: boolean } | null) => {
        if (d) setStripeConfigured(Boolean(d.stripeConfigured));
      })
      .catch(() => {});
  }, []);

  if (orderCreated) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
          Order confirmed — opening your curation questionnaire...
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-theme-display text-3xl font-bold">Your Bag Is Empty</h1>
        <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Add a Style Bundle, Outfit Bundle, or Accessory Bundle to proceed to checkout.
        </p>
        <Link
          to="/shop"
          className="theme-btn-primary mt-6 inline-flex items-center px-6 py-3 text-sm font-semibold"
        >
          Browse Bundles
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!acceptedPolicies) {
      setError('Please acknowledge the curation timeline and final-sale policy before placing your order.');
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          shipping: {
            recipientName: sameRecipient ? customerName : recipientName,
            line1,
            line2,
            city,
            state: stateCode,
            postalCode,
            country,
          },
          items: items.map((it) => ({
            productId: it.productId,
            optionId: it.optionId,
            primaryAesthetic: it.primaryAesthetic,
            styleBlend: it.styleBlend,
            quantity: it.quantity,
          })),
          marketingOptIn,
          idempotencyKey,
        }),
      });

      const data = (await resp.json()) as {
        ok?: boolean;
        paymentMode?: 'stripe' | 'test_mode';
        checkoutUrl?: string;
        error?: string;
        orders?: Array<{ orderNumber: string; token: string; productName: string; priceCents: number }>;
      };

      if (!resp.ok || !data.ok) {
        setError(data.error || 'Checkout could not be completed. Please review your details.');
        return;
      }

      // Live Stripe Checkout redirect (server-created session via STRIPE_SECRET_KEY)
      if (data.paymentMode === 'stripe' && data.checkoutUrl) {
        if (!data.checkoutUrl.startsWith('https://checkout.stripe.com/')) {
          setError('Received an invalid payment redirect URL from the server.');
          return;
        }
        setStripeRedirectUrl(data.checkoutUrl);
        try {
          if (window.top && window.top !== window.self) {
            window.top.location.href = data.checkoutUrl;
          } else {
            window.location.assign(data.checkoutUrl);
          }
        } catch {
          // Cross-origin iframe prevented top navigation; user can click the direct Stripe button below
        }
        return;
      }

      if (!data.orders?.length) {
        setError('Order confirmation could not be loaded. Please try again.');
        return;
      }

      setOrderCreated(true);
      clearCart();
      const first = data.orders[0];
      navigate(`/order-confirmation/${first.token}`, {
        state: {
          siblingOrders: data.orders.slice(1),
        },
      });
    } catch {
      setError('Connection error while creating your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
        Secure Checkout
      </p>
      <h1 className="font-theme-display mt-2 text-3xl font-bold sm:text-4xl">Complete Your Order</h1>
      <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
        Right after checkout, your personalized curation questionnaire will open immediately.
      </p>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        {/* Left Checkout Form */}
        <form onSubmit={handleSubmit} className="theme-card space-y-6 p-6 sm:p-8 lg:col-span-7">
          {wasCanceled && (
            <div
              role="status"
              className="border p-4 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--accent)',
                borderRadius: 'var(--radius-btn)',
                color: 'var(--text-primary)',
              }}
            >
              Stripe checkout was canceled—you were not charged and your bag is still saved below.
            </div>
          )}

          {stripeRedirectUrl && (
            <div
              role="status"
              className="border p-4 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--accent)',
                borderRadius: 'var(--radius-btn)',
                color: 'var(--text-primary)',
              }}
            >
              <p className="font-semibold">Stripe Checkout session ready.</p>
              <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                If you were not redirected automatically, continue directly to Stripe below:
              </p>
              <a
                href={stripeRedirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="theme-btn-primary mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
              >
                <span>Continue to Stripe Checkout</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          )}

          {!stripeConfigured && (
            <div
              className="border p-4 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-strong)',
                borderRadius: 'var(--radius-btn)',
                color: 'var(--text-secondary)',
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>Test Mode Checkout Active:</strong>{' '}
              Live Stripe Checkout is not yet connected (`STRIPE_SECRET_KEY` is unset). Submitting
              validates catalog prices on the server and creates a real persisted order so you can
              complete the questionnaire and manage it in the Owner Dashboard without charging a card.
            </div>
          )}

          {/* Purchaser Info */}
          <fieldset className="space-y-4">
            <legend className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              1. Purchaser Details
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-semibold">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                />
              </div>
              <div>
                <label htmlFor="chk-email" className="block text-xs font-semibold">
                  Email Address * (for order # &amp; tracking)
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                />
              </div>
            </div>
          </fieldset>

          {/* Shipping Address */}
          <fieldset className="space-y-4 border-t pt-6" style={{ borderColor: 'var(--border-subtle)' }}>
            <legend className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              2. Shipping Address (Free Shipping)
            </legend>

            <label className="flex items-center gap-2.5 text-xs">
              <input
                type="checkbox"
                checked={sameRecipient}
                onChange={(e) => setSameRecipient(e.target.checked)}
                className="h-4 w-4"
              />
              <span>Shipping recipient is the same as purchaser name</span>
            </label>

            {!sameRecipient && (
              <div>
                <label htmlFor="chk-recipient" className="block text-xs font-semibold">
                  Shipping Recipient Name *
                </label>
                <input
                  id="chk-recipient"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                />
              </div>
            )}

            <div>
              <label htmlFor="chk-line1" className="block text-xs font-semibold">
                Street Address *
              </label>
              <input
                id="chk-line1"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>

            <div>
              <label htmlFor="chk-line2" className="block text-xs font-semibold">
                Apartment / Suite (optional)
              </label>
              <input
                id="chk-line2"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="chk-city" className="block text-xs font-semibold">
                  City *
                </label>
                <input
                  id="chk-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                />
              </div>
              <div>
                <label htmlFor="chk-state" className="block text-xs font-semibold">
                  State / Province *
                </label>
                <input
                  id="chk-state"
                  required
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                />
              </div>
              <div>
                <label htmlFor="chk-zip" className="block text-xs font-semibold">
                  Postal Code *
                </label>
                <input
                  id="chk-zip"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="chk-country" className="block text-xs font-semibold">
                Country
              </label>
              <input
                id="chk-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>
          </fieldset>

          {/* Consents */}
          <div className="space-y-3 border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
            <label className="flex items-start gap-2.5 text-xs leading-relaxed">
              <input
                type="checkbox"
                checked={acceptedPolicies}
                onChange={(e) => setAcceptedPolicies(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span>
                I understand that bundles are custom-curated within 21 calendar days using primarily
                thrifted and vintage items, photos are inspiration only, and all curated bundles are
                final sale (no refunds or exchanges). *
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0"
              />
              <span>
                Optional: Send me occasional SUBCULTURES drop announcements (completely separate from
                order and questionnaire emails).
              </span>
            </label>
          </div>

          {error && (
            <p
              role="alert"
              className="border border-red-500/70 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-400"
              style={{ borderRadius: 'var(--radius-btn)' }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="theme-btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-sm font-semibold disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? 'Creating Your Order...'
                : stripeConfigured
                  ? `Pay ${formatPrice(subtotalCents)} with Stripe`
                  : `Place Order (Test Mode) — ${formatPrice(subtotalCents)}`}
            </span>
          </button>
        </form>

        {/* Right Order Summary */}
        <aside className="theme-card p-6 lg:col-span-5">
          <h2 className="font-theme-display text-xl font-bold">Order Summary</h2>
          <ul className="mt-4 divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {items.map((item) => (
              <li
                key={item.cartItemId}
                className="flex gap-3.5 py-3.5"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded-sm">
                  <SafeImage
                    src={item.imageSrc}
                    alt={item.productName}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold">{item.productName}</span>
                    <span className="font-tabular font-semibold">
                      {formatPrice(item.priceCents * item.quantity)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {item.optionLabel} · Qty {item.quantity} · {AESTHETIC_META[item.primaryAesthetic].name}
                    {item.styleBlend.length > 0
                      ? ` + ${item.styleBlend.map((b) => AESTHETIC_META[b].name).join(' / ')}`
                      : ''}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div
            className="mt-4 space-y-2 border-t pt-4 text-sm"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
              <span className="font-tabular">{formatPrice(subtotalCents)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Shipping</span>
              <span className="font-medium">Free</span>
            </div>
            <div
              className="flex justify-between border-t pt-3 text-base font-bold"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span>Total</span>
              <span className="font-tabular" style={{ color: 'var(--accent)' }}>
                {formatPrice(subtotalCents)}
              </span>
            </div>
          </div>

          <div
            className="mt-5 flex items-start gap-2.5 border p-3.5 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
              borderRadius: 'var(--radius-btn)',
              color: 'var(--text-secondary)',
            }}
          >
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <span>
              Prices and bundle inclusions are verified server-side. Your order confirmation number
              lets you resume your questionnaire anytime.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function StripeSuccessPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const sessionId = searchParams.get('session_id') || '';
    if (!sessionId) {
      setError('Missing Stripe checkout session identifier.');
      return;
    }

    let active = true;
    fetch(`/api/checkout/verify-session?session_id=${encodeURIComponent(sessionId)}`)
      .then(async (resp) => {
        const data = (await resp.json()) as {
          ok?: boolean;
          error?: string;
          orders?: Array<{ orderNumber: string; token: string; productName: string; priceCents: number }>;
        };
        if (!active) return;
        if (!resp.ok || !data.ok || !data.orders?.length) {
          setError(data.error || 'Could not verify your payment yet.');
          return;
        }
        clearCart();
        const first = data.orders[0];
        navigate(`/order-confirmation/${first.token}`, {
          replace: true,
          state: { siblingOrders: data.orders.slice(1) },
        });
      })
      .catch(() => {
        if (active) setError('Network error while verifying your Stripe payment.');
      });

    return () => {
      active = false;
    };
  }, [clearCart, navigate, searchParams]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <h1 className="font-theme-display text-3xl font-bold">
        {error ? 'Payment Verification Issue' : 'Verifying Your Payment...'}
      </h1>
      <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
        {error ||
          'Confirming your Stripe checkout session on the server and preparing your curation questionnaire.'}
      </p>
      {error && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/retrieve-order" className="theme-btn-primary px-5 py-2.5 text-xs font-semibold">
            Find My Questionnaire
          </Link>
          <Link to="/checkout" className="border px-5 py-2.5 text-xs font-semibold" style={{ borderColor: 'var(--border-strong)', borderRadius: 'var(--radius-btn)' }}>
            Return to Checkout
          </Link>
        </div>
      )}
    </div>
  );
}
