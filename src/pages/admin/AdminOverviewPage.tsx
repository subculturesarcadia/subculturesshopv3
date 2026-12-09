import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, ShoppingBasket } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { formatDeadlineLabel, formatFulfillmentStageLabel } from '../../domain/rules';
import type { AestheticId, DeadlineIndicator, FulfillmentStage } from '../../domain/types';

interface OverviewResponse {
  counts: {
    activeTotal: number;
    awaitingQuestionnaire: number;
    readyToShop: number;
    shoppingSourcing: number;
    readyToShip: number;
    dueSoon: number;
    overdue: number;
    archivedTotal: number;
  };
  priorityOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    productName: string;
    optionLabel: string;
    primaryAesthetic: AestheticId;
    fulfillmentDueAt: string;
    fulfillmentStage: FulfillmentStage;
    deadlineIndicator: DeadlineIndicator;
    daysRemaining: number;
    daysOverdue: number;
    part1Status: string;
    lateSubmission: boolean;
    progress: {
      clothingObtained: number;
      clothingRequired: number;
      accessoriesObtained: number;
      accessoriesRequired: number;
    };
  }>;
  outstandingItemsTotal: number;
  unassignedItemsCount: number;
}

export function AdminOverviewPage() {
  const { authFetch } = useAdminAuth();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    authFetch('/api/admin/overview')
      .then(async (resp) => {
        if (!resp.ok) throw new Error('Could not load dashboard overview.');
        return (await resp.json()) as OverviewResponse;
      })
      .then((json) => {
        if (mounted) setData(json);
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Load failed');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [authFetch]);

  if (loading) {
    return <p className="text-sm text-slate-400">Loading operational overview...</p>;
  }
  if (error || !data) {
    return (
      <div className="rounded-md border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
        {error || 'Unable to load overview.'}
      </div>
    );
  }

  const metricCards = [
    { label: 'Active Orders', value: data.counts.activeTotal, to: '/admin/orders?scope=active', tone: 'text-white' },
    { label: 'Awaiting Questionnaire', value: data.counts.awaitingQuestionnaire, to: '/admin/orders?stage=awaiting_questionnaire', tone: 'text-slate-200' },
    { label: 'Ready to Shop', value: data.counts.readyToShop, to: '/admin/orders?stage=ready_to_shop', tone: 'text-slate-200' },
    { label: 'Shopping / Sourcing', value: data.counts.shoppingSourcing, to: '/admin/orders?stage=shopping_sourcing', tone: 'text-slate-200' },
    { label: 'Ready to Ship', value: data.counts.readyToShip, to: '/admin/orders?stage=ready_to_ship', tone: 'text-emerald-400' },
    { label: 'Due Soon (<=5d)', value: data.counts.dueSoon, to: '/admin/orders?deadline=due_soon', tone: 'text-amber-400' },
    { label: 'Overdue', value: data.counts.overdue, to: '/admin/orders?deadline=overdue', tone: 'text-red-400' },
    { label: 'Fulfilled Archive', value: data.counts.archivedTotal, to: '/admin/archive', tone: 'text-slate-400' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Overview</h1>
          <p className="mt-1 text-xs text-slate-400">
            Live order counts, sourcing needs, and fulfillment priorities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/shop"
            className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 whitespace-nowrap"
          >
            <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
            <span>Open Shop Mode ({data.outstandingItemsTotal} needed)</span>
          </Link>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <span>All Orders</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Live Metric Cards — Clickable to Filtered Orders */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metricCards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="rounded-md border border-slate-800 bg-[#161920] p-4 transition-colors hover:border-slate-600"
          >
            <div className="text-xs text-slate-400">{card.label}</div>
            <div className={`font-tabular mt-1.5 text-2xl font-bold ${card.tone}`}>
              {card.value}
            </div>
          </Link>
        ))}
      </div>

      {/* Priority Order Queue */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Orders Needing Attention</h2>
          <span className="text-xs text-slate-400">
            Unassigned sourced pieces: <strong className="font-tabular text-slate-200">{data.unassignedItemsCount}</strong>
          </span>
        </div>

        {data.priorityOrders.length === 0 ? (
          <div className="mt-4 rounded-md border border-slate-800 bg-[#161920] p-8 text-center">
            <p className="text-sm font-medium text-slate-200">No active orders yet.</p>
            <p className="mt-1.5 text-xs text-slate-400">
              Paid orders will appear here automatically after successful checkout confirmation.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-800 overflow-hidden rounded-md border border-slate-800 bg-[#161920]">
            {data.priorityOrders.map((order) => (
              <Link
                key={order.id}
                to={`/admin/orders/${order.id}`}
                className="flex flex-col justify-between gap-3 p-4 transition-colors hover:bg-slate-800/40 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                    <span className="font-tabular font-bold text-white">{order.orderNumber}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-medium text-slate-200">{order.customerName}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-xs text-slate-400">
                      {order.productName} ({order.optionLabel})
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span>Stage: <strong className="text-slate-200">{formatFulfillmentStageLabel(order.fulfillmentStage)}</strong></span>
                    <span>·</span>
                    <span className="font-tabular">
                      {order.progress.clothingObtained}/{order.progress.clothingRequired} clothing ·{' '}
                      {order.progress.accessoriesObtained}/{order.progress.accessoriesRequired} acc
                    </span>
                    <span>·</span>
                    <span>
                      Part 1: {order.part1Status === 'submitted' ? 'Submitted' : 'Incomplete'}
                    </span>
                    {order.lateSubmission && (
                      <span className="inline-flex items-center gap-1 text-amber-400">
                        <AlertCircle className="h-3.5 w-3.5" /> Late Questionnaire
                      </span>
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
                          : 'text-emerald-400'
                    }`}
                  >
                    {formatDeadlineLabel(order.deadlineIndicator)} ·{' '}
                    {order.deadlineIndicator === 'overdue'
                      ? `${order.daysOverdue}d overdue`
                      : `${order.daysRemaining}d left`}
                  </div>
                  <div className="font-tabular mt-0.5 text-[11px] text-slate-500">
                    Due {new Date(order.fulfillmentDueAt).toLocaleDateString()}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
