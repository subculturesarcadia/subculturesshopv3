import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ImagePlus, Trash2 } from 'lucide-react';
import { AESTHETIC_META, formatPrice } from '../domain/catalog';
import type {
  AestheticId,
  CategoryPreferenceRank,
  OutfitPreferenceDraft,
  ProductFamily,
  QuestionnairePart1Answers,
  QuestionnairePart2Answers,
} from '../domain/types';

interface CustomerOrderView {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  productSnapshot: { productId: string; slug: string; name: string; family: ProductFamily };
  optionSnapshot: {
    optionId: string;
    label: string;
    priceCents: number;
    clothingCount: number;
    accessoryCount: number;
    outfitCount: number;
  };
  primaryAesthetic: AestheticId;
  styleBlend: AestheticId[];
  outfitCount: number;
  priceCents: number;
  paymentMode: 'stripe' | 'test_mode';
  paidAt: string;
  fulfillmentDueAt: string;
  part1Status: 'not_started' | 'in_progress' | 'submitted';
  part1SubmittedAt: string | null;
  part1Answers: QuestionnairePart1Answers | null;
  part2Status: 'not_started' | 'in_progress' | 'saved' | 'submitted' | 'skipped';
  part2LastSavedAt: string | null;
  part2SubmittedAt: string | null;
  part2Answers: QuestionnairePart2Answers | null;
  lateSubmission: boolean;
  isPastDue: boolean;
  uploadLimits: { perOutfit: number; totalMax: number };
  inspirationFiles: Array<{
    id: string;
    stage: 'part1' | 'part2';
    outfitIndex: number | null;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    uploadStatus: 'uploaded' | 'expired' | 'failed';
    uploadedAt: string;
  }>;
  pinterestLinks: Array<{ id: string; outfitIndex: number | null; url: string; label: string }>;
}

const TOP_SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', 'Other'];
const FIT_OPTIONS = ['Fitted', 'Relaxed', 'Oversized', 'Cropped', 'Loose', 'Varies by item'];
const COLOR_OPTIONS = [
  'Black',
  'Hot Pink',
  'Baby Pink',
  'Plum / Purple',
  'Burgundy / Oxblood',
  'Forest Green',
  'Moss / Olive',
  'Brown / Chocolate',
  'Cream / Ivory',
  'Dusty Mauve',
  'Denim Blue',
  'Silver / Grey',
];
const CLOTHING_ITEMS = [
  'Baby Tees',
  'Graphic / Band Tees',
  'Camis & Corset Tops',
  'Long Sleeves & Mesh',
  'Sweaters & Cardigans',
  'Jackets & Hoodies',
  'Jeans',
  'Skirts',
  'Shorts',
  'Dresses',
  'Soft Pants / Cargos',
];
const ACCESSORY_TYPES = [
  'Earrings',
  'Necklaces / Pendants',
  'Rings',
  'Belts',
  'Hair Clips / Accessories',
  'Bags',
  'Sunglasses',
  'Leg Warmers / Scarves',
];
const RANK_CATEGORIES = ['Tops', 'Skirts', 'Jeans', 'Soft Pants', 'Dresses', 'Jackets & Layers', 'Accessories'];

function defaultPart1(order: CustomerOrderView): QuestionnairePart1Answers {
  const outfits: OutfitPreferenceDraft[] = [];
  if (order.productSnapshot.family === 'outfit_bundle') {
    for (let i = 1; i <= Math.max(1, order.outfitCount); i++) {
      outfits.push({
        outfitIndex: i,
        aestheticDirection: AESTHETIC_META[order.primaryAesthetic].name,
        vibeNotes: '',
        pinterestUrl: '',
      });
    }
  }
  return {
    topSize: '',
    topSizeOther: '',
    bottomSize: '',
    shoeSize: '',
    fitPreferences: [],
    fitNotes: '',
    favoriteColors: [],
    favoriteColorsOther: '',
    dislikedColors: [],
    dislikedColorsOther: '',
    noGos: '',
    favoriteItems: [],
    favoriteItemsOther: '',
    primaryStyle: AESTHETIC_META[order.primaryAesthetic].name,
    secondaryStyles: order.styleBlend.map((s) => AESTHETIC_META[s].name),
    piercedEars: 'yes',
    piercedEarsNote: '',
    comfortDresses: 'depends',
    comfortDressWithShoesOrShawl: 'depends',
    comfortSkirts: 'yes',
    comfortJeans: 'yes',
    comfortSoftPants: 'yes',
    comfortShoesConsidered: 'no',
    outfitCoordinationStyle: 'cohesive',
    outfitSpecificNotes: outfits,
    jewelryMetalPreference: 'Silver',
    preferredAccessoryTypes: [],
    additionalComments: '',
    pinterestUrl: '',
  };
}

function defaultPart2(order: CustomerOrderView): QuestionnairePart2Answers {
  const outfits: OutfitPreferenceDraft[] = [];
  if (order.productSnapshot.family === 'outfit_bundle') {
    for (let i = 1; i <= Math.max(1, order.outfitCount); i++) {
      outfits.push({
        outfitIndex: i,
        aestheticDirection: AESTHETIC_META[order.primaryAesthetic].name,
        vibeNotes: '',
        pinterestUrl: '',
      });
    }
  }
  return {
    categoryRanks: RANK_CATEGORIES.map((category) => ({ category, preference: 'neutral' })),
    sliders: {
      fittedToOversized: 3,
      subtleToStatement: 3,
      classicToExperimental: 3,
      darkToColorful: 3,
    },
    secondaryAestheticBlend: '',
    patternMaterialLikes: '',
    patternMaterialDislikes: '',
    outfitDeepDive: outfits,
    freeTextNotes: '',
    pinterestUrl: '',
  };
}

export function OrderQuestionnairePage() {
  const { token } = useParams<{ token: string }>();
  const location = useLocation();
  const siblingOrders =
    (location.state as { siblingOrders?: Array<{ orderNumber: string; token: string; productName: string }> } | null)
      ?.siblingOrders ?? [];

  const [order, setOrder] = useState<CustomerOrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<'part1' | 'part2' | 'done'>('part1');
  const [part1, setPart1] = useState<QuestionnairePart1Answers | null>(null);
  const [part2, setPart2] = useState<QuestionnairePart2Answers | null>(null);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);

  const fetchOrder = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setLoadError(null);
    try {
      const resp = await fetch(`/api/questionnaire/${encodeURIComponent(token)}`);
      const data = (await resp.json()) as { order?: CustomerOrderView; error?: string };
      if (!resp.ok || !data.order) {
        setLoadError(data.error || 'Could not load this questionnaire session.');
        return;
      }
      setOrder(data.order);
      setPart1(data.order.part1Answers ?? defaultPart1(data.order));
      setPart2(data.order.part2Answers ?? defaultPart2(data.order));

      if (data.order.part1Status !== 'submitted') {
        setActiveView('part1');
      } else if (data.order.part2Status === 'submitted' || data.order.part2Status === 'skipped') {
        setActiveView('done');
      } else {
        setActiveView('part2');
      }
    } catch {
      setLoadError('Network error loading your order. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const toggleMulti = (arr: string[], value: string): string[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const handleUploadFile = async (
    file: File | undefined,
    stage: 'part1' | 'part2',
    outfitIndex: number | null,
  ) => {
    if (!file || !token) return;
    setFeedback(null);

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ kind: 'err', text: `"${file.name}" exceeds the 5 MB limit.` });
      return;
    }
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setFeedback({
        kind: 'err',
        text: 'Please upload a JPEG, PNG, WebP, or GIF image (if uploading from iPhone HEIC, convert or screenshot to JPEG/PNG).',
      });
      return;
    }

    const slotKey = `${stage}-${outfitIndex ?? 'all'}`;
    setUploadingSlot(slotKey);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });

      const resp = await fetch(`/api/questionnaire/${encodeURIComponent(token)}/uploads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64,
          stage,
          outfitIndex,
        }),
      });
      const data = (await resp.json()) as { ok?: boolean; file?: CustomerOrderView['inspirationFiles'][number]; error?: string };
      if (!resp.ok || !data.file) {
        setFeedback({ kind: 'err', text: data.error || 'Upload failed.' });
        return;
      }
      setOrder((prev) =>
        prev ? { ...prev, inspirationFiles: [...prev.inspirationFiles, data.file!] } : prev,
      );
      setFeedback({ kind: 'ok', text: `Uploaded "${file.name}" privately to your order.` });
    } catch {
      setFeedback({ kind: 'err', text: 'Upload failed due to a network error. Please try again.' });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleDeleteUpload = async (fileId: string) => {
    if (!token) return;
    const resp = await fetch(`/api/questionnaire/${encodeURIComponent(token)}/uploads/${fileId}`, {
      method: 'DELETE',
    });
    if (resp.ok) {
      setOrder((prev) =>
        prev ? { ...prev, inspirationFiles: prev.inspirationFiles.filter((f) => f.id !== fileId) } : prev,
      );
    }
  };

  const submitPart1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !part1) return;
    setSaving(true);
    setFeedback(null);
    try {
      const resp = await fetch(`/api/questionnaire/${encodeURIComponent(token)}/part1`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: part1 }),
      });
      const data = (await resp.json()) as { ok?: boolean; order?: CustomerOrderView; error?: string };
      if (!resp.ok || !data.order) {
        setFeedback({ kind: 'err', text: data.error || 'Please check required fields.' });
        return;
      }
      setOrder(data.order);
      setActiveView('part2');
      setFeedback({
        kind: 'ok',
        text: 'Part 1 saved! You can now add optional extra details below, save for later, or skip.',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setFeedback({ kind: 'err', text: 'Could not save Part 1. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  const submitPart2 = async (mode: 'save' | 'submit' | 'skip') => {
    if (!token || !part2) return;
    setSaving(true);
    setFeedback(null);
    try {
      const resp = await fetch(`/api/questionnaire/${encodeURIComponent(token)}/part2`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, answers: part2 }),
      });
      const data = (await resp.json()) as { ok?: boolean; order?: CustomerOrderView; error?: string };
      if (!resp.ok || !data.order) {
        setFeedback({ kind: 'err', text: data.error || 'Could not save Part 2.' });
        return;
      }
      setOrder(data.order);
      if (mode === 'save') {
        setFeedback({
          kind: 'ok',
          text: `Progress saved! Use Order #${data.order.orderNumber} and your email at "Find My Questionnaire" anytime to finish Part 2.`,
        });
      } else {
        setActiveView('done');
        setFeedback({
          kind: 'ok',
          text:
            mode === 'skip'
              ? 'Part 2 skipped — your order is ready for curation using your Part 1 answers!'
              : 'All done! Thank you for sharing your extra customization details.',
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch {
      setFeedback({ kind: 'err', text: 'Could not save Part 2. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
        Loading your order and questionnaire...
      </div>
    );
  }

  if (loadError || !order || !part1 || !part2) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-theme-display text-3xl font-bold">Questionnaire Link Unavailable</h1>
        <p className="mt-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
          {loadError || 'We could not open this questionnaire session.'}
        </p>
        <Link
          to="/retrieve-order"
          className="theme-btn-primary mt-6 inline-flex items-center px-6 py-3 text-sm font-semibold"
        >
          Retrieve Questionnaire with Order Number
        </Link>
      </div>
    );
  }

  const isOutfitBundle = order.productSnapshot.family === 'outfit_bundle';
  const isAccessoryBundle = order.productSnapshot.family === 'accessory_bundle';

  const renderUploadBlock = (stage: 'part1' | 'part2', outfitIndex: number | null) => {
    const slotFiles = order.inspirationFiles.filter(
      (f) => f.uploadStatus === 'uploaded' && f.outfitIndex === outfitIndex,
    );
    const maxForSlot = order.uploadLimits.perOutfit;
    const slotKey = `${stage}-${outfitIndex ?? 'all'}`;
    const isUploading = uploadingSlot === slotKey;

    return (
      <div
        key={slotKey}
        className="border p-4"
        style={{
          backgroundColor: 'var(--bg-surface-alt)',
          borderColor: 'var(--border-subtle)',
          borderRadius: 'var(--radius-btn)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold">
              {outfitIndex !== null
                ? `Outfit ${outfitIndex} Inspiration Photos (Optional)`
                : 'Inspiration Photos (Optional)'}
            </p>
            <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {slotFiles.length}/{maxForSlot} uploaded · JPEG, PNG, WebP or GIF up to 5 MB · Private
              to owner &amp; deleted 30 days after fulfillment
            </p>
          </div>

          {slotFiles.length < maxForSlot && (
            <label className="theme-btn-primary inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-semibold">
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isUploading ? 'Uploading...' : 'Add Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                disabled={isUploading}
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  void handleUploadFile(f, stage, outfitIndex);
                }}
              />
            </label>
          )}
        </div>

        {slotFiles.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {slotFiles.map((f) => (
              <li
                key={f.id}
                className="flex items-center justify-between border px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              >
                <span className="truncate font-medium">
                  {f.originalFilename} ({Math.max(1, Math.round(f.fileSize / 1024))} KB)
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteUpload(f.id)}
                  aria-label={`Remove ${f.originalFilename}`}
                  className="ml-3 inline-flex items-center gap-1 text-xs hover:underline"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Order Confirmation Banner */}
      <section className="theme-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--accent)' }}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Order Confirmed · {order.paymentMode === 'stripe' ? 'Paid via Stripe' : 'Test Mode Order Recorded'}</span>
            </div>
            <h1 className="font-theme-display mt-2 text-2xl font-bold sm:text-3xl">
              Order <span className="font-tabular">{order.orderNumber}</span>
            </h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {order.productSnapshot.name} — {order.optionSnapshot.label} ({formatPrice(order.priceCents)}) ·{' '}
              {AESTHETIC_META[order.primaryAesthetic].name}
              {order.styleBlend.length > 0
                ? ` + ${order.styleBlend.map((b) => AESTHETIC_META[b].name).join(' / ')}`
                : ''}
            </p>
          </div>

          <div className="text-left text-xs sm:text-right" style={{ color: 'var(--text-muted)' }}>
            <div>Target Fulfillment Date</div>
            <div className="font-tabular mt-0.5 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {new Date(order.fulfillmentDueAt).toLocaleDateString()} (21 days)
            </div>
          </div>
        </div>

        <p
          className="mt-4 border-t pt-4 text-xs leading-relaxed"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          Save your order number (<strong className="font-tabular">{order.orderNumber}</strong>). If
          you close this tab, visit{' '}
          <Link to="/retrieve-order" className="underline">
            Find My Questionnaire
          </Link>{' '}
          with your order number and email ({order.customerEmail}) to resume right where you left off.
        </p>

        {siblingOrders.length > 0 && (
          <div className="mt-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Additional bundle(s) in your checkout:{' '}
            {siblingOrders.map((s) => (
              <Link
                key={s.token}
                to={`/order-confirmation/${s.token}`}
                className="ml-2 font-semibold underline"
              >
                {s.orderNumber} ({s.productName})
              </Link>
            ))}
          </div>
        )}

        {/* Stage Progress Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveView('part1')}
            className="border px-3.5 py-2 text-xs font-semibold"
            style={{
              borderColor: activeView === 'part1' ? 'var(--accent)' : 'var(--border-subtle)',
              backgroundColor: activeView === 'part1' ? 'var(--accent-soft)' : 'transparent',
              borderRadius: 'var(--radius-btn)',
            }}
          >
            1. Essential Questionnaire {order.part1Status === 'submitted' ? '✓' : ''}
          </button>
          <button
            type="button"
            disabled={order.part1Status !== 'submitted'}
            onClick={() => setActiveView('part2')}
            className="border px-3.5 py-2 text-xs font-semibold disabled:opacity-45"
            style={{
              borderColor: activeView === 'part2' ? 'var(--accent)' : 'var(--border-subtle)',
              backgroundColor: activeView === 'part2' ? 'var(--accent-soft)' : 'transparent',
              borderRadius: 'var(--radius-btn)',
            }}
          >
            2. Optional Extra Customization{' '}
            {order.part2Status === 'submitted'
              ? '✓'
              : order.part2Status === 'saved'
                ? '(Saved)'
                : order.part2Status === 'skipped'
                  ? '(Skipped)'
                  : ''}
          </button>
        </div>
      </section>

      {/* Late Submission Warning */}
      {order.isPastDue && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 border border-amber-500/60 bg-amber-500/10 p-4 text-xs leading-relaxed"
          style={{ borderRadius: 'var(--radius-card)' }}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <div>
            <strong>Late Questionnaire Notice:</strong> This order is past its 21-day fulfillment due
            date. You can still submit your preferences below, and we will preserve them for the
            curator—however, new notes may not be applicable to pieces that have already been sourced.
          </div>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="mt-5 border px-4 py-3 text-sm"
          style={{
            borderColor: feedback.kind === 'ok' ? 'var(--accent)' : '#dc2626',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-btn)',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* ==================== PART 1: ESSENTIAL QUESTIONNAIRE ==================== */}
      {activeView === 'part1' && (
        <form onSubmit={submitPart1} className="theme-card mt-6 space-y-6 p-6 sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              Part 1 of 2 · Essential Curation Info
            </p>
            <h2 className="font-theme-display mt-1 text-2xl font-bold">
              Tell Us Your Sizes, Style &amp; Hard No-Gos
            </h2>
            <p className="mt-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              These answers go directly to the curator so every sourced piece fits your wardrobe.
            </p>
          </div>

          {/* Clothing Sizes (for Style & Outfit Bundles) */}
          {!isAccessoryBundle && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="p1-top" className="block text-xs font-semibold">
                  Top Size *
                </label>
                <select
                  id="p1-top"
                  required
                  value={part1.topSize}
                  onChange={(e) => setPart1({ ...part1, topSize: e.target.value })}
                  className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                >
                  <option value="">Select top size...</option>
                  {TOP_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {part1.topSize === 'Other' && (
                  <input
                    placeholder="Explain top sizing..."
                    value={part1.topSizeOther ?? ''}
                    onChange={(e) => setPart1({ ...part1, topSizeOther: e.target.value })}
                    className="mt-2 w-full border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface-alt)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-btn)',
                    }}
                  />
                )}
              </div>

              <div>
                <label htmlFor="p1-bottom" className="block text-xs font-semibold">
                  Bottom Size * (e.g. M, 28&quot; waist, US 6/8 — clarify brand fit)
                </label>
                <input
                  id="p1-bottom"
                  required
                  placeholder='e.g. US 6 / 28" waist, medium in skirts'
                  value={part1.bottomSize}
                  onChange={(e) => setPart1({ ...part1, bottomSize: e.target.value })}
                  className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                />
              </div>
            </div>
          )}

          {/* Fit Preferences */}
          {!isAccessoryBundle && (
            <div>
              <span className="block text-xs font-semibold">Preferred Fits (choose any)</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {FIT_OPTIONS.map((fit) => {
                  const selected = part1.fitPreferences.includes(fit);
                  return (
                    <button
                      key={fit}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setPart1({ ...part1, fitPreferences: toggleMulti(part1.fitPreferences, fit) })
                      }
                      className="border px-3 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                        borderRadius: 'var(--radius-btn)',
                      }}
                    >
                      {fit}
                    </button>
                  );
                })}
              </div>
              <input
                placeholder="Optional fit notes (e.g. fitted tops, baggy jeans)"
                value={part1.fitNotes ?? ''}
                onChange={(e) => setPart1({ ...part1, fitNotes: e.target.value })}
                className="mt-2.5 w-full border px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>
          )}

          {/* Favorite & Disliked Colors */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold">Favorite Colors</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COLOR_OPTIONS.map((c) => {
                  const selected = part1.favoriteColors.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setPart1({ ...part1, favoriteColors: toggleMulti(part1.favoriteColors, c) })
                      }
                      className="border px-2.5 py-1 text-xs"
                      style={{
                        borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                        borderRadius: 'var(--radius-btn)',
                      }}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
              <input
                placeholder="Other favorite colors..."
                value={part1.favoriteColorsOther ?? ''}
                onChange={(e) => setPart1({ ...part1, favoriteColorsOther: e.target.value })}
                className="mt-2 w-full border px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>

            <div>
              <span className="block text-xs font-semibold">Disliked Colors</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COLOR_OPTIONS.map((c) => {
                  const selected = part1.dislikedColors.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setPart1({ ...part1, dislikedColors: toggleMulti(part1.dislikedColors, c) })
                      }
                      className="border px-2.5 py-1 text-xs"
                      style={{
                        borderColor: selected ? '#dc2626' : 'var(--border-subtle)',
                        backgroundColor: selected ? 'rgba(220,38,38,0.14)' : 'transparent',
                        borderRadius: 'var(--radius-btn)',
                      }}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
              <input
                placeholder="Other colors to avoid..."
                value={part1.dislikedColorsOther ?? ''}
                onChange={(e) => setPart1({ ...part1, dislikedColorsOther: e.target.value })}
                className="mt-2 w-full border px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>
          </div>

          {/* Absolute No-Gos (Prominent & Visible) */}
          <div>
            <label htmlFor="p1-nogos" className="block text-xs font-bold">
              Absolute No-Gos (Items, cuts, patterns, materials, or vibes you do NOT want)
            </label>
            <textarea
              id="p1-nogos"
              rows={3}
              placeholder="e.g. No low-rise jeans, no wool/itchy fabrics, no neon yellow, no animal print..."
              value={part1.noGos}
              onChange={(e) => setPart1({ ...part1, noGos: e.target.value })}
              className="mt-1.5 w-full border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-strong)',
                borderRadius: 'var(--radius-btn)',
              }}
            />
          </div>

          {/* Favorite Clothing or Accessory Types */}
          {!isAccessoryBundle ? (
            <div>
              <span className="block text-xs font-semibold">Favorite Clothing Categories</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {CLOTHING_ITEMS.map((item) => {
                  const selected = part1.favoriteItems.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setPart1({ ...part1, favoriteItems: toggleMulti(part1.favoriteItems, item) })
                      }
                      className="border px-3 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                        backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                        borderRadius: 'var(--radius-btn)',
                      }}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <span className="block text-xs font-semibold">Preferred Accessory Categories</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ACCESSORY_TYPES.map((acc) => {
                    const selected = (part1.preferredAccessoryTypes ?? []).includes(acc);
                    return (
                      <button
                        key={acc}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setPart1({
                            ...part1,
                            preferredAccessoryTypes: toggleMulti(part1.preferredAccessoryTypes ?? [], acc),
                          })
                        }
                        className="border px-3 py-1.5 text-xs font-medium"
                        style={{
                          borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                          backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                          borderRadius: 'var(--radius-btn)',
                        }}
                      >
                        {acc}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label htmlFor="p1-metal" className="block text-xs font-semibold">
                  Jewelry Metal / Finish Preference
                </label>
                <input
                  id="p1-metal"
                  placeholder="e.g. Silver only, antique brass, mixed metals..."
                  value={part1.jewelryMetalPreference ?? ''}
                  onChange={(e) => setPart1({ ...part1, jewelryMetalPreference: e.target.value })}
                  className="mt-1.5 w-full border px-3 py-2 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                />
              </div>
            </div>
          )}

          {/* Pierced Ears */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p1-ears" className="block text-xs font-semibold">
                Do you have pierced ears? *
              </label>
              <select
                id="p1-ears"
                value={part1.piercedEars}
                onChange={(e) =>
                  setPart1({ ...part1, piercedEars: e.target.value as 'yes' | 'no' | 'other' })
                }
                className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              >
                <option value="yes">Yes — pierced ears</option>
                <option value="no">No — not pierced</option>
                <option value="other">Other / explain (e.g. sensitive metals, stretched)</option>
              </select>
            </div>
            <div>
              <label htmlFor="p1-ears-note" className="block text-xs font-semibold">
                Earring / Jewelry Preference Note
              </label>
              <input
                id="p1-ears-note"
                placeholder="e.g. Love dangly earrings, or prefer necklaces only"
                value={part1.piercedEarsNote ?? ''}
                onChange={(e) => setPart1({ ...part1, piercedEarsNote: e.target.value })}
                className="mt-1.5 w-full border px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>
          </div>

          {/* OUTFIT BUNDLE SPECIFIC COMFORT QUESTIONS */}
          {isOutfitBundle && (
            <div
              className="space-y-4 border-t pt-5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <h3 className="text-sm font-bold">Outfit Bundle Comfort &amp; Combination Choices</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ['comfortDresses', 'Comfortable with dresses?'],
                    ['comfortDressWithShoesOrShawl', 'Comfortable with a dress + shoes or dress + shawl look?'],
                    ['comfortSkirts', 'Comfortable with skirts?'],
                    ['comfortJeans', 'Comfortable with jeans?'],
                    ['comfortSoftPants', 'Comfortable with soft pants / cargos?'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label htmlFor={`p1-${field}`} className="block text-xs font-semibold">
                      {label}
                    </label>
                    <select
                      id={`p1-${field}`}
                      value={part1[field] ?? 'depends'}
                      onChange={(e) =>
                        setPart1({ ...part1, [field]: e.target.value as 'yes' | 'no' | 'depends' })
                      }
                      className="mt-1.5 w-full border px-3 py-2 text-sm"
                      style={{
                        backgroundColor: 'var(--bg-surface-alt)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: 'var(--radius-btn)',
                      }}
                    >
                      <option value="yes">Yes</option>
                      <option value="depends">Depends on style / fit</option>
                      <option value="no">No — please skip</option>
                    </select>
                  </div>
                ))}

                <div>
                  <label htmlFor="p1-shoes" className="block text-xs font-semibold">
                    Open to shoes being considered as an outfit piece?
                  </label>
                  <select
                    id="p1-shoes"
                    value={part1.comfortShoesConsidered ?? 'no'}
                    onChange={(e) =>
                      setPart1({ ...part1, comfortShoesConsidered: e.target.value as 'yes' | 'no' })
                    }
                    className="mt-1.5 w-full border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface-alt)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-btn)',
                    }}
                  >
                    <option value="no">No shoes</option>
                    <option value="yes">Yes — shoes may be considered</option>
                  </select>
                  <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Note: Saying yes allows shoes to be considered—it does not guarantee shoes will
                    be included.
                  </p>
                </div>
              </div>

              {part1.comfortShoesConsidered === 'yes' && (
                <div>
                  <label htmlFor="p1-shoesize" className="block text-xs font-semibold">
                    Shoe Size (if open to shoes)
                  </label>
                  <input
                    id="p1-shoesize"
                    placeholder="e.g. US Women's 8 / EU 39"
                    value={part1.shoeSize ?? ''}
                    onChange={(e) => setPart1({ ...part1, shoeSize: e.target.value })}
                    className="mt-1.5 w-full max-w-xs border px-3 py-2 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-surface-alt)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 'var(--radius-btn)',
                    }}
                  />
                </div>
              )}

              {/* Per-Outfit Notes, Pinterest Links & Per-Outfit Inspiration Uploads */}
              <div className="space-y-4 pt-2">
                {(part1.outfitSpecificNotes ?? []).map((draft, idx) => (
                  <div
                    key={draft.outfitIndex}
                    className="space-y-3 border p-4"
                    style={{
                      borderColor: 'var(--border-strong)',
                      borderRadius: 'var(--radius-card)',
                    }}
                  >
                    <h4 className="text-sm font-bold">Outfit {draft.outfitIndex} Direction</h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold">
                          Aesthetic / Blend for Outfit {draft.outfitIndex}
                        </label>
                        <input
                          value={draft.aestheticDirection}
                          onChange={(e) => {
                            const updated = [...(part1.outfitSpecificNotes ?? [])];
                            updated[idx] = { ...draft, aestheticDirection: e.target.value };
                            setPart1({ ...part1, outfitSpecificNotes: updated });
                          }}
                          className="mt-1 w-full border px-3 py-2 text-sm"
                          style={{
                            backgroundColor: 'var(--bg-surface-alt)',
                            borderColor: 'var(--border-subtle)',
                            borderRadius: 'var(--radius-btn)',
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold">
                          Outfit {draft.outfitIndex} Pinterest Board URL (optional)
                        </label>
                        <input
                          type="url"
                          placeholder="https://pinterest.com/..."
                          value={draft.pinterestUrl ?? ''}
                          onChange={(e) => {
                            const updated = [...(part1.outfitSpecificNotes ?? [])];
                            updated[idx] = { ...draft, pinterestUrl: e.target.value };
                            setPart1({ ...part1, outfitSpecificNotes: updated });
                          }}
                          className="mt-1 w-full border px-3 py-2 text-sm"
                          style={{
                            backgroundColor: 'var(--bg-surface-alt)',
                            borderColor: 'var(--border-subtle)',
                            borderRadius: 'var(--radius-btn)',
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold">
                        Styling Notes for Outfit {draft.outfitIndex}
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Describe silhouette, vibe, occasion, or specific pieces you love for this outfit..."
                        value={draft.vibeNotes}
                        onChange={(e) => {
                          const updated = [...(part1.outfitSpecificNotes ?? [])];
                          updated[idx] = { ...draft, vibeNotes: e.target.value };
                          setPart1({ ...part1, outfitSpecificNotes: updated });
                        }}
                        className="mt-1 w-full border px-3 py-2 text-sm"
                        style={{
                          backgroundColor: 'var(--bg-surface-alt)',
                          borderColor: 'var(--border-subtle)',
                          borderRadius: 'var(--radius-btn)',
                        }}
                      />
                    </div>
                    {renderUploadBlock('part1', draft.outfitIndex)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Style / Accessory Bundle Inspiration Uploads & Overall Pinterest Board */}
          {!isOutfitBundle && renderUploadBlock('part1', null)}

          <div>
            <label htmlFor="p1-pinterest" className="block text-xs font-semibold">
              Overall Pinterest Board Link (optional)
            </label>
            <input
              id="p1-pinterest"
              type="url"
              placeholder="https://pinterest.com/yourboard"
              value={part1.pinterestUrl ?? ''}
              onChange={(e) => setPart1({ ...part1, pinterestUrl: e.target.value })}
              className="mt-1.5 w-full border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-btn)',
              }}
            />
          </div>

          <div>
            <label htmlFor="p1-comments" className="block text-xs font-semibold">
              Additional Comments or Personal Style Notes
            </label>
            <textarea
              id="p1-comments"
              rows={3}
              placeholder="Share favorite 2000s icons, bands, comfort notes, or anything else that helps us curate..."
              value={part1.additionalComments}
              onChange={(e) => setPart1({ ...part1, additionalComments: e.target.value })}
              className="mt-1.5 w-full border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
                borderRadius: 'var(--radius-btn)',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="theme-btn-primary w-full py-3.5 text-sm font-semibold sm:w-auto sm:px-8"
          >
            {saving ? 'Saving Part 1...' : 'Submit Part 1 & Continue'}
          </button>
        </form>
      )}

      {/* ==================== PART 2: OPTIONAL ENHANCED CUSTOMIZATION ==================== */}
      {activeView === 'part2' && (
        <section className="theme-card mt-6 space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                Part 2 of 2 · Optional Enhanced Customization
              </p>
              <h2 className="font-theme-display mt-1 text-2xl font-bold sm:text-3xl">
                Help us customize your bundle more!
              </h2>
              <p className="mt-1.5 max-w-xl text-sm" style={{ color: 'var(--text-secondary)' }}>
                This section is completely optional—your order already has everything needed from
                Part 1. Add deeper rankings below, save to finish later, or skip anytime.
              </p>
            </div>

            {/* Highly Visible Save & Come Back Later + Skip Controls Near Top */}
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => submitPart2('save')}
                className="theme-btn-primary px-4 py-2.5 text-xs font-semibold whitespace-nowrap"
              >
                Save &amp; Come Back Later
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => submitPart2('skip')}
                className="border px-4 py-2.5 text-xs font-semibold whitespace-nowrap hover:opacity-80"
                style={{
                  borderColor: 'var(--border-strong)',
                  borderRadius: 'var(--radius-btn)',
                }}
              >
                Skip Optional Part 2
              </button>
            </div>
          </div>

          {/* Primary / Secondary / Avoid Category Ranking */}
          <div>
            <h3 className="text-sm font-bold">Category Preference Ranking</h3>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Mark your Primary favorites, Secondary likes, or categories to Avoid.
            </p>
            <div className="mt-3 space-y-2">
              {part2.categoryRanks.map((row, idx) => (
                <div
                  key={row.category}
                  className="flex flex-wrap items-center justify-between gap-2 border px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 'var(--radius-btn)',
                  }}
                >
                  <span className="font-semibold">{row.category}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(['primary', 'secondary', 'neutral', 'avoid'] as const).map((pref) => {
                      const active = row.preference === pref;
                      return (
                        <button
                          key={pref}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            const nextRanks: CategoryPreferenceRank[] = [...part2.categoryRanks];
                            nextRanks[idx] = { ...row, preference: pref };
                            setPart2({ ...part2, categoryRanks: nextRanks });
                          }}
                          className="border px-2.5 py-1 text-[11px] font-semibold capitalize"
                          style={{
                            borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                            backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                            borderRadius: 'var(--radius-btn)',
                          }}
                        >
                          {pref}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Style Nuance Sliders */}
          <div className="grid gap-5 sm:grid-cols-2">
            {(
              [
                ['fittedToOversized', 'Fitted', 'Oversized'],
                ['subtleToStatement', 'Subtle & Wearable', 'Bold Statement'],
                ['classicToExperimental', 'Classic Aesthetic', 'Experimental Mix'],
                ['darkToColorful', 'Darker Tones', 'Brighter Accents'],
              ] as const
            ).map(([key, left, right]) => (
              <div
                key={key}
                className="border p-3.5"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              >
                <div className="flex justify-between text-xs font-semibold">
                  <span>{left}</span>
                  <span className="font-tabular" style={{ color: 'var(--accent)' }}>
                    {part2.sliders[key]} / 5
                  </span>
                  <span>{right}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={part2.sliders[key]}
                  aria-label={`${left} to ${right}`}
                  onChange={(e) =>
                    setPart2({
                      ...part2,
                      sliders: { ...part2.sliders, [key]: Number(e.target.value) },
                    })
                  }
                  className="mt-2.5 w-full accent-current"
                />
              </div>
            ))}
          </div>

          {/* Patterns, Materials & Style Blend */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p2-likes" className="block text-xs font-semibold">
                Patterns &amp; Materials You Love
              </label>
              <input
                id="p2-likes"
                placeholder="e.g. Lace, plaid, velour, distressed denim, mesh, corduroy..."
                value={part2.patternMaterialLikes}
                onChange={(e) => setPart2({ ...part2, patternMaterialLikes: e.target.value })}
                className="mt-1.5 w-full border px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>
            <div>
              <label htmlFor="p2-dislikes" className="block text-xs font-semibold">
                Patterns &amp; Materials to Skip
              </label>
              <input
                id="p2-dislikes"
                placeholder="e.g. Sequins, itchy wool, stiff polyester..."
                value={part2.patternMaterialDislikes}
                onChange={(e) => setPart2({ ...part2, patternMaterialDislikes: e.target.value })}
                className="mt-1.5 w-full border px-3 py-2 text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  borderRadius: 'var(--radius-btn)',
                }}
              />
            </div>
          </div>

          {/* Always-Visible Free-Text Customization Field */}
          <div>
            <label htmlFor="p2-freetext" className="block text-xs font-bold">
              Anything Else in Your Own Words
            </label>
            <textarea
              id="p2-freetext"
              rows={4}
              placeholder='e.g. "I like longer skirts, nothing too formal—love worn-in earth tones with silver hardware."'
              value={part2.freeTextNotes}
              onChange={(e) => setPart2({ ...part2, freeTextNotes: e.target.value })}
              className="mt-1.5 w-full border px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-strong)',
                borderRadius: 'var(--radius-btn)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => submitPart2('submit')}
              className="theme-btn-primary px-6 py-3 text-sm font-semibold"
            >
              {saving ? 'Submitting...' : 'Submit Optional Part 2'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => submitPart2('save')}
              className="border px-5 py-3 text-sm font-semibold"
              style={{
                borderColor: 'var(--border-strong)',
                borderRadius: 'var(--radius-btn)',
              }}
            >
              Save &amp; Come Back Later
            </button>
          </div>
        </section>
      )}

      {/* ==================== COMPLETED STATE ==================== */}
      {activeView === 'done' && (
        <section className="theme-card mt-6 p-6 sm:p-8">
          <h2 className="font-theme-display text-2xl font-bold">You&apos;re All Set!</h2>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            We have your Part 1 essential curation answers on file for Order{' '}
            <strong className="font-tabular">{order.orderNumber}</strong>
            {order.part2Status === 'submitted'
              ? ', along with your optional Part 2 customization details.'
              : '. You skipped optional Part 2—if you ever want to add extra details before we finish sourcing, you can reopen it below.'}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setActiveView('part2')}
              className="border px-4 py-2.5 text-xs font-semibold"
              style={{
                borderColor: 'var(--border-strong)',
                borderRadius: 'var(--radius-btn)',
              }}
            >
              {order.part2Status === 'submitted' ? 'Review / Update Part 2' : 'Open Optional Part 2'}
            </button>
            <Link to="/shop" className="theme-btn-primary px-5 py-2.5 text-xs font-semibold">
              Back to Storefront
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
