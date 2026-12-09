import { findProductOption, PRODUCTS } from '../src/domain/catalog';
import {
  addDaysIso,
  aggregateShopNeeds,
  ALLOWED_IMAGE_MIME_TYPES,
  calculateDeadlineStatus,
  calculateItemProgress,
  canAssignSourcedItem,
  deriveFulfillmentStage,
  FULFILLMENT_WINDOW_DAYS,
  generateInitialRequiredItems,
  getUploadLimitForOrder,
  IMAGE_RETENTION_DAYS,
  isValidSafeHttpUrl,
  MAX_UPLOAD_BYTES,
} from '../src/domain/rules';
import type {
  AestheticId,
  EmailLogRecord,
  OrderRecord,
  QuestionnairePart1Answers,
  QuestionnairePart2Answers,
  RequiredOrderItem,
  ShippingAddress,
} from '../src/domain/types';
import {
  createStripeCheckoutSession,
  retrieveStripeCheckoutSession,
  verifyStripeWebhookSignature,
  type ValidatedCheckoutEntry,
} from '../server/stripe';
import {
  appendAuditD1,
  constantTimeEqualStr,
  createAdminSessionTokenWeb,
  decodeBase64ToBytes,
  generateWebToken,
  getSetting,
  hashPasswordPbkdf2,
  loadAllOrdersHydrated,
  loadAllUnassignedItems,
  loadOrderByTokenHash,
  loadSingleOrderHydrated,
  nextOrderNumber,
  setSetting,
  sha256HexWeb,
  verifyAdminSessionTokenWeb,
  verifyPasswordPbkdf2,
  type D1DatabaseLike,
  type PendingCheckoutRow,
} from './d1-store';
import {
  deleteImageViaAppsScript,
  fetchImageViaAppsScript,
  isAppsScriptUploadConfigured,
  uploadImageViaAppsScript,
} from './google-drive';

/**
 * Cloudflare Worker environment bindings.
 * Secrets (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, ADMIN_PASSWORD, SESSION_SECRET, APPS_SCRIPT_*)
 * must be configured in Cloudflare Dashboard or via `wrangler secret put` — never hardcoded.
 */
export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: D1DatabaseLike;
  APP_URL?: string;
  SESSION_SECRET?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  ADMIN_PASSWORD?: string;
  APPS_SCRIPT_EMAIL_URL?: string;
  APPS_SCRIPT_UPLOAD_URL?: string;
  APPS_SCRIPT_SECRET?: string;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function resolveOrigin(request: Request, env: Env): string {
  const configured = env.APP_URL?.trim();
  if (configured && /^https?:\/\//.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return new URL(request.url).origin;
}

async function resolveAdminSigningSecret(env: Env, db: D1DatabaseLike): Promise<string | null> {
  const sessionSecret = env.SESSION_SECRET?.trim();
  if (sessionSecret && sessionSecret.length >= 16) return sessionSecret;
  const envPass = env.ADMIN_PASSWORD?.trim();
  if (envPass) return await sha256HexWeb(`subcultures-admin-session:${envPass}`);
  const storedHash = await getSetting(db, 'admin_password_hash');
  if (storedHash) return await sha256HexWeb(`subcultures-admin-session:${storedHash}`);
  return null;
}

async function requireAdmin(request: Request, env: Env, db: D1DatabaseLike): Promise<boolean> {
  const header = request.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) return false;
  const token = header.slice('Bearer '.length).trim();
  const secret = await resolveAdminSigningSecret(env, db);
  if (!secret) return false;
  return verifyAdminSessionTokenWeb(token, secret);
}

function sanitizeOrderForCustomer(order: OrderRecord) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    productSnapshot: order.productSnapshot,
    optionSnapshot: order.optionSnapshot,
    primaryAesthetic: order.primaryAesthetic,
    styleBlend: order.styleBlend,
    outfitCount: order.outfitCount,
    priceCents: order.priceCents,
    paymentMode: order.paymentMode,
    paidAt: order.paidAt,
    fulfillmentDueAt: order.fulfillmentDueAt,
    part1Status: order.part1Status,
    part1SubmittedAt: order.part1SubmittedAt,
    part1Answers: order.part1Answers,
    part2Status: order.part2Status,
    part2LastSavedAt: order.part2LastSavedAt,
    part2SubmittedAt: order.part2SubmittedAt,
    part2Answers: order.part2Answers,
    lateSubmission: order.lateSubmission,
    isPastDue: Date.now() > new Date(order.fulfillmentDueAt).getTime(),
    uploadLimits: getUploadLimitForOrder(order),
    inspirationFiles: order.inspirationFiles.map((f) => ({
      id: f.id,
      stage: f.stage,
      outfitIndex: f.outfitIndex,
      originalFilename: f.originalFilename,
      mimeType: f.mimeType,
      fileSize: f.fileSize,
      uploadStatus: f.uploadStatus,
      uploadedAt: f.uploadedAt,
    })),
    pinterestLinks: order.pinterestLinks,
  };
}

async function recordAndDispatchEmailD1(params: {
  db: D1DatabaseLike;
  env: Env;
  orderId: string;
  orderNumber: string;
  customerEmail: string;
  messageType: EmailLogRecord['messageType'];
  subject: string;
  bodyText: string;
  idempotencyKey: string;
}): Promise<EmailLogRecord> {
  const { db, env, orderId, orderNumber, customerEmail, messageType, subject, bodyText, idempotencyKey } =
    params;

  const existing = await db
    .prepare('SELECT * FROM email_logs WHERE idempotency_key = ? LIMIT 1')
    .bind(idempotencyKey)
    .first<{
      id: string;
      order_id: string;
      message_type: string;
      recipient: string;
      status: string;
      error_message: string | null;
      idempotency_key: string;
      created_at: string;
    }>();

  if (existing) {
    return {
      id: existing.id,
      orderId: existing.order_id,
      messageType: existing.message_type as EmailLogRecord['messageType'],
      recipient: existing.recipient,
      status: existing.status as EmailLogRecord['status'],
      errorMessage: existing.error_message || undefined,
      idempotencyKey: existing.idempotency_key,
      createdAt: existing.created_at,
    };
  }

  const appsScriptUrl = env.APPS_SCRIPT_EMAIL_URL?.trim();
  const appsScriptSecret = env.APPS_SCRIPT_SECRET?.trim();
  const now = new Date().toISOString();
  let status: EmailLogRecord['status'] = 'logged_local';
  let errorMessage: string | undefined =
    'APPS_SCRIPT_EMAIL_URL not configured; logged locally without sending live email.';

  if (appsScriptUrl && isValidSafeHttpUrl(appsScriptUrl)) {
    try {
      const resp = await fetch(appsScriptUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(appsScriptSecret ? { 'X-Subcultures-Secret': appsScriptSecret } : {}),
        },
        body: JSON.stringify({
          secret: appsScriptSecret || undefined,
          to: customerEmail,
          from: 'subculturesarcadia@gmail.com',
          subject,
          text: bodyText,
          textBody: bodyText,
          orderNumber,
          messageType,
          idempotencyKey,
        }),
      });
      if (!resp.ok) {
        status = 'failed';
        errorMessage = `Apps Script responded ${resp.status}`;
      } else {
        const result = (await resp.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
        if (result && result.ok === false) {
          status = 'failed';
          errorMessage = result.error || 'Apps Script returned ok=false';
        } else {
          status = 'sent';
          errorMessage = undefined;
        }
      }
    } catch (err) {
      status = 'failed';
      errorMessage = err instanceof Error ? err.message : 'Email request failed';
    }
  }

  const logId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO email_logs (id, order_id, message_type, recipient, status, error_message, idempotency_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(logId, orderId, messageType, customerEmail, status, errorMessage ?? null, idempotencyKey, now)
    .run();

  return {
    id: logId,
    orderId,
    messageType,
    recipient: customerEmail,
    status,
    errorMessage,
    idempotencyKey,
    createdAt: now,
  };
}

async function runRetentionSweepD1(
  db: D1DatabaseLike,
  env: Env,
  order: OrderRecord,
): Promise<boolean> {
  if (!order.fulfilledAt) return false;
  const now = Date.now();
  let expiredCount = 0;
  for (const file of order.inspirationFiles) {
    if (file.uploadStatus === 'uploaded' && file.retentionExpiresAt) {
      if (new Date(file.retentionExpiresAt).getTime() <= now) {
        const del = await deleteImageViaAppsScript(env, file.storageKey);
        if (del.deleted || !isAppsScriptUploadConfigured(env)) {
          await db
            .prepare("UPDATE inspiration_files SET upload_status = 'expired' WHERE id = ?")
            .bind(file.id)
            .run();
          file.uploadStatus = 'expired';
          expiredCount += 1;
        }
      }
    }
  }
  if (expiredCount > 0) {
    await appendAuditD1(
      db,
      order.id,
      'image_retention_cleanup',
      `Removed ${expiredCount} expired inspiration image(s) after the 30-day post-fulfillment window.`,
      'system',
    );
    return true;
  }
  return false;
}

interface CheckoutItemInput {
  productId: string;
  optionId: string;
  primaryAesthetic: AestheticId;
  styleBlend: AestheticId[];
  quantity: number;
}

async function finalizeOrdersInD1(params: {
  db: D1DatabaseLike;
  env: Env;
  origin: string;
  customerName: string;
  customerEmail: string;
  shipping: ShippingAddress;
  marketingOptIn: boolean;
  paymentMode: 'stripe' | 'test_mode';
  stripeSessionIdBase: string;
  items: CheckoutItemInput[];
}): Promise<
  Array<{ orderId: string; orderNumber: string; token: string; productName: string; priceCents: number }>
> {
  const {
    db,
    env,
    origin,
    customerName,
    customerEmail,
    shipping,
    marketingOptIn,
    paymentMode,
    stripeSessionIdBase,
    items,
  } = params;

  const nowIso = new Date().toISOString();
  const dueIso = addDaysIso(nowIso, FULFILLMENT_WINDOW_DAYS);
  const created: Array<{
    orderId: string;
    orderNumber: string;
    token: string;
    productName: string;
    priceCents: number;
  }> = [];

  for (const entry of items) {
    const match = findProductOption(entry.productId, entry.optionId);
    if (!match) continue;
    const qty = Math.min(5, Math.max(1, Number(entry.quantity) || 1));

    for (let i = 0; i < qty; i++) {
      const orderId = crypto.randomUUID();
      const orderNumber = await nextOrderNumber(db);
      const plainToken = generateWebToken();
      const tokenHash = await sha256HexWeb(plainToken);
      const sessionKey =
        created.length === 0 ? stripeSessionIdBase : `${stripeSessionIdBase}_${created.length + 1}`;

      await db
        .prepare(
          `INSERT INTO orders (
            id, order_number, customer_name, customer_email,
            shipping_name, shipping_line1, shipping_line2, shipping_city, shipping_state, shipping_postal_code, shipping_country,
            marketing_opt_in, product_snapshot_json, option_snapshot_json,
            primary_aesthetic, style_blend_json, outfit_count, price_cents,
            payment_status, payment_mode, stripe_session_id, questionnaire_token_hash,
            paid_at, fulfillment_due_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?, ?, ?)`,
        )
        .bind(
          orderId,
          orderNumber,
          customerName.trim().slice(0, 120),
          customerEmail.trim().toLowerCase().slice(0, 160),
          shipping.recipientName.trim().slice(0, 120),
          shipping.line1.trim().slice(0, 200),
          shipping.line2?.trim().slice(0, 200) || '',
          shipping.city.trim().slice(0, 100),
          shipping.state.trim().slice(0, 60),
          shipping.postalCode.trim().slice(0, 30),
          shipping.country?.trim().slice(0, 60) || 'US',
          marketingOptIn ? 1 : 0,
          JSON.stringify({
            productId: match.product.id,
            slug: match.product.slug,
            name: match.product.name,
            family: match.product.family,
          }),
          JSON.stringify({
            optionId: match.option.id,
            label: match.option.label,
            priceCents: match.option.priceCents,
            clothingCount: match.option.clothingCount,
            accessoryCount: match.option.accessoryCount,
            outfitCount: match.option.outfitCount,
          }),
          entry.primaryAesthetic,
          JSON.stringify(entry.styleBlend || []),
          match.option.outfitCount,
          match.option.priceCents,
          paymentMode,
          sessionKey,
          tokenHash,
          nowIso,
          dueIso,
        )
        .run();

      const requiredItems = generateInitialRequiredItems({
        orderId,
        product: match.product,
        option: match.option,
        primaryAesthetic: entry.primaryAesthetic,
        idFactory: () => crypto.randomUUID(),
      });

      for (const reqItem of requiredItems) {
        await db
          .prepare(
            `INSERT INTO required_order_items (
              id, order_id, outfit_index, aesthetic, category, item_type,
              size, preference, avoidance, description, acquisition_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'needed')`,
          )
          .bind(
            reqItem.id,
            orderId,
            reqItem.outfitIndex,
            reqItem.aesthetic,
            reqItem.category,
            reqItem.itemType,
            reqItem.size,
            reqItem.preference,
            reqItem.avoidance,
            reqItem.description,
          )
          .run();
      }

      await appendAuditD1(
        db,
        orderId,
        'order_created',
        `Order ${orderNumber} placed (${match.product.name} — ${match.option.label}) and ${requiredItems.length} required item record(s) auto-generated.`,
        'system',
      );

      await recordAndDispatchEmailD1({
        db,
        env,
        orderId,
        orderNumber,
        customerEmail: customerEmail.trim().toLowerCase(),
        messageType: 'confirmation',
        subject: `SUBCULTURES Order Confirmed — ${orderNumber}`,
        bodyText: `Thank you for your order (${orderNumber}). Use your order number and email at ${origin}/retrieve-order to return to your curation questionnaire anytime.`,
        idempotencyKey: `confirm:${orderId}`,
      });

      created.push({
        orderId,
        orderNumber,
        token: plainToken,
        productName: match.product.name,
        priceCents: match.option.priceCents,
      });
    }
  }

  return created;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Health check (reports boolean readiness only — never exposes secret values)
    if (pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({
        ok: true,
        runtime: 'cloudflare-worker',
        stripeConfigured: Boolean(env.STRIPE_SECRET_KEY?.trim()),
        webhookConfigured: Boolean(env.STRIPE_WEBHOOK_SECRET?.trim()),
        emailConfigured: Boolean(env.APPS_SCRIPT_EMAIL_URL?.trim()),
        uploadConfigured: isAppsScriptUploadConfigured(env),
        d1Bound: Boolean(env.DB),
      });
    }

    // 2. Catalog endpoint
    if (pathname === '/api/catalog' && request.method === 'GET') {
      return jsonResponse({ products: PRODUCTS });
    }

    // All remaining /api/* endpoints require D1 to be bound
    if (pathname.startsWith('/api/')) {
      const db = env.DB;
      if (!db) {
        return jsonResponse(
          {
            error:
              'Cloudflare D1 database (DB) is not bound. Configure the DB binding in Cloudflare Dashboard or wrangler.toml.',
          },
          503,
        );
      }

      // 3. Contact form
      if (pathname === '/api/contact' && request.method === 'POST') {
        const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
        const name = body?.name;
        const email = body?.email;
        const orderNumber = body?.orderNumber;
        const topic = body?.topic;
        const message = body?.message;

        if (
          typeof name !== 'string' ||
          !name.trim() ||
          typeof email !== 'string' ||
          !email.includes('@') ||
          typeof message !== 'string' ||
          message.trim().length < 5
        ) {
          return jsonResponse(
            { error: 'Please provide your name, a valid email, and your message.' },
            400,
          );
        }

        await db
          .prepare(
            `INSERT INTO contact_inquiries (id, name, email, order_number, topic, message, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            crypto.randomUUID(),
            name.trim().slice(0, 120),
            email.trim().toLowerCase().slice(0, 160),
            typeof orderNumber === 'string' && orderNumber.trim()
              ? orderNumber.trim().slice(0, 40)
              : null,
            typeof topic === 'string' && topic.trim() ? topic.trim().slice(0, 80) : 'General Inquiry',
            message.trim().slice(0, 2500),
            new Date().toISOString(),
          )
          .run();

        return jsonResponse(
          {
            ok: true,
            message:
              'Your message was received. We reply from subculturesarcadia@gmail.com within 1–2 business days.',
          },
          201,
        );
      }

      // 4. Checkout (Stripe Checkout Session or transparent Test Mode)
      if (pathname === '/api/checkout' && request.method === 'POST') {
        const body = (await request.json().catch(() => null)) as {
          customerName?: unknown;
          customerEmail?: unknown;
          shipping?: Partial<ShippingAddress>;
          items?: Array<Record<string, unknown>>;
          marketingOptIn?: unknown;
          idempotencyKey?: unknown;
        } | null;

        if (!body || typeof body.customerName !== 'string' || !body.customerName.trim()) {
          return jsonResponse({ error: 'Purchaser name is required.' }, 400);
        }
        if (
          typeof body.customerEmail !== 'string' ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.customerEmail.trim())
        ) {
          return jsonResponse({ error: 'A valid email address is required.' }, 400);
        }
        const ship = body.shipping;
        if (
          !ship ||
          !ship.recipientName?.trim() ||
          !ship.line1?.trim() ||
          !ship.city?.trim() ||
          !ship.state?.trim() ||
          !ship.postalCode?.trim()
        ) {
          return jsonResponse({ error: 'Complete shipping address is required.' }, 400);
        }
        if (!Array.isArray(body.items) || body.items.length === 0) {
          return jsonResponse({ error: 'Your bag is empty.' }, 400);
        }

        const idempotencyKey =
          typeof body.idempotencyKey === 'string' && body.idempotencyKey.trim()
            ? body.idempotencyKey.trim()
            : '';

        if (idempotencyKey) {
          const existing = await db
            .prepare('SELECT id, order_number, payment_mode FROM orders WHERE stripe_session_id = ? LIMIT 1')
            .bind(`idem_${idempotencyKey}`)
            .first<{ id: string; order_number: string; payment_mode: string | null }>();
          if (existing) {
            const freshToken = generateWebToken();
            await db
              .prepare('UPDATE orders SET questionnaire_token_hash = ? WHERE id = ?')
              .bind(await sha256HexWeb(freshToken), existing.id)
              .run();
            return jsonResponse({
              ok: true,
              paymentMode: existing.payment_mode === 'test_mode' ? 'test_mode' : 'stripe',
              orders: [{ orderNumber: existing.order_number, token: freshToken }],
            });
          }
        }

        const allowedAesthetics: AestheticId[] = ['y2k', 'alternative', 'fairy'];
        const validatedEntries: CheckoutItemInput[] = [];
        const stripeEntries: ValidatedCheckoutEntry[] = [];

        for (const rawItem of body.items) {
          const match = findProductOption(
            String(rawItem?.productId ?? ''),
            String(rawItem?.optionId ?? ''),
          );
          if (!match) {
            return jsonResponse(
              { error: 'One or more selected products or tiers are unavailable.' },
              400,
            );
          }
          const quantity = Math.min(5, Math.max(1, Number(rawItem?.quantity) || 1));
          const rawAesthetic = rawItem?.primaryAesthetic as AestheticId;
          const primaryAesthetic: AestheticId = allowedAesthetics.includes(rawAesthetic)
            ? rawAesthetic
            : match.product.aesthetic === 'blend'
              ? 'y2k'
              : match.product.aesthetic;
          const styleBlend: AestheticId[] = Array.isArray(rawItem?.styleBlend)
            ? rawItem.styleBlend.filter((a): a is AestheticId =>
                allowedAesthetics.includes(a as AestheticId),
              )
            : [];

          validatedEntries.push({
            productId: match.product.id,
            optionId: match.option.id,
            primaryAesthetic,
            styleBlend,
            quantity,
          });
          stripeEntries.push({
            product: match.product,
            option: match.option,
            primaryAesthetic,
            styleBlend,
            quantity,
          });
        }

        const normalizedShipping: ShippingAddress = {
          recipientName: ship.recipientName.trim().slice(0, 120),
          line1: ship.line1.trim().slice(0, 200),
          line2: ship.line2?.trim().slice(0, 200) || '',
          city: ship.city.trim().slice(0, 100),
          state: ship.state.trim().slice(0, 60),
          postalCode: ship.postalCode.trim().slice(0, 30),
          country: ship.country?.trim().slice(0, 60) || 'US',
        };

        const origin = resolveOrigin(request, env);
        const stripeSecretKey = env.STRIPE_SECRET_KEY?.trim();

        if (stripeSecretKey) {
          const compactItems = stripeEntries.map((e) => ({
            p: e.product.id,
            o: e.option.id,
            a: e.primaryAesthetic,
            b: e.styleBlend,
            q: e.quantity,
          }));

          const result = await createStripeCheckoutSession(stripeSecretKey, {
            entries: stripeEntries,
            customerEmail: body.customerEmail.trim().toLowerCase(),
            customerName: body.customerName.trim(),
            successUrl: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
            cancelUrl: `${origin}/checkout?canceled=1`,
            idempotencyKey: idempotencyKey || undefined,
            metadata: {
              items_json: JSON.stringify(compactItems),
              shipping_json: JSON.stringify(normalizedShipping),
              marketing_opt_in: body.marketingOptIn ? '1' : '0',
            },
          });

          if (!result.ok) {
            return jsonResponse({ error: result.error }, 502);
          }

          await db
            .prepare(
              `INSERT INTO pending_checkouts (
                session_id, customer_name, customer_email, shipping_json,
                marketing_opt_in, items_json, finalized_order_ids_json, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`,
            )
            .bind(
              result.session.id,
              body.customerName.trim().slice(0, 120),
              body.customerEmail.trim().toLowerCase().slice(0, 160),
              JSON.stringify(normalizedShipping),
              body.marketingOptIn ? 1 : 0,
              JSON.stringify(validatedEntries),
              new Date().toISOString(),
            )
            .run();

          return jsonResponse(
            {
              ok: true,
              paymentMode: 'stripe',
              sessionId: result.session.id,
              checkoutUrl: result.session.url,
            },
            201,
          );
        }

        // Transparent Test Mode when STRIPE_SECRET_KEY is not configured
        const sessionBase = idempotencyKey ? `idem_${idempotencyKey}` : `cs_${generateWebToken(12)}`;
        const created = await finalizeOrdersInD1({
          db,
          env,
          origin,
          customerName: body.customerName.trim(),
          customerEmail: body.customerEmail.trim().toLowerCase(),
          shipping: normalizedShipping,
          marketingOptIn: Boolean(body.marketingOptIn),
          paymentMode: 'test_mode',
          stripeSessionIdBase: sessionBase,
          items: validatedEntries,
        });

        return jsonResponse(
          {
            ok: true,
            paymentMode: 'test_mode',
            orders: created.map(({ orderNumber, token, productName, priceCents }) => ({
              orderNumber,
              token,
              productName,
              priceCents,
            })),
          },
          201,
        );
      }

      // 5. Stripe Checkout Session verification
      if (pathname === '/api/checkout/verify-session' && request.method === 'GET') {
        const stripeSecretKey = env.STRIPE_SECRET_KEY?.trim();
        if (!stripeSecretKey) {
          return jsonResponse({ error: 'STRIPE_SECRET_KEY is not configured on Worker.' }, 503);
        }
        const sessionId = url.searchParams.get('session_id') || '';
        const verified = await retrieveStripeCheckoutSession(stripeSecretKey, sessionId);
        if (!verified.ok) {
          return jsonResponse({ error: verified.error }, 400);
        }
        if (verified.session.payment_status !== 'paid') {
          return jsonResponse(
            { error: 'Payment has not completed yet. Please finish checkout or refresh shortly.' },
            402,
          );
        }

        const pending = await db
          .prepare('SELECT * FROM pending_checkouts WHERE session_id = ? LIMIT 1')
          .bind(verified.session.id)
          .first<PendingCheckoutRow>();

        if (pending?.finalized_order_ids_json) {
          const orderIds = JSON.parse(pending.finalized_order_ids_json) as string[];
          if (orderIds.length > 0) {
            const summaries: Array<{
              orderNumber: string;
              token: string;
              productName: string;
              priceCents: number;
            }> = [];
            for (const oid of orderIds) {
              const ord = await db
                .prepare(
                  'SELECT id, order_number, product_snapshot_json, price_cents FROM orders WHERE id = ? LIMIT 1',
                )
                .bind(oid)
                .first<{
                  id: string;
                  order_number: string;
                  product_snapshot_json: string;
                  price_cents: number;
                }>();
              if (ord) {
                const freshToken = generateWebToken();
                await db
                  .prepare('UPDATE orders SET questionnaire_token_hash = ? WHERE id = ?')
                  .bind(await sha256HexWeb(freshToken), ord.id)
                  .run();
                const snap = JSON.parse(ord.product_snapshot_json) as { name?: string };
                summaries.push({
                  orderNumber: ord.order_number,
                  token: freshToken,
                  productName: snap.name || 'Curated Bundle',
                  priceCents: ord.price_cents,
                });
              }
            }
            if (summaries.length > 0) {
              return jsonResponse({ ok: true, orders: summaries });
            }
          }
        }

        // Fallback check if order was already created without pending_checkouts record
        const existingRows = await db
          .prepare(
            'SELECT id, order_number, product_snapshot_json, price_cents FROM orders WHERE stripe_session_id = ? OR stripe_session_id LIKE ?',
          )
          .bind(verified.session.id, `${verified.session.id}_%`)
          .all<{
            id: string;
            order_number: string;
            product_snapshot_json: string;
            price_cents: number;
          }>();

        if (existingRows.results.length > 0) {
          const summaries = [];
          for (const ord of existingRows.results) {
            const freshToken = generateWebToken();
            await db
              .prepare('UPDATE orders SET questionnaire_token_hash = ? WHERE id = ?')
              .bind(await sha256HexWeb(freshToken), ord.id)
              .run();
            const snap = JSON.parse(ord.product_snapshot_json) as { name?: string };
            summaries.push({
              orderNumber: ord.order_number,
              token: freshToken,
              productName: snap.name || 'Curated Bundle',
              priceCents: ord.price_cents,
            });
          }
          return jsonResponse({ ok: true, orders: summaries });
        }

        const origin = resolveOrigin(request, env);
        let items: CheckoutItemInput[] = [];
        let shipping: ShippingAddress;
        let customerName: string;
        let customerEmail: string;
        let marketingOptIn = false;

        if (pending) {
          items = JSON.parse(pending.items_json) as CheckoutItemInput[];
          shipping = JSON.parse(pending.shipping_json) as ShippingAddress;
          customerName = pending.customer_name;
          customerEmail = pending.customer_email;
          marketingOptIn = Boolean(pending.marketing_opt_in);
        } else {
          const metaItems = JSON.parse(verified.session.metadata?.items_json || '[]') as Array<{
            p: string;
            o: string;
            a: AestheticId;
            b?: AestheticId[];
            q?: number;
          }>;
          items = metaItems.map((m) => ({
            productId: m.p,
            optionId: m.o,
            primaryAesthetic: m.a,
            styleBlend: m.b || [],
            quantity: m.q || 1,
          }));
          const rawShip = JSON.parse(
            verified.session.metadata?.shipping_json || '{}',
          ) as Partial<ShippingAddress>;
          customerName = verified.session.metadata?.customer_name || 'Customer';
          customerEmail = verified.session.customer_email || '';
          shipping = {
            recipientName: rawShip.recipientName || customerName,
            line1: rawShip.line1 || '',
            line2: rawShip.line2 || '',
            city: rawShip.city || '',
            state: rawShip.state || '',
            postalCode: rawShip.postalCode || '',
            country: rawShip.country || 'US',
          };
          marketingOptIn = verified.session.metadata?.marketing_opt_in === '1';
        }

        const created = await finalizeOrdersInD1({
          db,
          env,
          origin,
          customerName,
          customerEmail,
          shipping,
          marketingOptIn,
          paymentMode: 'stripe',
          stripeSessionIdBase: verified.session.id,
          items,
        });

        if (pending) {
          await db
            .prepare('UPDATE pending_checkouts SET finalized_order_ids_json = ? WHERE session_id = ?')
            .bind(
              JSON.stringify(created.map((c) => c.orderId)),
              verified.session.id,
            )
            .run();
        }

        return jsonResponse({
          ok: true,
          orders: created.map(({ orderNumber, token, productName, priceCents }) => ({
            orderNumber,
            token,
            productName,
            priceCents,
          })),
        });
      }

      // 6. Stripe Webhook endpoint
      if (pathname === '/api/stripe/webhook' && request.method === 'POST') {
        const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim();
        if (!webhookSecret) {
          return jsonResponse({ error: 'STRIPE_WEBHOOK_SECRET is not configured.' }, 503);
        }
        const signatureHeader = request.headers.get('stripe-signature') || '';
        const rawBody = await request.text();
        const valid = await verifyStripeWebhookSignature({
          rawBody,
          signatureHeader,
          webhookSecret,
        });
        if (!valid) {
          return jsonResponse({ error: 'Invalid Stripe webhook signature.' }, 400);
        }

        const event = JSON.parse(rawBody) as {
          type?: string;
          data?: { object?: { id?: string; payment_status?: string } };
        };

        if (
          event.type === 'checkout.session.completed' &&
          event.data?.object?.id &&
          event.data.object.payment_status === 'paid'
        ) {
          const sessionId = event.data.object.id;
          const pending = await db
            .prepare('SELECT * FROM pending_checkouts WHERE session_id = ? LIMIT 1')
            .bind(sessionId)
            .first<PendingCheckoutRow>();

          if (pending && !pending.finalized_order_ids_json) {
            const origin = resolveOrigin(request, env);
            const created = await finalizeOrdersInD1({
              db,
              env,
              origin,
              customerName: pending.customer_name,
              customerEmail: pending.customer_email,
              shipping: JSON.parse(pending.shipping_json) as ShippingAddress,
              marketingOptIn: Boolean(pending.marketing_opt_in),
              paymentMode: 'stripe',
              stripeSessionIdBase: sessionId,
              items: JSON.parse(pending.items_json) as CheckoutItemInput[],
            });
            await db
              .prepare('UPDATE pending_checkouts SET finalized_order_ids_json = ? WHERE session_id = ?')
              .bind(JSON.stringify(created.map((c) => c.orderId)), sessionId)
              .run();
          }
        }

        return jsonResponse({ received: true, type: event.type || 'unknown' });
      }

      // 7. Customer Order Recovery
      if (pathname === '/api/orders/recover' && request.method === 'POST') {
        const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
        const orderNumber = body?.orderNumber;
        const email = body?.email;
        if (
          typeof orderNumber !== 'string' ||
          !orderNumber.trim() ||
          typeof email !== 'string' ||
          !email.trim()
        ) {
          return jsonResponse(
            { error: 'Both your order number and purchaser email are required to verify access.' },
            400,
          );
        }

        const row = await db
          .prepare(
            'SELECT id, order_number, part1_status, part2_status FROM orders WHERE UPPER(order_number) = ? AND LOWER(customer_email) = ? LIMIT 1',
          )
          .bind(orderNumber.trim().toUpperCase(), email.trim().toLowerCase())
          .first<{
            id: string;
            order_number: string;
            part1_status: string;
            part2_status: string;
          }>();

        if (!row) {
          return jsonResponse(
            {
              error:
                'We could not match that order number and email. Check your confirmation email and try again.',
            },
            404,
          );
        }

        const freshToken = generateWebToken();
        await db
          .prepare('UPDATE orders SET questionnaire_token_hash = ? WHERE id = ?')
          .bind(await sha256HexWeb(freshToken), row.id)
          .run();

        const destinationStage =
          row.part1_status !== 'submitted'
            ? 'part1'
            : row.part2_status === 'submitted' || row.part2_status === 'skipped'
              ? 'completed'
              : 'part2';

        return jsonResponse({
          ok: true,
          orderNumber: row.order_number,
          token: freshToken,
          stage: destinationStage,
        });
      }

      // 8. Questionnaire Routes
      const qUploadDeleteMatch = pathname.match(/^\/api\/questionnaire\/([^/]+)\/uploads\/([^/]+)$/);
      if (qUploadDeleteMatch && request.method === 'DELETE') {
        const token = decodeURIComponent(qUploadDeleteMatch[1]);
        const fileId = decodeURIComponent(qUploadDeleteMatch[2]);
        const order = await loadOrderByTokenHash(db, await sha256HexWeb(token));
        if (!order) {
          return jsonResponse({ error: 'Invalid or expired questionnaire link.' }, 404);
        }
        const file = order.inspirationFiles.find((f) => f.id === fileId);
        if (!file) {
          return jsonResponse({ error: 'Image not found.' }, 404);
        }
        if (file.storageKey) {
          await deleteImageViaAppsScript(env, file.storageKey);
        }
        await db.prepare('DELETE FROM inspiration_files WHERE id = ?').bind(fileId).run();
        return jsonResponse({ ok: true });
      }

      const qUploadMatch = pathname.match(/^\/api\/questionnaire\/([^/]+)\/uploads$/);
      if (qUploadMatch && request.method === 'POST') {
        const token = decodeURIComponent(qUploadMatch[1]);
        const order = await loadOrderByTokenHash(db, await sha256HexWeb(token));
        if (!order) {
          return jsonResponse({ error: 'Invalid or expired questionnaire link.' }, 404);
        }
        if (!isAppsScriptUploadConfigured(env)) {
          return jsonResponse(
            {
              error:
                'Private Google Drive upload storage (APPS_SCRIPT_UPLOAD_URL) is not configured yet. You can still submit your questionnaire and Pinterest links.',
            },
            503,
          );
        }

        const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
        const filename = body?.filename;
        const mimeType = body?.mimeType;
        const dataBase64 = body?.dataBase64;
        const stage = body?.stage;
        const outfitIndex = body?.outfitIndex;

        if (typeof filename !== 'string' || typeof mimeType !== 'string' || typeof dataBase64 !== 'string') {
          return jsonResponse({ error: 'Invalid upload payload.' }, 400);
        }
        if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
          return jsonResponse(
            { error: 'Unsupported image type. Upload JPEG, PNG, WebP, or GIF.' },
            400,
          );
        }

        const bytes = decodeBase64ToBytes(dataBase64);
        if (bytes.length === 0 || bytes.length > MAX_UPLOAD_BYTES) {
          return jsonResponse({ error: 'Image must be smaller than 5 MB.' }, 400);
        }

        const limits = getUploadLimitForOrder(order);
        const normalizedOutfitIndex =
          order.productSnapshot.family === 'outfit_bundle'
            ? Math.min(Math.max(1, Number(outfitIndex) || 1), Math.max(1, order.outfitCount))
            : null;

        const currentForSlot = order.inspirationFiles.filter(
          (f) => f.uploadStatus === 'uploaded' && f.outfitIndex === normalizedOutfitIndex,
        );
        if (currentForSlot.length >= limits.perOutfit) {
          return jsonResponse(
            {
              error:
                normalizedOutfitIndex !== null
                  ? `Outfit ${normalizedOutfitIndex} already has the maximum of ${limits.perOutfit} inspiration images.`
                  : `This order already has the maximum of ${limits.perOutfit} inspiration images.`,
            },
            400,
          );
        }

        const now = new Date().toISOString();
        const fileId = crypto.randomUUID();
        const safeName = filename.split(/[/\\]/).pop()?.slice(0, 140) || 'inspiration.jpg';
        const normStage = stage === 'part2' ? 'part2' : 'part1';
        const retentionExpiresAt = order.fulfilledAt
          ? addDaysIso(order.fulfilledAt, IMAGE_RETENTION_DAYS)
          : null;
        const cleanedBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;

        const uploadResult = await uploadImageViaAppsScript(env, {
          orderNumber: order.orderNumber,
          outfitIndex: normalizedOutfitIndex,
          stage: normStage,
          filename: safeName,
          mimeType,
          dataBase64: cleanedBase64,
        });
        if (!uploadResult.ok) {
          return jsonResponse({ error: uploadResult.error }, uploadResult.status);
        }

        await db
          .prepare(
            `INSERT INTO inspiration_files (
              id, order_id, stage, outfit_index, storage_key, original_filename,
              mime_type, file_size, upload_status, uploaded_at, retention_expires_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'uploaded', ?, ?)`,
          )
          .bind(
            fileId,
            order.id,
            normStage,
            normalizedOutfitIndex,
            uploadResult.driveFileId,
            safeName,
            mimeType,
            bytes.length,
            now,
            retentionExpiresAt,
          )
          .run();

        await appendAuditD1(
          db,
          order.id,
          'inspiration_uploaded',
          `Customer uploaded inspiration photo "${safeName}"${
            normalizedOutfitIndex ? ` for Outfit ${normalizedOutfitIndex}` : ''
          }.`,
          'customer',
        );

        return jsonResponse(
          {
            ok: true,
            file: {
              id: fileId,
              stage: normStage,
              outfitIndex: normalizedOutfitIndex,
              originalFilename: safeName,
              mimeType,
              fileSize: bytes.length,
              uploadStatus: 'uploaded',
              uploadedAt: now,
            },
          },
          201,
        );
      }

      const qPart1Match = pathname.match(/^\/api\/questionnaire\/([^/]+)\/part1$/);
      if (qPart1Match && request.method === 'POST') {
        const token = decodeURIComponent(qPart1Match[1]);
        const order = await loadOrderByTokenHash(db, await sha256HexWeb(token));
        if (!order) {
          return jsonResponse({ error: 'Invalid or expired questionnaire link.' }, 404);
        }

        const body = (await request.json().catch(() => null)) as {
          answers?: QuestionnairePart1Answers;
        } | null;
        const answers = body?.answers;
        if (!answers || typeof answers !== 'object') {
          return jsonResponse({ error: 'Questionnaire responses are required.' }, 400);
        }

        if (order.productSnapshot.family !== 'accessory_bundle') {
          if (!answers.topSize?.trim() || !answers.bottomSize?.trim()) {
            return jsonResponse(
              { error: 'Please provide both your top size and bottom size.' },
              400,
            );
          }
        }

        const now = new Date().toISOString();
        const isLate = Date.now() > new Date(order.fulfillmentDueAt).getTime();

        const incomingPinterest: Array<{ url: string; outfitIndex: number | null; label: string }> = [];
        if (answers.pinterestUrl?.trim()) {
          if (!isValidSafeHttpUrl(answers.pinterestUrl)) {
            return jsonResponse(
              { error: 'Pinterest link must be a valid http:// or https:// URL.' },
              400,
            );
          }
          incomingPinterest.push({
            url: answers.pinterestUrl.trim(),
            outfitIndex: null,
            label: 'Overall Inspiration Board',
          });
        }
        if (Array.isArray(answers.outfitSpecificNotes)) {
          for (const note of answers.outfitSpecificNotes) {
            if (note.pinterestUrl?.trim()) {
              if (!isValidSafeHttpUrl(note.pinterestUrl)) {
                return jsonResponse(
                  { error: `Outfit ${note.outfitIndex} Pinterest link must be a valid URL.` },
                  400,
                );
              }
              incomingPinterest.push({
                url: note.pinterestUrl.trim(),
                outfitIndex: note.outfitIndex,
                label: `Outfit ${note.outfitIndex} Board`,
              });
            }
          }
        }

        for (const p of incomingPinterest) {
          const exists = order.pinterestLinks.some(
            (x) => x.url === p.url && x.outfitIndex === p.outfitIndex,
          );
          if (!exists) {
            await db
              .prepare(
                `INSERT INTO pinterest_links (id, order_id, outfit_index, url, label, created_at)
                 VALUES (?, ?, ?, ?, ?, ?)`,
              )
              .bind(crypto.randomUUID(), order.id, p.outfitIndex, p.url, p.label, now)
              .run();
          }
        }

        // Upsert Part 1 response
        await db
          .prepare("DELETE FROM questionnaire_responses WHERE order_id = ? AND stage = 'part1'")
          .bind(order.id)
          .run();
        await db
          .prepare(
            `INSERT INTO questionnaire_responses (id, order_id, stage, answers_json, submitted_late, created_at, updated_at)
             VALUES (?, ?, 'part1', ?, ?, ?, ?)`,
          )
          .bind(
            crypto.randomUUID(),
            order.id,
            JSON.stringify(answers),
            isLate ? 1 : 0,
            now,
            now,
          )
          .run();

        // Sync required items metadata
        const topSize =
          answers.topSize === 'Other' && answers.topSizeOther
            ? answers.topSizeOther.trim()
            : answers.topSize;
        const bottomSize = answers.bottomSize?.trim() || topSize;
        const noGos = answers.noGos?.trim() || '';
        const favColors = [
          ...(answers.favoriteColors || []),
          answers.favoriteColorsOther || '',
        ]
          .filter(Boolean)
          .join(', ');
        const fits = (answers.fitPreferences || []).join(', ');
        const prefSummary = [
          fits ? `Fits: ${fits}` : '',
          favColors ? `Likes: ${favColors}` : '',
        ]
          .filter(Boolean)
          .join(' · ');

        for (const item of order.requiredItems) {
          let newSize = item.size;
          if (item.category === 'clothing') {
            const lowerType = item.itemType.toLowerCase();
            if (lowerType.includes('bottom') || lowerType.includes('skirt') || lowerType.includes('jean')) {
              if (item.size === 'Not specified' && bottomSize) newSize = bottomSize;
            } else {
              if (item.size === 'Not specified' && topSize) newSize = topSize;
            }
          }
          const newPref = !item.preference && prefSummary ? prefSummary : item.preference;
          const newAvoid = !item.avoidance && noGos ? noGos : item.avoidance;
          if (newSize !== item.size || newPref !== item.preference || newAvoid !== item.avoidance) {
            await db
              .prepare(
                'UPDATE required_order_items SET size = ?, preference = ?, avoidance = ? WHERE id = ?',
              )
              .bind(newSize, newPref, newAvoid, item.id)
              .run();
          }
        }

        order.part1Status = 'submitted';
        const nextStage = deriveFulfillmentStage(order);

        await db
          .prepare(
            `UPDATE orders
             SET part1_status = 'submitted',
                 part1_submitted_at = ?,
                 late_submission = CASE WHEN ? = 1 THEN 1 ELSE late_submission END,
                 fulfillment_stage = ?
             WHERE id = ?`,
          )
          .bind(now, isLate ? 1 : 0, nextStage, order.id)
          .run();

        await appendAuditD1(
          db,
          order.id,
          isLate ? 'part1_submitted_late' : 'part1_submitted',
          isLate
            ? 'Customer submitted Part 1 questionnaire after fulfillment due date.'
            : 'Customer submitted Part 1 essential curation questionnaire.',
          'customer',
        );

        const refreshed = await loadSingleOrderHydrated(db, order.id);
        return jsonResponse({ ok: true, order: sanitizeOrderForCustomer(refreshed!) });
      }

      const qPart2Match = pathname.match(/^\/api\/questionnaire\/([^/]+)\/part2$/);
      if (qPart2Match && request.method === 'POST') {
        const token = decodeURIComponent(qPart2Match[1]);
        const order = await loadOrderByTokenHash(db, await sha256HexWeb(token));
        if (!order) {
          return jsonResponse({ error: 'Invalid or expired questionnaire link.' }, 404);
        }

        const body = (await request.json().catch(() => null)) as {
          mode?: 'save' | 'submit' | 'skip';
          answers?: QuestionnairePart2Answers;
        } | null;
        const mode = body?.mode;
        const answers = body?.answers;
        const now = new Date().toISOString();
        const isLate = Date.now() > new Date(order.fulfillmentDueAt).getTime();

        if (mode === 'skip') {
          await db
            .prepare("UPDATE orders SET part2_status = 'skipped', part2_last_saved_at = ? WHERE id = ?")
            .bind(now, order.id)
            .run();
          await appendAuditD1(
            db,
            order.id,
            'part2_skipped',
            'Customer skipped optional Part 2 customization.',
            'customer',
          );
          const refreshed = await loadSingleOrderHydrated(db, order.id);
          return jsonResponse({ ok: true, order: sanitizeOrderForCustomer(refreshed!) });
        }

        if (!answers || typeof answers !== 'object') {
          return jsonResponse({ error: 'Customization answers are required.' }, 400);
        }

        if (answers.pinterestUrl?.trim()) {
          if (!isValidSafeHttpUrl(answers.pinterestUrl)) {
            return jsonResponse(
              { error: 'Pinterest link must be a valid http:// or https:// URL.' },
              400,
            );
          }
          const pUrl = answers.pinterestUrl.trim();
          if (!order.pinterestLinks.some((l) => l.url === pUrl)) {
            await db
              .prepare(
                `INSERT INTO pinterest_links (id, order_id, outfit_index, url, label, created_at)
                 VALUES (?, ?, NULL, ?, 'Part 2 Inspiration Board', ?)`,
              )
              .bind(crypto.randomUUID(), order.id, pUrl, now)
              .run();
          }
        }

        await db
          .prepare("DELETE FROM questionnaire_responses WHERE order_id = ? AND stage = 'part2'")
          .bind(order.id)
          .run();
        await db
          .prepare(
            `INSERT INTO questionnaire_responses (id, order_id, stage, answers_json, submitted_late, created_at, updated_at)
             VALUES (?, ?, 'part2', ?, ?, ?, ?)`,
          )
          .bind(
            crypto.randomUUID(),
            order.id,
            JSON.stringify(answers),
            isLate ? 1 : 0,
            now,
            now,
          )
          .run();

        if (mode === 'submit') {
          await db
            .prepare(
              `UPDATE orders
               SET part2_status = 'submitted',
                   part2_last_saved_at = ?,
                   part2_submitted_at = ?,
                   late_submission = CASE WHEN ? = 1 THEN 1 ELSE late_submission END
               WHERE id = ?`,
            )
            .bind(now, now, isLate ? 1 : 0, order.id)
            .run();
          await appendAuditD1(
            db,
            order.id,
            isLate ? 'part2_submitted_late' : 'part2_submitted',
            isLate
              ? 'Customer submitted optional Part 2 customization after due date.'
              : 'Customer submitted optional Part 2 enhanced customization.',
            'customer',
          );
        } else {
          await db
            .prepare("UPDATE orders SET part2_status = 'saved', part2_last_saved_at = ? WHERE id = ?")
            .bind(now, order.id)
            .run();
          await appendAuditD1(
            db,
            order.id,
            'part2_saved',
            'Customer saved Part 2 progress to finish later.',
            'customer',
          );
        }

        const refreshed = await loadSingleOrderHydrated(db, order.id);
        return jsonResponse({ ok: true, order: sanitizeOrderForCustomer(refreshed!) });
      }

      const qGetMatch = pathname.match(/^\/api\/questionnaire\/([^/]+)$/);
      if (qGetMatch && request.method === 'GET') {
        const token = decodeURIComponent(qGetMatch[1]);
        if (token.length < 16) {
          return jsonResponse({ error: 'Invalid questionnaire access link.' }, 401);
        }
        const order = await loadOrderByTokenHash(db, await sha256HexWeb(token));
        if (!order) {
          return jsonResponse(
            {
              error:
                'Order session not found or link has been replaced. Use Order Retrieval to request a fresh link.',
            },
            404,
          );
        }
        return jsonResponse({ order: sanitizeOrderForCustomer(order) });
      }

      // 9. Admin Auth Routes
      if (pathname === '/api/admin/auth/status' && request.method === 'GET') {
        const envPasswordConfigured = Boolean(env.ADMIN_PASSWORD?.trim());
        const storedHash = await getSetting(db, 'admin_password_hash');
        const needsBootstrap = !envPasswordConfigured && !storedHash;
        const authenticated = await requireAdmin(request, env, db);
        return jsonResponse({
          authenticated,
          needsBootstrap,
          envPasswordConfigured,
        });
      }

      if (pathname === '/api/admin/bootstrap' && request.method === 'POST') {
        const envPass = env.ADMIN_PASSWORD?.trim();
        const existingHash = await getSetting(db, 'admin_password_hash');
        if (envPass || existingHash) {
          return jsonResponse({ error: 'Owner password is already configured.' }, 403);
        }
        const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
        if (typeof body?.password !== 'string' || body.password.trim().length < 8) {
          return jsonResponse(
            { error: 'Choose an owner password of at least 8 characters.' },
            400,
          );
        }
        const hash = await hashPasswordPbkdf2(body.password.trim());
        await setSetting(db, 'admin_password_hash', hash);
        const secret = (await resolveAdminSigningSecret(env, db))!;
        const session = await createAdminSessionTokenWeb(secret);
        return jsonResponse({ ok: true, token: session.token, expiresAt: session.expiresAt }, 201);
      }

      if (pathname === '/api/admin/login' && request.method === 'POST') {
        const envPass = env.ADMIN_PASSWORD?.trim();
        const storedHash = await getSetting(db, 'admin_password_hash');
        if (!envPass && !storedHash) {
          return jsonResponse({ error: 'Owner password has not been claimed yet.' }, 409);
        }
        const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
        if (typeof body?.password !== 'string' || !body.password) {
          return jsonResponse({ error: 'Password is required.' }, 400);
        }

        let valid = false;
        if (envPass) {
          valid = constantTimeEqualStr(
            await sha256HexWeb(body.password),
            await sha256HexWeb(envPass),
          );
        } else if (storedHash) {
          valid = await verifyPasswordPbkdf2(body.password, storedHash);
        }

        if (!valid) {
          return jsonResponse({ error: 'Incorrect owner password.' }, 401);
        }

        const secret = (await resolveAdminSigningSecret(env, db))!;
        const session = await createAdminSessionTokenWeb(secret);
        return jsonResponse({ ok: true, token: session.token, expiresAt: session.expiresAt });
      }

      // 10. Protected Admin Routes
      if (pathname.startsWith('/api/admin/')) {
        if (!(await requireAdmin(request, env, db))) {
          return jsonResponse({ error: 'Admin authentication required.' }, 401);
        }

        if (pathname === '/api/admin/overview' && request.method === 'GET') {
          const allOrders = await loadAllOrdersHydrated(db);
          for (const o of allOrders) {
            await runRetentionSweepD1(db, env, o);
          }
          const unassignedItems = await loadAllUnassignedItems(db);

          const nowMs = Date.now();
          const activeOrders = allOrders.filter((o) => !o.fulfilledAt && !o.archivedAt);
          const archivedOrders = allOrders.filter((o) => Boolean(o.fulfilledAt || o.archivedAt));

          const counts = {
            activeTotal: activeOrders.length,
            awaitingQuestionnaire: 0,
            readyToShop: 0,
            shoppingSourcing: 0,
            readyToShip: 0,
            dueSoon: 0,
            overdue: 0,
            archivedTotal: archivedOrders.length,
          };

          const enrichedActive = activeOrders.map((o) => {
            const stage = deriveFulfillmentStage(o);
            const deadline = calculateDeadlineStatus(o.paidAt, o.fulfillmentDueAt, o.fulfilledAt, nowMs);
            const progress = calculateItemProgress(o.requiredItems);

            if (stage === 'awaiting_questionnaire') counts.awaitingQuestionnaire += 1;
            if (stage === 'ready_to_shop') counts.readyToShop += 1;
            if (stage === 'shopping_sourcing') counts.shoppingSourcing += 1;
            if (stage === 'ready_to_ship') counts.readyToShip += 1;
            if (deadline.indicator === 'due_soon') counts.dueSoon += 1;
            if (deadline.indicator === 'overdue') counts.overdue += 1;

            return {
              id: o.id,
              orderNumber: o.orderNumber,
              customerName: o.customerName,
              customerEmail: o.customerEmail,
              productName: o.productSnapshot.name,
              productFamily: o.productSnapshot.family,
              optionLabel: o.optionSnapshot.label,
              primaryAesthetic: o.primaryAesthetic,
              styleBlend: o.styleBlend,
              paidAt: o.paidAt,
              fulfillmentDueAt: o.fulfillmentDueAt,
              fulfillmentStage: stage,
              deadlineIndicator: deadline.indicator,
              daysRemaining: deadline.daysRemaining,
              daysOverdue: deadline.daysOverdue,
              part1Status: o.part1Status,
              part2Status: o.part2Status,
              lateSubmission: o.lateSubmission,
              progress,
            };
          });

          const priorityRank = (row: (typeof enrichedActive)[number]): number => {
            if (row.deadlineIndicator === 'overdue') return 1;
            if (row.deadlineIndicator === 'due_soon') return 2;
            if (row.fulfillmentStage === 'awaiting_questionnaire') return 3;
            if (row.fulfillmentStage === 'shopping_sourcing' || row.fulfillmentStage === 'ready_to_shop')
              return 4;
            return 5;
          };

          enrichedActive.sort((a, b) => {
            const diff = priorityRank(a) - priorityRank(b);
            if (diff !== 0) return diff;
            return new Date(a.fulfillmentDueAt).getTime() - new Date(b.fulfillmentDueAt).getTime();
          });

          const shopSummary = aggregateShopNeeds(allOrders, 'aesthetic_category', nowMs);

          return jsonResponse({
            counts,
            priorityOrders: enrichedActive.slice(0, 12),
            outstandingItemsTotal: shopSummary.totalOutstandingItems,
            unassignedItemsCount: unassignedItems.filter((u) => !u.assignedRequiredItemId).length,
          });
        }

        if (pathname === '/api/admin/orders' && request.method === 'GET') {
          const allOrders = await loadAllOrdersHydrated(db);
          const nowMs = Date.now();
          const scope = url.searchParams.get('scope') || 'active';
          const stageFilter = url.searchParams.get('stage') || '';
          const deadlineFilter = url.searchParams.get('deadline') || '';
          const familyFilter = url.searchParams.get('family') || '';
          const aestheticFilter = url.searchParams.get('aesthetic') || '';
          const q = (url.searchParams.get('q') || '').trim().toLowerCase();
          const sort = url.searchParams.get('sort') || 'deadline_asc';

          let rows = allOrders.map((o) => {
            const stage = deriveFulfillmentStage(o);
            const deadline = calculateDeadlineStatus(o.paidAt, o.fulfillmentDueAt, o.fulfilledAt, nowMs);
            const progress = calculateItemProgress(o.requiredItems);
            return {
              id: o.id,
              orderNumber: o.orderNumber,
              customerName: o.customerName,
              customerEmail: o.customerEmail,
              productName: o.productSnapshot.name,
              productFamily: o.productSnapshot.family,
              optionLabel: o.optionSnapshot.label,
              primaryAesthetic: o.primaryAesthetic,
              styleBlend: o.styleBlend,
              priceCents: o.priceCents,
              paidAt: o.paidAt,
              fulfillmentDueAt: o.fulfillmentDueAt,
              fulfilledAt: o.fulfilledAt,
              trackingCarrier: o.trackingCarrier,
              trackingNumber: o.trackingNumber,
              fulfillmentStage: stage,
              deadlineIndicator: deadline.indicator,
              daysRemaining: deadline.daysRemaining,
              daysOverdue: deadline.daysOverdue,
              part1Status: o.part1Status,
              part2Status: o.part2Status,
              lateSubmission: o.lateSubmission,
              progress,
              imageCount: o.inspirationFiles.filter((f) => f.uploadStatus === 'uploaded').length,
            };
          });

          if (scope === 'active') rows = rows.filter((r) => !r.fulfilledAt);
          else if (scope === 'archived') rows = rows.filter((r) => Boolean(r.fulfilledAt));

          if (stageFilter) rows = rows.filter((r) => r.fulfillmentStage === stageFilter);
          if (deadlineFilter) rows = rows.filter((r) => r.deadlineIndicator === deadlineFilter);
          if (familyFilter) rows = rows.filter((r) => r.productFamily === familyFilter);
          if (aestheticFilter) {
            rows = rows.filter(
              (r) =>
                r.primaryAesthetic === aestheticFilter ||
                r.styleBlend.includes(aestheticFilter as AestheticId),
            );
          }
          if (q) {
            rows = rows.filter(
              (r) =>
                r.orderNumber.toLowerCase().includes(q) ||
                r.customerName.toLowerCase().includes(q) ||
                r.customerEmail.toLowerCase().includes(q),
            );
          }

          rows.sort((a, b) => {
            if (sort === 'oldest') return new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime();
            if (sort === 'newest') return new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime();
            if (sort === 'customer') return a.customerName.localeCompare(b.customerName);
            if (sort === 'stage') return a.fulfillmentStage.localeCompare(b.fulfillmentStage);
            return new Date(a.fulfillmentDueAt).getTime() - new Date(b.fulfillmentDueAt).getTime();
          });

          return jsonResponse({ orders: rows });
        }

        // Private image retrieval via Google Apps Script / Google Drive
        const imageMatch = pathname.match(/^\/api\/admin\/images\/([^/]+)$/);
        if (imageMatch && request.method === 'GET') {
          const fileId = decodeURIComponent(imageMatch[1]);
          const file = await db
            .prepare('SELECT * FROM inspiration_files WHERE id = ? LIMIT 1')
            .bind(fileId)
            .first<{
              id: string;
              order_id: string;
              storage_key: string;
              mime_type: string;
              upload_status: string;
              retention_expires_at: string | null;
            }>();
          if (!file) {
            return jsonResponse({ error: 'Image record not found.' }, 404);
          }
          const order = await loadSingleOrderHydrated(db, file.order_id);
          if (order) {
            await runRetentionSweepD1(db, env, order);
            const updatedFile = order.inspirationFiles.find((f) => f.id === fileId);
            if (updatedFile?.uploadStatus === 'expired') {
              return jsonResponse(
                {
                  error:
                    'This image expired after the 30-day post-fulfillment retention window.',
                },
                410,
              );
            }
          }
          const fetched = await fetchImageViaAppsScript(env, file.storage_key);
          if (!fetched.ok) {
            return jsonResponse({ error: fetched.error }, fetched.status);
          }
          return new Response(fetched.bytes.slice().buffer, {
            headers: {
              'Content-Type': fetched.mimeType || file.mime_type,
              'Cache-Control': 'private, no-store',
              'X-Content-Type-Options': 'nosniff',
            },
          });
        }

        // Order item PATCH / DELETE
        const itemMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/items\/([^/]+)$/);
        if (itemMatch) {
          const orderId = decodeURIComponent(itemMatch[1]);
          const itemId = decodeURIComponent(itemMatch[2]);
          const order = await loadSingleOrderHydrated(db, orderId);
          if (!order) return jsonResponse({ error: 'Order not found.' }, 404);
          const item = order.requiredItems.find((i) => i.id === itemId);
          if (!item) return jsonResponse({ error: 'Item not found.' }, 404);

          if (request.method === 'PATCH') {
            const patch = (await request.json().catch(() => ({}))) as Record<string, unknown>;
            const prevStatus = item.acquisitionStatus;

            if (patch.acquisitionStatus === 'obtained' || patch.acquisitionStatus === 'needed') {
              item.acquisitionStatus = patch.acquisitionStatus;
              item.obtainedAt =
                patch.acquisitionStatus === 'obtained' ? new Date().toISOString() : null;
              if (patch.acquisitionStatus === 'needed' && item.assignedSourcedItemId) {
                await db
                  .prepare(
                    'UPDATE unassigned_sourced_items SET assigned_order_id = NULL, assigned_required_item_id = NULL WHERE id = ?',
                  )
                  .bind(item.assignedSourcedItemId)
                  .run();
                item.assignedSourcedItemId = null;
              }
              if (prevStatus !== item.acquisitionStatus) {
                await appendAuditD1(
                  db,
                  order.id,
                  item.acquisitionStatus === 'obtained' ? 'item_obtained' : 'item_undone',
                  item.acquisitionStatus === 'obtained'
                    ? `Marked "${item.itemType}" (${item.size}) obtained.`
                    : `Reverted "${item.itemType}" (${item.size}) back to needed.`,
                );
              }
            }

            if (typeof patch.itemType === 'string' && patch.itemType.trim()) {
              item.itemType = patch.itemType.trim().slice(0, 80);
            }
            if (typeof patch.size === 'string') {
              item.size = patch.size.trim().slice(0, 40) || 'Not specified';
            }
            if (patch.category === 'clothing' || patch.category === 'accessory') {
              item.category = patch.category;
            }
            if (
              patch.aesthetic === 'y2k' ||
              patch.aesthetic === 'alternative' ||
              patch.aesthetic === 'fairy'
            ) {
              item.aesthetic = patch.aesthetic;
            }
            if (typeof patch.description === 'string') {
              item.description = patch.description.trim().slice(0, 240);
            }
            if (typeof patch.preference === 'string') {
              item.preference = patch.preference.trim().slice(0, 240);
            }
            if (typeof patch.avoidance === 'string') {
              item.avoidance = patch.avoidance.trim().slice(0, 240);
            }
            if (typeof patch.privateNote === 'string' && patch.privateNote !== item.privateNote) {
              item.privateNote = patch.privateNote.trim().slice(0, 500);
              await appendAuditD1(
                db,
                order.id,
                'item_note_updated',
                `Updated note on "${item.itemType}": "${item.privateNote.slice(0, 80)}"`,
              );
            }

            await db
              .prepare(
                `UPDATE required_order_items
                 SET aesthetic = ?, category = ?, item_type = ?, size = ?,
                     preference = ?, avoidance = ?, description = ?,
                     acquisition_status = ?, obtained_at = ?, private_note = ?,
                     assigned_sourced_item_id = ?
                 WHERE id = ?`,
              )
              .bind(
                item.aesthetic,
                item.category,
                item.itemType,
                item.size,
                item.preference,
                item.avoidance,
                item.description,
                item.acquisitionStatus,
                item.obtainedAt,
                item.privateNote,
                item.assignedSourcedItemId,
                item.id,
              )
              .run();

            const nextStage = deriveFulfillmentStage(order);
            await db
              .prepare('UPDATE orders SET fulfillment_stage = ? WHERE id = ?')
              .bind(nextStage, order.id)
              .run();

            return jsonResponse({
              ok: true,
              item,
              fulfillmentStage: nextStage,
              progress: calculateItemProgress(order.requiredItems),
            });
          }

          if (request.method === 'DELETE') {
            if (item.assignedSourcedItemId) {
              await db
                .prepare(
                  'UPDATE unassigned_sourced_items SET assigned_order_id = NULL, assigned_required_item_id = NULL WHERE id = ?',
                )
                .bind(item.assignedSourcedItemId)
                .run();
            }
            await db.prepare('DELETE FROM required_order_items WHERE id = ?').bind(item.id).run();
            order.requiredItems = order.requiredItems.filter((i) => i.id !== item.id);
            const nextStage = deriveFulfillmentStage(order);
            await db
              .prepare('UPDATE orders SET fulfillment_stage = ? WHERE id = ?')
              .bind(nextStage, order.id)
              .run();
            await appendAuditD1(
              db,
              order.id,
              'item_removed',
              `Removed required item "${item.itemType}" (${item.size}).`,
            );
            return jsonResponse({ ok: true, fulfillmentStage: nextStage });
          }
        }

        // Add required item
        const addItemMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/items$/);
        if (addItemMatch && request.method === 'POST') {
          const orderId = decodeURIComponent(addItemMatch[1]);
          const order = await loadSingleOrderHydrated(db, orderId);
          if (!order) return jsonResponse({ error: 'Order not found.' }, 404);

          const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          const validAesthetics: AestheticId[] = ['y2k', 'alternative', 'fairy'];
          const newItem: RequiredOrderItem = {
            id: crypto.randomUUID(),
            orderId: order.id,
            outfitIndex:
              typeof body.outfitIndex === 'number' && body.outfitIndex >= 1
                ? body.outfitIndex
                : null,
            aesthetic: validAesthetics.includes(body.aesthetic as AestheticId)
              ? (body.aesthetic as AestheticId)
              : order.primaryAesthetic,
            category: body.category === 'accessory' ? 'accessory' : 'clothing',
            itemType:
              typeof body.itemType === 'string' && body.itemType.trim()
                ? body.itemType.trim().slice(0, 80)
                : 'Custom Piece',
            size:
              typeof body.size === 'string' && body.size.trim()
                ? body.size.trim().slice(0, 40)
                : 'Not specified',
            preference: typeof body.preference === 'string' ? body.preference.trim().slice(0, 240) : '',
            avoidance: typeof body.avoidance === 'string' ? body.avoidance.trim().slice(0, 240) : '',
            description:
              typeof body.description === 'string' ? body.description.trim().slice(0, 240) : '',
            acquisitionStatus: 'needed',
            obtainedAt: null,
            privateNote: '',
            assignedSourcedItemId: null,
          };

          await db
            .prepare(
              `INSERT INTO required_order_items (
                id, order_id, outfit_index, aesthetic, category, item_type,
                size, preference, avoidance, description, acquisition_status
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'needed')`,
            )
            .bind(
              newItem.id,
              newItem.orderId,
              newItem.outfitIndex,
              newItem.aesthetic,
              newItem.category,
              newItem.itemType,
              newItem.size,
              newItem.preference,
              newItem.avoidance,
              newItem.description,
            )
            .run();

          order.requiredItems.push(newItem);
          const nextStage = deriveFulfillmentStage(order);
          await db
            .prepare('UPDATE orders SET fulfillment_stage = ? WHERE id = ?')
            .bind(nextStage, order.id)
            .run();
          await appendAuditD1(
            db,
            order.id,
            'item_added',
            `Added required ${newItem.category}: ${newItem.itemType} (${newItem.size}).`,
          );

          return jsonResponse({ ok: true, item: newItem, fulfillmentStage: nextStage }, 201);
        }

        // Order notes
        const notesMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/notes$/);
        if (notesMatch && request.method === 'POST') {
          const orderId = decodeURIComponent(notesMatch[1]);
          const order = await loadSingleOrderHydrated(db, orderId);
          if (!order) return jsonResponse({ error: 'Order not found.' }, 404);
          const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          const text = typeof body.text === 'string' ? body.text.trim() : '';
          if (!text) return jsonResponse({ error: 'Note text is required.' }, 400);

          const now = new Date().toISOString();
          const note = {
            id: crypto.randomUUID(),
            orderId: order.id,
            itemId: typeof body.itemId === 'string' ? body.itemId : null,
            text: text.slice(0, 1000),
            createdAt: now,
            updatedAt: now,
          };
          await db
            .prepare(
              'INSERT INTO order_notes (id, order_id, item_id, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
            )
            .bind(note.id, note.orderId, note.itemId, note.text, note.createdAt, note.updatedAt)
            .run();
          await appendAuditD1(db, order.id, 'note_added', `Added private note: "${note.text.slice(0, 80)}"`);
          return jsonResponse({ ok: true, note }, 201);
        }

        // Fulfill order
        const fulfillMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/fulfill$/);
        if (fulfillMatch && request.method === 'POST') {
          const orderId = decodeURIComponent(fulfillMatch[1]);
          const order = await loadSingleOrderHydrated(db, orderId);
          if (!order) return jsonResponse({ error: 'Order not found.' }, 404);

          const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          const carrier =
            typeof body.trackingCarrier === 'string' ? body.trackingCarrier.trim().slice(0, 80) : '';
          const trackingNumber =
            typeof body.trackingNumber === 'string' ? body.trackingNumber.trim().slice(0, 120) : '';
          if (!carrier || !trackingNumber) {
            return jsonResponse(
              { error: 'Please enter both shipping carrier and tracking number.' },
              400,
            );
          }

          const now = new Date().toISOString();
          const retentionExpiry = addDaysIso(now, IMAGE_RETENTION_DAYS);

          await db
            .prepare(
              `UPDATE orders
               SET fulfilled_at = ?, archived_at = ?, tracking_carrier = ?, tracking_number = ?, fulfillment_stage = 'archived'
               WHERE id = ?`,
            )
            .bind(now, now, carrier, trackingNumber, order.id)
            .run();

          await db
            .prepare(
              "UPDATE inspiration_files SET retention_expires_at = ? WHERE order_id = ? AND upload_status = 'uploaded'",
            )
            .bind(retentionExpiry, order.id)
            .run();

          await appendAuditD1(
            db,
            order.id,
            'order_fulfilled',
            `Marked order Fulfilled & archived (${carrier} tracking: ${trackingNumber}). 30-day inspiration image retention started.`,
          );

          const emailLog = await recordAndDispatchEmailD1({
            db,
            env,
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerEmail: order.customerEmail,
            messageType: 'shipping',
            subject: `Your SUBCULTURES Order ${order.orderNumber} Has Shipped!`,
            bodyText: `Your curated bundle (${order.orderNumber}) has shipped via ${carrier}. Tracking number: ${trackingNumber}.`,
            idempotencyKey: `shipping:${order.id}:${trackingNumber}`,
          });

          const refreshed = await loadSingleOrderHydrated(db, order.id);
          return jsonResponse({ ok: true, order: refreshed, emailLog });
        }

        // Single order GET / DELETE
        const orderDetailMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)$/);
        if (orderDetailMatch) {
          const orderId = decodeURIComponent(orderDetailMatch[1]);
          const order = await loadSingleOrderHydrated(db, orderId);
          if (!order) return jsonResponse({ error: 'Order not found.' }, 404);

          if (request.method === 'GET') {
            await runRetentionSweepD1(db, env, order);
            const nextStage = deriveFulfillmentStage(order);
            if (nextStage !== order.fulfillmentStage) {
              order.fulfillmentStage = nextStage;
              await db
                .prepare('UPDATE orders SET fulfillment_stage = ? WHERE id = ?')
                .bind(nextStage, order.id)
                .run();
            }
            const deadline = calculateDeadlineStatus(
              order.paidAt,
              order.fulfillmentDueAt,
              order.fulfilledAt,
            );
            const progress = calculateItemProgress(order.requiredItems);
            return jsonResponse({
              order: { ...order, questionnaireTokenHash: undefined },
              deadline,
              progress,
            });
          }

          if (request.method === 'DELETE') {
            if (!order.fulfilledAt && !order.archivedAt) {
              return jsonResponse(
                { error: 'Only fulfilled/archived orders can be permanently deleted.' },
                400,
              );
            }
            const failedDeletes: string[] = [];
            for (const file of order.inspirationFiles) {
              if (file.uploadStatus === 'uploaded' && file.storageKey) {
                const res = await deleteImageViaAppsScript(env, file.storageKey);
                if (!res.deleted) failedDeletes.push(file.originalFilename);
              }
            }
            if (failedDeletes.length > 0 && isAppsScriptUploadConfigured(env)) {
              return jsonResponse(
                {
                  error: `Could not delete Drive image file(s): ${failedDeletes.join(', ')}. Retry deletion.`,
                },
                500,
              );
            }
            await db
              .prepare(
                'UPDATE unassigned_sourced_items SET assigned_order_id = NULL, assigned_required_item_id = NULL WHERE assigned_order_id = ?',
              )
              .bind(order.id)
              .run();
            await db.prepare('DELETE FROM orders WHERE id = ?').bind(order.id).run();
            return jsonResponse({ ok: true });
          }
        }

        // Shop tab & unassigned sourced items
        if (pathname === '/api/admin/shop' && request.method === 'GET') {
          const allOrders = await loadAllOrdersHydrated(db);
          const unassignedItems = await loadAllUnassignedItems(db);
          const rawGroupBy = url.searchParams.get('groupBy') || 'aesthetic_category_size';
          const groupBy =
            rawGroupBy === 'aesthetic_category' || rawGroupBy === 'aesthetic_category_size_type'
              ? rawGroupBy
              : 'aesthetic_category_size';

          const aggregated = aggregateShopNeeds(allOrders, groupBy);
          return jsonResponse({
            ...aggregated,
            unassignedItems,
          });
        }

        if (pathname === '/api/admin/unassigned-items' && request.method === 'POST') {
          const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          if (typeof body.title !== 'string' || !body.title.trim()) {
            return jsonResponse({ error: 'Item description/title is required.' }, 400);
          }
          const validAesthetics: AestheticId[] = ['y2k', 'alternative', 'fairy'];
          const item = {
            id: crypto.randomUUID(),
            title: body.title.trim().slice(0, 140),
            aesthetic: validAesthetics.includes(body.aesthetic as AestheticId)
              ? (body.aesthetic as AestheticId)
              : ('y2k' as AestheticId),
            category: body.category === 'accessory' ? ('accessory' as const) : ('clothing' as const),
            size:
              typeof body.size === 'string' && body.size.trim()
                ? body.size.trim().slice(0, 40)
                : 'One Size',
            note: typeof body.note === 'string' ? body.note.trim().slice(0, 300) : '',
            assignedOrderId: null,
            assignedRequiredItemId: null,
            createdAt: new Date().toISOString(),
          };
          await db
            .prepare(
              `INSERT INTO unassigned_sourced_items (id, title, aesthetic, category, size, note, assigned_order_id, assigned_required_item_id, created_at)
               VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?)`,
            )
            .bind(
              item.id,
              item.title,
              item.aesthetic,
              item.category,
              item.size,
              item.note,
              item.createdAt,
            )
            .run();
          return jsonResponse({ ok: true, item }, 201);
        }

        const assignMatch = pathname.match(/^\/api\/admin\/unassigned-items\/([^/]+)\/assign$/);
        if (assignMatch && request.method === 'POST') {
          const sourcedId = decodeURIComponent(assignMatch[1]);
          const allUnassigned = await loadAllUnassignedItems(db);
          const sourced = allUnassigned.find((u) => u.id === sourcedId);
          if (!sourced) return jsonResponse({ error: 'Sourced item not found.' }, 404);

          const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          const orderId = String(body.orderId || '');
          const requiredItemId = String(body.requiredItemId || '');
          const check = canAssignSourcedItem(sourced, orderId, requiredItemId);
          if (!check.ok) return jsonResponse({ error: check.reason }, 409);

          const order = await loadSingleOrderHydrated(db, orderId);
          if (!order || order.fulfilledAt) {
            return jsonResponse({ error: 'Active target order not found.' }, 404);
          }
          const reqItem = order.requiredItems.find((i) => i.id === requiredItemId);
          if (!reqItem) return jsonResponse({ error: 'Target required item not found.' }, 404);
          if (reqItem.acquisitionStatus === 'obtained') {
            return jsonResponse({ error: 'That required item is already marked obtained.' }, 409);
          }

          const now = new Date().toISOString();
          sourced.assignedOrderId = order.id;
          sourced.assignedRequiredItemId = reqItem.id;
          reqItem.acquisitionStatus = 'obtained';
          reqItem.obtainedAt = now;
          reqItem.assignedSourcedItemId = sourced.id;
          reqItem.privateNote = reqItem.privateNote
            ? `${reqItem.privateNote} | Assigned: ${sourced.title}`
            : `Assigned sourced piece: ${sourced.title}${sourced.note ? ` (${sourced.note})` : ''}`;

          await db
            .prepare(
              'UPDATE unassigned_sourced_items SET assigned_order_id = ?, assigned_required_item_id = ? WHERE id = ?',
            )
            .bind(order.id, reqItem.id, sourced.id)
            .run();

          await db
            .prepare(
              `UPDATE required_order_items
               SET acquisition_status = 'obtained', obtained_at = ?, assigned_sourced_item_id = ?, private_note = ?
               WHERE id = ?`,
            )
            .bind(now, sourced.id, reqItem.privateNote, reqItem.id)
            .run();

          const nextStage = deriveFulfillmentStage(order);
          await db
            .prepare('UPDATE orders SET fulfillment_stage = ? WHERE id = ?')
            .bind(nextStage, order.id)
            .run();

          await appendAuditD1(
            db,
            order.id,
            'sourced_item_assigned',
            `Assigned unassigned sourced item "${sourced.title}" (${sourced.size}) to "${reqItem.itemType}".`,
          );

          return jsonResponse({ ok: true, sourced, orderStage: nextStage });
        }

        const deleteUnassignedMatch = pathname.match(/^\/api\/admin\/unassigned-items\/([^/]+)$/);
        if (deleteUnassignedMatch && request.method === 'DELETE') {
          const sourcedId = decodeURIComponent(deleteUnassignedMatch[1]);
          const row = await db
            .prepare('SELECT id, assigned_required_item_id FROM unassigned_sourced_items WHERE id = ? LIMIT 1')
            .bind(sourcedId)
            .first<{ id: string; assigned_required_item_id: string | null }>();
          if (!row) return jsonResponse({ error: 'Sourced item not found.' }, 404);
          if (row.assigned_required_item_id) {
            return jsonResponse(
              { error: 'Undo the item assignment on the order before deleting this record.' },
              409,
            );
          }
          await db.prepare('DELETE FROM unassigned_sourced_items WHERE id = ?').bind(sourcedId).run();
          return jsonResponse({ ok: true });
        }
      }

      // Unknown /api/* route — always return JSON 404 rather than falling through to SPA HTML
      return jsonResponse({ error: 'API route not found.' }, 404);
    }

    // Serve static Vite SPA assets for all non-API routes
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return jsonResponse({ error: 'Route not found.' }, 404);
  },
};
