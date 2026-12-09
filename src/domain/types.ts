export type AestheticId = 'y2k' | 'alternative' | 'fairy';

export type ProductFamily =
  | 'style_bundle'
  | 'outfit_bundle'
  | 'accessory_bundle'
  | 'themed_bundle';

export type FulfillmentStage =
  | 'awaiting_questionnaire'
  | 'ready_to_shop'
  | 'shopping_sourcing'
  | 'ready_to_ship'
  | 'fulfilled'
  | 'archived';

export type DeadlineIndicator = 'on_track' | 'due_soon' | 'overdue' | 'fulfilled';

export type Part1Status = 'not_started' | 'in_progress' | 'submitted';
export type Part2Status = 'not_started' | 'in_progress' | 'saved' | 'submitted' | 'skipped';

export interface ProductOption {
  id: string;
  label: string;
  subtitle: string;
  priceCents: number;
  clothingCount: number;
  accessoryCount: number;
  outfitCount: number;
  accessoryNote?: string;
}

export interface ProductImageAsset {
  src: string;
  alt: string;
  caption?: string;
}

export interface Product {
  id: string;
  slug: string;
  family: ProductFamily;
  aesthetic: AestheticId | 'blend';
  name: string;
  shortTagline: string;
  description: string;
  whatsIncluded: string[];
  curationNotes: string;
  availability: 'active' | 'coming_soon';
  displayOrder: number;
  images: ProductImageAsset[];
  options: ProductOption[];
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  productSlug: string;
  productName: string;
  family: ProductFamily;
  optionId: string;
  optionLabel: string;
  priceCents: number;
  primaryAesthetic: AestheticId;
  styleBlend: AestheticId[];
  outfitCount: number;
  clothingCount: number;
  accessoryCount: number;
  imageSrc: string;
  quantity: number;
}

export interface ShippingAddress {
  recipientName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OutfitPreferenceDraft {
  outfitIndex: number;
  aestheticDirection: string;
  vibeNotes: string;
  pinterestUrl?: string;
}

export interface QuestionnairePart1Answers {
  topSize: string;
  topSizeOther?: string;
  bottomSize: string;
  shoeSize?: string;
  fitPreferences: string[];
  fitNotes?: string;
  favoriteColors: string[];
  favoriteColorsOther?: string;
  dislikedColors: string[];
  dislikedColorsOther?: string;
  noGos: string;
  favoriteItems: string[];
  favoriteItemsOther?: string;
  primaryStyle: string;
  secondaryStyles: string[];
  piercedEars: 'yes' | 'no' | 'other';
  piercedEarsNote?: string;
  // Outfit Bundle specific
  comfortDresses?: 'yes' | 'no' | 'depends';
  comfortDressWithShoesOrShawl?: 'yes' | 'no' | 'depends';
  comfortSkirts?: 'yes' | 'no' | 'depends';
  comfortJeans?: 'yes' | 'no' | 'depends';
  comfortSoftPants?: 'yes' | 'no' | 'depends';
  comfortShoesConsidered?: 'yes' | 'no';
  outfitCoordinationStyle?: 'cohesive' | 'experimental' | 'blend';
  outfitSpecificNotes?: OutfitPreferenceDraft[];
  // Accessory Bundle specific
  jewelryMetalPreference?: string;
  preferredAccessoryTypes?: string[];
  additionalComments: string;
  pinterestUrl?: string;
}

export interface CategoryPreferenceRank {
  category: string;
  preference: 'primary' | 'secondary' | 'neutral' | 'avoid';
}

export interface QuestionnairePart2Answers {
  categoryRanks: CategoryPreferenceRank[];
  sliders: {
    fittedToOversized: number; // 1-5
    subtleToStatement: number; // 1-5
    classicToExperimental: number; // 1-5
    darkToColorful: number; // 1-5
  };
  secondaryAestheticBlend: string;
  patternMaterialLikes: string;
  patternMaterialDislikes: string;
  outfitDeepDive: OutfitPreferenceDraft[];
  freeTextNotes: string;
  pinterestUrl?: string;
}

export interface InspirationFileRecord {
  id: string;
  orderId: string;
  stage: 'part1' | 'part2';
  outfitIndex: number | null;
  storageKey: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  uploadStatus: 'uploaded' | 'expired' | 'failed';
  uploadedAt: string;
  retentionExpiresAt: string | null;
}

export interface PinterestLinkRecord {
  id: string;
  orderId: string;
  outfitIndex: number | null;
  url: string;
  label: string;
  createdAt: string;
}

export interface RequiredOrderItem {
  id: string;
  orderId: string;
  outfitIndex: number | null;
  aesthetic: AestheticId;
  category: 'clothing' | 'accessory';
  itemType: string;
  size: string;
  preference: string;
  avoidance: string;
  description: string;
  acquisitionStatus: 'needed' | 'obtained';
  obtainedAt: string | null;
  privateNote: string;
  assignedSourcedItemId: string | null;
}

export interface UnassignedSourcedItem {
  id: string;
  title: string;
  aesthetic: AestheticId;
  category: 'clothing' | 'accessory';
  size: string;
  note: string;
  assignedOrderId: string | null;
  assignedRequiredItemId: string | null;
  createdAt: string;
}

export interface OrderNote {
  id: string;
  orderId: string;
  itemId: string | null;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLogRecord {
  id: string;
  orderId: string;
  messageType: 'confirmation' | 'reminder_day5' | 'reminder_day7' | 'shipping';
  recipient: string;
  status: 'sent' | 'logged_local' | 'failed';
  errorMessage?: string;
  idempotencyKey: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  orderId: string;
  action: string;
  summary: string;
  actor: 'system' | 'customer' | 'owner';
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  shipping: ShippingAddress;
  marketingOptIn: boolean;
  productSnapshot: {
    productId: string;
    slug: string;
    name: string;
    family: ProductFamily;
  };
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
  paymentStatus: 'paid';
  paymentMode: 'stripe' | 'test_mode';
  stripeSessionId: string;
  questionnaireTokenHash: string;
  part1Status: Part1Status;
  part1SubmittedAt: string | null;
  part1Answers: QuestionnairePart1Answers | null;
  part2Status: Part2Status;
  part2LastSavedAt: string | null;
  part2SubmittedAt: string | null;
  part2Answers: QuestionnairePart2Answers | null;
  lateSubmission: boolean;
  fulfillmentStage: FulfillmentStage;
  paidAt: string;
  fulfillmentDueAt: string;
  fulfilledAt: string | null;
  trackingCarrier: string | null;
  trackingNumber: string | null;
  archivedAt: string | null;
  requiredItems: RequiredOrderItem[];
  inspirationFiles: InspirationFileRecord[];
  pinterestLinks: PinterestLinkRecord[];
  notes: OrderNote[];
  emailLogs: EmailLogRecord[];
  auditEvents: AuditEvent[];
}

export interface ShopNeedItem {
  item: RequiredOrderItem;
  orderId: string;
  orderNumber: string;
  customerName: string;
  productName: string;
  productFamily: ProductFamily;
  optionLabel: string;
  deadlineIndicator: DeadlineIndicator;
  daysRemaining: number;
  part1Completed: boolean;
  hasInspirationPhotos: boolean;
}

export interface ShopNeedGroup {
  key: string;
  aesthetic: AestheticId;
  category: 'clothing' | 'accessory';
  size: string;
  itemType: string;
  count: number;
  orderCount: number;
  needs: ShopNeedItem[];
}
