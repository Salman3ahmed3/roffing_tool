/** Rafter length calculator: validation, units and display. Maths in ../calc/rafter. */
import { MAX_STOCK_FT, gableRafters, stockLengthFt } from '../calc/rafter';
import { MAX_ANGLE, MAX_PITCH, MAX_RATIO, formatPitchResults, pitchResults, ratioFromAngle } from '../calc/pitch';
import { cmToIn, ftToM, inchesToCm, inchesToFtIn, mToFt, mmToIn, MM_PER_IN, sqftToSqm, trimNum } from '../calc/units';
import { fmt, fmtTrim } from '../format';
import { allBlank, readNum } from './fields';
import type { ToolSpec, ToolState, ToolView } from './types';

export const RAFTER_DEFAULTS: ToolState = {
  u: 'imp',
  w: '24',
  by: 'pitch',
  pitch: '6',
  angle: '26.57',
  height: '6',
  oh: '12',
  ridge: '1.5',
  board: '2x6',
  len: '24',
  sp: '16',
};

/** Actual (dressed) board depths in inches. */
export const BOARDS = { '2x4': 3.5, '2x6': 5.5, '2x8': 7.25, '2x10': 9.25, '2x12': 11.25 } as const;
export const SPACING_IMP = ['12', '16', '24'];
export const SPACING_MET = ['300', '400', '600'];
const boardId = (s: ToolState) => (s.board in BOARDS ? s.board : '2x6') as keyof typeof BOARDS;
const boardName = (s: ToolState) => boardId(s).replace('x', '×');

export function evaluateRafter(s: ToolState): ToolView {
  const errors: Record<string, string> = {};
  const met = s.u === 'met';
  const L = met ? 'm' : 'ft';
  const S = met ? 'cm' : 'in';
  const R = met ? 'mm' : 'in';
  const by = s.by === 'angle' || s.by === 'height' ? s.by : 'pitch';
  const empty = allBlank(s, ['w', by]);

  const w = readNum(s.w, 'w', { label: 'building width', required: true, gt: 0, max: met ? 30 : 100, unit: L }, errors);
  const len = readNum(s.len, 'len', { label: 'building length', required: true, gt: 0, max: met ? 60 : 200, unit: L }, errors);
  const oh = readNum(s.oh, 'oh', { label: 'overhang', required: true, min: 0, max: met ? 120 : 48, unit: S }, errors);
  const ridge = readNum(s.ridge, 'ridge', { label: 'ridge thickness', required: true, min: 0, max: met ? 200 : 8, unit: R }, errors);
  const spacings = met ? SPACING_MET : SPACING_IMP;
  const sp = Number(spacings.includes(s.sp) ? s.sp : spacings[1]);

  let ratio: number | null = null;
  if (by === 'pitch') {
    const v = readNum(s.pitch, 'pitch', { label: 'pitch', required: true, gt: 0, max: MAX_PITCH }, errors);
    if (v !== null) ratio = v / 12;
  } else if (by === 'angle') {
    const v = readNum(s.angle, 'angle', { label: 'roof angle', required: true, gt: 0, max: MAX_ANGLE, unit: '/°' }, errors);
    if (v !== null) ratio = ratioFromAngle(v);
  } else {
    const v = readNum(s.height, 'height', { label: 'ridge height', required: true, gt: 0, unit: L }, errors);
    if (v !== null && w !== null) {
      ratio = v / (w / 2);
      if (ratio > MAX_RATIO) errors.height = 'Steeper than 48/12 — check the measurement';
    }
  }
  const toIn = (v: number) => (met ? mToFt(v) : v) * 12;
  const ridgeIn = ridge === null ? 0 : met ? mmToIn(ridge) : ridge;
  if (w !== null && ridge !== null && toIn(w) <= ridgeIn) errors.w = 'Must be wider than the ridge board';

  const base = { errors: empty ? {} : errors, empty, results: null, summary: '', list: [], listMeta: '' };
  if (empty) return { ...base, status: { text: 'Enter the building width and roof slope — results appear as you type.', tone: 'info' } };
  if (Object.keys(errors).length || ratio === null) return { ...base, status: { text: 'Fix the highlighted field to see results.', tone: 'info' } };

  const ohIn = met ? cmToIn(oh!) : oh!;
  const r = gableRafters({
    widthIn: toIn(w!),
    ratio,
    overhangIn: ohIn,
    ridgeIn,
    boardDepthIn: BOARDS[boardId(s)],
    lengthIn: toIn(len!),
    spacingIn: met ? mmToIn(sp) : sp,
  });
  const f = formatPitchResults(pitchResults(ratio));
  const size = (inches: number) => {
    if (met) return `${fmt(ftToM(inches / 12), 3)} m`;
    const x = inchesToFtIn(inches, 1);
    return `${x.ft}′ ${trimNum(x.inches, 1)}″`;
  };
  const stock = stockLengthFt(r.boardIn);

  let status: ToolView['status'];
  if (ratio * 12 + 0.005 < 3) {
    status = {
      text: `${f.pitch} is under 3/12, where the code requires the ridge to be designed as a beam (IRC R802.4.4). Ask an engineer or your building department.`,
      tone: 'warn',
    };
  } else if (stock === null) {
    status = {
      text: `Each rafter needs a board ${size(r.boardIn)} long, longer than the ${MAX_STOCK_FT} ft${met ? ' (7.3 m)' : ''} usually stocked. Consider trusses or engineered lumber.`,
      tone: 'warn',
    };
  } else {
    status = {
      text: `Each rafter needs a board at least ${size(r.boardIn)} long, which allows for the angled end cuts. Board size is not checked for strength: use your local span tables.`,
      tone: 'info',
    };
  }

  const area = met ? fmt(sqftToSqm(r.areaSqFt), 1) : fmt(r.areaSqFt);
  const lumber = met || stock === null ? size(r.boardIn) : `${stock} ft`;
  const mult = fmt(pitchResults(ratio).multiplier, 3);
  return {
    errors: {},
    empty: false,
    status,
    results: {
      rafter: {
        value: size(r.totalIn),
        sub: ohIn > 0 ? `${size(r.bodyIn)} to the wall + ${size(r.tailIn)} overhang` : 'ridge to wall, no overhang',
      },
      height: { value: size(r.heightIn), sub: 'ridge above the wall plates' },
      cut: { value: `${r.plumbDeg.toFixed(1)}°`, sub: `plumb cut · seat cut ${r.seatDeg.toFixed(1)}° · ${f.pitch}` },
      count: { value: fmt(r.rafters), sub: `${r.rafters / 2} per side, every ${sp} ${R}` },
    },
    summary: `${size(r.runIn)} run + ${size(ohIn)} overhang = ${size(r.runIn + ohIn)} · ${size(r.runIn + ohIn)} × ${mult} = ${size(r.totalIn)} rafter`,
    list: [
      { name: `Rafter boards, ${boardName(s)} × ${lumber}`, qty: fmt(r.rafters), unit: 'boards' },
      { name: 'Ridge board, total length', qty: fmtTrim(len!, 2), unit: L },
      { name: 'Roof area to cover', qty: area, unit: met ? 'm²' : 'sq ft' },
    ],
    listMeta: `${fmtTrim(w!, 2)} × ${fmtTrim(len!, 2)} ${L} gable roof · ${f.pitch} · ${boardName(s)} every ${sp} ${R}`,
  };
}

const c = (v: string, f: (x: number) => number, dp: number) => {
  const n = Number(v);
  return v.trim() === '' || !Number.isFinite(n) ? v : trimNum(f(n), dp);
};

export function convertRafterUnits(s: ToolState, to: 'imp' | 'met'): ToolState {
  if (s.u === to) return s;
  const m = to === 'met';
  const lf = m ? ftToM : mToFt;
  const [from, into] = m ? [SPACING_IMP, SPACING_MET] : [SPACING_MET, SPACING_IMP];
  return {
    ...s,
    u: to,
    w: c(s.w, lf, 2),
    len: c(s.len, lf, 2),
    height: c(s.height, lf, 2),
    oh: c(s.oh, m ? inchesToCm : cmToIn, 1),
    ridge: c(s.ridge, m ? (x) => x * MM_PER_IN : mmToIn, m ? 0 : 2),
    sp: into[from.indexOf(s.sp)] ?? into[1],
  };
}

const unit = (s: ToolState) => (s.u === 'met' ? 'm' : 'ft');
const slopeRow = (s: ToolState): [string, string] =>
  s.by === 'angle' ? ['Roof angle', `${s.angle}°`] : s.by === 'height' ? ['Ridge height', `${s.height} ${unit(s)}`] : ['Pitch', `${s.pitch}/12`];

export const rafterSpec: ToolSpec = {
  id: 'rafter',
  title: 'Rafter materials',
  toolName: 'Rafter Length Calculator',
  slug: 'rafter-length',
  formula: [
    'run = (building width − ridge thickness) ÷ 2',
    'rafter length = (run + overhang) × √(1 + (pitch ÷ 12)²)',
    'ridge height = building width ÷ 2 × pitch ÷ 12',
    'plumb cut = atan(pitch ÷ 12); seat cut = 90° − plumb cut',
    'board needed = rafter length + board depth × pitch ÷ 12',
    'rafters = 2 × (⌈building length ÷ spacing⌉ + 1)',
  ],
  resultLabels: { rafter: 'Rafter length', height: 'Ridge height', cut: 'Cut angle', count: 'Rafters' },
  describeInputs: (s) => [
    ['Units', s.u === 'met' ? 'Metric' : 'Feet / inches'],
    ['Building width', `${s.w} ${unit(s)}`],
    slopeRow(s),
    ['Overhang (horizontal)', `${s.oh} ${s.u === 'met' ? 'cm' : 'in'}`],
    ['Ridge board thickness', `${s.ridge} ${s.u === 'met' ? 'mm' : 'in'}`],
    ['Rafter board', boardName(s)],
    ['Building length', `${s.len} ${unit(s)}`],
    ['Rafter spacing', `${s.sp} ${s.u === 'met' ? 'mm' : 'in'}`],
  ],
  fileKey: (v) => v.results?.rafter.value ?? 'results',
  listText: {
    inputsHeading: 'YOUR ROOF',
    notIncluded: 'gable overhang framing, ceiling joists, ties, sheathing, roofing and fasteners',
    inputs: (s) => [['Building', `${s.w} × ${s.len} ${unit(s)}`], slopeRow(s), ['Overhang', `${s.oh} ${s.u === 'met' ? 'cm' : 'in'}`]],
    subject: (s) => `Rafter materials list · ${s.w} × ${s.len} ${unit(s)}`,
  },
  defaults: RAFTER_DEFAULTS,
  evaluate: evaluateRafter,
  convertUnits: convertRafterUnits,
};
