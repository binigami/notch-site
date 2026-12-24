export type SkinSurface = 'notch' | 'dock' | 'settings' | 'wallpaper' | 'widgets' | 'taskbar';

export type PackFilterCategory = 'all' | 'Motorsport' | 'Anime' | 'Sci-Fi' | 'Cyberpunk' | 'Minimalist';

export interface CommunitySkinPack {
  id: string;
  source_id: string;
  name: string;
  author: string;
  version: string;
  category: string;
  filterCategory: Exclude<PackFilterCategory, 'all'>;
  description: string;
  surfaces: readonly SkinSurface[];
  palette: {
    accent: string;
    surface_bg: string;
    surface_border: string;
    glow: string;
  };
  filename: string;
  downloadHref: string;
  bytes: number;
  sha256: string;
}

export const SURFACE_LABELS: Record<SkinSurface, string> = {
  notch: 'Notch',
  dock: 'Dock',
  settings: 'Settings',
  wallpaper: 'Wallpaper',
  widgets: 'Widgets',
  taskbar: 'Taskbar',
};

export const ALL_SURFACES: readonly SkinSurface[] = [
  'notch',
  'dock',
  'settings',
  'wallpaper',
  'widgets',
  'taskbar',
] as const;

export const PACK_FILTER_CATEGORIES: readonly { value: PackFilterCategory; label: string; ariaLabel?: string }[] = [
  { value: 'all', label: 'All', ariaLabel: 'All community packs' },
  { value: 'Motorsport', label: 'Motorsport' },
  { value: 'Anime', label: 'Anime' },
  { value: 'Sci-Fi', label: 'Sci-Fi' },
  { value: 'Cyberpunk', label: 'Cyberpunk' },
  { value: 'Minimalist', label: 'Minimalist' },
] as const;

/**
 * Curated `.startskin` Schema v1 showcase packs synced from COMMUNITY_SKINS_MANIFEST.json.
 * Every archive is 100% declarative (zero JavaScript, zero CSS/HTML/SVG injection) and
 * served directly from `/downloads/skins/`.
 */
// Imported directly by secure-build.mjs. Keep this catalog independent of browser APIs.
export const COMMUNITY_SKIN_PACKS: readonly CommunitySkinPack[] = [
  {
    id: 'apex-gt-pack',
    source_id: 'apex-gt',
    name: 'Apex GT',
    author: 'Start Up Studio',
    version: '1.0.0',
    category: 'Motorsport',
    filterCategory: 'Motorsport',
    description: 'Carbon-crimson tachometer notch, alloy-spoke caliper wheel, and dark cockpit glass.',
    surfaces: ['notch', 'dock', 'settings', 'wallpaper', 'widgets', 'taskbar'],
    palette: {
      accent: '#ff3b4e',
      surface_bg: '#121015',
      surface_border: 'rgba(255, 72, 92, 0.36)',
      glow: 'rgba(255, 59, 78, 0.48)',
    },
    filename: 'apex-gt.startskin',
    downloadHref: '/downloads/skins/apex-gt.startskin',
    bytes: 689,
    sha256: 'b61de717d1e460e8e23674cad678dfcb32e21c24c0d64478da5a9b802db8e10d',
  },
  {
    id: 'solar-ki-pack',
    source_id: 'solar-ki',
    name: 'Solar Ki',
    author: 'Start Up Studio',
    version: '1.0.0',
    category: 'Anime Energy',
    filterCategory: 'Anime',
    description: 'Radiant amber-gold Ki energy orb, luminous star-core radial wheel, and twilight aura.',
    surfaces: ['notch', 'dock', 'settings', 'wallpaper', 'widgets', 'taskbar'],
    palette: {
      accent: '#ffb326',
      surface_bg: '#131022',
      surface_border: 'rgba(255, 190, 64, 0.38)',
      glow: 'rgba(255, 146, 24, 0.52)',
    },
    filename: 'solar-ki.startskin',
    downloadHref: '/downloads/skins/solar-ki.startskin',
    bytes: 687,
    sha256: '939dce10300e9e485f374e51d34743ae930d533fd496efd4552e790b1bd218a6',
  },
  {
    id: 'chrono-core-pack',
    source_id: 'chrono-core',
    name: 'Chrono Core',
    author: 'Start Up Studio',
    version: '1.0.0',
    category: 'Sci-Fi Dial',
    filterCategory: 'Sci-Fi',
    description: 'Emerald-core reactor emblem, sci-fi chronometer radial dial, and laboratory glass.',
    surfaces: ['notch', 'dock', 'settings', 'wallpaper', 'widgets', 'taskbar'],
    palette: {
      accent: '#3df58a',
      surface_bg: '#08140e',
      surface_border: 'rgba(74, 248, 148, 0.36)',
      glow: 'rgba(61, 245, 138, 0.48)',
    },
    filename: 'chrono-core.startskin',
    downloadHref: '/downloads/skins/chrono-core.startskin',
    bytes: 667,
    sha256: '1e06a48f225dfbdd17199897e19f99b7e9dff31834befe40faf95940adbdc3bb',
  },
  {
    id: 'neon-cyber-pack',
    source_id: 'neon-cyber',
    name: 'Neon Cyber',
    author: 'Start Up Studio',
    version: '1.0.0',
    category: 'Synthwave',
    filterCategory: 'Cyberpunk',
    description: 'Electric cyan and hot magenta synthwave glass, neon horizon grid, and geometric cyber-visor notch.',
    surfaces: ['notch', 'dock', 'settings', 'wallpaper', 'widgets', 'taskbar'],
    palette: {
      accent: '#00f0ff',
      surface_bg: '#0b0818',
      surface_border: 'rgba(255, 43, 214, 0.42)',
      glow: 'rgba(0, 240, 255, 0.52)',
    },
    filename: 'neon-cyber.startskin',
    downloadHref: '/downloads/skins/neon-cyber.startskin',
    bytes: 700,
    sha256: '131110c8f5c8d11b90455a12a7b581462d14eb584775bd8a301283baa1dffefc',
  },
  {
    id: 'nord-frost-pack',
    source_id: 'nord-frost',
    name: 'Nord Frost',
    author: 'Start Up Studio',
    version: '1.0.0',
    category: 'Arctic Minimal',
    filterCategory: 'Minimalist',
    description: 'Minimalist arctic studio glass in frost-ice blue and slate-obsidian with aurora mist and crystalline diamond notch.',
    surfaces: ['notch', 'dock', 'settings', 'wallpaper', 'widgets', 'taskbar'],
    palette: {
      accent: '#88c0d0',
      surface_bg: '#141923',
      surface_border: 'rgba(136, 192, 208, 0.34)',
      glow: 'rgba(129, 161, 193, 0.42)',
    },
    filename: 'nord-frost.startskin',
    downloadHref: '/downloads/skins/nord-frost.startskin',
    bytes: 697,
    sha256: 'ba215e47286eaa2298b76c8178a3d8f11e13ea0f3374c9c036d0155513b92491',
  },
] as const;
