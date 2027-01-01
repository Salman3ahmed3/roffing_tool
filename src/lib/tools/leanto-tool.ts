/** Lean-to / shed roof calculator: validation, units and display. Maths in ../calc/leanto. */
import { MIN_SLOPES, leanToRoof, type RoofMaterial } from '../calc/leanto';
import { MAX_PITCH, MAX_RATIO, formatPitchResults, pitchResults } from '../calc/pitch';
import { cmToIn, ftToM, inchesToCm, inchesToFtIn, mToFt, sqftToSqm, trimNum } from '../calc/units';
import { fmt, fmtTrim } from '../format';
import { allBlank, readNum } from './fields';
import type { ToolSpec, ToolState, ToolView } from './types';

export const LEANTO_DEFAULTS: ToolState = {
  u: 'imp',
  by: 'walls',
  run: '8',
  lo: '7',
  hi: '9',
  pitch: '3',
  mat: 'lapped',
  len: '12',
  oh: '12',
  sp: '24',
};

export const SPACING_IMP = ['12', '16', '24'];
export const SPACING_MET = ['300', '400', '600'];

const material = (s: ToolState): RoofMaterial => (s.mat in MIN_SLOPES ? (s.mat as RoofMaterial) : 'lapped');

export function evaluateLeanTo(s: ToolState): ToolView {
  const errors: Record<string, string> = {};
  const met = s.u === 'met';
  const L = met ? 'm' : 'ft';
  const S = met ? 'cm' : 'in';
  const byPitch = s.by === 'pitch';
  const empty = allBlank(s, ['run', 'lo', byPitch ? 'pitch' : 'hi']);

  const maxH = met ? 12 : 40;
  const run = readNum(s.run, 'run', { label: 'roof depth', required: true, gt: 0, max: met ? 12 : 40, unit: L }, errors);
  const lo = readNum(s.lo, 'lo', { label: 'low side height', required: true, gt: 0, max: maxH, unit: L }, errors);
  const hi = byPitch ? null : readNum(s.hi, 'hi', { label: 'high side height', required: true, gt: 0, max: maxH * 2, unit: L }, errors);
  const pitch = byPitch ? readNum(s.pitch, 'pitch', { label: 'pitch', required: true, gt: 0, max: MAX_PITCH }, errors) : null;
  const len = readNum(s.len, 'len', { label: 'roof length', required: true, gt: 0, max: met ? 60 : 200, unit: L }, errors);
  const oh = readNum(s.oh, 'oh', { label: 'overhang', required: true, min: 0, max: met ? 120 : 48, unit: S }, errors);
  const spacings = met ? SPACING_MET : SPACING_IMP;
  const sp = Number(spacings.includes(s.sp) ? s.sp : spacings[spacings.length - 1]);

  if (hi !== null && lo !== null && hi <= lo) errors.hi = 'Must be higher than the low side';
  else if (hi !== null && lo !== null && run !== null && (hi - lo) / run > MAX_RATIO) errors.hi = 'Steeper than 48/12 — check the measurement';

  const base = { errors: empty ? {} : errors, empty, results: null, summary: '', list: [], listMeta: '' };
  if (empty) return { ...base, status: { text: 'Enter the roof depth and heights — results appear as you type.', tone: 'info' } };
  if (Object.keys(errors).length) return { ...base, status: { text: 'Fix the highlighted field to see results.', tone: 'info' } };

  const toIn = (v: number) => (met ? mToFt(v) : v) * 12;
  const ratio = byPitch ? pitch! / 12 : (hi! - lo!) / run!;
  const r = leanToRoof({
    depthIn: toIn(run!),
    lowIn: toIn(lo!),
    ratio,
    overhangIn: met ? cmToIn(oh!) : oh!,
    lengthIn: toIn(len!),
    spacingIn: met ? cmToIn(sp / 10) : sp,
  });
  const f = formatPitchResults(pitchResults(ratio));

  const size = (inches: number) => {
    if (met) return `${fmt(ftToM(inches / 12), 2)} m`;
    const x = inchesToFtIn(inches, 1);
    return `${x.ft}′ ${trimNum(x.inches, 1)}″`;
  };
  const small = (inches: number) => (met ? `${fmtTrim(inchesToCm(inches), 1)} cm` : `${fmtTrim(inches, 1)}″`);
  const area = met ? fmt(sqftToSqm(r.areaSqFt), 1) : fmt(r.areaSqFt);
  const areaUnit = met ? 'm²' : 'sq ft';

  // Allow for the two-decimal rounding of the displayed pitch.
  const x12 = ratio * 12;
  const m = MIN_SLOPES[material(s)];
  let status: ToolView['status'];
  if (x12 + 0.005 < m.min) {
    const more = Math.ceil(((m.min - x12) / 12) * toIn(run!) * (met ? 2.54 : 1) * 10) / 10;
    status = {
      text: `${f.pitch} is below the ${m.label} minimum for ${m.name} (${m.ref}). Raise the high side by at least ${trimNum(more, 1)}${met ? ' cm' : '″'} or choose another material.`,
      tone: 'warn',
    };
  } else if (material(s) === 'shingle' && x12 < 4) {
    status = { text: `${f.pitch} is allowed for asphalt shingles, but slopes under 4/12 need two layers of underlayment (${m.ref}).`, tone: 'info' };
  } else {
    status = { text: `${f.pitch} meets the ${m.label} code minimum for ${m.name} (${m.ref}). Also check the manufacturer’s minimum.`, tone: 'info' };
  }

  const mult = fmt(pitchResults(ratio).multiplier, 3);
  return {
    errors: {},
    empty: false,
    status,
    results: {
      pitch: { value: f.pitch, sub: `${f.angle} · ${f.slope} slope` },
      high: { value: size(r.highIn), sub: `${small(r.riseIn)} above the low side` },
      rafter: { value: size(r.rafterIn), sub: oh! > 0 ? `along the slope, incl. ${fmtTrim(oh!, 1)} ${S} overhang` : 'along the slope, no overhang' },
      area: { value: area, sub: `${areaUnit} · no waste added` },
    },
    summary: `${small(r.riseIn)} rise ÷ ${small(toIn(run!))} depth × 12 = ${f.pitch} · ${size(toIn(run!) + (met ? cmToIn(oh!) : oh!))} with overhang × ${mult} = ${size(r.rafterIn)} rafter`,
    list: [
      { name: `Rafters, ${size(r.rafterIn)} each`, qty: fmt(r.rafters), unit: 'rafters' },
      { name: 'Roof area to cover', qty: area, unit: areaUnit },
    ],
    listMeta: `${fmtTrim(run!, 2)} ${L} deep × ${fmtTrim(len!, 2)} ${L} long · ${f.pitch} · rafters every ${sp} ${met ? 'mm' : 'in'}`,
  };
}

const c = (v: string, f: (x: number) => number, dp: number) => {
  const n = Number(v);
  return v.trim() === '' || !Number.isFinite(n) ? v : trimNum(f(n), dp);
};

export function convertLeanToUnits(s: ToolState, to: 'imp' | 'met'): ToolState {
  if (s.u === to) return s;
  const m = to === 'met';
  const lf = m ? ftToM : mToFt;
  const [from, into] = m ? [SPACING_IMP, SPACING_MET] : [SPACING_MET, SPACING_IMP];
  return {
    ...s,
    u: to,
    run: c(s.run, lf, 2),
    lo: c(s.lo, lf, 2),
    hi: c(s.hi, lf, 2),
    len: c(s.len, lf, 2),
    oh: c(s.oh, m ? inchesToCm : cmToIn, 1),
    sp: into[from.indexOf(s.sp)] ?? into[into.length - 1],
  };
}

const unit = (s: ToolState) => (s.u === 'met' ? 'm' : 'ft');
const slopeRow = (s: ToolState): [string, string] => (s.by === 'pitch' ? ['Pitch', `${s.pitch}/12`] : ['High side height', `${s.hi} ${unit(s)}`]);

export const leanToSpec: ToolSpec = {
  id: 'leanto',
  title: 'Lean-to roof materials',
  toolName: 'Lean-To & Shed Roof Pitch Calculator',
  slug: 'lean-to-roof',
  formula: [
    'rise = high side − low side',
    'pitch = (rise ÷ depth) × 12',
    'rafter length = (depth + overhang) × √(1 + (rise ÷ depth)²)',
    'roof area = rafter length × roof length',
    'rafters = ⌈roof length ÷ spacing⌉ + 1',
  ],
  resultLabels: { pitch: 'Roof pitch', high: 'High side height', rafter: 'Rafter length', area: 'Roof area' },
  describeInputs: (s) => [
    ['Units', s.u === 'met' ? 'Metric' : 'Feet / inches'],
    ['Roof depth', `${s.run} ${unit(s)}`],
    ['Low side height', `${s.lo} ${unit(s)}`],
    slopeRow(s),
    ['Roofing material', MIN_SLOPES[material(s)].name],
    ['Roof length', `${s.len} ${unit(s)}`],
    ['Low side overhang', `${s.oh} ${s.u === 'met' ? 'cm' : 'in'}`],
    ['Rafter spacing', `${s.sp} ${s.u === 'met' ? 'mm' : 'in'}`],
  ],
  fileKey: (v) => v.results?.pitch.value ?? 'results',
  listText: {
    inputsHeading: 'YOUR ROOF',
    notIncluded: 'waste, wall framing, ledger, sheathing, flashing and fasteners',
    inputs: (s) => [['Depth', `${s.run} ${unit(s)}`], ['Length', `${s.len} ${unit(s)}`], ['Low side height', `${s.lo} ${unit(s)}`], slopeRow(s)],
    subject: (s) => `Lean-to roof materials list · ${s.run} × ${s.len} ${unit(s)}`,
  },
  defaults: LEANTO_DEFAULTS,
  evaluate: evaluateLeanTo,
  convertUnits: convertLeanToUnits,
};
