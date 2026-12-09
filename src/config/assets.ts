/**
 * Centralized Visual Asset Registry for SUBCULTURES V2.
 *
 * Replace any hero image, listing photo, or editorial visual here without
 * rewriting page layouts or component logic.
 */

import type { AestheticId } from '../domain/types';

export interface ReplaceableAsset {
  id: string;
  src: string;
  alt: string;
  aspectRatio: string;
  role: string;
}

export const HERO_ASSETS: Record<AestheticId, ReplaceableAsset> = {
  y2k: {
    id: 'Y2K-HERO-01',
    src: '/assets/editorial/y2k_hero.jpg',
    alt: 'Early-2000s Y2K pink glam editorial look featuring satin lace camisole, embellished low-rise denim skirt, rhinestone belt, layered heart necklaces, and pink rimless sunglasses.',
    aspectRatio: '3:4',
    role: 'Y2K Homepage Hero Editorial',
  },
  alternative: {
    id: 'ALT-HERO-01',
    src: '/assets/editorial/alt_hero.jpg',
    alt: 'Dark alternative goth-punk-grunge fashion editorial featuring worn black leather jacket over sheer black lace, dark plaid wool trousers, chunky tarnished silver chains, and combat boots.',
    aspectRatio: '3:4',
    role: 'Alternative Homepage Hero Editorial',
  },
  fairy: {
    id: 'FAIRY-HERO-01',
    src: '/assets/editorial/fairy_hero.jpg',
    alt: 'Moody fairy-grunge soft-goth editorial look featuring distressed moss-green knit cardigan, brown lace-up corset top, dark floral mesh, patchwork maxi skirt, and silver moth necklace in a woodland clearing.',
    aspectRatio: '3:4',
    role: 'Fairy Homepage Hero Editorial',
  },
};

export const LISTING_ASSETS = {
  y2kStyle1: {
    id: 'PROD-Y2K-01',
    src: '/assets/aistudio/y2k_bundle_listing_photo_bcb2b592.jpeg',
    alt: 'Curated Y2K McBling inspiration collage with pink rhinestone tees, Juicy velour, low-rise denim, western belts, and star earrings.',
    aspectRatio: '3:4',
    role: 'Y2K Style Bundle Primary Listing Collage',
  },
  y2kStyle2: {
    id: 'PROD-Y2K-02',
    src: '/assets/aistudio/y2k_bundle_listing_photo_2_73f54d04.jpeg',
    alt: 'Curated Y2K McBling inspiration collage with butterfly tanks, lace corsets, pink velour hoodie, denim minis, and platform wedges.',
    aspectRatio: '3:4',
    role: 'Y2K Style Bundle Secondary Listing Collage',
  },
  altStyle1: {
    id: 'PROD-ALT-01',
    src: '/assets/aistudio/alt_listing_photo_1_773b9666.jpeg',
    alt: 'Curated Alternative grunge-punk-goth inspiration collage with black leather jackets, vintage band tees, plaid trousers, grommet belt, combat boots, and silver snake rings.',
    aspectRatio: '3:4',
    role: 'Alternative Style Bundle Primary Listing Collage',
  },
  fairyStyle1: {
    id: 'PROD-FAIRY-01',
    src: '/assets/aistudio/fairy_listing_photo_1_9324b57c.jpeg',
    alt: 'Curated Fairy grunge and soft-goth inspiration collage with brown lace corsets, olive mini skirts, patchwork maxi skirt, knit leg warmers, and moth/wing jewelry.',
    aspectRatio: '3:4',
    role: 'Fairy Style Bundle Primary Listing Collage',
  },
  fairyStyle2: {
    id: 'PROD-FAIRY-02',
    src: '/assets/aistudio/fairy_listing_photo_2_dac252b5.jpeg',
    alt: 'Curated Fairy earthy grunge unisex inspiration collage with distressed brown zip hoodie, olive cargos, brown corduroy patchwork pants, plaid flannel, and weathered high-tops.',
    aspectRatio: '3:4',
    role: 'Fairy Style Bundle Secondary Listing Collage',
  },
  outfitLookbook: {
    id: 'PROD-OUTFIT-01',
    src: '/assets/editorial/outfit_lookbook.jpg',
    alt: 'Three complete coordinated thrifted outfits styled side by side representing Y2K, Alternative, and Fairy curation.',
    aspectRatio: '4:3',
    role: 'Outfit Bundles Primary Editorial Flat-Lay',
  },
  accessoriesY2K: {
    id: 'PROD-ACC-Y2K-01',
    src: '/assets/editorial/accessories_y2k.jpg',
    alt: 'Y2K curated accessories still life with rhinestone star earrings, chunky silver heart necklace, butterfly hair clips, pink studded western belt, and pink-tinted sunglasses.',
    aspectRatio: '4:3',
    role: 'Y2K Accessory Bundle Editorial Still Life',
  },
  accessoriesAltFairy: {
    id: 'PROD-ACC-ALTF-01',
    src: '/assets/editorial/accessories_alt_fairy.jpg',
    alt: 'Alternative and Fairy curated accessories still life with silver snake ring, layered chains, black grommet belt, antique silver luna moth pendant, raw green crystal, and translucent wing earrings.',
    aspectRatio: '4:3',
    role: 'Alternative & Fairy Accessory Bundle Editorial Still Life',
  },
} as const;
