import { HERO_ASSETS, LISTING_ASSETS } from '../config/assets';
import type { AestheticId, Product, ProductOption } from './types';

export const AESTHETIC_META: Record<
  AestheticId,
  {
    id: AestheticId;
    name: string;
    route: string;
    shortDesc: string;
    vibeKeywords: string[];
  }
> = {
  y2k: {
    id: 'y2k',
    name: 'Y2K',
    route: '/y2k',
    shortDesc: 'McBling, pink glam, rhinestones, low-rise denim, glossy early-2000s pop fashion.',
    vibeKeywords: ['McBling', 'Pink Glam', 'Rhinestones', 'Early 2000s'],
  },
  alternative: {
    id: 'alternative',
    name: 'Alternative',
    route: '/alternative',
    shortDesc: 'Goth, punk, grunge, and emo—distressed leather, plaid, lace, mesh, and silver hardware.',
    vibeKeywords: ['Goth', 'Punk', 'Grunge', 'Emo'],
  },
  fairy: {
    id: 'fairy',
    name: 'Fairy',
    route: '/fairy',
    shortDesc: 'Fairy grunge, soft goth, earthy goth hippie—moss, walnut, worn vintage knits, and moths.',
    vibeKeywords: ['Fairy Grunge', 'Soft Goth', 'Earthy Vintage', 'Woodland'],
  },
};

export const STYLE_BUNDLE_OPTIONS: ProductOption[] = [
  {
    id: 'style-mini',
    label: 'Mini',
    subtitle: '2 clothing pieces · 1 accessory',
    priceCents: 7500,
    clothingCount: 2,
    accessoryCount: 1,
    outfitCount: 0,
  },
  {
    id: 'style-small',
    label: 'Small',
    subtitle: '3 clothing pieces · 1 accessory',
    priceCents: 9500,
    clothingCount: 3,
    accessoryCount: 1,
    outfitCount: 0,
  },
  {
    id: 'style-medium',
    label: 'Medium',
    subtitle: '5 clothing pieces · 1 accessory',
    priceCents: 17500,
    clothingCount: 5,
    accessoryCount: 1,
    outfitCount: 0,
  },
  {
    id: 'style-large',
    label: 'Large',
    subtitle: '8 clothing pieces · 3 accessories',
    priceCents: 25000,
    clothingCount: 8,
    accessoryCount: 3,
    outfitCount: 0,
  },
];

export const OUTFIT_BUNDLE_OPTIONS: ProductOption[] = [
  {
    id: 'outfit-1',
    label: '1 Complete Outfit',
    subtitle: '1 head-to-toe coordinated look + 1–3 curated accessories',
    priceCents: 10000,
    clothingCount: 2,
    accessoryCount: 2,
    outfitCount: 1,
    accessoryNote: 'Accessories vary from 1 to 3 pieces per outfit depending on the look.',
  },
  {
    id: 'outfit-2',
    label: '2 Complete Outfits',
    subtitle: '2 head-to-toe coordinated looks + curated accessories for each',
    priceCents: 15000,
    clothingCount: 4,
    accessoryCount: 4,
    outfitCount: 2,
    accessoryNote: 'Accessories vary from 1 to 3 pieces per outfit depending on the look.',
  },
  {
    id: 'outfit-3',
    label: '3 Complete Outfits',
    subtitle: '3 head-to-toe coordinated looks + curated accessories for each',
    priceCents: 20000,
    clothingCount: 6,
    accessoryCount: 6,
    outfitCount: 3,
    accessoryNote: 'Accessories vary from 1 to 3 pieces per outfit depending on the look.',
  },
];

export const ACCESSORY_BUNDLE_OPTIONS: ProductOption[] = [
  {
    id: 'acc-mini',
    label: 'Mini',
    subtitle: '1 curated accessory',
    priceCents: 1200,
    clothingCount: 0,
    accessoryCount: 1,
    outfitCount: 0,
  },
  {
    id: 'acc-small',
    label: 'Small',
    subtitle: '3 curated accessories',
    priceCents: 2500,
    clothingCount: 0,
    accessoryCount: 3,
    outfitCount: 0,
  },
  {
    id: 'acc-medium',
    label: 'Medium',
    subtitle: '5 curated accessories',
    priceCents: 4000,
    clothingCount: 0,
    accessoryCount: 5,
    outfitCount: 0,
  },
  {
    id: 'acc-large',
    label: 'Large',
    subtitle: '10 curated accessories',
    priceCents: 7500,
    clothingCount: 0,
    accessoryCount: 10,
    outfitCount: 0,
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'prod-y2k-style',
    slug: 'y2k-style-bundle',
    family: 'style_bundle',
    aesthetic: 'y2k',
    name: 'Y2K Style Bundle',
    shortTagline: 'A curated collection of individual early-2000s pieces tailored to your taste.',
    description:
      'Built to expand your wardrobe with hand-sourced Y2K and McBling staples—think embellished baby tees, satin lace camis, low-rise denim, velour layers, and sparkly finishing touches. Items are curated as versatile individual pieces rather than fixed head-to-toe outfits.',
    whatsIncluded: [
      'Your selected tier of individually sourced clothing pieces and accessories',
      'Post-purchase essential questionnaire (sizes, fits, colors, and absolute no-gos)',
      'Optional Part 2 deep customization + up to 5 inspiration photo uploads & Pinterest link',
      'Free shipping · Curated within 21 calendar days',
    ],
    curationNotes:
      'Pieces are individually thrifted, vintage, and occasionally new. Listing photos illustrate the Y2K mood and curation quality—they do not guarantee the exact pictured items.',
    availability: 'active',
    displayOrder: 1,
    images: [
      {
        src: LISTING_ASSETS.y2kStyle1.src,
        alt: LISTING_ASSETS.y2kStyle1.alt,
        caption: 'Inspiration collage — actual pieces are individually curated for you',
      },
      {
        src: LISTING_ASSETS.y2kStyle2.src,
        alt: LISTING_ASSETS.y2kStyle2.alt,
        caption: 'More Y2K silhouettes, denim, and rhinestone details',
      },
      {
        src: HERO_ASSETS.y2k.src,
        alt: HERO_ASSETS.y2k.alt,
        caption: 'Y2K editorial styling inspiration',
      },
    ],
    options: STYLE_BUNDLE_OPTIONS,
  },
  {
    id: 'prod-alt-style',
    slug: 'alternative-style-bundle',
    family: 'style_bundle',
    aesthetic: 'alternative',
    name: 'Alternative Style Bundle',
    shortTagline: 'Goth, punk, grunge, and emo wardrobe pieces sourced around your personal edge.',
    description:
      'A hand-picked assortment of dark alternative essentials spanning goth, punk, grunge, and emo—weathered leather, vintage band & graphic tees, dark plaid, mesh, lace, distressed denim, and silver hardware. Ideal for mixing into your existing rotation.',
    whatsIncluded: [
      'Your selected tier of individually sourced clothing pieces and accessories',
      'Post-purchase essential questionnaire covering sub-styles, sizes, fits, and hard no-gos',
      'Optional Part 2 deep customization + up to 5 inspiration photo uploads & Pinterest link',
      'Free shipping · Curated within 21 calendar days',
    ],
    curationNotes:
      'Every bundle is one-of-a-kind using primarily thrifted and vintage pieces. Listing photos are styling examples and do not guarantee exact photographed garments.',
    availability: 'active',
    displayOrder: 2,
    images: [
      {
        src: LISTING_ASSETS.altStyle1.src,
        alt: LISTING_ASSETS.altStyle1.alt,
        caption: 'Inspiration collage — goth, punk, grunge, and emo curation examples',
      },
      {
        src: HERO_ASSETS.alternative.src,
        alt: HERO_ASSETS.alternative.alt,
        caption: 'Alternative editorial styling direction',
      },
    ],
    options: STYLE_BUNDLE_OPTIONS,
  },
  {
    id: 'prod-fairy-style',
    slug: 'fairy-style-bundle',
    family: 'style_bundle',
    aesthetic: 'fairy',
    name: 'Fairy Style Bundle',
    shortTagline: 'Earthy fairy-grunge, soft-goth, and lived-in vintage pieces with subtle mystique.',
    description:
      'A moody, tactile collection rooted in fairy grunge, soft goth, and earthy vintage styling—mossy knits, lace-up camis, distressed mesh, patchwork skirts, utility cargos, and delicate moth or crystal accents. Curated as versatile wardrobe pieces.',
    whatsIncluded: [
      'Your selected tier of individually sourced clothing pieces and accessories',
      'Post-purchase essential questionnaire for sizes, earthy palettes, fits, and no-gos',
      'Optional Part 2 deep customization + up to 5 inspiration photo uploads & Pinterest link',
      'Free shipping · Curated within 21 calendar days',
    ],
    curationNotes:
      'Sourced individually from vintage and thrifted finds (occasionally new). Product images demonstrate the earthy fairy-grunge aesthetic rather than exact guaranteed pieces.',
    availability: 'active',
    displayOrder: 3,
    images: [
      {
        src: LISTING_ASSETS.fairyStyle1.src,
        alt: LISTING_ASSETS.fairyStyle1.alt,
        caption: 'Fairy-grunge & soft-goth inspiration collage',
      },
      {
        src: LISTING_ASSETS.fairyStyle2.src,
        alt: LISTING_ASSETS.fairyStyle2.alt,
        caption: 'Earthy vintage & unisex fairy-grunge styling inspiration',
      },
      {
        src: HERO_ASSETS.fairy.src,
        alt: HERO_ASSETS.fairy.alt,
        caption: 'Fairy woodland editorial inspiration',
      },
    ],
    options: STYLE_BUNDLE_OPTIONS,
  },
  {
    id: 'prod-outfit-bundle',
    slug: 'outfit-bundle',
    family: 'outfit_bundle',
    aesthetic: 'blend',
    name: 'Outfit Bundles',
    shortTagline: 'Complete, head-to-toe coordinated outfits—pick one aesthetic or blend them.',
    description:
      'Unlike Style Bundles (which give you individual mix-and-match pieces), Outfit Bundles are styled as complete, wearable looks from top to bottom. Choose 1, 2, or 3 coordinated outfits, select a primary aesthetic or blend multiple subcultures, and upload up to 5 inspiration photos per outfit.',
    whatsIncluded: [
      '1, 2, or 3 complete coordinated outfits (top + bottom, dress combination, or layered look)',
      '1 to 3 curated accessories chosen specifically to finish each outfit (shoes may be considered if you opt in, though never guaranteed)',
      'Outfit-specific questionnaire questions (comfort with dresses, skirts, jeans, soft pants, shoes)',
      'Up to 5 inspiration uploads per individual outfit + Pinterest board links',
      'Free shipping · Curated within 21 calendar days',
    ],
    curationNotes:
      'Each outfit is individually sourced and coordinated for you. Agreeing to shoes or specific garment types lets us consider them during sourcing—it does not guarantee they will be included.',
    availability: 'active',
    displayOrder: 4,
    images: [
      {
        src: LISTING_ASSETS.outfitLookbook.src,
        alt: LISTING_ASSETS.outfitLookbook.alt,
        caption: 'Coordinated head-to-toe outfit curation across Y2K, Alternative, and Fairy',
      },
      {
        src: HERO_ASSETS.y2k.src,
        alt: HERO_ASSETS.y2k.alt,
        caption: 'Example Y2K coordinated outfit mood',
      },
      {
        src: HERO_ASSETS.alternative.src,
        alt: HERO_ASSETS.alternative.alt,
        caption: 'Example Alternative coordinated outfit mood',
      },
      {
        src: HERO_ASSETS.fairy.src,
        alt: HERO_ASSETS.fairy.alt,
        caption: 'Example Fairy-grunge coordinated outfit mood',
      },
    ],
    options: OUTFIT_BUNDLE_OPTIONS,
  },
  {
    id: 'prod-y2k-accessories',
    slug: 'y2k-accessory-bundle',
    family: 'accessory_bundle',
    aesthetic: 'y2k',
    name: 'Y2K Accessory Bundle',
    shortTagline: 'Sparkly jewelry, belts, hair clips, and nostalgic early-2000s finishing pieces.',
    description:
      'Curated Y2K and McBling jewelry and wearable accessories—rhinestone drops, heart charms, star chains, hair clips, studded belts, and tinted shades chosen around your pierced-ear preferences and favorite shades of pink and silver.',
    whatsIncluded: [
      '1, 3, 5, or 10 hand-curated Y2K jewelry & wearable accessories',
      'Tailored accessory questionnaire (pierced ears, jewelry preferences, favorite/avoided colors)',
      'Note: Shoes are not included in Accessory Bundles',
      'Free shipping · Curated within 21 calendar days',
    ],
    curationNotes:
      'Accessories are curated based on sourcing availability and your questionnaire notes. Photos are inspiration only.',
    availability: 'active',
    displayOrder: 5,
    images: [
      {
        src: LISTING_ASSETS.accessoriesY2K.src,
        alt: LISTING_ASSETS.accessoriesY2K.alt,
        caption: 'Y2K jewelry, butterfly clips, rhinestone belts & tinted shades inspiration',
      },
    ],
    options: ACCESSORY_BUNDLE_OPTIONS,
  },
  {
    id: 'prod-alt-accessories',
    slug: 'alternative-accessory-bundle',
    family: 'accessory_bundle',
    aesthetic: 'alternative',
    name: 'Alternative Accessory Bundle',
    shortTagline: 'Silver chains, rings, hardware belts, and dark alt wearable details.',
    description:
      'Hand-selected goth, punk, grunge, and emo accessories—tarnished silver rings, layered chains, grommet belts, dark chokers, and expressive jewelry picked to match your metal preferences and no-gos.',
    whatsIncluded: [
      '1, 3, 5, or 10 hand-curated Alternative jewelry & wearable accessories',
      'Tailored accessory questionnaire (pierced ears, hardware style, no-gos)',
      'Note: Shoes are not included in Accessory Bundles',
      'Free shipping · Curated within 21 calendar days',
    ],
    curationNotes:
      'Accessories are curated based on sourcing availability and your preferences. Photos illustrate aesthetic direction only.',
    availability: 'active',
    displayOrder: 6,
    images: [
      {
        src: LISTING_ASSETS.accessoriesAltFairy.src,
        alt: LISTING_ASSETS.accessoriesAltFairy.alt,
        caption: 'Tarnished silver rings, chains, and grommet leather hardware inspiration',
      },
    ],
    options: ACCESSORY_BUNDLE_OPTIONS,
  },
  {
    id: 'prod-fairy-accessories',
    slug: 'fairy-accessory-bundle',
    family: 'accessory_bundle',
    aesthetic: 'fairy',
    name: 'Fairy Accessory Bundle',
    shortTagline: 'Moth pendants, raw crystals, natural textures, and delicate wing jewelry.',
    description:
      'Moody, earthy accessories inspired by fairy grunge and soft goth—antique silver moth necklaces, wire-wrapped stones, delicate wing earrings, vintage scarves, and layered natural accents.',
    whatsIncluded: [
      '1, 3, 5, or 10 hand-curated Fairy jewelry & wearable accessories',
      'Tailored accessory questionnaire (pierced ears, stone/metal preferences, no-gos)',
      'Note: Shoes are not included in Accessory Bundles',
      'Free shipping · Curated within 21 calendar days',
    ],
    curationNotes:
      'Curated individually around your notes and current vintage finds. Product photos are inspiration rather than guaranteed pieces.',
    availability: 'active',
    displayOrder: 7,
    images: [
      {
        src: LISTING_ASSETS.accessoriesAltFairy.src,
        alt: LISTING_ASSETS.accessoriesAltFairy.alt,
        caption: 'Luna moth pendant, raw green crystal, and wing earrings inspiration',
      },
      {
        src: LISTING_ASSETS.fairyStyle1.src,
        alt: LISTING_ASSETS.fairyStyle1.alt,
        caption: 'More earthy Fairy-grunge jewelry and detail inspiration',
      },
    ],
    options: ACCESSORY_BUNDLE_OPTIONS,
  },
  {
    id: 'prod-themed-bundles',
    slug: 'themed-bundles',
    family: 'themed_bundle',
    aesthetic: 'blend',
    name: 'Themed Capsule Bundles',
    shortTagline: 'Limited seasonal drops built around cult 2000s movies, midnight concerts, and forest lore.',
    description:
      'Upcoming small-batch themed bundles curated around hyper-specific moods—think 2003 Mall Goth, Twilight Woodland, and After-Hours Popstar. These limited drops are in preparation and not yet open for checkout.',
    whatsIncluded: [
      'Small-batch themed curation drops',
      'Releasing after core bundles launch',
    ],
    curationNotes: 'Themed Bundles are currently Coming Soon and cannot be added to cart yet.',
    availability: 'coming_soon',
    displayOrder: 8,
    images: [
      {
        src: LISTING_ASSETS.outfitLookbook.src,
        alt: 'Preview of upcoming curated themed capsule bundles.',
        caption: 'Coming Soon — limited themed curation drops',
      },
    ],
    options: [],
  },
];

export function findProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function findProductById(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function findProductOption(productId: string, optionId: string): { product: Product; option: ProductOption } | null {
  const product = findProductById(productId);
  if (!product || product.availability !== 'active') return null;
  const option = product.options.find((o) => o.id === optionId);
  if (!option) return null;
  return { product, option };
}

export function formatPrice(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}
