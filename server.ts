import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { findProductOption, PRODUCTS } from './src/domain/catalog';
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
} from './src/domain/rules';
import type {
  AestheticId,
  AuditEvent,
  EmailLogRecord,
  InspirationFileRecord,
  OrderRecord,
  PinterestLinkRecord,
  QuestionnairePart1Answers,
  QuestionnairePart2Answers,
  RequiredOrderItem,
  ShippingAddress,
} from './src/domain/types';
import {
  createAdminSessionToken,
  deletePrivateImageFile,
  generateSecureToken,
  hashPassword,
  loadDb,
  resolvePrivateUploadPath,
  saveDb,
  savePrivateImageBuffer,
  sha256Hex,
  timingSafeStringMatch,
  verifyAdminSessionToken,
  verifyScryptPassword,
} from './server/store';
import {
  createStripeCheckoutSession,
  retrieveStripeCheckoutSession,
  verifyStripeWebhookSignature,
  type PendingCheckoutPayload,
  type ValidatedCheckoutEntry,
} from './server/stripe';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// --- Helper: Transactional Email Dispatch (Apps Script when configured, transparent local log otherwise) ---
async function recordAndDispatchEmail(params: {
  order: OrderRecord;
  messageType: EmailLogRecord['messageType'];
  subject: string;
  bodyText: string;
  idempotencyKey: string;
}): Promise<EmailLogRecord> {
  const { order, messageType, subject, bodyText, idempotencyKey } = params;
  const existing = order.emailLogs.find((e) => e.idempotencyKey === idempotencyKey);
  if (existing) return existing;

  const appsScriptUrl = process.env.APPS_SCRIPT_EMAIL_URL?.trim();
  const appsScriptSecret = process.env.APPS_SCRIPT_SECRET?.trim();
  const now = new Date().toISOString();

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
          to: order.customerEmail,
          from: 'subculturesarcadia@gmail.com',
          subject,
          text: bodyText,
          orderNumber: order.orderNumber,
          messageType,
          idempotencyKey,
        }),
      });
      const entry: EmailLogRecord = {
        id: crypto.randomUUID(),
        orderId: order.id,
        messageType,
        recipient: order.customerEmail,
        status: resp.ok ? 'sent' : 'failed',
        errorMessage: resp.ok ? undefined : `Apps Script responded ${resp.status}`,
        idempotencyKey,
        createdAt: now,
      };
      order.emailLogs.push(entry);
      return entry;
    } catch (err) {
      const entry: EmailLogRecord = {
        id: crypto.randomUUID(),
        orderId: order.id,
        messageType,
        recipient: order.customerEmail,
        status: 'failed',
        errorMessage: err instanceof Error ? err.message : 'Email request failed',
        idempotencyKey,
        createdAt: now,
      };
      order.emailLogs.push(entry);
      return entry;
    }
  }

  const entry: EmailLogRecord = {
    id: crypto.randomUUID(),
    orderId: order.id,
    messageType,
    recipient: order.customerEmail,
    status: 'logged_local',
    errorMessage: 'APPS_SCRIPT_EMAIL_URL not configured; logged locally without sending live email.',
    idempotencyKey,
    createdAt: now,
  };
  order.emailLogs.push(entry);
  return entry;
}

function appendAudit(order: OrderRecord, action: string, summary: string, actor: AuditEvent['actor'] = 'owner'): void {
  order.auditEvents.unshift({
    id: crypto.randomUUID(),
    orderId: order.id,
    action,
    summary,
    actor,
    createdAt: new Date().toISOString(),
  });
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
    isPastDue: new Date().getTime() > new Date(order.fulfillmentDueAt).getTime(),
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

function syncRequiredItemMetadataFromPart1(order: OrderRecord, answers: QuestionnairePart1Answers): void {
  const topSize = answers.topSize === 'Other' && answers.topSizeOther ? answers.topSizeOther.trim() : answers.topSize;
  const bottomSize = answers.bottomSize?.trim() || topSize;
  const noGos = answers.noGos?.trim() || '';
  const favColors = [...(answers.favoriteColors || []), answers.favoriteColorsOther || ''].filter(Boolean).join(', ');
  const fits = (answers.fitPreferences || []).join(', ');
  const prefSummary = [fits ? `Fits: ${fits}` : '', favColors ? `Likes: ${favColors}` : '']
    .filter(Boolean)
    .join(' · ');

  for (const item of order.requiredItems) {
    if (item.category === 'clothing') {
      const lowerType = item.itemType.toLowerCase();
      if (lowerType.includes('bottom') || lowerType.includes('skirt') || lowerType.includes('jean')) {
        if (item.size === 'Not specified' && bottomSize) item.size = bottomSize;
      } else {
        if (item.size === 'Not specified' && topSize) item.size = topSize;
      }
    }
    if (!item.preference && prefSummary) item.preference = prefSummary;
    if (!item.avoidance && noGos) item.avoidance = noGos;
  }
}

function runRetentionSweep(order: OrderRecord): void {
  if (!order.fulfilledAt) return;
  const now = Date.now();
  let expiredCount = 0;
  for (const file of order.inspirationFiles) {
    if (file.uploadStatus === 'uploaded' && file.retentionExpiresAt) {
      if (new Date(file.retentionExpiresAt).getTime() <= now) {
        const res = deletePrivateImageFile(file.storageKey);
        if (res.deleted) {
          file.uploadStatus = 'expired';
          expiredCount += 1;
        }
      }
    }
  }
  if (expiredCount > 0) {
    appendAudit(
      order,
      'image_retention_cleanup',
      `Removed ${expiredCount} expired inspiration image(s) after the 30-day post-fulfillment window.`,
      'system',
    );
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!verifyAdminSessionToken(token)) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  next();
}

async function finalizeOrdersFromPayload(params: {
  db: ReturnType<typeof loadDb>;
  customerName: string;
  customerEmail: string;
  shipping: ShippingAddress;
  marketingOptIn: boolean;
  paymentMode: 'stripe' | 'test_mode';
  stripeSessionIdBase: string;
  items: PendingCheckoutPayload['items'];
}): Promise<Array<{ orderNumber: string; token: string; productName: string; priceCents: number; orderId: string }>> {
  const { db, customerName, customerEmail, shipping, marketingOptIn, paymentMode, stripeSessionIdBase, items } =
    params;
  const createdSummaries: Array<{
    orderNumber: string;
    token: string;
    productName: string;
    priceCents: number;
    orderId: string;
  }> = [];
  const nowIso = new Date().toISOString();
  const dueIso = addDaysIso(nowIso, FULFILLMENT_WINDOW_DAYS);

  for (const entry of items) {
    const match = findProductOption(entry.productId, entry.optionId);
    if (!match) continue;
    for (let q = 0; q < entry.quantity; q++) {
      db.orderSequence += 1;
      const orderId = crypto.randomUUID();
      const orderNumber = `SUB-${db.orderSequence}`;
      const plainToken = generateSecureToken();
      const sessionId =
        createdSummaries.length === 0
          ? stripeSessionIdBase
          : `${stripeSessionIdBase}_${createdSummaries.length + 1}`;

      const requiredItems = generateInitialRequiredItems({
        orderId,
        product: match.product,
        option: match.option,
        primaryAesthetic: entry.primaryAesthetic,
        idFactory: () => crypto.randomUUID(),
      });

      const newOrder: OrderRecord = {
        id: orderId,
        orderNumber,
        customerName: customerName.trim().slice(0, 120),
        customerEmail: customerEmail.trim().toLowerCase().slice(0, 160),
        shipping: {
          recipientName: shipping.recipientName.trim().slice(0, 120),
          line1: shipping.line1.trim().slice(0, 200),
          line2: shipping.line2?.trim().slice(0, 200) || '',
          city: shipping.city.trim().slice(0, 100),
          state: shipping.state.trim().slice(0, 60),
          postalCode: shipping.postalCode.trim().slice(0, 30),
          country: shipping.country?.trim().slice(0, 60) || 'US',
        },
        marketingOptIn: Boolean(marketingOptIn),
        productSnapshot: {
          productId: match.product.id,
          slug: match.product.slug,
          name: match.product.name,
          family: match.product.family,
        },
        optionSnapshot: {
          optionId: match.option.id,
          label: match.option.label,
          priceCents: match.option.priceCents,
          clothingCount: match.option.clothingCount,
          accessoryCount: match.option.accessoryCount,
          outfitCount: match.option.outfitCount,
        },
        primaryAesthetic: entry.primaryAesthetic,
        styleBlend: entry.styleBlend,
        outfitCount: match.option.outfitCount,
        priceCents: match.option.priceCents,
        paymentStatus: 'paid',
        paymentMode,
        stripeSessionId: sessionId,
        questionnaireTokenHash: sha256Hex(plainToken),
        part1Status: 'not_started',
        part1SubmittedAt: null,
        part1Answers: null,
        part2Status: 'not_started',
        part2LastSavedAt: null,
        part2SubmittedAt: null,
        part2Answers: null,
        lateSubmission: false,
        fulfillmentStage: 'awaiting_questionnaire',
        paidAt: nowIso,
        fulfillmentDueAt: dueIso,
        fulfilledAt: null,
        trackingCarrier: null,
        trackingNumber: null,
        archivedAt: null,
        requiredItems,
        inspirationFiles: [],
        pinterestLinks: [],
        notes: [],
        emailLogs: [],
        auditEvents: [],
      };

      appendAudit(
        newOrder,
        'order_created',
        `Order ${orderNumber} placed (${match.product.name} — ${match.option.label}) and ${requiredItems.length} required item record(s) auto-generated.`,
        'system',
      );

      await recordAndDispatchEmail({
        order: newOrder,
        messageType: 'confirmation',
        subject: `SUBCULTURES Order Confirmed — ${orderNumber}`,
        bodyText: `Thank you for your order (${orderNumber}). Use your order number and email at ${process.env.APP_URL || 'http://localhost:3000'}/retrieve-order to return to your curation questionnaire anytime.`,
        idempotencyKey: `confirm:${orderId}`,
      });

      db.orders.unshift(newOrder);
      createdSummaries.push({
        orderNumber,
        token: plainToken,
        productName: match.product.name,
        priceCents: match.option.priceCents,
        orderId,
      });
    }
  }

  return createdSummaries;
}

async function startServer() {
  const app = express();

  // Stripe Webhook MUST receive the raw unparsed JSON body for HMAC-SHA256 verification
  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET is not configured on the server.' });
      return;
    }
    const signatureHeader = String(req.headers['stripe-signature'] || '');
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');

    const valid = await verifyStripeWebhookSignature({
      rawBody,
      signatureHeader,
      webhookSecret,
    });
    if (!valid) {
      res.status(400).json({ error: 'Invalid Stripe webhook signature.' });
      return;
    }

    try {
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
        const db = loadDb();
        const pending = db.pendingCheckouts.find((p) => p.sessionId === sessionId);
        if (pending && (!pending.finalizedOrderIds || pending.finalizedOrderIds.length === 0)) {
          const summaries = await finalizeOrdersFromPayload({
            db,
            customerName: pending.customerName,
            customerEmail: pending.customerEmail,
            shipping: pending.shipping,
            marketingOptIn: pending.marketingOptIn,
            paymentMode: 'stripe',
            stripeSessionIdBase: sessionId,
            items: pending.items,
          });
          pending.finalizedOrderIds = summaries.map((s) => s.orderId);
          saveDb(db);
        }
      }
      res.json({ received: true });
    } catch {
      res.status(400).json({ error: 'Malformed webhook payload.' });
    }
  });

  app.use(express.json({ limit: '10mb' }));

  // --- PUBLIC API ---

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
      webhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim()),
      emailConfigured: Boolean(process.env.APPS_SCRIPT_EMAIL_URL?.trim()),
    });
  });

  app.get('/api/catalog', (_req, res) => {
    res.json({ products: PRODUCTS });
  });

  // Contact form
  app.post('/api/contact', (req, res) => {
    const { name, email, orderNumber, topic, message } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof message !== 'string' ||
      message.trim().length < 5
    ) {
      res.status(400).json({ error: 'Please provide your name, a valid email, and your message.' });
      return;
    }
    const db = loadDb();
    db.contactInquiries.unshift({
      id: crypto.randomUUID(),
      name: name.trim().slice(0, 120),
      email: email.trim().toLowerCase().slice(0, 160),
      orderNumber: typeof orderNumber === 'string' ? orderNumber.trim().slice(0, 40) : undefined,
      topic: typeof topic === 'string' ? topic.trim().slice(0, 80) : 'General Inquiry',
      message: message.trim().slice(0, 2500),
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    res.status(201).json({
      ok: true,
      message: 'Your message was received. We reply from subculturesarcadia@gmail.com within 1–2 business days.',
    });
  });

  // Server-validated Checkout (creates 1 order per cart line item, strictly computing prices on server)
  app.post('/api/checkout', async (req, res) => {
    const { customerName, customerEmail, shipping, items, marketingOptIn, idempotencyKey } = req.body ?? {};

    if (typeof customerName !== 'string' || !customerName.trim()) {
      res.status(400).json({ error: 'Purchaser name is required.' });
      return;
    }
    if (typeof customerEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      res.status(400).json({ error: 'A valid email address is required.' });
      return;
    }
    const ship = shipping as Partial<ShippingAddress> | undefined;
    if (
      !ship ||
      !ship.recipientName?.trim() ||
      !ship.line1?.trim() ||
      !ship.city?.trim() ||
      !ship.state?.trim() ||
      !ship.postalCode?.trim()
    ) {
      res.status(400).json({ error: 'Complete shipping address is required.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your bag is empty.' });
      return;
    }

    const db = loadDb();

    // Idempotency guard against duplicate submissions
    if (typeof idempotencyKey === 'string' && idempotencyKey.trim()) {
      const existing = db.orders.find((o) => o.stripeSessionId === `idem_${idempotencyKey.trim()}`);
      if (existing) {
        const freshToken = generateSecureToken();
        existing.questionnaireTokenHash = sha256Hex(freshToken);
        saveDb(db);
        res.status(200).json({
          ok: true,
          paymentMode: existing.paymentMode,
          orders: [{ orderNumber: existing.orderNumber, token: freshToken }],
        });
        return;
      }
    }

    // Validate all cart items server-side first
    const validatedEntries: Array<{
      productId: string;
      optionId: string;
      primaryAesthetic: AestheticId;
      styleBlend: AestheticId[];
      quantity: number;
    }> = [];

    for (const rawItem of items) {
      const match = findProductOption(String(rawItem?.productId ?? ''), String(rawItem?.optionId ?? ''));
      if (!match) {
        res.status(400).json({ error: 'One or more selected products or tiers are unavailable.' });
        return;
      }
      const qty = Math.min(5, Math.max(1, Number(rawItem?.quantity) || 1));
      const allowedAesthetics: AestheticId[] = ['y2k', 'alternative', 'fairy'];
      const rawAesthetic = rawItem?.primaryAesthetic;
      const primaryAesthetic: AestheticId = allowedAesthetics.includes(rawAesthetic)
        ? rawAesthetic
        : match.product.aesthetic === 'blend'
          ? 'y2k'
          : match.product.aesthetic;
      const styleBlend: AestheticId[] = Array.isArray(rawItem?.styleBlend)
        ? rawItem.styleBlend.filter((a: unknown): a is AestheticId =>
            allowedAesthetics.includes(a as AestheticId),
          )
        : [];
      validatedEntries.push({
        productId: match.product.id,
        optionId: match.option.id,
        primaryAesthetic,
        styleBlend,
        quantity: qty,
      });
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
    const normalizedShipping: ShippingAddress = {
      recipientName: ship.recipientName.trim().slice(0, 120),
      line1: ship.line1.trim().slice(0, 200),
      line2: ship.line2?.trim().slice(0, 200) || '',
      city: ship.city.trim().slice(0, 100),
      state: ship.state.trim().slice(0, 60),
      postalCode: ship.postalCode.trim().slice(0, 30),
      country: ship.country?.trim().slice(0, 60) || 'US',
    };

    // Real Server-Side Stripe Checkout Session when STRIPE_SECRET_KEY is configured
    if (stripeSecretKey) {
      const originBase = (
        process.env.APP_URL?.trim() ||
        `${req.headers['x-forwarded-proto'] || req.protocol}://${req.headers['x-forwarded-host'] || req.get('host')}`
      ).replace(/\/+$/, '');

      const stripeEntries: ValidatedCheckoutEntry[] = validatedEntries.map((e) => {
        const match = findProductOption(e.productId, e.optionId)!;
        return {
          product: match.product,
          option: match.option,
          primaryAesthetic: e.primaryAesthetic,
          styleBlend: e.styleBlend,
          quantity: e.quantity,
        };
      });

      const stripeResult = await createStripeCheckoutSession(stripeSecretKey, {
        entries: stripeEntries,
        customerEmail: customerEmail.trim().toLowerCase(),
        customerName: customerName.trim(),
        successUrl: `${originBase}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${originBase}/checkout?canceled=1`,
        idempotencyKey:
          typeof idempotencyKey === 'string' && idempotencyKey.trim()
            ? idempotencyKey.trim()
            : undefined,
      });

      if (!stripeResult.ok) {
        res.status(502).json({ error: stripeResult.error });
        return;
      }

      db.pendingCheckouts.unshift({
        sessionId: stripeResult.session.id,
        customerName: customerName.trim().slice(0, 120),
        customerEmail: customerEmail.trim().toLowerCase().slice(0, 160),
        shipping: normalizedShipping,
        marketingOptIn: Boolean(marketingOptIn),
        items: validatedEntries,
        createdAt: new Date().toISOString(),
      });
      // Keep pending checkouts bounded
      if (db.pendingCheckouts.length > 200) {
        db.pendingCheckouts = db.pendingCheckouts.slice(0, 200);
      }
      saveDb(db);

      res.status(201).json({
        ok: true,
        paymentMode: 'stripe',
        sessionId: stripeResult.session.id,
        checkoutUrl: stripeResult.session.url,
      });
      return;
    }

    // Transparent Test Mode Checkout when STRIPE_SECRET_KEY is not configured
    const sessionBase =
      typeof idempotencyKey === 'string' && idempotencyKey.trim()
        ? `idem_${idempotencyKey.trim()}`
        : `cs_${crypto.randomBytes(12).toString('hex')}`;

    const createdSummaries = await finalizeOrdersFromPayload({
      db,
      customerName,
      customerEmail,
      shipping: normalizedShipping,
      marketingOptIn: Boolean(marketingOptIn),
      paymentMode: 'test_mode',
      stripeSessionIdBase: sessionBase,
      items: validatedEntries,
    });

    saveDb(db);
    res.status(201).json({
      ok: true,
      paymentMode: 'test_mode',
      orders: createdSummaries.map(({ orderNumber, token, productName, priceCents }) => ({
        orderNumber,
        token,
        productName,
        priceCents,
      })),
    });
  });

  // Verify completed Stripe Checkout Session server-side & open customer questionnaire
  app.get('/api/checkout/verify-session', async (req, res) => {
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY?.trim();
    if (!stripeSecretKey) {
      res.status(503).json({ error: 'Stripe secret key is not configured on the server.' });
      return;
    }
    const sessionId = String(req.query.session_id || '').trim();
    const verified = await retrieveStripeCheckoutSession(stripeSecretKey, sessionId);
    if (!verified.ok) {
      res.status(400).json({ error: verified.error });
      return;
    }
    if (verified.session.payment_status !== 'paid') {
      res.status(402).json({
        error: 'Payment is not marked paid yet. Please wait a moment and retry.',
      });
      return;
    }

    const db = loadDb();
    const pending = db.pendingCheckouts.find((p) => p.sessionId === verified.session.id);

    // If webhook already finalized orders for this session, issue fresh questionnaire token(s)
    if (pending?.finalizedOrderIds && pending.finalizedOrderIds.length > 0) {
      const existingSummaries: Array<{
        orderNumber: string;
        token: string;
        productName: string;
        priceCents: number;
      }> = [];
      for (const oid of pending.finalizedOrderIds) {
        const existingOrder = db.orders.find((o) => o.id === oid);
        if (existingOrder) {
          const freshToken = generateSecureToken();
          existingOrder.questionnaireTokenHash = sha256Hex(freshToken);
          existingSummaries.push({
            orderNumber: existingOrder.orderNumber,
            token: freshToken,
            productName: existingOrder.productSnapshot.name,
            priceCents: existingOrder.priceCents,
          });
        }
      }
      saveDb(db);
      res.json({ ok: true, orders: existingSummaries });
      return;
    }

    if (!pending) {
      res.status(404).json({
        error:
          'We verified your Stripe payment, but could not locate the local checkout record. Check your confirmation email or contact subculturesarcadia@gmail.com.',
      });
      return;
    }

    const summaries = await finalizeOrdersFromPayload({
      db,
      customerName: pending.customerName,
      customerEmail: pending.customerEmail,
      shipping: pending.shipping,
      marketingOptIn: pending.marketingOptIn,
      paymentMode: 'stripe',
      stripeSessionIdBase: verified.session.id,
      items: pending.items,
    });
    pending.finalizedOrderIds = summaries.map((s) => s.orderId);
    saveDb(db);

    res.json({
      ok: true,
      orders: summaries.map(({ orderNumber, token, productName, priceCents }) => ({
        orderNumber,
        token,
        productName,
        priceCents,
      })),
    });
  });

  // --- CUSTOMER QUESTIONNAIRE & SECURE RECOVERY ---

  app.post('/api/orders/recover', (req, res) => {
    const { orderNumber, email } = req.body ?? {};
    if (typeof orderNumber !== 'string' || !orderNumber.trim() || typeof email !== 'string' || !email.trim()) {
      res.status(400).json({ error: 'Both your order number and purchaser email are required to verify access.' });
      return;
    }
    const normalizedNum = orderNumber.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();

    const db = loadDb();
    const order = db.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === normalizedNum &&
        o.customerEmail.toLowerCase() === normalizedEmail,
    );

    if (!order) {
      res.status(404).json({
        error: 'We could not match that order number and email. Check your confirmation email and try again.',
      });
      return;
    }

    const freshToken = generateSecureToken();
    order.questionnaireTokenHash = sha256Hex(freshToken);
    saveDb(db);

    const destinationStage =
      order.part1Status !== 'submitted'
        ? 'part1'
        : order.part2Status === 'submitted' || order.part2Status === 'skipped'
          ? 'completed'
          : 'part2';

    res.json({
      ok: true,
      orderNumber: order.orderNumber,
      token: freshToken,
      stage: destinationStage,
    });
  });

  app.get('/api/questionnaire/:token', (req, res) => {
    const token = String(req.params.token || '');
    if (token.length < 16) {
      res.status(401).json({ error: 'Invalid questionnaire access link.' });
      return;
    }
    const hash = sha256Hex(token);
    const db = loadDb();
    const order = db.orders.find((o) => o.questionnaireTokenHash === hash);
    if (!order) {
      res.status(404).json({ error: 'Order session not found or link has been replaced. Use Order Retrieval to request a fresh link.' });
      return;
    }
    res.json({ order: sanitizeOrderForCustomer(order) });
  });

  app.post('/api/questionnaire/:token/part1', (req, res) => {
    const token = String(req.params.token || '');
    const db = loadDb();
    const order = db.orders.find((o) => o.questionnaireTokenHash === sha256Hex(token));
    if (!order) {
      res.status(404).json({ error: 'Invalid or expired questionnaire link.' });
      return;
    }

    const answers = req.body?.answers as QuestionnairePart1Answers | undefined;
    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Questionnaire responses are required.' });
      return;
    }

    if (order.productSnapshot.family !== 'accessory_bundle') {
      if (!answers.topSize?.trim() || !answers.bottomSize?.trim()) {
        res.status(400).json({ error: 'Please provide both your top size and bottom size.' });
        return;
      }
    }

    const now = new Date().toISOString();
    const isLate = Date.now() > new Date(order.fulfillmentDueAt).getTime();

    order.part1Answers = answers;
    order.part1Status = 'submitted';
    order.part1SubmittedAt = now;
    if (isLate) order.lateSubmission = true;

    // Save Pinterest URL(s) if valid
    const incomingPinterest: Array<{ url: string; outfitIndex: number | null; label: string }> = [];
    if (answers.pinterestUrl?.trim()) {
      if (!isValidSafeHttpUrl(answers.pinterestUrl)) {
        res.status(400).json({ error: 'Pinterest link must be a valid http:// or https:// URL.' });
        return;
      }
      incomingPinterest.push({ url: answers.pinterestUrl.trim(), outfitIndex: null, label: 'Overall Inspiration Board' });
    }
    if (Array.isArray(answers.outfitSpecificNotes)) {
      for (const note of answers.outfitSpecificNotes) {
        if (note.pinterestUrl?.trim()) {
          if (!isValidSafeHttpUrl(note.pinterestUrl)) {
            res.status(400).json({ error: `Outfit ${note.outfitIndex} Pinterest link must be a valid URL.` });
            return;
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
      const exists = order.pinterestLinks.some((x) => x.url === p.url && x.outfitIndex === p.outfitIndex);
      if (!exists) {
        const linkRec: PinterestLinkRecord = {
          id: crypto.randomUUID(),
          orderId: order.id,
          outfitIndex: p.outfitIndex,
          url: p.url,
          label: p.label,
          createdAt: now,
        };
        order.pinterestLinks.push(linkRec);
      }
    }

    syncRequiredItemMetadataFromPart1(order, answers);
    order.fulfillmentStage = deriveFulfillmentStage(order);

    appendAudit(
      order,
      isLate ? 'part1_submitted_late' : 'part1_submitted',
      isLate
        ? 'Customer submitted Part 1 questionnaire after fulfillment due date.'
        : 'Customer submitted Part 1 essential curation questionnaire.',
      'customer',
    );

    saveDb(db);
    res.json({ ok: true, order: sanitizeOrderForCustomer(order) });
  });

  app.post('/api/questionnaire/:token/part2', (req, res) => {
    const token = String(req.params.token || '');
    const db = loadDb();
    const order = db.orders.find((o) => o.questionnaireTokenHash === sha256Hex(token));
    if (!order) {
      res.status(404).json({ error: 'Invalid or expired questionnaire link.' });
      return;
    }

    const mode = req.body?.mode as 'save' | 'submit' | 'skip' | undefined;
    const answers = req.body?.answers as QuestionnairePart2Answers | undefined;
    const now = new Date().toISOString();
    const isLate = Date.now() > new Date(order.fulfillmentDueAt).getTime();

    if (mode === 'skip') {
      order.part2Status = 'skipped';
      order.part2LastSavedAt = now;
      appendAudit(order, 'part2_skipped', 'Customer skipped optional Part 2 customization.', 'customer');
      saveDb(db);
      res.json({ ok: true, order: sanitizeOrderForCustomer(order) });
      return;
    }

    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ error: 'Customization answers are required.' });
      return;
    }

    if (answers.pinterestUrl?.trim()) {
      if (!isValidSafeHttpUrl(answers.pinterestUrl)) {
        res.status(400).json({ error: 'Pinterest link must be a valid http:// or https:// URL.' });
        return;
      }
      const url = answers.pinterestUrl.trim();
      if (!order.pinterestLinks.some((l) => l.url === url)) {
        order.pinterestLinks.push({
          id: crypto.randomUUID(),
          orderId: order.id,
          outfitIndex: null,
          url,
          label: 'Part 2 Inspiration Board',
          createdAt: now,
        });
      }
    }

    order.part2Answers = answers;
    order.part2LastSavedAt = now;
    if (mode === 'submit') {
      order.part2Status = 'submitted';
      order.part2SubmittedAt = now;
      if (isLate) order.lateSubmission = true;
      appendAudit(
        order,
        isLate ? 'part2_submitted_late' : 'part2_submitted',
        isLate
          ? 'Customer submitted optional Part 2 customization after due date.'
          : 'Customer submitted optional Part 2 enhanced customization.',
        'customer',
      );
    } else {
      order.part2Status = 'saved';
      appendAudit(order, 'part2_saved', 'Customer saved Part 2 progress to finish later.', 'customer');
    }

    saveDb(db);
    res.json({ ok: true, order: sanitizeOrderForCustomer(order) });
  });

  // Private Inspiration Image Upload (customer -> server private storage, optionally mirrored to Google Drive via Apps Script)
  app.post('/api/questionnaire/:token/uploads', async (req, res) => {
    const token = String(req.params.token || '');
    const db = loadDb();
    const order = db.orders.find((o) => o.questionnaireTokenHash === sha256Hex(token));
    if (!order) {
      res.status(404).json({ error: 'Invalid or expired questionnaire link.' });
      return;
    }

    const { filename, mimeType, dataBase64, stage, outfitIndex } = req.body ?? {};
    if (typeof filename !== 'string' || typeof mimeType !== 'string' || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'Invalid upload payload.' });
      return;
    }
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported image type. Upload JPEG, PNG, WebP, or GIF.' });
      return;
    }

    const cleanedBase64 = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
    const buffer = Buffer.from(cleanedBase64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
      return;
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
      res.status(400).json({
        error:
          normalizedOutfitIndex !== null
            ? `Outfit ${normalizedOutfitIndex} already has the maximum of ${limits.perOutfit} inspiration images.`
            : `This order already has the maximum of ${limits.perOutfit} inspiration images.`,
      });
      return;
    }

    const storageKey = savePrivateImageBuffer(buffer, mimeType);
    const now = new Date().toISOString();
    const record: InspirationFileRecord = {
      id: crypto.randomUUID(),
      orderId: order.id,
      stage: stage === 'part2' ? 'part2' : 'part1',
      outfitIndex: normalizedOutfitIndex,
      storageKey,
      originalFilename: path.basename(filename).slice(0, 140),
      mimeType,
      fileSize: buffer.length,
      uploadStatus: 'uploaded',
      uploadedAt: now,
      retentionExpiresAt: order.fulfilledAt ? addDaysIso(order.fulfilledAt, IMAGE_RETENTION_DAYS) : null,
    };

    order.inspirationFiles.push(record);

    // Optional mirror to private Google Drive folder via Google Apps Script when configured
    const uploadScriptUrl = process.env.APPS_SCRIPT_UPLOAD_URL?.trim();
    const uploadScriptSecret = process.env.APPS_SCRIPT_SECRET?.trim();
    if (uploadScriptUrl && isValidSafeHttpUrl(uploadScriptUrl)) {
      try {
        await fetch(uploadScriptUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            secret: uploadScriptSecret || undefined,
            orderNumber: order.orderNumber,
            outfitIndex: normalizedOutfitIndex,
            stage: record.stage,
            filename: record.originalFilename,
            mimeType: record.mimeType,
            dataBase64: cleanedBase64,
          }),
        });
      } catch {
        // Keep local private upload intact even if Drive mirror is temporarily unreachable
      }
    }

    appendAudit(
      order,
      'inspiration_uploaded',
      `Customer uploaded inspiration photo "${record.originalFilename}"${
        normalizedOutfitIndex ? ` for Outfit ${normalizedOutfitIndex}` : ''
      }.`,
      'customer',
    );
    saveDb(db);

    res.status(201).json({
      ok: true,
      file: {
        id: record.id,
        stage: record.stage,
        outfitIndex: record.outfitIndex,
        originalFilename: record.originalFilename,
        mimeType: record.mimeType,
        fileSize: record.fileSize,
        uploadStatus: record.uploadStatus,
        uploadedAt: record.uploadedAt,
      },
    });
  });

  app.delete('/api/questionnaire/:token/uploads/:fileId', (req, res) => {
    const token = String(req.params.token || '');
    const fileId = String(req.params.fileId || '');
    const db = loadDb();
    const order = db.orders.find((o) => o.questionnaireTokenHash === sha256Hex(token));
    if (!order) {
      res.status(404).json({ error: 'Invalid or expired questionnaire link.' });
      return;
    }
    const idx = order.inspirationFiles.findIndex((f) => f.id === fileId);
    if (idx === -1) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    const [removed] = order.inspirationFiles.splice(idx, 1);
    deletePrivateImageFile(removed.storageKey);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- ADMIN AUTHENTICATION ---

  app.get('/api/admin/auth/status', (req, res) => {
    const db = loadDb();
    const envPasswordConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
    const needsBootstrap = !envPasswordConfigured && !db.adminPasswordHash;
    const header = req.headers.authorization;
    const authenticated =
      Boolean(header?.startsWith('Bearer ')) &&
      verifyAdminSessionToken(header!.slice('Bearer '.length).trim());

    res.json({
      authenticated,
      needsBootstrap,
      envPasswordConfigured,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const db = loadDb();
    if (process.env.ADMIN_PASSWORD?.trim() || db.adminPasswordHash) {
      res.status(403).json({ error: 'Owner password is already configured.' });
      return;
    }
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || password.trim().length < 8) {
      res.status(400).json({ error: 'Choose an owner password of at least 8 characters.' });
      return;
    }
    db.adminPasswordHash = hashPassword(password.trim());
    saveDb(db);
    const session = createAdminSessionToken();
    res.status(201).json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });

  app.post('/api/admin/login', (req, res) => {
    const db = loadDb();
    const envPass = process.env.ADMIN_PASSWORD?.trim();
    if (!envPass && !db.adminPasswordHash) {
      res.status(409).json({ error: 'Owner password has not been claimed yet.' });
      return;
    }
    const { password } = req.body ?? {};
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const valid = envPass
      ? timingSafeStringMatch(password, envPass)
      : verifyScryptPassword(password, db.adminPasswordHash!);

    if (!valid) {
      res.status(401).json({ error: 'Incorrect owner password.' });
      return;
    }

    const session = createAdminSessionToken();
    res.json({ ok: true, token: session.token, expiresAt: session.expiresAt });
  });

  // --- PROTECTED ADMIN API ---

  app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
    const db = loadDb();
    let changed = false;
    for (const o of db.orders) {
      const before = o.inspirationFiles.filter((f) => f.uploadStatus === 'expired').length;
      runRetentionSweep(o);
      if (o.inspirationFiles.filter((f) => f.uploadStatus === 'expired').length !== before) {
        changed = true;
      }
    }
    if (changed) saveDb(db);

    const nowMs = Date.now();
    const activeOrders = db.orders.filter((o) => !o.fulfilledAt && !o.archivedAt);
    const archivedOrders = db.orders.filter((o) => Boolean(o.fulfilledAt || o.archivedAt));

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

    // Priority order: Overdue -> Due Soon -> Awaiting Questionnaire -> Sourcing/Ready to Shop -> Ready to Ship
    const priorityRank = (row: (typeof enrichedActive)[number]): number => {
      if (row.deadlineIndicator === 'overdue') return 1;
      if (row.deadlineIndicator === 'due_soon') return 2;
      if (row.fulfillmentStage === 'awaiting_questionnaire') return 3;
      if (row.fulfillmentStage === 'shopping_sourcing' || row.fulfillmentStage === 'ready_to_shop') return 4;
      return 5;
    };

    enrichedActive.sort((a, b) => {
      const diff = priorityRank(a) - priorityRank(b);
      if (diff !== 0) return diff;
      return new Date(a.fulfillmentDueAt).getTime() - new Date(b.fulfillmentDueAt).getTime();
    });

    const shopSummary = aggregateShopNeeds(db.orders, 'aesthetic_category', nowMs);

    res.json({
      counts,
      priorityOrders: enrichedActive.slice(0, 12),
      outstandingItemsTotal: shopSummary.totalOutstandingItems,
      unassignedItemsCount: db.unassignedItems.filter((u) => !u.assignedRequiredItemId).length,
    });
  });

  app.get('/api/admin/orders', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const nowMs = Date.now();
    const scope = String(req.query.scope || 'active'); // active | all | archived
    const stageFilter = String(req.query.stage || '');
    const deadlineFilter = String(req.query.deadline || '');
    const familyFilter = String(req.query.family || '');
    const aestheticFilter = String(req.query.aesthetic || '');
    const q = String(req.query.q || '').trim().toLowerCase();
    const sort = String(req.query.sort || 'deadline_asc');

    let rows = db.orders.map((o) => {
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

    if (scope === 'active') {
      rows = rows.filter((r) => !r.fulfilledAt);
    } else if (scope === 'archived') {
      rows = rows.filter((r) => Boolean(r.fulfilledAt));
    }

    if (stageFilter) rows = rows.filter((r) => r.fulfillmentStage === stageFilter);
    if (deadlineFilter) rows = rows.filter((r) => r.deadlineIndicator === deadlineFilter);
    if (familyFilter) rows = rows.filter((r) => r.productFamily === familyFilter);
    if (aestheticFilter) {
      rows = rows.filter(
        (r) => r.primaryAesthetic === aestheticFilter || r.styleBlend.includes(aestheticFilter as AestheticId),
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

    res.json({ orders: rows });
  });

  app.get('/api/admin/orders/:id', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    runRetentionSweep(order);
    order.fulfillmentStage = deriveFulfillmentStage(order);
    saveDb(db);

    const deadline = calculateDeadlineStatus(order.paidAt, order.fulfillmentDueAt, order.fulfilledAt);
    const progress = calculateItemProgress(order.requiredItems);

    res.json({
      order: {
        ...order,
        questionnaireTokenHash: undefined,
      },
      deadline,
      progress,
    });
  });

  // Protected private inspiration image retrieval (never public!)
  app.get('/api/admin/images/:fileId', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const fileId = String(req.params.fileId || '');
    for (const order of db.orders) {
      const file = order.inspirationFiles.find((f) => f.id === fileId);
      if (file) {
        runRetentionSweep(order);
        if (file.uploadStatus === 'expired') {
          saveDb(db);
          res.status(410).json({ error: 'This image expired after the 30-day post-fulfillment retention window.' });
          return;
        }
        const fullPath = resolvePrivateUploadPath(file.storageKey);
        if (!fullPath || !fs.existsSync(fullPath)) {
          res.status(404).json({ error: 'Stored image file could not be retrieved.' });
          return;
        }
        res.setHeader('Content-Type', file.mimeType);
        res.setHeader('Cache-Control', 'private, no-store');
        fs.createReadStream(fullPath).pipe(res);
        return;
      }
    }
    res.status(404).json({ error: 'Image record not found.' });
  });

  // Add required item
  app.post('/api/admin/orders/:id/items', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const { category, itemType, size, aesthetic, outfitIndex, preference, avoidance, description } = req.body ?? {};
    const validAesthetics: AestheticId[] = ['y2k', 'alternative', 'fairy'];
    const newItem: RequiredOrderItem = {
      id: crypto.randomUUID(),
      orderId: order.id,
      outfitIndex: typeof outfitIndex === 'number' && outfitIndex >= 1 ? outfitIndex : null,
      aesthetic: validAesthetics.includes(aesthetic) ? aesthetic : order.primaryAesthetic,
      category: category === 'accessory' ? 'accessory' : 'clothing',
      itemType: typeof itemType === 'string' && itemType.trim() ? itemType.trim().slice(0, 80) : 'Custom Piece',
      size: typeof size === 'string' && size.trim() ? size.trim().slice(0, 40) : 'Not specified',
      preference: typeof preference === 'string' ? preference.trim().slice(0, 240) : '',
      avoidance: typeof avoidance === 'string' ? avoidance.trim().slice(0, 240) : '',
      description: typeof description === 'string' ? description.trim().slice(0, 240) : '',
      acquisitionStatus: 'needed',
      obtainedAt: null,
      privateNote: '',
      assignedSourcedItemId: null,
    };

    order.requiredItems.push(newItem);
    order.fulfillmentStage = deriveFulfillmentStage(order);
    appendAudit(order, 'item_added', `Added required ${newItem.category}: ${newItem.itemType} (${newItem.size}).`);
    saveDb(db);
    res.status(201).json({ ok: true, item: newItem, fulfillmentStage: order.fulfillmentStage });
  });

  // Update required item (mark obtained, undo, edit details, private note)
  app.patch('/api/admin/orders/:orderId/items/:itemId', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const item = order.requiredItems.find((i) => i.id === req.params.itemId);
    if (!item) {
      res.status(404).json({ error: 'Item not found.' });
      return;
    }

    const patch = req.body ?? {};
    const prevStatus = item.acquisitionStatus;

    if (patch.acquisitionStatus === 'obtained' || patch.acquisitionStatus === 'needed') {
      item.acquisitionStatus = patch.acquisitionStatus;
      item.obtainedAt = patch.acquisitionStatus === 'obtained' ? new Date().toISOString() : null;
      if (patch.acquisitionStatus === 'needed' && item.assignedSourcedItemId) {
        // Release assigned sourced item back to unassigned pool
        const sourced = db.unassignedItems.find((u) => u.id === item.assignedSourcedItemId);
        if (sourced) {
          sourced.assignedOrderId = null;
          sourced.assignedRequiredItemId = null;
        }
        item.assignedSourcedItemId = null;
      }
      if (prevStatus !== item.acquisitionStatus) {
        appendAudit(
          order,
          item.acquisitionStatus === 'obtained' ? 'item_obtained' : 'item_undone',
          item.acquisitionStatus === 'obtained'
            ? `Marked "${item.itemType}" (${item.size}) obtained.`
            : `Reverted "${item.itemType}" (${item.size}) back to needed.`,
        );
      }
    }

    if (typeof patch.itemType === 'string' && patch.itemType.trim()) item.itemType = patch.itemType.trim().slice(0, 80);
    if (typeof patch.size === 'string') item.size = patch.size.trim().slice(0, 40) || 'Not specified';
    if (patch.category === 'clothing' || patch.category === 'accessory') item.category = patch.category;
    if (patch.aesthetic === 'y2k' || patch.aesthetic === 'alternative' || patch.aesthetic === 'fairy') {
      item.aesthetic = patch.aesthetic;
    }
    if (typeof patch.description === 'string') item.description = patch.description.trim().slice(0, 240);
    if (typeof patch.preference === 'string') item.preference = patch.preference.trim().slice(0, 240);
    if (typeof patch.avoidance === 'string') item.avoidance = patch.avoidance.trim().slice(0, 240);
    if (typeof patch.privateNote === 'string' && patch.privateNote !== item.privateNote) {
      item.privateNote = patch.privateNote.trim().slice(0, 500);
      appendAudit(order, 'item_note_updated', `Updated note on "${item.itemType}": "${item.privateNote.slice(0, 80)}"`);
    }

    order.fulfillmentStage = deriveFulfillmentStage(order);
    saveDb(db);

    res.json({
      ok: true,
      item,
      fulfillmentStage: order.fulfillmentStage,
      progress: calculateItemProgress(order.requiredItems),
    });
  });

  app.delete('/api/admin/orders/:orderId/items/:itemId', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const idx = order.requiredItems.findIndex((i) => i.id === req.params.itemId);
    if (idx === -1) {
      res.status(404).json({ error: 'Item not found.' });
      return;
    }
    const [removed] = order.requiredItems.splice(idx, 1);
    if (removed.assignedSourcedItemId) {
      const sourced = db.unassignedItems.find((u) => u.id === removed.assignedSourcedItemId);
      if (sourced) {
        sourced.assignedOrderId = null;
        sourced.assignedRequiredItemId = null;
      }
    }
    order.fulfillmentStage = deriveFulfillmentStage(order);
    appendAudit(order, 'item_removed', `Removed required item "${removed.itemType}" (${removed.size}).`);
    saveDb(db);
    res.json({ ok: true, fulfillmentStage: order.fulfillmentStage });
  });

  // Order-level Private Notes
  app.post('/api/admin/orders/:id/notes', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'Note text is required.' });
      return;
    }
    const now = new Date().toISOString();
    const note = {
      id: crypto.randomUUID(),
      orderId: order.id,
      itemId: typeof req.body?.itemId === 'string' ? req.body.itemId : null,
      text: text.slice(0, 1000),
      createdAt: now,
      updatedAt: now,
    };
    order.notes.unshift(note);
    appendAudit(order, 'note_added', `Added private note: "${note.text.slice(0, 80)}"`);
    saveDb(db);
    res.status(201).json({ ok: true, note });
  });

  // Manual Fulfill Order (records carrier & tracking, emails customer, starts 30-day retention, moves to Archive)
  app.post('/api/admin/orders/:id/fulfill', requireAdminAuth, async (req, res) => {
    const db = loadDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const carrier = typeof req.body?.trackingCarrier === 'string' ? req.body.trackingCarrier.trim().slice(0, 80) : '';
    const trackingNumber =
      typeof req.body?.trackingNumber === 'string' ? req.body.trackingNumber.trim().slice(0, 120) : '';

    if (!carrier || !trackingNumber) {
      res.status(400).json({ error: 'Please enter both shipping carrier and tracking number.' });
      return;
    }

    const now = new Date().toISOString();
    order.fulfilledAt = now;
    order.archivedAt = now;
    order.trackingCarrier = carrier;
    order.trackingNumber = trackingNumber;
    order.fulfillmentStage = 'archived';

    const retentionExpiry = addDaysIso(now, IMAGE_RETENTION_DAYS);
    for (const file of order.inspirationFiles) {
      if (file.uploadStatus === 'uploaded') {
        file.retentionExpiresAt = retentionExpiry;
      }
    }

    appendAudit(
      order,
      'order_fulfilled',
      `Marked order Fulfilled & archived (${carrier} tracking: ${trackingNumber}). 30-day inspiration image retention started.`,
    );

    const emailLog = await recordAndDispatchEmail({
      order,
      messageType: 'shipping',
      subject: `Your SUBCULTURES Order ${order.orderNumber} Has Shipped!`,
      bodyText: `Your curated bundle (${order.orderNumber}) has shipped via ${carrier}. Tracking number: ${trackingNumber}.`,
      idempotencyKey: `shipping:${order.id}:${trackingNumber}`,
    });

    saveDb(db);
    res.json({ ok: true, order, emailLog });
  });

  // Permanent Manual Deletion of Archived Order (and all associated records + private image files)
  app.delete('/api/admin/orders/:id', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const idx = db.orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const order = db.orders[idx];
    if (!order.fulfilledAt && !order.archivedAt) {
      res.status(400).json({ error: 'Only fulfilled/archived orders can be permanently deleted.' });
      return;
    }

    const failedFileDeletes: string[] = [];
    for (const file of order.inspirationFiles) {
      if (file.uploadStatus === 'uploaded') {
        const result = deletePrivateImageFile(file.storageKey);
        if (!result.deleted) failedFileDeletes.push(file.originalFilename);
      }
    }

    if (failedFileDeletes.length > 0) {
      res.status(500).json({
        error: `Could not delete private image file(s): ${failedFileDeletes.join(', ')}. Retry deletion.`,
      });
      return;
    }

    // Release any linked sourced items
    for (const sourced of db.unassignedItems) {
      if (sourced.assignedOrderId === order.id) {
        sourced.assignedOrderId = null;
        sourced.assignedRequiredItemId = null;
      }
    }

    db.orders.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- SHOP TAB AGGREGATION & SIMPLE UNASSIGNED SOURCED ITEMS ---

  app.get('/api/admin/shop', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const rawGroupBy = String(req.query.groupBy || 'aesthetic_category_size');
    const groupBy =
      rawGroupBy === 'aesthetic_category' || rawGroupBy === 'aesthetic_category_size_type'
        ? rawGroupBy
        : 'aesthetic_category_size';

    const aggregated = aggregateShopNeeds(db.orders, groupBy);
    res.json({
      ...aggregated,
      unassignedItems: db.unassignedItems,
    });
  });

  app.post('/api/admin/unassigned-items', requireAdminAuth, (req, res) => {
    const { title, aesthetic, category, size, note } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Item description/title is required.' });
      return;
    }
    const validAesthetics: AestheticId[] = ['y2k', 'alternative', 'fairy'];
    const db = loadDb();
    const item = {
      id: crypto.randomUUID(),
      title: title.trim().slice(0, 140),
      aesthetic: validAesthetics.includes(aesthetic) ? (aesthetic as AestheticId) : 'y2k',
      category: category === 'accessory' ? ('accessory' as const) : ('clothing' as const),
      size: typeof size === 'string' && size.trim() ? size.trim().slice(0, 40) : 'One Size',
      note: typeof note === 'string' ? note.trim().slice(0, 300) : '',
      assignedOrderId: null,
      assignedRequiredItemId: null,
      createdAt: new Date().toISOString(),
    };
    db.unassignedItems.unshift(item);
    saveDb(db);
    res.status(201).json({ ok: true, item });
  });

  app.post('/api/admin/unassigned-items/:id/assign', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const sourced = db.unassignedItems.find((u) => u.id === req.params.id);
    if (!sourced) {
      res.status(404).json({ error: 'Sourced item not found.' });
      return;
    }
    const { orderId, requiredItemId } = req.body ?? {};
    const check = canAssignSourcedItem(sourced, String(orderId || ''), String(requiredItemId || ''));
    if (!check.ok) {
      res.status(409).json({ error: check.reason });
      return;
    }

    const order = db.orders.find((o) => o.id === orderId);
    if (!order || order.fulfilledAt) {
      res.status(404).json({ error: 'Active target order not found.' });
      return;
    }
    const reqItem = order.requiredItems.find((i) => i.id === requiredItemId);
    if (!reqItem) {
      res.status(404).json({ error: 'Target required item not found.' });
      return;
    }
    if (reqItem.acquisitionStatus === 'obtained') {
      res.status(409).json({ error: 'That required item is already marked obtained.' });
      return;
    }

    sourced.assignedOrderId = order.id;
    sourced.assignedRequiredItemId = reqItem.id;
    reqItem.acquisitionStatus = 'obtained';
    reqItem.obtainedAt = new Date().toISOString();
    reqItem.assignedSourcedItemId = sourced.id;
    reqItem.privateNote = reqItem.privateNote
      ? `${reqItem.privateNote} | Assigned: ${sourced.title}`
      : `Assigned sourced piece: ${sourced.title}${sourced.note ? ` (${sourced.note})` : ''}`;

    order.fulfillmentStage = deriveFulfillmentStage(order);
    appendAudit(
      order,
      'sourced_item_assigned',
      `Assigned unassigned sourced item "${sourced.title}" (${sourced.size}) to "${reqItem.itemType}".`,
    );

    saveDb(db);
    res.json({ ok: true, sourced, orderStage: order.fulfillmentStage });
  });

  app.delete('/api/admin/unassigned-items/:id', requireAdminAuth, (req, res) => {
    const db = loadDb();
    const idx = db.unassignedItems.findIndex((u) => u.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Sourced item not found.' });
      return;
    }
    if (db.unassignedItems[idx].assignedRequiredItemId) {
      res.status(409).json({ error: 'Undo the item assignment on the order before deleting this record.' });
      return;
    }
    db.unassignedItems.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true });
  });

  // --- VITE / STATIC FRONTEND SERVING ---
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SUBCULTURES server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
