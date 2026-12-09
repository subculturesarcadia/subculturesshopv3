import type {
  AestheticId,
  DeadlineIndicator,
  FulfillmentStage,
  OrderRecord,
  Product,
  ProductOption,
  RequiredOrderItem,
  ShopNeedGroup,
  ShopNeedItem,
  UnassignedSourcedItem,
} from './types';

export const FULFILLMENT_WINDOW_DAYS = 21;
export const DUE_SOON_THRESHOLD_DAYS = 5;
export const IMAGE_RETENTION_DAYS = 30;
export const MAX_STYLE_UPLOADS = 5;
export const MAX_OUTFIT_UPLOADS_PER_OUTFIT = 5;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export function addDaysIso(isoTimestamp: string, days: number): string {
  const date = new Date(isoTimestamp);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function calculateDeadlineStatus(
  paidAtIso: string,
  fulfillmentDueAtIso: string,
  fulfilledAtIso: string | null,
  nowMs: number = Date.now(),
): {
  indicator: DeadlineIndicator;
  daysRemaining: number;
  daysOverdue: number;
} {
  if (fulfilledAtIso) {
    return { indicator: 'fulfilled', daysRemaining: 0, daysOverdue: 0 };
  }
  const dueMs = new Date(fulfillmentDueAtIso).getTime();
  const diffMs = dueMs - nowMs;
  const dayMs = 24 * 60 * 60 * 1000;

  if (diffMs < 0) {
    const daysOverdue = Math.max(1, Math.ceil(Math.abs(diffMs) / dayMs));
    return { indicator: 'overdue', daysRemaining: -daysOverdue, daysOverdue };
  }

  const daysRemaining = Math.ceil(diffMs / dayMs);
  if (daysRemaining <= DUE_SOON_THRESHOLD_DAYS) {
    return { indicator: 'due_soon', daysRemaining, daysOverdue: 0 };
  }
  return { indicator: 'on_track', daysRemaining, daysOverdue: 0 };
}

export function calculateItemProgress(items: RequiredOrderItem[]): {
  clothingObtained: number;
  clothingRequired: number;
  accessoriesObtained: number;
  accessoriesRequired: number;
  totalObtained: number;
  totalRequired: number;
  allObtained: boolean;
} {
  let clothingObtained = 0;
  let clothingRequired = 0;
  let accessoriesObtained = 0;
  let accessoriesRequired = 0;

  for (const item of items) {
    if (item.category === 'clothing') {
      clothingRequired += 1;
      if (item.acquisitionStatus === 'obtained') clothingObtained += 1;
    } else {
      accessoriesRequired += 1;
      if (item.acquisitionStatus === 'obtained') accessoriesObtained += 1;
    }
  }

  const totalObtained = clothingObtained + accessoriesObtained;
  const totalRequired = clothingRequired + accessoriesRequired;

  return {
    clothingObtained,
    clothingRequired,
    accessoriesObtained,
    accessoriesRequired,
    totalObtained,
    totalRequired,
    allObtained: totalRequired > 0 && totalObtained === totalRequired,
  };
}

/**
 * Derive the fulfillment stage from order state.
 * Never automatically marks an order 'fulfilled' or 'archived' — manual owner action only.
 */
export function deriveFulfillmentStage(order: {
  fulfilledAt: string | null;
  archivedAt: string | null;
  part1Status: OrderRecord['part1Status'];
  requiredItems: RequiredOrderItem[];
  fulfillmentStage?: FulfillmentStage;
}): FulfillmentStage {
  if (order.archivedAt || order.fulfilledAt) {
    return 'archived';
  }
  const progress = calculateItemProgress(order.requiredItems);
  if (progress.allObtained) {
    return 'ready_to_ship';
  }
  if (progress.totalObtained > 0) {
    return 'shopping_sourcing';
  }
  if (order.part1Status !== 'submitted') {
    return 'awaiting_questionnaire';
  }
  if (order.fulfillmentStage === 'shopping_sourcing') {
    return 'shopping_sourcing';
  }
  return 'ready_to_shop';
}

/**
 * Automatically generate individual required item records for a newly paid order.
 * Owner can freely edit, add, or remove checklist items later without changing the purchase snapshot.
 */
export function generateInitialRequiredItems(params: {
  orderId: string;
  product: Product;
  option: ProductOption;
  primaryAesthetic: AestheticId;
  idFactory?: (index: number) => string;
}): RequiredOrderItem[] {
  const { orderId, product, option, primaryAesthetic } = params;
  const makeId = params.idFactory ?? ((i: number) => `${orderId}-item-${i + 1}`);
  const items: RequiredOrderItem[] = [];
  let idx = 0;

  if (product.family === 'outfit_bundle') {
    const outfitCount = Math.max(1, option.outfitCount);
    for (let outfitNum = 1; outfitNum <= outfitCount; outfitNum++) {
      items.push({
        id: makeId(idx++),
        orderId,
        outfitIndex: outfitNum,
        aesthetic: primaryAesthetic,
        category: 'clothing',
        itemType: 'Top or Dress',
        size: 'Not specified',
        preference: '',
        avoidance: '',
        description: `Outfit ${outfitNum} — primary top / dress centerpiece`,
        acquisitionStatus: 'needed',
        obtainedAt: null,
        privateNote: '',
        assignedSourcedItemId: null,
      });
      items.push({
        id: makeId(idx++),
        orderId,
        outfitIndex: outfitNum,
        aesthetic: primaryAesthetic,
        category: 'clothing',
        itemType: 'Bottom or Layer',
        size: 'Not specified',
        preference: '',
        avoidance: '',
        description: `Outfit ${outfitNum} — coordinating bottom or outer layer`,
        acquisitionStatus: 'needed',
        obtainedAt: null,
        privateNote: '',
        assignedSourcedItemId: null,
      });
      items.push({
        id: makeId(idx++),
        orderId,
        outfitIndex: outfitNum,
        aesthetic: primaryAesthetic,
        category: 'accessory',
        itemType: 'Outfit Accessory 1',
        size: 'One Size',
        preference: '',
        avoidance: '',
        description: `Outfit ${outfitNum} — curated accessory (1–3 per outfit; editable)`,
        acquisitionStatus: 'needed',
        obtainedAt: null,
        privateNote: '',
        assignedSourcedItemId: null,
      });
    }
    return items;
  }

  for (let c = 1; c <= option.clothingCount; c++) {
    const suggestedType =
      c === 1
        ? 'Top'
        : c === 2
          ? 'Bottom'
          : c === 3
            ? 'Top / Layer'
            : c === 4
              ? 'Bottom / Skirt'
              : 'Statement Piece';
    items.push({
      id: makeId(idx++),
      orderId,
      outfitIndex: null,
      aesthetic: primaryAesthetic,
      category: 'clothing',
      itemType: suggestedType,
      size: 'Not specified',
      preference: '',
      avoidance: '',
      description: `Curated ${primaryAesthetic.toUpperCase()} clothing piece #${c}`,
      acquisitionStatus: 'needed',
      obtainedAt: null,
      privateNote: '',
      assignedSourcedItemId: null,
    });
  }

  for (let a = 1; a <= option.accessoryCount; a++) {
    items.push({
      id: makeId(idx++),
      orderId,
      outfitIndex: null,
      aesthetic: primaryAesthetic,
      category: 'accessory',
      itemType: 'Jewelry / Accessory',
      size: 'One Size',
      preference: '',
      avoidance: '',
      description: `Curated ${primaryAesthetic.toUpperCase()} accessory #${a}`,
      acquisitionStatus: 'needed',
      obtainedAt: null,
      privateNote: '',
      assignedSourcedItemId: null,
    });
  }

  return items;
}

/**
 * Aggregate all outstanding required items across active (non-fulfilled/archived) orders.
 */
export function aggregateShopNeeds(
  orders: OrderRecord[],
  groupBy: 'aesthetic_category' | 'aesthetic_category_size' | 'aesthetic_category_size_type' = 'aesthetic_category_size',
  nowMs: number = Date.now(),
): {
  totalOutstandingClothing: number;
  totalOutstandingAccessories: number;
  totalOutstandingItems: number;
  activeOrderCount: number;
  byAesthetic: Record<AestheticId, { clothing: number; accessories: number; total: number }>;
  groups: ShopNeedGroup[];
  allNeeds: ShopNeedItem[];
} {
  const byAesthetic: Record<AestheticId, { clothing: number; accessories: number; total: number }> = {
    y2k: { clothing: 0, accessories: 0, total: 0 },
    alternative: { clothing: 0, accessories: 0, total: 0 },
    fairy: { clothing: 0, accessories: 0, total: 0 },
  };

  let totalOutstandingClothing = 0;
  let totalOutstandingAccessories = 0;
  const activeOrdersRepresented = new Set<string>();
  const allNeeds: ShopNeedItem[] = [];
  const groupMap = new Map<string, ShopNeedGroup>();

  for (const order of orders) {
    if (order.fulfilledAt || order.archivedAt || order.paymentStatus !== 'paid') {
      continue;
    }
    const deadline = calculateDeadlineStatus(
      order.paidAt,
      order.fulfillmentDueAt,
      order.fulfilledAt,
      nowMs,
    );
    const hasInspirationPhotos = order.inspirationFiles.some(
      (f) => f.uploadStatus === 'uploaded',
    );

    for (const item of order.requiredItems) {
      if (item.acquisitionStatus === 'obtained') continue;

      activeOrdersRepresented.add(order.id);
      if (item.category === 'clothing') {
        totalOutstandingClothing += 1;
        byAesthetic[item.aesthetic].clothing += 1;
      } else {
        totalOutstandingAccessories += 1;
        byAesthetic[item.aesthetic].accessories += 1;
      }
      byAesthetic[item.aesthetic].total += 1;

      const need: ShopNeedItem = {
        item,
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        productName: order.productSnapshot.name,
        productFamily: order.productSnapshot.family,
        optionLabel: order.optionSnapshot.label,
        deadlineIndicator: deadline.indicator,
        daysRemaining: deadline.daysRemaining,
        part1Completed: order.part1Status === 'submitted',
        hasInspirationPhotos,
      };
      allNeeds.push(need);

      const sizeVal = item.size?.trim() || 'Not specified';
      const typeVal = item.itemType?.trim() || (item.category === 'clothing' ? 'Clothing' : 'Accessory');
      const key =
        groupBy === 'aesthetic_category'
          ? `${item.aesthetic}::${item.category}`
          : groupBy === 'aesthetic_category_size'
            ? `${item.aesthetic}::${item.category}::${sizeVal.toLowerCase()}`
            : `${item.aesthetic}::${item.category}::${sizeVal.toLowerCase()}::${typeVal.toLowerCase()}`;

      let group = groupMap.get(key);
      if (!group) {
        group = {
          key,
          aesthetic: item.aesthetic,
          category: item.category,
          size: groupBy === 'aesthetic_category' ? 'All sizes' : sizeVal,
          itemType:
            groupBy === 'aesthetic_category_size_type'
              ? typeVal
              : item.category === 'clothing'
                ? 'Clothing'
                : 'Accessories',
          count: 0,
          orderCount: 0,
          needs: [],
        };
        groupMap.set(key, group);
      }
      group.needs.push(need);
      group.count += 1;
    }
  }

  const groups = Array.from(groupMap.values()).map((g) => ({
    ...g,
    orderCount: new Set(g.needs.map((n) => n.orderId)).size,
  }));

  groups.sort((a, b) => {
    if (a.aesthetic !== b.aesthetic) return a.aesthetic.localeCompare(b.aesthetic);
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return b.count - a.count;
  });

  return {
    totalOutstandingClothing,
    totalOutstandingAccessories,
    totalOutstandingItems: totalOutstandingClothing + totalOutstandingAccessories,
    activeOrderCount: activeOrdersRepresented.size,
    byAesthetic,
    groups,
    allNeeds,
  };
}

/**
 * Validate whether an unassigned sourced item can be assigned to a required order item.
 * Prevents one physical item from satisfying two customer orders simultaneously.
 */
export function canAssignSourcedItem(
  sourcedItem: UnassignedSourcedItem,
  targetOrderId: string,
  targetRequiredItemId: string,
): { ok: true } | { ok: false; reason: string } {
  if (
    sourcedItem.assignedRequiredItemId &&
    sourcedItem.assignedRequiredItemId !== targetRequiredItemId
  ) {
    return {
      ok: false,
      reason: `This sourced item is already assigned to order ${sourcedItem.assignedOrderId}. Unassign or reassign it first.`,
    };
  }
  if (!targetOrderId || !targetRequiredItemId) {
    return { ok: false, reason: 'Target order and item are required.' };
  }
  return { ok: true };
}

export function isValidSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getUploadLimitForOrder(order: Pick<OrderRecord, 'productSnapshot' | 'outfitCount'>): {
  perOutfit: number;
  totalMax: number;
} {
  if (order.productSnapshot.family === 'outfit_bundle') {
    const outfits = Math.max(1, order.outfitCount || 1);
    return {
      perOutfit: MAX_OUTFIT_UPLOADS_PER_OUTFIT,
      totalMax: outfits * MAX_OUTFIT_UPLOADS_PER_OUTFIT,
    };
  }
  return { perOutfit: MAX_STYLE_UPLOADS, totalMax: MAX_STYLE_UPLOADS };
}

export function formatFulfillmentStageLabel(stage: FulfillmentStage): string {
  switch (stage) {
    case 'awaiting_questionnaire':
      return 'Awaiting Questionnaire';
    case 'ready_to_shop':
      return 'Ready to Shop';
    case 'shopping_sourcing':
      return 'Shopping / Sourcing';
    case 'ready_to_ship':
      return 'Ready to Ship';
    case 'fulfilled':
      return 'Fulfilled';
    case 'archived':
      return 'Archived';
  }
}

export function formatDeadlineLabel(indicator: DeadlineIndicator): string {
  switch (indicator) {
    case 'on_track':
      return 'On Track';
    case 'due_soon':
      return 'Due Soon';
    case 'overdue':
      return 'Overdue';
    case 'fulfilled':
      return 'Fulfilled';
  }
}
