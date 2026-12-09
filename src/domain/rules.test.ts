import test from 'node:test';
import assert from 'node:assert/strict';
import { findProductOption, PRODUCTS } from './catalog';
import {
  addDaysIso,
  aggregateShopNeeds,
  calculateDeadlineStatus,
  calculateItemProgress,
  canAssignSourcedItem,
  deriveFulfillmentStage,
  generateInitialRequiredItems,
  getUploadLimitForOrder,
  isValidSafeHttpUrl,
} from './rules';
import type { OrderRecord, UnassignedSourcedItem } from './types';

test('catalog enforces exact approved listings, tiers, and prices', () => {
  const activeStyleBundles = PRODUCTS.filter((p) => p.family === 'style_bundle');
  assert.equal(activeStyleBundles.length, 3);

  const outfitBundles = PRODUCTS.filter((p) => p.family === 'outfit_bundle');
  assert.equal(outfitBundles.length, 1);

  const accessoryBundles = PRODUCTS.filter((p) => p.family === 'accessory_bundle');
  assert.equal(accessoryBundles.length, 3);

  const comingSoon = PRODUCTS.filter((p) => p.availability === 'coming_soon');
  assert.equal(comingSoon.length, 1);
  assert.equal(findProductOption('prod-themed-bundles', 'any'), null);

  const y2kMed = findProductOption('prod-y2k-style', 'style-medium');
  assert.ok(y2kMed);
  assert.equal(y2kMed.option.priceCents, 17500);
  assert.equal(y2kMed.option.clothingCount, 5);
  assert.equal(y2kMed.option.accessoryCount, 1);

  const outfit2 = findProductOption('prod-outfit-bundle', 'outfit-2');
  assert.ok(outfit2);
  assert.equal(outfit2.option.priceCents, 15000);
  assert.equal(outfit2.option.outfitCount, 2);

  const accLarge = findProductOption('prod-fairy-accessories', 'acc-large');
  assert.ok(accLarge);
  assert.equal(accLarge.option.priceCents, 7500);
  assert.equal(accLarge.option.accessoryCount, 10);
});

test('required item auto-generation creates individual records for Style and Outfit Bundles', () => {
  const med = findProductOption('prod-alt-style', 'style-medium')!;
  const items = generateInitialRequiredItems({
    orderId: 'ord-1',
    product: med.product,
    option: med.option,
    primaryAesthetic: 'alternative',
  });
  assert.equal(items.length, 6);
  assert.equal(items.filter((i) => i.category === 'clothing').length, 5);
  assert.equal(items.filter((i) => i.category === 'accessory').length, 1);

  const outfit2 = findProductOption('prod-outfit-bundle', 'outfit-2')!;
  const outfitItems = generateInitialRequiredItems({
    orderId: 'ord-2',
    product: outfit2.product,
    option: outfit2.option,
    primaryAesthetic: 'fairy',
  });
  assert.equal(outfitItems.filter((i) => i.outfitIndex === 1).length, 3);
  assert.equal(outfitItems.filter((i) => i.outfitIndex === 2).length, 3);
});

test('21-day deadline transitions cleanly across On Track, Due Soon (<=5d), Overdue, and manual Fulfilled', () => {
  const paidAt = '2026-12-01T12:00:00.000Z';
  const dueAt = addDaysIso(paidAt, 21); // 2026-12-22T12:00:00.000Z

  const day10 = calculateDeadlineStatus(paidAt, dueAt, null, new Date('2026-12-11T12:00:00.000Z').getTime());
  assert.equal(day10.indicator, 'on_track');
  assert.equal(day10.daysRemaining, 11);

  const day17 = calculateDeadlineStatus(paidAt, dueAt, null, new Date('2026-12-18T12:00:00.000Z').getTime());
  assert.equal(day17.indicator, 'due_soon');
  assert.equal(day17.daysRemaining, 4);

  const day24 = calculateDeadlineStatus(paidAt, dueAt, null, new Date('2026-12-25T12:00:00.000Z').getTime());
  assert.equal(day24.indicator, 'overdue');
  assert.equal(day24.daysOverdue, 3);

  const fulfilled = calculateDeadlineStatus(paidAt, dueAt, '2026-12-26T00:00:00.000Z', new Date('2026-12-27T00:00:00.000Z').getTime());
  assert.equal(fulfilled.indicator, 'fulfilled');
});

test('all items obtained transitions order to Ready to Ship, never automatically Fulfilled', () => {
  const mini = findProductOption('prod-y2k-style', 'style-mini')!;
  const items = generateInitialRequiredItems({
    orderId: 'ord-3',
    product: mini.product,
    option: mini.option,
    primaryAesthetic: 'y2k',
  });

  assert.equal(
    deriveFulfillmentStage({
      fulfilledAt: null,
      archivedAt: null,
      part1Status: 'not_started',
      requiredItems: items,
    }),
    'awaiting_questionnaire',
  );

  items[0].acquisitionStatus = 'obtained';
  assert.equal(
    deriveFulfillmentStage({
      fulfilledAt: null,
      archivedAt: null,
      part1Status: 'submitted',
      requiredItems: items,
    }),
    'shopping_sourcing',
  );

  for (const it of items) it.acquisitionStatus = 'obtained';
  const progress = calculateItemProgress(items);
  assert.equal(progress.allObtained, true);
  assert.equal(progress.clothingObtained, 2);
  assert.equal(progress.accessoriesObtained, 1);

  assert.equal(
    deriveFulfillmentStage({
      fulfilledAt: null,
      archivedAt: null,
      part1Status: 'submitted',
      requiredItems: items,
    }),
    'ready_to_ship',
  );
});

test('Shop aggregation excludes obtained items and archived orders while preserving outfit associations', () => {
  const mini = findProductOption('prod-y2k-style', 'style-mini')!;
  const items1 = generateInitialRequiredItems({
    orderId: 'ord-a',
    product: mini.product,
    option: mini.option,
    primaryAesthetic: 'y2k',
  });
  items1[0].acquisitionStatus = 'obtained';
  items1[1].size = 'M';

  const items2 = generateInitialRequiredItems({
    orderId: 'ord-b',
    product: mini.product,
    option: mini.option,
    primaryAesthetic: 'y2k',
  });

  const baseOrder = (id: string, num: string, items: typeof items1, fulfilledAt: string | null): OrderRecord => ({
    id,
    orderNumber: num,
    customerName: 'Test Customer',
    customerEmail: 'test@example.com',
    shipping: {
      recipientName: 'Test Customer',
      line1: '123 Main',
      city: 'Austin',
      state: 'TX',
      postalCode: '78701',
      country: 'US',
    },
    marketingOptIn: false,
    productSnapshot: { productId: mini.product.id, slug: mini.product.slug, name: mini.product.name, family: mini.product.family },
    optionSnapshot: {
      optionId: mini.option.id,
      label: mini.option.label,
      priceCents: mini.option.priceCents,
      clothingCount: mini.option.clothingCount,
      accessoryCount: mini.option.accessoryCount,
      outfitCount: 0,
    },
    primaryAesthetic: 'y2k',
    styleBlend: [],
    outfitCount: 0,
    priceCents: mini.option.priceCents,
    paymentStatus: 'paid',
    paymentMode: 'test_mode',
    stripeSessionId: `sess_${id}`,
    questionnaireTokenHash: 'hash',
    part1Status: 'submitted',
    part1SubmittedAt: '2026-12-01T12:00:00.000Z',
    part1Answers: null,
    part2Status: 'not_started',
    part2LastSavedAt: null,
    part2SubmittedAt: null,
    part2Answers: null,
    lateSubmission: false,
    fulfillmentStage: fulfilledAt ? 'archived' : 'shopping_sourcing',
    paidAt: '2026-12-01T12:00:00.000Z',
    fulfillmentDueAt: addDaysIso('2026-12-01T12:00:00.000Z', 21),
    fulfilledAt,
    trackingCarrier: null,
    trackingNumber: null,
    archivedAt: fulfilledAt,
    requiredItems: items,
    inspirationFiles: [],
    pinterestLinks: [],
    notes: [],
    emailLogs: [],
    auditEvents: [],
  });

  const agg = aggregateShopNeeds([
    baseOrder('ord-a', 'SUB-1001', items1, null),
    baseOrder('ord-b', 'SUB-1002', items2, '2026-12-05T00:00:00.000Z'),
  ]);

  assert.equal(agg.activeOrderCount, 1);
  assert.equal(agg.totalOutstandingClothing, 1);
  assert.equal(agg.totalOutstandingAccessories, 1);
  assert.equal(agg.byAesthetic.y2k.total, 2);
});

test('unassigned sourced item cannot be double-assigned across two orders', () => {
  const sourced: UnassignedSourcedItem = {
    id: 'src-1',
    title: 'Vintage olive knit cardigan',
    aesthetic: 'fairy',
    category: 'clothing',
    size: 'M',
    note: 'Found at estate sale',
    assignedOrderId: 'ord-1',
    assignedRequiredItemId: 'ord-1-item-1',
    createdAt: '2026-12-06T00:00:00.000Z',
  };

  const blocked = canAssignSourcedItem(sourced, 'ord-2', 'ord-2-item-1');
  assert.equal(blocked.ok, false);

  const same = canAssignSourcedItem(sourced, 'ord-1', 'ord-1-item-1');
  assert.equal(same.ok, true);
});

test('URL validation and upload limits enforce safe schemes and outfit caps', () => {
  assert.equal(isValidSafeHttpUrl('https://pinterest.com/subcultures/y2k'), true);
  assert.equal(isValidSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeHttpUrl('data:text/html,boom'), false);

  assert.deepEqual(
    getUploadLimitForOrder({ productSnapshot: { productId: 'p', slug: 's', name: 'n', family: 'style_bundle' }, outfitCount: 0 }),
    { perOutfit: 5, totalMax: 5 },
  );
  assert.deepEqual(
    getUploadLimitForOrder({ productSnapshot: { productId: 'p', slug: 's', name: 'n', family: 'outfit_bundle' }, outfitCount: 3 }),
    { perOutfit: 5, totalMax: 15 },
  );
});
