/**
 * Lean-to (single-slope / shed) roof geometry. Pure functions, all lengths in inches.
 *
 *   rise          = high side − low side
 *   ratio         = rise ÷ depth               (depth = horizontal distance between the two sides)
 *   rafter length = (depth + overhang) × √(1 + ratio²)
 *   roof area     = rafter length × roof length
 *   rafters       = ⌈roof length ÷ spacing⌉ + 1
 */
import { rafterMultiplier } from './pitch';
import { ceilQty } from './units';

export interface LeanToInput {
  depthIn: number;
  lowIn: number;
  /** Rise ÷ run. */
  ratio: number;
  /** Horizontal overhang past the low side. */
  overhangIn: number;
  lengthIn: number;
  spacingIn: number;
}

export interface LeanToResult {
  riseIn: number;
  highIn: number;
  rafterIn: number;
  areaSqFt: number;
  rafters: number;
}

export function leanToRoof(i: LeanToInput): LeanToResult {
  if (!(i.depthIn > 0) || !(i.lengthIn > 0) || !(i.spacingIn > 0)) throw new RangeError('depth, length and spacing must be > 0');
  if (i.ratio < 0 || i.overhangIn < 0) throw new RangeError('ratio and overhang must be ≥ 0');
  const riseIn = i.depthIn * i.ratio;
  const rafterIn = (i.depthIn + i.overhangIn) * rafterMultiplier(i.ratio);
  return {
    riseIn,
    highIn: i.lowIn + riseIn,
    rafterIn,
    areaSqFt: (rafterIn * i.lengthIn) / 144,
    rafters: ceilQty(i.lengthIn / i.spacingIn) + 1,
  };
}

/** Minimum slopes (inches of rise per 12 of run) from the International Residential Code. */
export const MIN_SLOPES = {
  lapped: { min: 3, label: '3/12', name: 'lapped metal panels without sealant', ref: 'IRC R905.10.2' },
  sealed: { min: 0.5, label: '1/2:12', name: 'lapped metal panels with lap sealant', ref: 'IRC R905.10.2' },
  seam: { min: 0.25, label: '1/4:12', name: 'standing seam metal', ref: 'IRC R905.10.2' },
  shingle: { min: 2, label: '2/12', name: 'asphalt shingles', ref: 'IRC R905.2.2' },
  membrane: { min: 0.25, label: '1/4:12', name: 'flat roof membranes', ref: 'IRC R905.12.1' },
} as const;
export type RoofMaterial = keyof typeof MIN_SLOPES;
