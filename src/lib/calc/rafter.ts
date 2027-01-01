/**
 * Common rafters for a gable roof with a centered ridge. Pure functions, all lengths in inches.
 *
 *   run            = building width ÷ 2 − ridge board thickness ÷ 2
 *   rafter length  = (run + overhang) × √(1 + ratio²)          (measured along the slope)
 *   ridge height   = building width ÷ 2 × ratio                (above the wall plates)
 *   plumb cut      = roof angle, seat cut = 90° − roof angle
 *   board needed   = rafter length + board depth × ratio       (parallel plumb cuts at both ends)
 *   rafters        = 2 × (⌈building length ÷ spacing⌉ + 1)
 */
import { angleFromRatio, rafterMultiplier } from './pitch';
import { ceilQty } from './units';

export interface RafterInput {
  widthIn: number;
  /** Rise ÷ run. */
  ratio: number;
  /** Horizontal overhang past the wall. */
  overhangIn: number;
  ridgeIn: number;
  /** Actual depth of the rafter board. */
  boardDepthIn: number;
  lengthIn: number;
  spacingIn: number;
}

export interface RafterResult {
  runIn: number;
  bodyIn: number;
  tailIn: number;
  totalIn: number;
  boardIn: number;
  heightIn: number;
  plumbDeg: number;
  seatDeg: number;
  rafters: number;
  areaSqFt: number;
}

export function gableRafters(i: RafterInput): RafterResult {
  if (!(i.widthIn > i.ridgeIn) || !(i.lengthIn > 0) || !(i.spacingIn > 0)) throw new RangeError('width, length and spacing must be > 0');
  if (!(i.ratio > 0) || i.overhangIn < 0 || i.ridgeIn < 0) throw new RangeError('ratio must be > 0; overhang and ridge ≥ 0');
  const m = rafterMultiplier(i.ratio);
  const runIn = (i.widthIn - i.ridgeIn) / 2;
  const bodyIn = runIn * m;
  const tailIn = i.overhangIn * m;
  const totalIn = bodyIn + tailIn;
  const plumbDeg = angleFromRatio(i.ratio);
  return {
    runIn,
    bodyIn,
    tailIn,
    totalIn,
    boardIn: totalIn + i.boardDepthIn * i.ratio,
    heightIn: (i.widthIn / 2) * i.ratio,
    plumbDeg,
    seatDeg: 90 - plumbDeg,
    rafters: 2 * (ceilQty(i.lengthIn / i.spacingIn) + 1),
    areaSqFt: (2 * (i.widthIn / 2 + i.overhangIn) * m * i.lengthIn) / 144,
  };
}

/** Height of the birdsmouth's vertical (heel) cut for a level seat of the given width. */
export const heelCut = (seatIn: number, ratio: number) => seatIn * ratio;

/** Common US lumber lengths (even feet). null when nothing long enough is commonly stocked. */
export const MAX_STOCK_FT = 24;
export function stockLengthFt(boardIn: number): number | null {
  const ft = Math.max(8, Math.ceil(boardIn / 24 - 1e-9) * 2);
  return ft <= MAX_STOCK_FT ? ft : null;
}
