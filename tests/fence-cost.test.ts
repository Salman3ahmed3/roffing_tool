import { describe, expect, it } from 'vitest';
import { fenceCost } from '../src/lib/calc/fence-cost';
import { listItemLine } from '../src/lib/tools/list-text';
import type { ToolState } from '../src/lib/tools/types';
import { FENCE_COST_DEFAULTS as D, convertFenceCostUnits, evaluateFenceCost } from '../src/lib/tools/fence-cost-tool';

/** The worked example on the page: round example prices, not market prices. */
const EX: ToolState = { ...D, ppost: '10', prail: '5', ppick: '2', pbag: '5', labor: '10' };

describe('fence cost maths', () => {
  it('adds allowance, gates, tax, labor and removal in the right order', () => {
    const r = fenceCost({ lines: [{ qty: 10, price: 10 }], other: 100, allowancePct: 10, gates: 1, gatePrice: 80, taxPct: 10, length: 100, laborRate: 2, removalRate: 1 });
    expect(r.materials).toBeCloseTo(330); // (200 × 1.1 + 80) × 1.1
    expect(r.total).toBeCloseTo(630);
    expect(r.perUnit).toBeCloseTo(6.3);
  });
});

describe('fence cost tool', () => {
  it('never shows a cost before prices are entered', () => {
    const v = evaluateFenceCost(D);
    expect(Object.values(v.results!).map((r) => r.value)).toEqual(['—', '—', '—', '—']);
    expect(v.list.map((l) => l.qty)).toEqual(['14', '39', '219', '22']);
    expect(JSON.stringify(v)).not.toContain('$');
  });
  it('worked example', () => {
    const v = evaluateFenceCost(EX);
    // 14×10 + 39×5 + 219×2 + 22×5 = 883 → ×1.10 = 971.30 → + 1,000 labor
    expect(v.results?.materials.value).toBe('$971');
    expect(v.results?.total.value).toBe('$1,971');
    expect(v.results?.per.value).toBe('$19.71');
    expect(v.status.tone).toBe('info');
  });
  it('flags missing prices instead of presenting a complete total', () => {
    const v = evaluateFenceCost({ ...EX, ppick: '', gates: '1' });
    expect(v.status.tone).toBe('warn');
    expect(v.status.text).toContain('pickets, gates');
    expect(evaluateFenceCost({ ...EX, ppick: '0' }).status.tone).toBe('info');
  });
  it('panel and chain link use their own materials', () => {
    const p = evaluateFenceCost({ ...D, type: 'panel', ppanel: '50' });
    expect(p.list[1]).toEqual({ name: 'Panels at $50.00 = $650.00', qty: '13', unit: 'panels' });
    const ch = evaluateFenceCost({ ...D, type: 'chain', pfab: '4', ptop: '2' });
    expect(ch.list[1].name).toBe('Chain link fabric at $4.00 = $400.00');
    expect(listItemLine(ch.list[1])).toBe('☐ 100 ft Chain link fabric at $4.00 = $400.00');
  });
  it('invalid input shows no numbers', () => {
    for (const bad of [{ len: '0' }, { ppost: '-1' }, { tax: '50' }, { gates: '1.5' }] as Partial<ToolState>[])
      expect(evaluateFenceCost({ ...EX, ...bad } as ToolState).results).toBeNull();
    expect(evaluateFenceCost({ ...D, len: '' }).empty).toBe(true);
  });
  it('switching to metric keeps the total', () => {
    const m = evaluateFenceCost(convertFenceCostUnits(EX, 'met'));
    const total = Number(m.results!.total.value.replace(/[$,]/g, ''));
    expect(Math.abs(total - 1971)).toBeLessThan(3);
  });
});
