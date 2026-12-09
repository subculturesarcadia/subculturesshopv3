import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  PackageCheck,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AESTHETIC_META, formatPrice } from '../../domain/catalog';
import { formatDeadlineLabel, formatFulfillmentStageLabel } from '../../domain/rules';
import type {
  AestheticId,
  DeadlineIndicator,
  InspirationFileRecord,
  OrderRecord,
  RequiredOrderItem,
} from '../../domain/types';

interface OrderDetailPayload {
  order: OrderRecord;
  deadline: { indicator: DeadlineIndicator; daysRemaining: number; daysOverdue: number };
  progress: {
    clothingObtained: number;
    clothingRequired: number;
    accessoriesObtained: number;
    accessoriesRequired: number;
    allObtained: boolean;
  };
}

function AuthorizedImageThumb({
  file,
  onOpen,
}: {
  file: InspirationFileRecord;
  onOpen: (blobUrl: string) => void;
}) {
  const { authFetch } = useAdminAuth();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'expired' | 'error'>(
    file.uploadStatus === 'expired' ? 'expired' : 'loading',
  );

  useEffect(() => {
    if (file.uploadStatus !== 'uploaded') {
      setStatus(file.uploadStatus === 'expired' ? 'expired' : 'error');
      return;
    }
    let objectUrl: string | null = null;
    let active = true;
    authFetch(`/api/admin/images/${file.id}`)
      .then(async (resp) => {
        if (resp.status === 410) {
          if (active) setStatus('expired');
          return;
        }
        if (!resp.ok) throw new Error('Image fetch failed');
        const blob = await resp.blob();
        objectUrl = URL.createObjectURL(blob);
        if (active) {
          setBlobUrl(objectUrl);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [authFetch, file.id, file.uploadStatus]);

  if (status === 'expired') {
    return (
      <div className="flex aspect-square flex-col items-center justify-center rounded border border-slate-700 bg-[#0F1115] p-3 text-center text-[11px] text-slate-400">
        <span>Image Expired</span>
        <span className="mt-1 text-[10px] text-slate-500">Removed after 30-day retention</span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex aspect-square flex-col items-center justify-center rounded border border-red-500/40 bg-red-500/10 p-3 text-center text-[11px] text-red-300">
        <span>Unavailable</span>
        <span className="mt-1 truncate text-[10px]">{file.originalFilename}</span>
      </div>
    );
  }

  if (status === 'loading' || !blobUrl) {
    return (
      <div className="flex aspect-square items-center justify-center rounded border border-slate-800 bg-[#0F1115] text-xs text-slate-500">
        Loading...
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(blobUrl)}
      aria-label={`Inspect uploaded inspiration image ${file.originalFilename}`}
      className="group relative aspect-square overflow-hidden rounded border border-slate-700 bg-black text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <img
        src={blobUrl}
        alt={file.originalFilename}
        className="h-full w-full object-cover transition-transform group-hover:scale-105"
      />
      <div className="absolute inset-x-0 bottom-0 bg-black/75 px-2 py-1 text-[10px] text-slate-200 truncate">
        {file.originalFilename}
      </div>
    </button>
  );
}

export function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const fromShop = searchParams.get('from') === 'shop';
  const { authFetch } = useAdminAuth();

  const [payload, setPayload] = useState<OrderDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add new required item form
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItemCategory, setNewItemCategory] = useState<'clothing' | 'accessory'>('clothing');
  const [newItemType, setNewItemType] = useState('');
  const [newItemSize, setNewItemSize] = useState('');
  const [newItemOutfit, setNewItemOutfit] = useState<string>('');
  const [newItemDesc, setNewItemDesc] = useState('');

  // Order note form
  const [orderNoteText, setOrderNoteText] = useState('');

  // Fulfillment modal
  const [fulfillOpen, setFulfillOpen] = useState(false);
  const [carrier, setCarrier] = useState('USPS');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [fulfilling, setFulfilling] = useState(false);

  // Lightbox state
  const [lightbox, setLightbox] = useState<{
    items: Array<{ file: InspirationFileRecord; url: string }>;
    index: number;
  } | null>(null);

  const [savingItemId, setSavingItemId] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const resp = await authFetch(`/api/admin/orders/${id}`);
      const json = (await resp.json()) as OrderDetailPayload & { error?: string };
      if (!resp.ok || !json.order) {
        setError(json.error || 'Could not load order.');
        return;
      }
      setPayload(json);
    } catch {
      setError('Network error loading order.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const copyAddress = async () => {
    if (!payload) return;
    const s = payload.order.shipping;
    const formatted = [
      s.recipientName,
      s.line1,
      s.line2,
      `${s.city}, ${s.state} ${s.postalCode}`,
      s.country,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(formatted);
      showToast('Shipping address copied to clipboard.');
    } catch {
      showToast('Could not copy automatically—select the address text directly.');
    }
  };

  const toggleItemObtained = async (item: RequiredOrderItem) => {
    if (!payload) return;
    setSavingItemId(item.id);
    const nextStatus = item.acquisitionStatus === 'obtained' ? 'needed' : 'obtained';
    try {
      const resp = await authFetch(`/api/admin/orders/${payload.order.id}/items/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acquisitionStatus: nextStatus }),
      });
      if (!resp.ok) throw new Error('Save failed');
      await loadOrder();
      showToast(
        nextStatus === 'obtained'
          ? `Marked "${item.itemType}" obtained.`
          : `Reverted "${item.itemType}" to needed.`,
      );
    } catch {
      showToast('Failed to update item state. Please retry.');
    } finally {
      setSavingItemId(null);
    }
  };

  const updateItemField = async (
    itemId: string,
    patch: Partial<Pick<RequiredOrderItem, 'itemType' | 'size' | 'privateNote'>>,
  ) => {
    if (!payload) return;
    setSavingItemId(itemId);
    try {
      const resp = await authFetch(`/api/admin/orders/${payload.order.id}/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!resp.ok) throw new Error('Save failed');
      await loadOrder();
      showToast('Item updated.');
    } catch {
      showToast('Failed to save item update.');
    } finally {
      setSavingItemId(null);
    }
  };

  const removeItem = async (item: RequiredOrderItem) => {
    if (!payload) return;
    if (!window.confirm(`Remove required item "${item.itemType}" from this checklist?`)) return;
    const resp = await authFetch(`/api/admin/orders/${payload.order.id}/items/${item.id}`, {
      method: 'DELETE',
    });
    if (resp.ok) {
      await loadOrder();
      showToast('Item removed from checklist.');
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload || !newItemType.trim()) return;
    const resp = await authFetch(`/api/admin/orders/${payload.order.id}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: newItemCategory,
        itemType: newItemType.trim(),
        size: newItemSize.trim() || 'Not specified',
        outfitIndex: newItemOutfit ? Number(newItemOutfit) : null,
        description: newItemDesc.trim(),
      }),
    });
    if (resp.ok) {
      setNewItemType('');
      setNewItemSize('');
      setNewItemDesc('');
      setShowAddItem(false);
      await loadOrder();
      showToast('Added required item.');
    }
  };

  const handleAddOrderNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload || !orderNoteText.trim()) return;
    const resp = await authFetch(`/api/admin/orders/${payload.order.id}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: orderNoteText.trim() }),
    });
    if (resp.ok) {
      setOrderNoteText('');
      await loadOrder();
      showToast('Private note saved.');
    }
  };

  const handleManualFulfill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payload) return;
    setFulfilling(true);
    try {
      const resp = await authFetch(`/api/admin/orders/${payload.order.id}/fulfill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingCarrier: carrier, trackingNumber }),
      });
      const data = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        showToast(data.error || 'Could not fulfill order.');
        return;
      }
      setFulfillOpen(false);
      await loadOrder();
      showToast('Order marked Fulfilled, moved to Archive, and tracking logged for customer email.');
    } finally {
      setFulfilling(false);
    }
  };

  if (loading) return <p className="text-sm text-slate-400">Loading order record...</p>;
  if (error || !payload) {
    return (
      <div className="space-y-4">
        <p className="rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          {error || 'Order not found.'}
        </p>
        <Link to="/admin/orders" className="text-xs text-slate-300 underline">
          Back to Orders
        </Link>
      </div>
    );
  }

  const { order, deadline, progress } = payload;
  const isOutfitBundle = order.productSnapshot.family === 'outfit_bundle';

  // Group inspiration files by outfit (never mixing Outfit 1 & Outfit 2/3!)
  const imageGroups: Array<{ label: string; outfitIndex: number | null; files: InspirationFileRecord[] }> = [];
  if (isOutfitBundle) {
    for (let o = 1; o <= Math.max(1, order.outfitCount); o++) {
      imageGroups.push({
        label: `Outfit ${o} Inspiration`,
        outfitIndex: o,
        files: order.inspirationFiles.filter((f) => f.outfitIndex === o),
      });
    }
    const general = order.inspirationFiles.filter((f) => f.outfitIndex === null);
    if (general.length > 0) {
      imageGroups.push({ label: 'General Order Inspiration', outfitIndex: null, files: general });
    }
  } else {
    imageGroups.push({
      label: 'Uploaded Inspiration Photos',
      outfitIndex: null,
      files: order.inspirationFiles,
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Return Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={fromShop ? '/admin/shop' : order.fulfilledAt ? '/admin/archive' : '/admin/orders'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {fromShop
              ? 'Return to Shop Mode'
              : order.fulfilledAt
                ? 'Back to Archive'
                : 'Back to Orders'}
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <a href="#inspiration-section" className="rounded border border-slate-700 px-2.5 py-1 text-slate-300 hover:bg-slate-800">
            Jump to Photos ({order.inspirationFiles.length})
          </a>
          <a href="#items-section" className="rounded border border-slate-700 px-2.5 py-1 text-slate-300 hover:bg-slate-800">
            Jump to Items ({progress.clothingObtained + progress.accessoriesObtained}/{progress.clothingRequired + progress.accessoriesRequired})
          </a>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-md border border-emerald-500/50 bg-emerald-500/15 px-4 py-2.5 text-xs font-medium text-emerald-200"
        >
          {toast}
        </div>
      )}

      {/* 1. Order Header & Fulfillment Action */}
      <section className="rounded-md border border-slate-800 bg-[#161920] p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="font-tabular text-2xl font-bold text-white">{order.orderNumber}</h1>
              <span className="text-sm font-medium text-slate-300">{order.customerName}</span>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              {order.productSnapshot.name} — {order.optionSnapshot.label} ({formatPrice(order.priceCents)}) ·{' '}
              {AESTHETIC_META[order.primaryAesthetic].name}
              {order.styleBlend.length > 0
                ? ` + ${order.styleBlend.map((s) => AESTHETIC_META[s].name).join(' / ')}`
                : ''}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-semibold text-white">
                Stage: {formatFulfillmentStageLabel(order.fulfillmentStage)}
              </span>
              <span className="text-slate-600">·</span>
              <span
                className={`font-tabular font-semibold ${
                  deadline.indicator === 'overdue'
                    ? 'text-red-400'
                    : deadline.indicator === 'due_soon'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }`}
              >
                {formatDeadlineLabel(deadline.indicator)}
                {deadline.indicator === 'overdue'
                  ? ` (${deadline.daysOverdue} days overdue)`
                  : deadline.indicator === 'fulfilled'
                    ? ` on ${new Date(order.fulfilledAt!).toLocaleDateString()}`
                    : ` (${deadline.daysRemaining} days remaining · due ${new Date(order.fulfillmentDueAt).toLocaleDateString()})`}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-tabular text-slate-300">
                {progress.clothingObtained}/{progress.clothingRequired} clothing ·{' '}
                {progress.accessoriesObtained}/{progress.accessoriesRequired} accessories
              </span>
            </div>
          </div>

          {!order.fulfilledAt && (
            <button
              type="button"
              onClick={() => setFulfillOpen(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-md bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
            >
              <PackageCheck className="h-4 w-4" aria-hidden="true" />
              <span>Mark Order Fulfilled</span>
            </button>
          )}
        </div>

        {order.fulfilledAt && (
          <div className="mt-4 rounded border border-slate-700 bg-[#0F1115] p-3 text-xs text-slate-300">
            <strong>Shipped &amp; Archived:</strong> {order.trackingCarrier} · Tracking{' '}
            <span className="font-tabular text-white">{order.trackingNumber}</span> · Fulfilled{' '}
            {new Date(order.fulfilledAt).toLocaleString()}
          </div>
        )}
      </section>

      {/* 2. Customer, Shipping & Purchase Snapshot */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-slate-800 bg-[#161920] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Customer &amp; Shipping</h2>
            <button
              type="button"
              onClick={copyAddress}
              className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Address</span>
            </button>
          </div>
          <dl className="mt-3 space-y-2 text-xs">
            <div>
              <dt className="text-slate-400">Purchaser</dt>
              <dd className="text-slate-100">
                {order.customerName} · {order.customerEmail}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Shipping Address</dt>
              <dd className="mt-0.5 whitespace-pre-line text-slate-100">
                {order.shipping.recipientName}
                {'\n'}
                {order.shipping.line1}
                {order.shipping.line2 ? `\n${order.shipping.line2}` : ''}
                {'\n'}
                {order.shipping.city}, {order.shipping.state} {order.shipping.postalCode}
                {'\n'}
                {order.shipping.country}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-md border border-slate-800 bg-[#161920] p-5">
          <h2 className="text-sm font-bold text-white">Purchase Snapshot</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-slate-400">Product</dt>
              <dd className="font-medium text-slate-100">{order.productSnapshot.name}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Tier / Option</dt>
              <dd className="font-medium text-slate-100">{order.optionSnapshot.label}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Price Paid</dt>
              <dd className="font-tabular font-semibold text-white">{formatPrice(order.priceCents)}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Placed Date</dt>
              <dd className="font-tabular text-slate-200">{new Date(order.paidAt).toLocaleString()}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Questionnaire Part 1</dt>
              <dd className="text-slate-200">
                {order.part1Status === 'submitted'
                  ? `Submitted ${new Date(order.part1SubmittedAt!).toLocaleDateString()}`
                  : 'Not Submitted'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Questionnaire Part 2 (Optional)</dt>
              <dd className="capitalize text-slate-200">{order.part2Status.replace('_', ' ')}</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* 3. Required Items Checklist */}
      <section id="items-section" className="rounded-md border border-slate-800 bg-[#161920] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">Required Items Checklist</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Each piece is tracked individually. Updates synchronize immediately with Shop Mode.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddItem((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Item</span>
          </button>
        </div>

        {showAddItem && (
          <form
            onSubmit={handleAddItem}
            className="mt-4 grid gap-3 rounded border border-slate-700 bg-[#0F1115] p-4 sm:grid-cols-5"
          >
            <select
              value={newItemCategory}
              onChange={(e) => setNewItemCategory(e.target.value as 'clothing' | 'accessory')}
              className="rounded border border-slate-700 bg-[#161920] px-2.5 py-2 text-xs text-white"
            >
              <option value="clothing">Clothing</option>
              <option value="accessory">Accessory</option>
            </select>
            <input
              required
              placeholder="Item type (e.g. Midi Skirt)"
              value={newItemType}
              onChange={(e) => setNewItemType(e.target.value)}
              className="rounded border border-slate-700 bg-[#161920] px-2.5 py-2 text-xs text-white"
            />
            <input
              placeholder="Size (e.g. M)"
              value={newItemSize}
              onChange={(e) => setNewItemSize(e.target.value)}
              className="rounded border border-slate-700 bg-[#161920] px-2.5 py-2 text-xs text-white"
            />
            {isOutfitBundle ? (
              <select
                value={newItemOutfit}
                onChange={(e) => setNewItemOutfit(e.target.value)}
                className="rounded border border-slate-700 bg-[#161920] px-2.5 py-2 text-xs text-white"
              >
                <option value="">General</option>
                {Array.from({ length: Math.max(1, order.outfitCount) }).map((_, i) => (
                  <option key={i + 1} value={String(i + 1)}>
                    Outfit {i + 1}
                  </option>
                ))}
              </select>
            ) : (
              <input
                placeholder="Short description"
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
                className="rounded border border-slate-700 bg-[#161920] px-2.5 py-2 text-xs text-white"
              />
            )}
            <button
              type="submit"
              className="rounded bg-white px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
            >
              Save Item
            </button>
          </form>
        )}

        <div className="mt-4 space-y-2.5">
          {order.requiredItems.map((item) => {
            const obtained = item.acquisitionStatus === 'obtained';
            return (
              <div
                key={item.id}
                className={`rounded border p-3.5 ${
                  obtained ? 'border-emerald-700/40 bg-emerald-950/20' : 'border-slate-800 bg-[#0F1115]'
                }`}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className="font-semibold text-white">{item.itemType}</span>
                      <span className="text-slate-500">·</span>
                      <span className="capitalize text-slate-300">{item.category}</span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-200">Size: {item.size}</span>
                      {item.outfitIndex !== null && (
                        <>
                          <span className="text-slate-500">·</span>
                          <span className="font-semibold text-amber-300">Outfit {item.outfitIndex}</span>
                        </>
                      )}
                      <span className="text-slate-500">·</span>
                      <span className={obtained ? 'font-semibold text-emerald-400' : 'text-slate-400'}>
                        {obtained
                          ? `Obtained ${item.obtainedAt ? new Date(item.obtainedAt).toLocaleDateString() : ''}`
                          : 'Needed'}
                      </span>
                    </div>
                    {item.description && (
                      <p className="mt-1 text-xs text-slate-400">{item.description}</p>
                    )}
                    {item.avoidance && (
                      <p className="mt-1 text-xs text-red-300">Avoid: {item.avoidance}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input
                        aria-label={`Private sourcing note for ${item.itemType}`}
                        placeholder="Add private item sourcing note..."
                        defaultValue={item.privateNote}
                        onBlur={(e) => {
                          if (e.target.value !== item.privateNote) {
                            void updateItemField(item.id, { privateNote: e.target.value });
                          }
                        }}
                        className="w-full max-w-md rounded border border-slate-800 bg-[#161920] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={savingItemId === item.id}
                      onClick={() => toggleItemObtained(item)}
                      className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                        obtained
                          ? 'border border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-white text-slate-950 hover:bg-slate-200'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{obtained ? 'Undo Obtained' : 'Mark Obtained'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      aria-label={`Delete required item ${item.itemType}`}
                      className="rounded border border-slate-800 p-2 text-slate-500 hover:border-red-500/50 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Private Inspiration Images & Pinterest Links */}
      <section id="inspiration-section" className="rounded-md border border-slate-800 bg-[#161920] p-5">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-slate-300" aria-hidden="true" />
          <h2 className="text-base font-bold text-white">
            Private Inspiration Images &amp; Pinterest Links
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Authorized owner-only image stream. Retained for 30 days after manual fulfillment.
        </p>

        {order.pinterestLinks.length > 0 && (
          <div className="mt-4 space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Pinterest Boards
            </h3>
            {order.pinterestLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-xs text-sky-300 hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {link.label}
                  {link.outfitIndex ? ` (Outfit ${link.outfitIndex})` : ''}: {link.url}
                </span>
              </a>
            ))}
          </div>
        )}

        <div className="mt-5 space-y-5">
          {imageGroups.map((group) => (
            <div key={group.label}>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                {group.label} ({group.files.length})
              </h3>
              {group.files.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No photos uploaded for this section.</p>
              ) : (
                <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
                  {group.files.map((file) => (
                    <AuthorizedImageThumb
                      key={file.id}
                      file={file}
                      onOpen={(url) => {
                        setLightbox({
                          items: [{ file, url }],
                          index: 0,
                        });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 5. Questionnaire Responses (Part 1 & Part 2 distinctly displayed) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-slate-800 bg-[#161920] p-5">
          <h2 className="text-sm font-bold text-white">
            Part 1 — Essential Questionnaire
            {order.lateSubmission && (
              <span className="ml-2 text-xs font-semibold text-amber-400">(Late Submission)</span>
            )}
          </h2>
          {!order.part1Answers ? (
            <p className="mt-3 text-xs text-slate-400">
              Customer has not submitted Part 1 yet.
            </p>
          ) : (
            <dl className="mt-3 space-y-2.5 text-xs">
              {order.part1Answers.topSize && (
                <div>
                  <dt className="text-slate-400">Sizes</dt>
                  <dd className="text-slate-100">
                    Top: {order.part1Answers.topSize}{' '}
                    {order.part1Answers.topSizeOther ? `(${order.part1Answers.topSizeOther})` : ''} ·
                    Bottom: {order.part1Answers.bottomSize}
                    {order.part1Answers.shoeSize ? ` · Shoes: ${order.part1Answers.shoeSize}` : ''}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-slate-400">Fits &amp; Fit Notes</dt>
                <dd className="text-slate-100">
                  {order.part1Answers.fitPreferences.join(', ') || 'None specified'}
                  {order.part1Answers.fitNotes ? ` — "${order.part1Answers.fitNotes}"` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Favorite Colors</dt>
                <dd className="text-slate-100">
                  {[...order.part1Answers.favoriteColors, order.part1Answers.favoriteColorsOther]
                    .filter(Boolean)
                    .join(', ') || 'None specified'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Disliked Colors</dt>
                <dd className="text-slate-100">
                  {[...order.part1Answers.dislikedColors, order.part1Answers.dislikedColorsOther]
                    .filter(Boolean)
                    .join(', ') || 'None specified'}
                </dd>
              </div>
              <div className="rounded border border-red-500/30 bg-red-500/10 p-2.5">
                <dt className="font-semibold text-red-300">Absolute No-Gos</dt>
                <dd className="mt-0.5 text-red-100">
                  {order.part1Answers.noGos || 'None listed'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Pierced Ears</dt>
                <dd className="capitalize text-slate-100">
                  {order.part1Answers.piercedEars}
                  {order.part1Answers.piercedEarsNote ? ` — ${order.part1Answers.piercedEarsNote}` : ''}
                </dd>
              </div>
              {isOutfitBundle && (
                <div>
                  <dt className="text-slate-400">Outfit Comfort Choices</dt>
                  <dd className="text-slate-100">
                    Dresses: {order.part1Answers.comfortDresses} · Dress+Shoes/Shawl:{' '}
                    {order.part1Answers.comfortDressWithShoesOrShawl} · Skirts:{' '}
                    {order.part1Answers.comfortSkirts} · Jeans: {order.part1Answers.comfortJeans} ·
                    Soft Pants: {order.part1Answers.comfortSoftPants} · Open to Shoes:{' '}
                    {order.part1Answers.comfortShoesConsidered}
                  </dd>
                </div>
              )}
              {order.part1Answers.outfitSpecificNotes &&
                order.part1Answers.outfitSpecificNotes.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <dt className="text-slate-400">Per-Outfit Notes</dt>
                    {order.part1Answers.outfitSpecificNotes.map((n) => (
                      <dd key={n.outfitIndex} className="rounded bg-[#0F1115] p-2 text-slate-200">
                        <strong>Outfit {n.outfitIndex} ({n.aestheticDirection}):</strong>{' '}
                        {n.vibeNotes || 'No extra note'}
                      </dd>
                    ))}
                  </div>
                )}
              <div>
                <dt className="text-slate-400">Additional Comments (Exact Customer Text)</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-slate-100">
                  {order.part1Answers.additionalComments || 'None'}
                </dd>
              </div>
            </dl>
          )}
        </section>

        <section className="rounded-md border border-slate-800 bg-[#161920] p-5">
          <h2 className="text-sm font-bold text-white">
            Part 2 — Optional Enhanced Customization ({order.part2Status.replace('_', ' ')})
          </h2>
          {!order.part2Answers ? (
            <p className="mt-3 text-xs text-slate-400">
              Part 2 is optional and has not been submitted yet.
            </p>
          ) : (
            <dl className="mt-3 space-y-2.5 text-xs">
              <div>
                <dt className="text-slate-400">Category Preferences</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5 text-slate-200">
                  {order.part2Answers.categoryRanks
                    .filter((r) => r.preference !== 'neutral')
                    .map((r) => (
                      <span
                        key={r.category}
                        className="rounded border border-slate-700 bg-[#0F1115] px-2 py-0.5"
                      >
                        {r.category}: <strong className="capitalize">{r.preference}</strong>
                      </span>
                    ))}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Style Sliders (1–5)</dt>
                <dd className="font-tabular text-slate-200">
                  Fitted→Oversized: {order.part2Answers.sliders.fittedToOversized} ·
                  Subtle→Statement: {order.part2Answers.sliders.subtleToStatement} ·
                  Classic→Experimental: {order.part2Answers.sliders.classicToExperimental} ·
                  Dark→Colorful: {order.part2Answers.sliders.darkToColorful}
                </dd>
              </div>
              <div>
                <dt className="text-slate-400">Materials / Patterns Liked</dt>
                <dd className="text-slate-100">{order.part2Answers.patternMaterialLikes || 'None'}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Materials / Patterns Disliked</dt>
                <dd className="text-slate-100">{order.part2Answers.patternMaterialDislikes || 'None'}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Customer Free-Text Notes</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-slate-100">
                  {order.part2Answers.freeTextNotes || 'None'}
                </dd>
              </div>
            </dl>
          )}
        </section>
      </div>

      {/* 6. Private Owner Notes & Activity History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-slate-800 bg-[#161920] p-5">
          <h2 className="text-sm font-bold text-white">Private Owner Notes</h2>
          <form onSubmit={handleAddOrderNote} className="mt-3 flex gap-2">
            <input
              aria-label="Add a private order note"
              placeholder="e.g. Found black lace top; verify sleeve fit..."
              value={orderNoteText}
              onChange={(e) => setOrderNoteText(e.target.value)}
              className="flex-1 rounded border border-slate-700 bg-[#0F1115] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded bg-white px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
            >
              Add Note
            </button>
          </form>

          <ul className="mt-4 space-y-2">
            {order.notes.length === 0 ? (
              <li className="text-xs text-slate-500">No private notes yet.</li>
            ) : (
              order.notes.map((n) => (
                <li key={n.id} className="rounded border border-slate-800 bg-[#0F1115] p-3 text-xs">
                  <p className="text-slate-200">{n.text}</p>
                  <p className="font-tabular mt-1 text-[10px] text-slate-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </li>
              ))
            )}
          </ul>
        </section>

        <section className="rounded-md border border-slate-800 bg-[#161920] p-5">
          <h2 className="text-sm font-bold text-white">Order Activity History</h2>
          <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 text-xs">
            {order.auditEvents.map((ev) => (
              <li key={ev.id} className="border-b border-slate-800 pb-2">
                <div className="text-slate-200">{ev.summary}</div>
                <div className="font-tabular mt-0.5 text-[10px] text-slate-500">
                  {new Date(ev.createdAt).toLocaleString()} · {ev.actor}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Manual Fulfill Modal */}
      {fulfillOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm manual order fulfillment"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onSubmit={handleManualFulfill}
            className="w-full max-w-md rounded-lg border border-slate-700 bg-[#161920] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                Mark {order.orderNumber} Fulfilled
              </h2>
              <button
                type="button"
                onClick={() => setFulfillOpen(false)}
                aria-label="Close fulfillment dialog"
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Confirming moves this order to the <strong>Fulfilled Archive</strong> (does not delete
              it), starts the <strong>30-day inspiration image retention period</strong>, and sends
              the tracking details to <strong>{order.customerEmail}</strong>.
            </p>
            <div>
              <label htmlFor="fulfill-carrier" className="block text-xs font-semibold text-slate-200">
                Shipping Carrier *
              </label>
              <input
                id="fulfill-carrier"
                required
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="USPS, UPS, FedEx..."
                className="mt-1 w-full rounded border border-slate-700 bg-[#0F1115] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="fulfill-tracking" className="block text-xs font-semibold text-slate-200">
                Tracking Number *
              </label>
              <input
                id="fulfill-tracking"
                required
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="9400 1000 0000..."
                className="font-tabular mt-1 w-full rounded border border-slate-700 bg-[#0F1115] px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFulfillOpen(false)}
                className="rounded border border-slate-700 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={fulfilling}
                className="rounded bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                {fulfilling ? 'Fulfilling...' : 'Confirm Fulfilled & Send Tracking'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox for Enlarged Private Inspiration Image */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged inspiration image preview"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"
        >
          <div className="mb-3 flex w-full max-w-3xl items-center justify-between text-xs text-slate-200">
            <span>
              <strong className="font-tabular">{order.orderNumber}</strong>
              {lightbox.items[lightbox.index].file.outfitIndex
                ? ` · Outfit ${lightbox.items[lightbox.index].file.outfitIndex}`
                : ''}{' '}
              · {lightbox.items[lightbox.index].file.originalFilename}
            </span>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close image preview"
              className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
              Close
            </button>
          </div>
          <div className="relative flex max-h-[80vh] max-w-3xl items-center justify-center">
            {lightbox.items.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightbox({
                    ...lightbox,
                    index: (lightbox.index - 1 + lightbox.items.length) % lightbox.items.length,
                  })
                }
                aria-label="Previous image"
                className="mr-2 rounded-full bg-slate-800 p-2 text-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            <img
              src={lightbox.items[lightbox.index].url}
              alt={lightbox.items[lightbox.index].file.originalFilename}
              className="max-h-[78vh] max-w-full rounded object-contain"
            />
            {lightbox.items.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightbox({
                    ...lightbox,
                    index: (lightbox.index + 1) % lightbox.items.length,
                  })
                }
                aria-label="Next image"
                className="ml-2 rounded-full bg-slate-800 p-2 text-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
