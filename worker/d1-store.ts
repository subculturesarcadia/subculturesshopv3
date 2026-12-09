import type {
  AestheticId,
  AuditEvent,
  EmailLogRecord,
  FulfillmentStage,
  InspirationFileRecord,
  OrderNote,
  OrderRecord,
  Part1Status,
  Part2Status,
  PinterestLinkRecord,
  QuestionnairePart1Answers,
  QuestionnairePart2Answers,
  RequiredOrderItem,
  ShippingAddress,
  UnassignedSourcedItem,
} from '../src/domain/types';

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface PendingCheckoutRow {
  session_id: string;
  customer_name: string;
  customer_email: string;
  shipping_json: string;
  marketing_opt_in: number;
  items_json: string;
  finalized_order_ids_json: string | null;
  created_at: string;
}

interface OrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  shipping_name: string;
  shipping_line1: string;
  shipping_line2: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  marketing_opt_in: number;
  product_snapshot_json: string;
  option_snapshot_json: string;
  primary_aesthetic: string;
  style_blend_json: string;
  outfit_count: number;
  price_cents: number;
  payment_status: string;
  payment_mode?: string | null;
  stripe_session_id: string | null;
  questionnaire_token_hash: string;
  part1_status: string;
  part1_submitted_at: string | null;
  part2_status: string;
  part2_last_saved_at: string | null;
  part2_submitted_at: string | null;
  late_submission: number;
  fulfillment_stage: string;
  paid_at: string;
  fulfillment_due_at: string;
  fulfilled_at: string | null;
  tracking_carrier: string | null;
  tracking_number: string | null;
  archived_at: string | null;
}

interface QuestionnaireResponseRow {
  id: string;
  order_id: string;
  stage: string;
  answers_json: string;
  submitted_late: number;
  created_at: string;
  updated_at: string;
}

interface InspirationFileRow {
  id: string;
  order_id: string;
  stage: string;
  outfit_index: number | null;
  storage_key: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  upload_status: string;
  uploaded_at: string;
  retention_expires_at: string | null;
}

interface PinterestLinkRow {
  id: string;
  order_id: string;
  outfit_index: number | null;
  url: string;
  label: string | null;
  created_at: string;
}

interface RequiredOrderItemRow {
  id: string;
  order_id: string;
  outfit_index: number | null;
  aesthetic: string;
  category: string;
  item_type: string;
  size: string;
  preference: string;
  avoidance: string;
  description: string;
  acquisition_status: string;
  obtained_at: string | null;
  private_note: string;
  assigned_sourced_item_id: string | null;
}

interface UnassignedSourcedItemRow {
  id: string;
  title: string;
  aesthetic: string;
  category: string;
  size: string;
  note: string;
  assigned_order_id: string | null;
  assigned_required_item_id: string | null;
  created_at: string;
}

interface OrderNoteRow {
  id: string;
  order_id: string;
  item_id: string | null;
  text: string;
  created_at: string;
  updated_at: string;
}

interface EmailLogRow {
  id: string;
  order_id: string;
  message_type: string;
  recipient: string;
  status: string;
  error_message: string | null;
  idempotency_key: string;
  created_at: string;
}

interface AuditEventRow {
  id: string;
  order_id: string;
  action: string;
  summary: string;
  actor: string;
  created_at: string;
}

// --- Web Crypto Helpers ---

export async function sha256HexWeb(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateWebToken(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function constantTimeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPasswordPbkdf2(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const iterations = 100_000;
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  const saltHex = Array.from(salt)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const hashHex = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `pbkdf2:${iterations}:${saltHex}:${hashHex}`;
}

export async function verifyPasswordPbkdf2(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 1000 || !saltHex || !expectedHex) return false;

  const salt = new Uint8Array(saltHex.length / 2);
  for (let i = 0; i < salt.length; i++) {
    salt[i] = parseInt(saltHex.slice(i * 2, i * 2 + 2), 16);
  }

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  );
  const actualHex = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return constantTimeEqualStr(actualHex, expectedHex);
}

export async function createAdminSessionTokenWeb(
  signingSecret: string,
): Promise<{ token: string; expiresAt: string }> {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify({ sub: 'owner', exp })));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(signingSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const sig = toBase64Url(new Uint8Array(sigBuf));
  return {
    token: `${payload}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export async function verifyAdminSessionTokenWeb(
  token: string,
  signingSecret: string,
): Promise<boolean> {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(signingSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const expectedBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const expectedSig = toBase64Url(new Uint8Array(expectedBuf));
  if (!constantTimeEqualStr(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as {
      sub?: string;
      exp?: number;
    };
    return parsed.sub === 'owner' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function decodeBase64ToBytes(dataBase64: string): Uint8Array {
  const cleaned = dataBase64.includes(',') ? dataBase64.split(',')[1] : dataBase64;
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// --- D1 Mapping & Queries ---

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function hydrateOrder(
  row: OrderRow,
  responses: QuestionnaireResponseRow[],
  files: InspirationFileRow[],
  links: PinterestLinkRow[],
  items: RequiredOrderItemRow[],
  notes: OrderNoteRow[],
  emails: EmailLogRow[],
  audits: AuditEventRow[],
): OrderRecord {
  const part1Resp = responses.find((r) => r.stage === 'part1');
  const part2Resp = responses.find((r) => r.stage === 'part2');

  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    shipping: {
      recipientName: row.shipping_name,
      line1: row.shipping_line1,
      line2: row.shipping_line2 || '',
      city: row.shipping_city,
      state: row.shipping_state,
      postalCode: row.shipping_postal_code,
      country: row.shipping_country || 'US',
    },
    marketingOptIn: Boolean(row.marketing_opt_in),
    productSnapshot: safeJsonParse(row.product_snapshot_json, {
      productId: '',
      slug: '',
      name: 'Curated Bundle',
      family: 'style_bundle',
    }),
    optionSnapshot: safeJsonParse(row.option_snapshot_json, {
      optionId: '',
      label: 'Standard',
      priceCents: row.price_cents,
      clothingCount: 0,
      accessoryCount: 0,
      outfitCount: row.outfit_count,
    }),
    primaryAesthetic: (row.primary_aesthetic as AestheticId) || 'y2k',
    styleBlend: safeJsonParse<AestheticId[]>(row.style_blend_json, []),
    outfitCount: row.outfit_count,
    priceCents: row.price_cents,
    paymentStatus: 'paid',
    paymentMode: row.payment_mode === 'test_mode' ? 'test_mode' : 'stripe',
    stripeSessionId: row.stripe_session_id || '',
    questionnaireTokenHash: row.questionnaire_token_hash,
    part1Status: (row.part1_status as Part1Status) || 'not_started',
    part1SubmittedAt: row.part1_submitted_at,
    part1Answers: part1Resp
      ? safeJsonParse<QuestionnairePart1Answers | null>(part1Resp.answers_json, null)
      : null,
    part2Status: (row.part2_status as Part2Status) || 'not_started',
    part2LastSavedAt: row.part2_last_saved_at,
    part2SubmittedAt: row.part2_submitted_at,
    part2Answers: part2Resp
      ? safeJsonParse<QuestionnairePart2Answers | null>(part2Resp.answers_json, null)
      : null,
    lateSubmission: Boolean(row.late_submission),
    fulfillmentStage: (row.fulfillment_stage as FulfillmentStage) || 'awaiting_questionnaire',
    paidAt: row.paid_at,
    fulfillmentDueAt: row.fulfillment_due_at,
    fulfilledAt: row.fulfilled_at,
    trackingCarrier: row.tracking_carrier,
    trackingNumber: row.tracking_number,
    archivedAt: row.archived_at,
    requiredItems: items.map((it): RequiredOrderItem => ({
      id: it.id,
      orderId: it.order_id,
      outfitIndex: it.outfit_index,
      aesthetic: (it.aesthetic as AestheticId) || 'y2k',
      category: it.category === 'accessory' ? 'accessory' : 'clothing',
      itemType: it.item_type,
      size: it.size,
      preference: it.preference,
      avoidance: it.avoidance,
      description: it.description,
      acquisitionStatus: it.acquisition_status === 'obtained' ? 'obtained' : 'needed',
      obtainedAt: it.obtained_at,
      privateNote: it.private_note,
      assignedSourcedItemId: it.assigned_sourced_item_id,
    })),
    inspirationFiles: files.map((f): InspirationFileRecord => ({
      id: f.id,
      orderId: f.order_id,
      stage: f.stage === 'part2' ? 'part2' : 'part1',
      outfitIndex: f.outfit_index,
      storageKey: f.storage_key,
      originalFilename: f.original_filename,
      mimeType: f.mime_type,
      fileSize: f.file_size,
      uploadStatus:
        f.upload_status === 'expired' || f.upload_status === 'failed'
          ? f.upload_status
          : 'uploaded',
      uploadedAt: f.uploaded_at,
      retentionExpiresAt: f.retention_expires_at,
    })),
    pinterestLinks: links.map((l): PinterestLinkRecord => ({
      id: l.id,
      orderId: l.order_id,
      outfitIndex: l.outfit_index,
      url: l.url,
      label: l.label || 'Inspiration Board',
      createdAt: l.created_at,
    })),
    notes: notes.map((n): OrderNote => ({
      id: n.id,
      orderId: n.order_id,
      itemId: n.item_id,
      text: n.text,
      createdAt: n.created_at,
      updatedAt: n.updated_at,
    })),
    emailLogs: emails.map((e): EmailLogRecord => ({
      id: e.id,
      orderId: e.order_id,
      messageType: (e.message_type as EmailLogRecord['messageType']) || 'confirmation',
      recipient: e.recipient,
      status:
        e.status === 'sent' || e.status === 'failed' ? e.status : 'logged_local',
      errorMessage: e.error_message || undefined,
      idempotencyKey: e.idempotency_key,
      createdAt: e.created_at,
    })),
    auditEvents: audits.map((a): AuditEvent => ({
      id: a.id,
      orderId: a.order_id,
      action: a.action,
      summary: a.summary,
      actor:
        a.actor === 'system' || a.actor === 'customer' ? a.actor : 'owner',
      createdAt: a.created_at,
    })),
  };
}

export async function loadSingleOrderHydrated(
  db: D1DatabaseLike,
  orderId: string,
): Promise<OrderRecord | null> {
  const row = await db
    .prepare('SELECT * FROM orders WHERE id = ? LIMIT 1')
    .bind(orderId)
    .first<OrderRow>();
  if (!row) return null;

  const [responses, files, links, items, notes, emails, audits] = await Promise.all([
    db.prepare('SELECT * FROM questionnaire_responses WHERE order_id = ?').bind(orderId).all<QuestionnaireResponseRow>(),
    db.prepare('SELECT * FROM inspiration_files WHERE order_id = ? ORDER BY uploaded_at ASC').bind(orderId).all<InspirationFileRow>(),
    db.prepare('SELECT * FROM pinterest_links WHERE order_id = ? ORDER BY created_at ASC').bind(orderId).all<PinterestLinkRow>(),
    db.prepare('SELECT * FROM required_order_items WHERE order_id = ?').bind(orderId).all<RequiredOrderItemRow>(),
    db.prepare('SELECT * FROM order_notes WHERE order_id = ? ORDER BY created_at DESC').bind(orderId).all<OrderNoteRow>(),
    db.prepare('SELECT * FROM email_logs WHERE order_id = ? ORDER BY created_at DESC').bind(orderId).all<EmailLogRow>(),
    db.prepare('SELECT * FROM audit_events WHERE order_id = ? ORDER BY created_at DESC').bind(orderId).all<AuditEventRow>(),
  ]);

  return hydrateOrder(
    row,
    responses.results,
    files.results,
    links.results,
    items.results,
    notes.results,
    emails.results,
    audits.results,
  );
}

export async function loadOrderByTokenHash(
  db: D1DatabaseLike,
  tokenHash: string,
): Promise<OrderRecord | null> {
  const row = await db
    .prepare('SELECT id FROM orders WHERE questionnaire_token_hash = ? LIMIT 1')
    .bind(tokenHash)
    .first<{ id: string }>();
  if (!row) return null;
  return loadSingleOrderHydrated(db, row.id);
}

export async function loadAllOrdersHydrated(db: D1DatabaseLike): Promise<OrderRecord[]> {
  const [ordersRes, respRes, filesRes, linksRes, itemsRes, notesRes, emailsRes, auditsRes] =
    await Promise.all([
      db.prepare('SELECT * FROM orders ORDER BY paid_at DESC').all<OrderRow>(),
      db.prepare('SELECT * FROM questionnaire_responses').all<QuestionnaireResponseRow>(),
      db.prepare('SELECT * FROM inspiration_files ORDER BY uploaded_at ASC').all<InspirationFileRow>(),
      db.prepare('SELECT * FROM pinterest_links ORDER BY created_at ASC').all<PinterestLinkRow>(),
      db.prepare('SELECT * FROM required_order_items').all<RequiredOrderItemRow>(),
      db.prepare('SELECT * FROM order_notes ORDER BY created_at DESC').all<OrderNoteRow>(),
      db.prepare('SELECT * FROM email_logs ORDER BY created_at DESC').all<EmailLogRow>(),
      db.prepare('SELECT * FROM audit_events ORDER BY created_at DESC').all<AuditEventRow>(),
    ]);

  const groupByOrder = <T extends { order_id: string }>(rows: T[]) => {
    const map = new Map<string, T[]>();
    for (const r of rows) {
      const list = map.get(r.order_id);
      if (list) list.push(r);
      else map.set(r.order_id, [r]);
    }
    return map;
  };

  const respMap = groupByOrder(respRes.results);
  const filesMap = groupByOrder(filesRes.results);
  const linksMap = groupByOrder(linksRes.results);
  const itemsMap = groupByOrder(itemsRes.results);
  const notesMap = groupByOrder(notesRes.results);
  const emailsMap = groupByOrder(emailsRes.results);
  const auditsMap = groupByOrder(auditsRes.results);

  return ordersRes.results.map((row) =>
    hydrateOrder(
      row,
      respMap.get(row.id) || [],
      filesMap.get(row.id) || [],
      linksMap.get(row.id) || [],
      itemsMap.get(row.id) || [],
      notesMap.get(row.id) || [],
      emailsMap.get(row.id) || [],
      auditsMap.get(row.id) || [],
    ),
  );
}

export async function loadAllUnassignedItems(
  db: D1DatabaseLike,
): Promise<UnassignedSourcedItem[]> {
  const res = await db
    .prepare('SELECT * FROM unassigned_sourced_items ORDER BY created_at DESC')
    .all<UnassignedSourcedItemRow>();
  return res.results.map((u) => ({
    id: u.id,
    title: u.title,
    aesthetic: (u.aesthetic as AestheticId) || 'y2k',
    category: u.category === 'accessory' ? 'accessory' : 'clothing',
    size: u.size,
    note: u.note,
    assignedOrderId: u.assigned_order_id,
    assignedRequiredItemId: u.assigned_required_item_id,
    createdAt: u.created_at,
  }));
}

export async function getSetting(db: D1DatabaseLike, key: string): Promise<string | null> {
  const row = await db
    .prepare('SELECT value FROM app_settings WHERE key = ? LIMIT 1')
    .bind(key)
    .first<{ value: string }>();
  return row ? row.value : null;
}

export async function setSetting(db: D1DatabaseLike, key: string, value: string): Promise<void> {
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(key, value, now)
    .run();
}

export async function nextOrderNumber(db: D1DatabaseLike): Promise<string> {
  const current = await getSetting(db, 'order_sequence');
  const currentNum = current && Number.isFinite(Number(current)) ? Number(current) : 1000;
  const maxRow = await db
    .prepare(
      `SELECT MAX(CAST(SUBSTR(order_number, 5) AS INTEGER)) AS max_num
       FROM orders
       WHERE order_number LIKE 'SUB-%' AND SUBSTR(order_number, 5) GLOB '[0-9]*'`,
    )
    .first<{ max_num: number | null }>();
  const highestExisting =
    maxRow && typeof maxRow.max_num === 'number' && Number.isFinite(maxRow.max_num)
      ? maxRow.max_num
      : 1000;
  const nextNum = Math.max(currentNum, highestExisting, 1000) + 1;
  await setSetting(db, 'order_sequence', String(nextNum));
  return `SUB-${nextNum}`;
}

export async function appendAuditD1(
  db: D1DatabaseLike,
  orderId: string,
  action: string,
  summary: string,
  actor: AuditEvent['actor'] = 'owner',
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO audit_events (id, order_id, action, summary, actor, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(crypto.randomUUID(), orderId, action, summary, actor, new Date().toISOString())
    .run();
}
