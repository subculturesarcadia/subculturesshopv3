import type { AestheticId, Product, ProductOption, ShippingAddress } from '../src/domain/types';

export interface ValidatedCheckoutEntry {
  product: Product;
  option: ProductOption;
  primaryAesthetic: AestheticId;
  styleBlend: AestheticId[];
  quantity: number;
}

export interface PendingCheckoutPayload {
  sessionId: string;
  customerName: string;
  customerEmail: string;
  shipping: ShippingAddress;
  marketingOptIn: boolean;
  items: Array<{
    productId: string;
    optionId: string;
    primaryAesthetic: AestheticId;
    styleBlend: AestheticId[];
    quantity: number;
  }>;
  createdAt: string;
  finalizedOrderIds?: string[];
}

export interface StripeCheckoutSessionResponse {
  id: string;
  url: string | null;
  payment_status: string;
  status: string;
  amount_total?: number | null;
  customer_email?: string | null;
  metadata?: Record<string, string>;
}

const STRIPE_API_BASE = 'https://api.stripe.com/v1';

export function isValidStripeSessionId(sessionId: string): boolean {
  return /^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId.trim());
}

export function isSafeStripeCheckoutUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'checkout.stripe.com';
  } catch {
    return false;
  }
}

/**
 * Build application/x-www-form-urlencoded parameters for Stripe Checkout Session creation.
 * Every unit_amount is derived strictly from server-side catalog definitions.
 */
export function buildStripeCheckoutFormParams(params: {
  entries: ValidatedCheckoutEntry[];
  customerEmail: string;
  customerName: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}): URLSearchParams {
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('customer_email', params.customerEmail);
  form.set('success_url', params.successUrl);
  form.set('cancel_url', params.cancelUrl);

  params.entries.forEach((entry, idx) => {
    const blendSuffix =
      entry.styleBlend.length > 0 ? ` + ${entry.styleBlend.join('/')}` : '';
    const itemName = `${entry.product.name} — ${entry.option.label}`;
    const itemDescription = `Aesthetic: ${entry.primaryAesthetic.toUpperCase()}${blendSuffix} · Custom curated within 21 days · Free shipping`;

    form.set(`line_items[${idx}][price_data][currency]`, 'usd');
    form.set(
      `line_items[${idx}][price_data][unit_amount]`,
      String(entry.option.priceCents),
    );
    form.set(`line_items[${idx}][price_data][product_data][name]`, itemName);
    form.set(
      `line_items[${idx}][price_data][product_data][description]`,
      itemDescription,
    );
    form.set(`line_items[${idx}][quantity]`, String(entry.quantity));
  });

  form.set('metadata[customer_name]', params.customerName.slice(0, 120));
  if (params.metadata) {
    for (const [k, v] of Object.entries(params.metadata)) {
      form.set(`metadata[${k}]`, v.slice(0, 490));
    }
  }

  return form;
}

/**
 * Create a Stripe Checkout Session server-side using the bound STRIPE_SECRET_KEY.
 * Uses Web-standard fetch so it runs identically on Cloudflare Workers and Node.js.
 */
export async function createStripeCheckoutSession(
  stripeSecretKey: string,
  params: {
    entries: ValidatedCheckoutEntry[];
    customerEmail: string;
    customerName: string;
    successUrl: string;
    cancelUrl: string;
    idempotencyKey?: string;
    metadata?: Record<string, string>;
  },
): Promise<{ ok: true; session: StripeCheckoutSessionResponse } | { ok: false; error: string }> {
  const key = stripeSecretKey.trim();
  if (!key) {
    return { ok: false, error: 'Stripe secret key is not configured on the server.' };
  }

  const form = buildStripeCheckoutFormParams(params);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  };
  if (params.idempotencyKey) {
    headers['Idempotency-Key'] = params.idempotencyKey.slice(0, 200);
  }

  const response = await fetch(`${STRIPE_API_BASE}/checkout/sessions`, {
    method: 'POST',
    headers,
    body: form.toString(),
  });

  const data = (await response.json().catch(() => null)) as
    | (StripeCheckoutSessionResponse & { error?: { message?: string } })
    | null;

  if (!response.ok || !data?.id) {
    const safeMsg =
      data?.error?.message && !data.error.message.includes('sk_')
        ? data.error.message
        : 'Stripe could not create a checkout session. Check server Stripe configuration.';
    return { ok: false, error: safeMsg };
  }

  if (!isSafeStripeCheckoutUrl(data.url)) {
    return { ok: false, error: 'Stripe returned an invalid checkout redirect URL.' };
  }

  return { ok: true, session: data };
}

/**
 * Retrieve and verify a Stripe Checkout Session server-side using STRIPE_SECRET_KEY.
 */
export async function retrieveStripeCheckoutSession(
  stripeSecretKey: string,
  sessionId: string,
): Promise<{ ok: true; session: StripeCheckoutSessionResponse } | { ok: false; error: string }> {
  const key = stripeSecretKey.trim();
  if (!key) {
    return { ok: false, error: 'Stripe secret key is not configured on the server.' };
  }
  if (!isValidStripeSessionId(sessionId)) {
    return { ok: false, error: 'Invalid Stripe session identifier.' };
  }

  const response = await fetch(
    `${STRIPE_API_BASE}/checkout/sessions/${encodeURIComponent(sessionId.trim())}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${key}`,
      },
    },
  );

  const data = (await response.json().catch(() => null)) as
    | (StripeCheckoutSessionResponse & { error?: { message?: string } })
    | null;

  if (!response.ok || !data?.id) {
    return { ok: false, error: 'Could not verify Stripe checkout session.' };
  }

  return { ok: true, session: data };
}

function constantTimeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verify Stripe webhook signature (`Stripe-Signature` header) using Web Crypto HMAC-SHA256.
 * Compatible with both Cloudflare Workers and Node.js 22+.
 */
export async function verifyStripeWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string;
  webhookSecret: string;
  toleranceSeconds?: number;
  nowSeconds?: number;
}): Promise<boolean> {
  const {
    rawBody,
    signatureHeader,
    webhookSecret,
    toleranceSeconds = 300,
    nowSeconds = Math.floor(Date.now() / 1000),
  } = params;

  if (!signatureHeader || !webhookSecret.trim()) return false;

  const parts = signatureHeader.split(',').map((part) => part.trim());
  let timestamp: number | null = null;
  const v1Signatures: string[] = [];

  for (const part of parts) {
    const [k, v] = part.split('=');
    if (k === 't' && v) {
      const parsed = Number(v);
      if (Number.isFinite(parsed)) timestamp = parsed;
    } else if (k === 'v1' && v) {
      v1Signatures.push(v.toLowerCase());
    }
  }

  if (timestamp === null || v1Signatures.length === 0) return false;
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return false;

  const encoder = new TextEncoder();
  const keyData = encoder.encode(webhookSecret.trim());
  const signedPayload = encoder.encode(`${timestamp}.${rawBody}`);

  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuffer = await globalThis.crypto.subtle.sign('HMAC', cryptoKey, signedPayload);
  const expectedHex = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return v1Signatures.some((candidate) => constantTimeHexEqual(candidate, expectedHex));
}
