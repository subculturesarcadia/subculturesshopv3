import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Trash2 } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AESTHETIC_META, formatPrice } from '../../domain/catalog';
import { addDaysIso, IMAGE_RETENTION_DAYS } from '../../domain/rules';
import type { AestheticId } from '../../domain/types';

interface ArchivedOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  optionLabel: string;
  primaryAesthetic: AestheticId;
  priceCents: number;
  paidAt: string;
  fulfilledAt: string;
  trackingCarrier: string | null;
  trackingNumber: string | null;
  imageCount: number;
}

export function AdminArchivePage() {
  const { authFetch } = useAdminAuth();
  const [orders, setOrders] = useState<ArchivedOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ArchivedOrderRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadArchive = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ scope: 'archived', sort: 'newest' });
      if (search.trim()) params.set('q', search.trim());
      const resp = await authFetch(`/api/admin/orders?${params.toString()}`);
      if (resp.ok) {
        const json = (await resp.json()) as { orders: ArchivedOrderRow[] };
        setOrders(json.orders);
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch, search]);

  useEffect(() => {
    void loadArchive();
  }, [loadArchive]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const resp = await authFetch(`/api/admin/orders/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      const json = (await resp.json()) as { ok?: boolean; error?: string };
      if (!resp.ok) {
        setFeedback(json.error || 'Could not delete archived order.');
        return;
      }
      setFeedback(
        `Permanently deleted ${deleteTarget.orderNumber} and all associated questionnaire, notes, activity, and image files.`,
      );
      setDeleteTarget(null);
      await loadArchive();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Fulfilled Archive</h1>
        <p className="mt-1 text-xs text-slate-400">
          Manually fulfilled orders remain here until you explicitly delete them. Uploaded
          inspiration images are automatically removed 30 days after fulfillment while preserving
          order history.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          aria-label="Search archived orders"
          placeholder="Search archive by order #, customer name, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-md border border-slate-700 bg-[#161920] py-2 pl-9 pr-3 text-xs text-white"
        />
      </div>

      {feedback && (
        <p
          role="status"
          className="rounded-md border border-slate-700 bg-[#1A1F29] px-4 py-2.5 text-xs text-slate-200"
        >
          {feedback}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading archive...</p>
      ) : orders.length === 0 ? (
        <div className="rounded-md border border-slate-800 bg-[#161920] p-8 text-center text-sm text-slate-400">
          No fulfilled orders in the archive yet.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex flex-col justify-between gap-4 rounded-md border border-slate-800 bg-[#161920] p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Link
                    to={`/admin/orders/${order.id}`}
                    className="font-tabular font-bold text-white underline underline-offset-4 hover:text-sky-300"
                  >
                    {order.orderNumber}
                  </Link>
                  <span className="text-slate-300">{order.customerName}</span>
                  <span className="text-xs text-slate-500">({order.customerEmail})</span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  {order.productName} — {order.optionLabel} ({formatPrice(order.priceCents)}) ·{' '}
                  {AESTHETIC_META[order.primaryAesthetic].name}
                </p>
                <div className="font-tabular mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
                  <span>Fulfilled {new Date(order.fulfilledAt).toLocaleDateString()}</span>
                  {order.trackingNumber && (
                    <span>
                      · {order.trackingCarrier}: {order.trackingNumber}
                    </span>
                  )}
                  <span>
                    · Image retention until{' '}
                    {new Date(addDaysIso(order.fulfilledAt, IMAGE_RETENTION_DAYS)).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to={`/admin/orders/${order.id}`}
                  className="rounded border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  View Record
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(order)}
                  aria-label={`Permanently delete archived order ${order.orderNumber}`}
                  className="inline-flex items-center gap-1 rounded border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Deliberate Permanent Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm permanent deletion of archived order"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-red-500/40 bg-[#161920] p-6 space-y-4">
            <h2 className="text-base font-bold text-white">
              Permanently Delete {deleteTarget.orderNumber}?
            </h2>
            <p className="text-xs leading-relaxed text-slate-300">
              This action is <strong>permanent and irreversible</strong>. It will delete Order{' '}
              <strong className="font-tabular">{deleteTarget.orderNumber}</strong> (
              {deleteTarget.customerName}) along with all associated questionnaire responses,
              private notes, activity logs, and retained inspiration images.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded border border-slate-700 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="rounded bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
              >
                {deleting ? 'Deleting...' : 'Permanently Delete Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
