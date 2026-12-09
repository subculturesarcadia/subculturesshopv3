import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { AESTHETIC_META, formatPrice } from '../../domain/catalog';
import { formatDeadlineLabel, formatFulfillmentStageLabel } from '../../domain/rules';
import type { AestheticId, DeadlineIndicator, FulfillmentStage, ProductFamily } from '../../domain/types';

interface AdminOrderListRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  productFamily: ProductFamily;
  optionLabel: string;
  primaryAesthetic: AestheticId;
  styleBlend: AestheticId[];
  priceCents: number;
  paidAt: string;
  fulfillmentDueAt: string;
  fulfilledAt: string | null;
  fulfillmentStage: FulfillmentStage;
  deadlineIndicator: DeadlineIndicator;
  daysRemaining: number;
  daysOverdue: number;
  part1Status: string;
  part2Status: string;
  lateSubmission: boolean;
  imageCount: number;
  progress: {
    clothingObtained: number;
    clothingRequired: number;
    accessoriesObtained: number;
    accessoriesRequired: number;
  };
}

export function AdminOrdersPage() {
  const { authFetch } = useAdminAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [scope, setScope] = useState(searchParams.get('scope') || 'active');
  const [stage, setStage] = useState(searchParams.get('stage') || '');
  const [deadline, setDeadline] = useState(searchParams.get('deadline') || '');
  const [family, setFamily] = useState(searchParams.get('family') || '');
  const [aesthetic, setAesthetic] = useState(searchParams.get('aesthetic') || '');
  const [sort, setSort] = useState('deadline_asc');
  const [q, setQ] = useState('');

  const [orders, setOrders] = useState<AdminOrderListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('scope', scope);
    if (stage) params.set('stage', stage);
    if (deadline) params.set('deadline', deadline);
    if (family) params.set('family', family);
    if (aesthetic) params.set('aesthetic', aesthetic);
    if (q.trim()) params.set('q', q.trim());
    params.set('sort', sort);

    setSearchParams(params, { replace: true });
    setLoading(true);
    setError(null);

    authFetch(`/api/admin/orders?${params.toString()}`)
      .then(async (resp) => {
        if (!resp.ok) throw new Error('Could not load orders.');
        return (await resp.json()) as { orders: AdminOrderListRow[] };
      })
      .then((data) => setOrders(data.orders))
      .catch((err) => setError(err instanceof Error ? err.message : 'Load failed'))
      .finally(() => setLoading(false));
  }, [authFetch, scope, stage, deadline, family, aesthetic, sort, q, setSearchParams]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Orders</h1>
        <p className="mt-1 text-xs text-slate-400">
          Search by order number, customer name, or email. Combine filters to locate orders quickly.
        </p>
      </div>

      {/* Search & Combinable Filters */}
      <div className="grid gap-3 rounded-md border border-slate-800 bg-[#161920] p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            aria-label="Search orders by order number, customer name, or email"
            placeholder="Search SUB-1001, name, or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-md border border-slate-700 bg-[#0F1115] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500"
          />
        </div>

        <select
          aria-label="Filter order scope"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#0F1115] px-2.5 py-2 text-xs text-slate-100"
        >
          <option value="active">Active Orders</option>
          <option value="all">All Orders</option>
          <option value="archived">Fulfilled / Archived</option>
        </select>

        <select
          aria-label="Filter fulfillment stage"
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#0F1115] px-2.5 py-2 text-xs text-slate-100"
        >
          <option value="">All Stages</option>
          <option value="awaiting_questionnaire">Awaiting Questionnaire</option>
          <option value="ready_to_shop">Ready to Shop</option>
          <option value="shopping_sourcing">Shopping / Sourcing</option>
          <option value="ready_to_ship">Ready to Ship</option>
          <option value="archived">Archived</option>
        </select>

        <select
          aria-label="Filter deadline status"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#0F1115] px-2.5 py-2 text-xs text-slate-100"
        >
          <option value="">All Deadlines</option>
          <option value="overdue">Overdue</option>
          <option value="due_soon">Due Soon (&lt;=5d)</option>
          <option value="on_track">On Track</option>
        </select>

        <select
          aria-label="Sort orders"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-md border border-slate-700 bg-[#0F1115] px-2.5 py-2 text-xs text-slate-100"
        >
          <option value="deadline_asc">Deadline: Soonest</option>
          <option value="oldest">Oldest First</option>
          <option value="newest">Newest First</option>
          <option value="customer">Customer Name</option>
          <option value="stage">Fulfillment Stage</option>
        </select>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-6">
          <select
            aria-label="Filter product family"
            value={family}
            onChange={(e) => setFamily(e.target.value)}
            className="rounded-md border border-slate-700 bg-[#0F1115] px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="">All Product Families</option>
            <option value="style_bundle">Style Bundles</option>
            <option value="outfit_bundle">Outfit Bundles</option>
            <option value="accessory_bundle">Accessory Bundles</option>
          </select>

          <select
            aria-label="Filter aesthetic"
            value={aesthetic}
            onChange={(e) => setAesthetic(e.target.value)}
            className="rounded-md border border-slate-700 bg-[#0F1115] px-2.5 py-1.5 text-xs text-slate-200"
          >
            <option value="">All Aesthetics</option>
            <option value="y2k">Y2K</option>
            <option value="alternative">Alternative</option>
            <option value="fairy">Fairy</option>
          </select>

          {(stage || deadline || family || aesthetic || q) && (
            <button
              type="button"
              onClick={() => {
                setStage('');
                setDeadline('');
                setFamily('');
                setAesthetic('');
                setQ('');
              }}
              className="text-xs text-slate-400 underline hover:text-white"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="rounded-md border border-slate-800 bg-[#161920] p-8 text-center text-sm text-slate-400">
          No orders match your current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/admin/orders/${order.id}`}
              className="block rounded-md border border-slate-800 bg-[#161920] p-4 transition-colors hover:border-slate-600"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                    <span className="font-tabular font-bold text-white">{order.orderNumber}</span>
                    <span className="text-slate-600">·</span>
                    <span className="font-semibold text-slate-200">{order.customerName}</span>
                    <span className="text-xs text-slate-400">({order.customerEmail})</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                    <span>
                      {order.productName} — {order.optionLabel} ({formatPrice(order.priceCents)})
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      {AESTHETIC_META[order.primaryAesthetic].name}
                      {order.styleBlend.length > 0
                        ? ` + ${order.styleBlend.map((s) => AESTHETIC_META[s].name).join(' / ')}`
                        : ''}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span>
                      Stage:{' '}
                      <strong className="text-slate-100">
                        {formatFulfillmentStageLabel(order.fulfillmentStage)}
                      </strong>
                    </span>
                    <span>·</span>
                    <span className="font-tabular">
                      {order.progress.clothingObtained}/{order.progress.clothingRequired} clothing ·{' '}
                      {order.progress.accessoriesObtained}/{order.progress.accessoriesRequired} accessories
                    </span>
                    <span>·</span>
                    <span>
                      Q1: {order.part1Status === 'submitted' ? 'Submitted' : 'Incomplete'} · Q2:{' '}
                      {order.part2Status}
                    </span>
                    {order.imageCount > 0 && (
                      <>
                        <span>·</span>
                        <span>{order.imageCount} inspiration photo{order.imageCount === 1 ? '' : 's'}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <div
                    className={`font-tabular text-xs font-semibold ${
                      order.deadlineIndicator === 'overdue'
                        ? 'text-red-400'
                        : order.deadlineIndicator === 'due_soon'
                          ? 'text-amber-400'
                          : order.deadlineIndicator === 'fulfilled'
                            ? 'text-slate-400'
                            : 'text-emerald-400'
                    }`}
                  >
                    {formatDeadlineLabel(order.deadlineIndicator)}
                    {order.deadlineIndicator === 'overdue'
                      ? ` (${order.daysOverdue}d overdue)`
                      : order.deadlineIndicator === 'fulfilled'
                        ? ''
                        : ` (${order.daysRemaining}d left)`}
                  </div>
                  <div className="font-tabular mt-1 text-[11px] text-slate-500">
                    Ordered {new Date(order.paidAt).toLocaleDateString()} · Due{' '}
                    {new Date(order.fulfillmentDueAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
