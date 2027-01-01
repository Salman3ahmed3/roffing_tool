/**
 * Fence cost from the user's own prices. Pure functions; lengths in feet, money in one currency.
 *
 *   sections  = ⌈length ÷ post spacing⌉ · posts = sections + 1 + corners
 *   wood      = posts + rails + pickets + concrete
 *   panel     = posts + one panel per section + concrete
 *   chain     = posts + fabric and top rail by length + concrete
 *   materials = (Σ quantity × price + other) × (1 + allowance %) + gates, then × (1 + tax %)
 *   total     = materials + length × (labor + removal)
 */
import { fenceMaterials } from './fence';

export type FenceType = 'wood' | 'panel' | 'chain';

/** Hole and post sizes used for the concrete count; the fence calculator covers other sizes. */
export const COST_HOLE = { diameterIn: 10, depthIn: 30, gravelIn: 6, bagLb: 80 } as const;
export const COST_POST_WIDTH: Record<FenceType, number> = { wood: 3.5, panel: 3.5, chain: 2.375 };

export interface FenceCostQuantities {
  sections: number;
  posts: number;
  rails: number;
  pickets: number;
  bags: number;
}

export function fenceCostQuantities(i: {
  type: FenceType;
  lengthFt: number;
  spacingFt: number;
  corners: number;
  railsPerSection: number;
  picketWidthIn: number;
}): FenceCostQuantities {
  const r = fenceMaterials({
    lengthFt: i.lengthFt,
    postSpacingFt: i.spacingFt,
    railsPerSection: i.railsPerSection,
    picketWidthIn: i.picketWidthIn,
    picketGapIn: 0,
    corners: i.corners,
    holeDiameterIn: COST_HOLE.diameterIn,
    holeDepthIn: COST_HOLE.depthIn,
    gravelIn: COST_HOLE.gravelIn,
    postWidthIn: COST_POST_WIDTH[i.type],
    bagLb: COST_HOLE.bagLb,
  });
  return { sections: r.sections, posts: r.posts, rails: r.rails, pickets: r.pickets, bags: r.bags };
}

export interface FenceCostInput {
  lines: { qty: number; price: number }[];
  other: number;
  allowancePct: number;
  gates: number;
  gatePrice: number;
  taxPct: number;
  /** Length in the same unit the labor and removal rates use. */
  length: number;
  laborRate: number;
  removalRate: number;
}

export function fenceCost(i: FenceCostInput) {
  const base = i.lines.reduce((sum, l) => sum + l.qty * l.price, 0) + i.other;
  const gates = i.gates * i.gatePrice;
  const materials = (base * (1 + i.allowancePct / 100) + gates) * (1 + i.taxPct / 100);
  const labor = i.length * i.laborRate;
  const removal = i.length * i.removalRate;
  const total = materials + labor + removal;
  return { base, gates, materials, labor, removal, total, perUnit: total / i.length };
}
