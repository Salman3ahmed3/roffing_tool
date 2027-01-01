/**
 * Site-wide settings. No placeholders: a test fails the build if "[Something]" reaches a page.
 *
 * There is no expert reviewer yet. Don't add reviewer names, credentials, "verified" or
 * "last reviewed" claims (on pages or in JSON-LD) until a real review has happened.
 */
export const SITE = {
  brand: 'ExteriorMath',
  /** Shown in the legal pages; canonical URLs come from astro.config.mjs. */
  siteUrl: 'https://exteriormath.com',
  tagline: 'Free roofing, fence and deck calculators. Calculations run in your browser; nothing you enter is stored.',
  /** Writes and maintains the calculators and content. */
  author: 'Salman Ahmed',
  /** Owns and operates the site (named in the terms and privacy policy). */
  owner: 'Sawera Nadeem',
  contactEmail: 'exteriormath@gmail.com',
  /** Governing law for the terms of use. */
  jurisdiction: 'Pakistan',
  /** Effective date of the privacy policy and terms (ISO). */
  legalEffective: '2026-10-26',
  hosting: 'Hostinger',
  locale: 'en_US',
  ogImage: '/og-default.png',
} as const;

/** Feature flags. Keep these off until real data / partners exist. */
export const FLAGS = {
  /** Cost-range card on the materials tool. Off until real regional pricing is supplied. */
  showCostCard: false,
  /** "Get 3 quotes" CTA. Off (rendered disabled/hidden) until a lead partner exists. */
  showQuotesCta: false,
} as const;

export interface NavTool {
  name: string;
  href: string;
  desc: string;
  icon: string;
  trade: 'Roofing' | 'Outdoor';
}

export const TOOLS: NavTool[] = [
  {
    name: 'Roof Pitch',
    href: '/roof-pitch-calculator/',
    desc: 'Pitch, angle, slope % and rafter multiplier from rise and run.',
    icon: 'M3 19h18V6L3 19z M8 19a5 5 0 0 0-1-3',
    trade: 'Roofing',
  },
  {
    name: 'Rafter Length',
    href: '/rafter-length-calculator/',
    desc: 'Rafter length, roof height and cut angles for a gable roof.',
    icon: 'M2 14L12 5l10 9 M12 5v12 M5 17h14',
    trade: 'Roofing',
  },
  {
    name: 'Lean-To & Shed Roof',
    href: '/lean-to-roof-calculator/',
    desc: 'Pitch, wall height and rafter length for a single-slope roof.',
    icon: 'M2 6l20 6 M4 7v13 M20 12v8 M4 20h16',
    trade: 'Roofing',
  },
  {
    name: 'Roofing Materials',
    href: '/roofing-calculator/',
    desc: 'Squares, bundles, underlayment and drip edge.',
    icon: 'M2 10L12 4l10 6 M4 9v10h16V9 M4 14h16 M9 9v5 M15 9v5 M12 14v5',
    trade: 'Roofing',
  },
  {
    name: 'Fence',
    href: '/fence-calculator/',
    desc: 'Posts, rails, pickets and concrete for any run length.',
    icon: 'M5 21V6l2-2 2 2v15 M15 21V6l2-2 2 2v15 M2 10h20 M2 16h20',
    trade: 'Outdoor',
  },
  {
    name: 'Fence Cost',
    href: '/fence-cost-calculator/',
    desc: 'Total and per-foot cost from your own local prices.',
    icon: 'M12 3v18 M17 7c-1-1.5-3-2-5-2-3 0-5 1.2-5 3.3C7 13 17 10.5 17 15.5 17 18 15 19 12 19c-2.5 0-4.5-.8-5.5-2.5',
    trade: 'Outdoor',
  },
  {
    name: 'Deck',
    href: '/deck-calculator/',
    desc: 'Boards, joists and screws for a rectangular deck.',
    icon: 'M2 8h20v4H2z M4 12v8 M20 12v8 M12 12v8 M2 16h20',
    trade: 'Outdoor',
  },
];

export const COMPANY_LINKS = [
  { name: 'Home', href: '/' },
  { name: 'About', href: '/about/' },
  { name: 'Contact', href: '/contact/' },
  { name: 'Privacy', href: '/privacy/' },
  { name: 'Terms', href: '/terms/' },
  { name: 'Methodology', href: '/methodology/' },
];

export const GUIDE_LINKS = [
  { name: 'How to measure roof pitch', href: '/guides/how-to-measure-roof-pitch/' },
  { name: 'Minimum roof slope by material', href: '/guides/minimum-roof-slope/' },
];

/** Footer shortcuts to the most useful charts. Each points to a heading id; a test checks they exist. */
export const CHART_LINKS = [
  { name: 'Roof pitch to degrees chart', href: '/roof-pitch-calculator/#chart-h' },
  { name: 'Rafter length table', href: '/rafter-length-calculator/#chart-h' },
  { name: 'Shingle bundles by roof size', href: '/roofing-calculator/#size-h' },
  { name: 'Fence post depth', href: '/fence-calculator/#depth-h' },
  { name: 'Fence materials by length', href: '/fence-calculator/#length-h' },
  { name: 'Fence cost per foot chart', href: '/fence-cost-calculator/#perfoot-h' },
  { name: 'Deck boards by deck size', href: '/deck-calculator/#size-h' },
];
