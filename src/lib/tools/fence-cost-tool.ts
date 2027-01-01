/**
 * Fence cost calculator: validation, units and display. Maths in ../calc/fence-cost.
 * Every price starts blank on purpose: the site never shows invented or outdated prices.
 */
import { fenceCost, fenceCostQuantities, type FenceType } from '../calc/fence-cost';
import { FT_PER_M, cmToIn, ftToM, inchesToCm, mToFt, trimNum } from '../calc/units';
import { fmt, fmtTrim } from '../format';
import { allBlank, readNum } from './fields';
import type { ListItem, ToolSpec, ToolState, ToolView } from './types';

export const FENCE_COST_DEFAULTS: ToolState = {
  u: 'imp',
  type: 'wood',
  len: '100',
  space: '8',
  corners: '0',
  rails: '3',
  pw: '5.5',
  ppost: '',
  prail: '',
  ppick: '',
  ppanel: '',
  pfab: '',
  ptop: '',
  pbag: '',
  other: '',
  gates: '0',
  pgate: '',
  extra: '10',
  tax: '',
  labor: '',
  removal: '',
};

export const TYPE_NAMES: Record<FenceType, string> = { wood: 'Wood fence', panel: 'Panel fence', chain: 'Chain link fence' };
const fenceType = (s: ToolState): FenceType => (s.type === 'panel' || s.type === 'chain' ? s.type : 'wood');
const money = (x: number) => `$${fmt(x, 2)}`;
const round = (x: number) => `$${fmt(x)}`;
const MAX_PRICE = 100000;

export function evaluateFenceCost(s: ToolState): ToolView {
  const errors: Record<string, string> = {};
  const met = s.u === 'met';
  const L = met ? 'm' : 'ft';
  const type = fenceType(s);
  const empty = allBlank(s, ['len']);

  const len = readNum(s.len, 'len', { label: 'fence length', required: true, gt: 0, max: met ? 3000 : 10000, unit: L }, errors);
  const space = readNum(s.space, 'space', { label: 'post spacing', required: true, gt: 0, max: met ? 3.6 : 12, unit: L }, errors);
  const corners = readNum(s.corners, 'corners', { required: true, integer: true, min: 0, max: 50 }, errors);
  const wood = type === 'wood';
  const rails = wood ? readNum(s.rails, 'rails', { required: true, integer: true, min: 1, max: 6 }, errors) : 1;
  const pw = wood ? readNum(s.pw, 'pw', { label: 'picket width', required: true, gt: 0, max: met ? 30 : 12, unit: met ? 'cm' : 'in' }, errors) : null;
  const gates = readNum(s.gates, 'gates', { integer: true, min: 0, max: 50 }, errors) ?? 0;
  const tax = readNum(s.tax, 'tax', { min: 0, max: 30, unit: '/%' }, errors) ?? 0;
  const price = (k: string) => readNum(s[k], k, { min: 0, max: MAX_PRICE }, errors);
  const extra = ['0', '5', '10', '15'].includes(s.extra) ? Number(s.extra) : 10;

  const ppost = price('ppost');
  const pbag = price('pbag');
  const prail = wood ? price('prail') : null;
  const ppick = wood ? price('ppick') : null;
  const ppanel = type === 'panel' ? price('ppanel') : null;
  const pfab = type === 'chain' ? price('pfab') : null;
  const ptop = type === 'chain' ? price('ptop') : null;
  const other = price('other');
  const pgate = price('pgate');
  const labor = price('labor');
  const removal = price('removal');

  const base = { errors: empty ? {} : errors, empty, results: null, summary: '', list: [], listMeta: '' };
  if (empty) return { ...base, status: { text: 'Enter your fence length — quantities appear as you type.', tone: 'info' } };
  if (Object.keys(errors).length) return { ...base, status: { text: 'Fix the highlighted field to see results.', tone: 'info' } };

  const q = fenceCostQuantities({
    type,
    lengthFt: met ? mToFt(len!) : len!,
    spacingFt: met ? mToFt(space!) : space!,
    corners: corners!,
    railsPerSection: rails!,
    picketWidthIn: pw === null ? 5.5 : met ? cmToIn(pw) : pw,
  });

  interface Line {
    name: string;
    qty: number;
    unit: string;
    price: number | null;
    /** Wording for "Add a price for …". */
    ask: string;
  }
  const lines: Line[] = [{ name: 'Posts', qty: q.posts, unit: 'posts', price: ppost, ask: 'posts' }];
  if (wood) {
    lines.push({ name: 'Rails', qty: q.rails, unit: 'rails', price: prail, ask: 'rails' });
    lines.push({ name: 'Pickets', qty: q.pickets, unit: 'pickets', price: ppick, ask: 'pickets' });
  } else if (type === 'panel') {
    lines.push({ name: 'Panels', qty: q.sections, unit: 'panels', price: ppanel, ask: 'panels' });
  } else {
    lines.push({ name: 'Chain link fabric', qty: len!, unit: L, price: pfab, ask: 'chain link fabric' });
    lines.push({ name: 'Top rail', qty: len!, unit: L, price: ptop, ask: 'top rail' });
  }
  lines.push({ name: 'Concrete mix, 80 lb bags', qty: q.bags, unit: 'bags', price: pbag, ask: 'concrete' });

  const priced = [...lines.map((l) => l.price), other, labor, removal, gates > 0 ? pgate : null].some((p) => p !== null);
  const missing = lines.filter((l) => l.price === null).map((l) => l.ask);
  if (gates > 0 && pgate === null) missing.push('gates');

  const r = fenceCost({
    lines: lines.map((l) => ({ qty: l.qty, price: l.price ?? 0 })),
    other: other ?? 0,
    allowancePct: extra,
    gates,
    gatePrice: pgate ?? 0,
    taxPct: tax,
    length: len!,
    laborRate: labor ?? 0,
    removalRate: removal ?? 0,
  });

  let status: ToolView['status'];
  if (!priced) {
    status = { text: 'Your quantities are ready. Enter prices from your local store or quote to see the cost.', tone: 'info' };
  } else if (missing.length) {
    status = { text: `Incomplete total. Still needs a price for: ${missing.join(', ')}. Enter 0 for anything you already have.`, tone: 'warn' };
  } else if (labor === null) {
    status = { text: 'Materials only, for a DIY build. Add a labor price to compare with an installed quote.', tone: 'info' };
  } else {
    status = { text: 'Based only on the prices you entered. Permits, slopes, rock and difficult access can add to a contractor’s price.', tone: 'info' };
  }

  const list: ListItem[] = lines.map((l) => ({
    name: l.price === null ? l.name : `${l.name} at ${money(l.price)} = ${money(l.qty * l.price)}`,
    qty: fmtTrim(l.qty, 2),
    unit: l.unit,
  }));
  if (gates > 0) list.push({ name: pgate === null ? 'Gates' : `Gates at ${money(pgate)} = ${money(r.gates)}`, qty: fmt(gates), unit: 'gates' });

  const dash = { value: '—', sub: 'enter your prices' };
  const parts = [`${extra}% extra`, ...(tax > 0 ? [`${fmtTrim(tax, 3)}% tax`] : [])].join(' + ');
  return {
    errors: {},
    empty: false,
    status,
    results: priced
      ? {
          total: { value: round(r.total), sub: missing.length ? 'some prices missing' : 'materials + labor' },
          per: { value: money(r.perUnit), sub: `per ${met ? 'meter' : 'foot'} of fence` },
          materials: { value: round(r.materials), sub: `incl. ${parts}` },
          labor: { value: round(r.labor + r.removal), sub: r.removal > 0 ? `incl. ${round(r.removal)} removal` : labor === null ? 'none entered' : 'installation' },
        }
      : { total: dash, per: dash, materials: dash, labor: dash },
    summary: priced
      ? `${money(r.materials)} materials + ${money(r.labor + r.removal)} labor = ${money(r.total)} · ${money(r.total)} ÷ ${fmtTrim(len!, 2)} ${L} = ${money(r.perUnit)} per ${L}`
      : `${fmtTrim(len!, 2)} ${L} ÷ ${fmtTrim(space!, 2)} ${L} = ${q.sections} sections → ${q.posts} posts`,
    list,
    listMeta: `${TYPE_NAMES[type]} · ${fmtTrim(len!, 2)} ${L} · posts every ${fmtTrim(space!, 2)} ${L}`,
  };
}

const c = (v: string, f: (x: number) => number, dp: number) => {
  const n = Number(v);
  return v.trim() === '' || !Number.isFinite(n) ? v : trimNum(f(n), dp);
};

export function convertFenceCostUnits(s: ToolState, to: 'imp' | 'met'): ToolState {
  if (s.u === to) return s;
  const m = to === 'met';
  const lf = m ? ftToM : mToFt;
  // Prices per foot become prices per meter, so the total stays the same.
  const rate = (x: number) => (m ? x * FT_PER_M : x / FT_PER_M);
  return {
    ...s,
    u: to,
    len: c(s.len, lf, 2),
    space: c(s.space, lf, 2),
    pw: c(s.pw, m ? inchesToCm : cmToIn, 2),
    pfab: c(s.pfab, rate, 2),
    ptop: c(s.ptop, rate, 2),
    labor: c(s.labor, rate, 2),
    removal: c(s.removal, rate, 2),
  };
}

const unit = (s: ToolState) => (s.u === 'met' ? 'm' : 'ft');

export const fenceCostSpec: ToolSpec = {
  id: 'fencecost',
  title: 'Fence cost',
  toolName: 'Fence Cost Calculator',
  slug: 'fence-cost',
  formula: [
    'posts = ⌈length ÷ post spacing⌉ + 1 + corners',
    'materials = (Σ quantity × price + other) × (1 + extra %)',
    'materials with gates and tax = (materials + gates) × (1 + tax %)',
    'labor = length × (labor rate + removal rate)',
    'total = materials + labor; cost per foot = total ÷ length',
  ],
  resultLabels: { total: 'Total cost', per: 'Cost per length', materials: 'Materials', labor: 'Labor' },
  describeInputs: (s) => {
    const type = fenceType(s);
    const p = (label: string, k: string, per = 'each'): [string, string][] => ((s[k] ?? '').trim() ? [[label, `$${s[k]} ${per}`]] : []);
    return [
      ['Fence type', TYPE_NAMES[type]],
      ['Fence length', `${s.len} ${unit(s)}`],
      ['Post spacing', `${s.space} ${unit(s)}`],
      ['Corners', s.corners],
      ...p('Post price', 'ppost'),
      ...(type === 'wood' ? [...p('Rail price', 'prail'), ...p('Picket price', 'ppick')] : []),
      ...(type === 'panel' ? p('Panel price', 'ppanel') : []),
      ...(type === 'chain' ? [...p('Fabric price', 'pfab', `per ${unit(s)}`), ...p('Top rail price', 'ptop', `per ${unit(s)}`)] : []),
      ...p('Concrete price', 'pbag', 'per bag'),
      ...p('Other materials', 'other', 'total'),
      ['Extra materials', `${s.extra}%`],
      ...p('Labor', 'labor', `per ${unit(s)}`),
      ...p('Old fence removal', 'removal', `per ${unit(s)}`),
    ];
  },
  fileKey: (v) => (v.results && v.results.total.value !== '—' ? v.results.total.value : 'estimate'),
  listText: {
    inputsHeading: 'YOUR FENCE',
    notIncluded: 'permits, stain or paint, site clearing and anything you did not price',
    inputs: (s) => [['Type', TYPE_NAMES[fenceType(s)]], ['Length', `${s.len} ${unit(s)}`], ['Post spacing', `${s.space} ${unit(s)}`]],
    subject: (s) => `Fence cost estimate · ${s.len} ${unit(s)}`,
  },
  defaults: FENCE_COST_DEFAULTS,
  evaluate: evaluateFenceCost,
  convertUnits: convertFenceCostUnits,
};
