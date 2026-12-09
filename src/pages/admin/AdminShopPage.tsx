import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, ExternalLink, Plus, Search, Undo2 } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AESTHETIC_META } from '../../domain/catalog';
import { formatDeadlineLabel } from '../../domain/rules';
import type { AestheticId, ShopNeedGroup, ShopNeedItem, UnassignedSourcedItem } from '../../domain/types';

interface ShopPayload {
  totalOutstandingClothing: number;
  totalOutstandingAccessories: number;
  totalOutstandingItems: number;
  activeOrderCount: number;
  byAesthetic: Record<AestheticId, { clothing: number; accessories: number; total: number }>;
  groups: ShopNeedGroup[];
  allNeeds: ShopNeedItem[];
  unassignedItems: UnassignedSourcedItem[];
}

export function AdminShopPage() {
  const { authFetch } = useAdminAuth();
  const [data, setData] = useState<ShopPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [groupBy, setGroupBy] = useState<
    'aesthetic_category' | 'aesthetic_category_size' | 'aesthetic_category_size_type'
  >('aesthetic_category_size');
  const [aestheticFilter, setAestheticFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedGroupKey, setExpandedGroupKey] = useState<string | null>(null);

  // Action feedback & undo
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [lastObtained, setLastObtained] = useState<{
    orderId: string;
    itemId: string;
    label: string;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Simple Unassigned Sourced Items
  const [showUnassigned, setShowUnassigned] = useState(false);
  const [uTitle, setUTitle] = useState('');
  const [uAesthetic, setUAesthetic] = useState<AestheticId>('y2k');
  const [uCategory, setUCategory] = useState<'clothing' | 'accessory'>('clothing');
  const [uSize, setUSize] = useState('');
  const [uNote, setUNote] = useState('');
  const [assignTargets, setAssignTargets] = useState<Record<string, string>>({});

  const loadShop = useCallback(async () => {
    setError(null);
    try {
      const resp = await authFetch(`/api/admin/shop?groupBy=${groupBy}`);
      if (!resp.ok) throw new Error('Could not load Shop sourcing list.');
      const json = (await resp.json()) as ShopPayload;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sourcing list.');
    } finally {
      setLoading(false);
    }
  }, [authFetch, groupBy]);

  useEffect(() => {
    void loadShop();
  }, [loadShop]);

  const markNeedObtained = async (need: ShopNeedItem) => {
    setBusyItemId(need.item.id);
    setStatusMessage(null);
    try {
      const resp = await authFetch(`/api/admin/orders/${need.orderId}/items/${need.item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acquisitionStatus: 'obtained' }),
      });
      if (!resp.ok) throw new Error('Save failed');
      setLastObtained({
        orderId: need.orderId,
        itemId: need.item.id,
        label: `${need.orderNumber} · ${need.item.itemType} (${need.item.size})`,
      });
      setStatusMessage(`Saved: marked ${need.item.itemType} obtained for ${need.orderNumber}.`);
      await loadShop();
    } catch {
      setStatusMessage('Save failed — check connection and retry. Item was NOT marked obtained.');
    } finally {
      setBusyItemId(null);
    }
  };

  const undoLastObtained = async () => {
    if (!lastObtained) return;
    setBusyItemId(lastObtained.itemId);
    try {
      const resp = await authFetch(
        `/api/admin/orders/${lastObtained.orderId}/items/${lastObtained.itemId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ acquisitionStatus: 'needed' }),
        },
      );
      if (!resp.ok) throw new Error('Undo failed');
      setStatusMessage(`Undone: restored ${lastObtained.label} to sourcing list.`);
      setLastObtained(null);
      await loadShop();
    } catch {
      setStatusMessage('Could not undo — please retry.');
    } finally {
      setBusyItemId(null);
    }
  };

  const saveQuickNote = async (need: ShopNeedItem, note: string) => {
    if (note === need.item.privateNote) return;
    try {
      const resp = await authFetch(`/api/admin/orders/${need.orderId}/items/${need.item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ privateNote: note }),
      });
      if (!resp.ok) throw new Error('Note save failed');
      setStatusMessage(`Saved note for ${need.orderNumber}.`);
      await loadShop();
    } catch {
      setStatusMessage('Failed to save sourcing note. Your text is preserved; retry.');
    }
  };

  const handleAddUnassigned = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uTitle.trim()) return;
    const resp = await authFetch('/api/admin/unassigned-items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: uTitle.trim(),
        aesthetic: uAesthetic,
        category: uCategory,
        size: uSize.trim() || 'One Size',
        note: uNote.trim(),
      }),
    });
    if (resp.ok) {
      setUTitle('');
      setUSize('');
      setUNote('');
      setStatusMessage('Added unassigned sourced piece.');
      await loadShop();
    }
  };

  const handleAssignUnassigned = async (sourcedId: string) => {
    const composite = assignTargets[sourcedId];
    if (!composite) return;
    const [orderId, requiredItemId] = composite.split('::');
    const resp = await authFetch(`/api/admin/unassigned-items/${sourcedId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, requiredItemId }),
    });
    const json = (await resp.json()) as { ok?: boolean; error?: string };
    if (!resp.ok) {
      setStatusMessage(json.error || 'Could not assign sourced item.');
      return;
    }
    setStatusMessage('Assigned sourced piece to customer order and marked item obtained.');
    await loadShop();
  };

  if (loading) return <p className="text-sm text-slate-400">Loading live Shop sourcing list...</p>;
  if (error || !data) {
    return (
      <div className="rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
        {error || 'Could not load Shop mode.'}
      </div>
    );
  }

  const q = search.trim().toLowerCase();
  const filteredGroups = data.groups
    .map((group) => {
      const filteredNeeds = group.needs.filter((n) => {
        if (aestheticFilter && n.item.aesthetic !== aestheticFilter) return false;
        if (categoryFilter && n.item.category !== categoryFilter) return false;
        if (urgentOnly && n.deadlineIndicator !== 'overdue' && n.deadlineIndicator !== 'due_soon') {
          return false;
        }
        if (q) {
          const hay =
            `${n.orderNumber} ${n.customerName} ${n.item.itemType} ${n.item.aesthetic} ${n.item.size} ${n.item.preference}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      return {
        ...group,
        needs: filteredNeeds,
        count: filteredNeeds.length,
        orderCount: new Set(filteredNeeds.map((n) => n.orderId)).size,
      };
    })
    .filter((g) => g.count > 0);

  const openUnassigned = data.unassignedItems.filter((u) => !u.assignedRequiredItemId);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Shop Mode</h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Mobile-first aggregated sourcing list across all active orders.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUnassigned((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#161920] px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Unassigned Pieces ({openUnassigned.length})</span>
        </button>
      </div>

      {/* Live Totals Bar */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        <div className="rounded-md border border-slate-800 bg-[#161920] p-3.5">
          <div className="text-[11px] text-slate-400">Clothing Needed</div>
          <div className="font-tabular mt-1 text-xl font-bold text-white">
            {data.totalOutstandingClothing}
          </div>
        </div>
        <div className="rounded-md border border-slate-800 bg-[#161920] p-3.5">
          <div className="text-[11px] text-slate-400">Accessories</div>
          <div className="font-tabular mt-1 text-xl font-bold text-white">
            {data.totalOutstandingAccessories}
          </div>
        </div>
        <div className="rounded-md border border-slate-800 bg-[#161920] p-3.5">
          <div className="text-[11px] text-slate-400">Total Needed</div>
          <div className="font-tabular mt-1 text-xl font-bold text-emerald-400">
            {data.totalOutstandingItems}
          </div>
        </div>
        <div className="hidden rounded-md border border-slate-800 bg-[#161920] p-3.5 sm:block">
          <div className="text-[11px] text-slate-400">Active Orders</div>
          <div className="font-tabular mt-1 text-xl font-bold text-slate-200">
            {data.activeOrderCount}
          </div>
        </div>
      </div>

      {/* Aesthetic Summary Strip */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        {(['y2k', 'alternative', 'fairy'] as const).map((aes) => {
          const active = aestheticFilter === aes;
          return (
            <button
              key={aes}
              type="button"
              onClick={() => setAestheticFilter(active ? '' : aes)}
              className={`rounded-md border p-3 text-left transition-colors ${
                active
                  ? 'border-white bg-slate-800 text-white'
                  : 'border-slate-800 bg-[#161920] text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="font-bold">{AESTHETIC_META[aes].name}</div>
              <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
                {data.byAesthetic[aes].clothing}c · {data.byAesthetic[aes].accessories}a
              </div>
            </button>
          );
        })}
      </div>

      {/* Feedback & Undo Banner */}
      {statusMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-700 bg-[#1A1F29] px-4 py-3 text-xs text-slate-100"
        >
          <span>{statusMessage}</span>
          {lastObtained && (
            <button
              type="button"
              onClick={undoLastObtained}
              className="inline-flex items-center gap-1 rounded border border-slate-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
          )}
        </div>
      )}

      {/* Simple Unassigned Sourced Items Panel */}
      {showUnassigned && (
        <section className="rounded-md border border-slate-700 bg-[#161920] p-4 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">Simple Unassigned Sourced Items</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Record a piece you bought before assigning it to an order. Each sourced piece can only
              be assigned to one order item at a time.
            </p>
          </div>

          <form onSubmit={handleAddUnassigned} className="grid gap-2.5 sm:grid-cols-5">
            <input
              required
              placeholder="Item found (e.g. Brown lace cami)"
              value={uTitle}
              onChange={(e) => setUTitle(e.target.value)}
              className="rounded border border-slate-700 bg-[#0F1115] px-3 py-2 text-xs text-white sm:col-span-2"
            />
            <select
              value={uAesthetic}
              onChange={(e) => setUAesthetic(e.target.value as AestheticId)}
              className="rounded border border-slate-700 bg-[#0F1115] px-2.5 py-2 text-xs text-white"
            >
              <option value="y2k">Y2K</option>
              <option value="alternative">Alternative</option>
              <option value="fairy">Fairy</option>
            </select>
            <select
              value={uCategory}
              onChange={(e) => setUCategory(e.target.value as 'clothing' | 'accessory')}
              className="rounded border border-slate-700 bg-[#0F1115] px-2.5 py-2 text-xs text-white"
            >
              <option value="clothing">Clothing</option>
              <option value="accessory">Accessory</option>
            </select>
            <input
              placeholder="Size (e.g. M)"
              value={uSize}
              onChange={(e) => setUSize(e.target.value)}
              className="rounded border border-slate-700 bg-[#0F1115] px-3 py-2 text-xs text-white"
            />
            <input
              placeholder="Optional note"
              value={uNote}
              onChange={(e) => setUNote(e.target.value)}
              className="rounded border border-slate-700 bg-[#0F1115] px-3 py-2 text-xs text-white sm:col-span-4"
            />
            <button
              type="submit"
              className="rounded bg-white px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
            >
              Add Unassigned
            </button>
          </form>

          {openUnassigned.length > 0 && (
            <ul className="space-y-2">
              {openUnassigned.map((u) => (
                <li
                  key={u.id}
                  className="flex flex-col gap-2 rounded border border-slate-800 bg-[#0F1115] p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <span className="font-semibold text-white">{u.title}</span>
                    <span className="ml-2 text-slate-400">
                      {AESTHETIC_META[u.aesthetic].name} · {u.category} · {u.size}
                    </span>
                    {u.note && <p className="mt-0.5 text-slate-500">{u.note}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Assign ${u.title} to an active order requirement`}
                      value={assignTargets[u.id] || ''}
                      onChange={(e) =>
                        setAssignTargets({ ...assignTargets, [u.id]: e.target.value })
                      }
                      className="max-w-[220px] rounded border border-slate-700 bg-[#161920] px-2 py-1.5 text-xs text-white"
                    >
                      <option value="">Assign to order item...</option>
                      {data.allNeeds.map((n) => (
                        <option key={n.item.id} value={`${n.orderId}::${n.item.id}`}>
                          {n.orderNumber} — {n.item.itemType} ({n.item.size})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!assignTargets[u.id]}
                      onClick={() => handleAssignUnassigned(u.id)}
                      className="rounded bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 disabled:opacity-40"
                    >
                      Assign
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Compact Mobile-Friendly Controls */}
      <div className="grid gap-2.5 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            aria-label="Search sourcing needs"
            placeholder="Search order #, item, size, or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-slate-700 bg-[#161920] py-2.5 pl-9 pr-3 text-xs text-white"
          />
        </div>

        <select
          aria-label="Grouping level"
          value={groupBy}
          onChange={(e) =>
            setGroupBy(
              e.target.value as
                | 'aesthetic_category'
                | 'aesthetic_category_size'
                | 'aesthetic_category_size_type',
            )
          }
          className="rounded-md border border-slate-700 bg-[#161920] px-3 py-2.5 text-xs text-slate-100"
        >
          <option value="aesthetic_category">Group: Style &amp; Category</option>
          <option value="aesthetic_category_size">Group: Style · Category · Size</option>
          <option value="aesthetic_category_size_type">Group: Style · Size · Type</option>
        </select>

        <select
          aria-label="Filter category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#161920] px-3 py-2.5 text-xs text-slate-100"
        >
          <option value="">Clothing &amp; Accessories</option>
          <option value="clothing">Clothing Only</option>
          <option value="accessory">Accessories Only</option>
        </select>
      </div>

      <label className="inline-flex items-center gap-2 text-xs text-slate-300">
        <input
          type="checkbox"
          checked={urgentOnly}
          onChange={(e) => setUrgentOnly(e.target.checked)}
          className="h-4 w-4"
        />
        <span>Show Due Soon &amp; Overdue order needs only</span>
      </label>

      {/* Grouped Sourcing Cards with Drill-Down */}
      {filteredGroups.length === 0 ? (
        <div className="rounded-md border border-slate-800 bg-[#161920] p-8 text-center">
          <p className="text-sm font-semibold text-white">No outstanding sourcing needs</p>
          <p className="mt-1 text-xs text-slate-400">
            All matching active items have been obtained, or no active orders exist yet.
          </p>
          <Link
            to="/admin/orders?stage=ready_to_ship"
            className="mt-4 inline-flex items-center rounded bg-white px-4 py-2 text-xs font-semibold text-slate-950"
          >
            View Ready to Ship Orders
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredGroups.map((group) => {
            const isOpen = expandedGroupKey === group.key || filteredGroups.length === 1;
            return (
              <div
                key={group.key}
                className="overflow-hidden rounded-md border border-slate-800 bg-[#161920]"
              >
                <button
                  type="button"
                  onClick={() => setExpandedGroupKey(isOpen ? null : group.key)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left hover:bg-slate-800/40"
                >
                  <div>
                    <div className="text-sm font-bold text-white">
                      {AESTHETIC_META[group.aesthetic].name} · {group.size} · {group.itemType}
                    </div>
                    <div className="font-tabular mt-0.5 text-xs text-slate-400">
                      {group.count} item{group.count === 1 ? '' : 's'} needed · {group.orderCount}{' '}
                      order{group.orderCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div className="divide-y divide-slate-800 border-t border-slate-800 bg-[#11141B]">
                    {group.needs.map((need) => (
                      <div key={need.item.id} className="space-y-3 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <Link
                                to={`/admin/orders/${need.orderId}?from=shop`}
                                className="font-tabular inline-flex items-center gap-1 font-bold text-sky-300 underline underline-offset-4 hover:text-white"
                              >
                                <span>{need.orderNumber}</span>
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                              <span className="text-slate-300">{need.customerName}</span>
                              {need.item.outfitIndex !== null && (
                                <span className="text-xs font-semibold text-amber-300">
                                  · Outfit {need.item.outfitIndex}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-200">
                              <strong>{need.item.itemType}</strong> · Size {need.item.size} ·{' '}
                              {need.productName} ({need.optionLabel})
                            </p>
                            {need.item.preference && (
                              <p className="mt-1 text-xs text-slate-400">
                                Prefers: {need.item.preference}
                              </p>
                            )}
                            {need.item.avoidance && (
                              <p className="mt-0.5 text-xs text-red-300">
                                Avoid: {need.item.avoidance}
                              </p>
                            )}
                            {!need.part1Completed && (
                              <p className="mt-1 text-xs text-amber-400">
                                Questionnaire Part 1 still incomplete
                              </p>
                            )}
                          </div>

                          <span
                            className={`font-tabular text-xs font-semibold ${
                              need.deadlineIndicator === 'overdue'
                                ? 'text-red-400'
                                : need.deadlineIndicator === 'due_soon'
                                  ? 'text-amber-400'
                                  : 'text-slate-400'
                            }`}
                          >
                            {formatDeadlineLabel(need.deadlineIndicator)}
                          </span>
                        </div>

                        {/* Quick Sourcing Note Input */}
                        <input
                          aria-label={`Quick sourcing note for ${need.orderNumber} ${need.item.itemType}`}
                          placeholder="Quick note while shopping (saves on blur)..."
                          defaultValue={need.item.privateNote}
                          onBlur={(e) => void saveQuickNote(need, e.target.value)}
                          className="w-full rounded border border-slate-800 bg-[#161920] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                        />

                        {/* Large Mobile-Friendly Action Bar */}
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={busyItemId === need.item.id}
                            onClick={() => markNeedObtained(need)}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>
                              {busyItemId === need.item.id ? 'Saving...' : 'Mark Obtained'}
                            </span>
                          </button>

                          <Link
                            to={`/admin/orders/${need.orderId}?from=shop`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-[#161920] px-4 py-2.5 text-xs font-semibold text-slate-100 hover:bg-slate-800 whitespace-nowrap"
                          >
                            <span>
                              Open Order{need.hasInspirationPhotos ? ' & Photos' : ''}
                            </span>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
