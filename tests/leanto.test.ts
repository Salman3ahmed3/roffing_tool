import { describe, expect, it } from 'vitest';
import { leanToRoof } from '../src/lib/calc/leanto';
import { angleChartRows } from '../src/lib/calc/pitch';
import { LEANTO_DEFAULTS as D, convertLeanToUnits, evaluateLeanTo } from '../src/lib/tools/leanto-tool';

describe('lean-to roof maths', () => {
  it('3-4-5 triangle: 48 in run, 36 in rise gives a 60 in rafter', () => {
    const r = leanToRoof({ depthIn: 48, lowIn: 84, ratio: 0.75, overhangIn: 0, lengthIn: 144, spacingIn: 24 });
    expect(r.riseIn).toBeCloseTo(36);
    expect(r.highIn).toBeCloseTo(120);
    expect(r.rafterIn).toBeCloseTo(60);
    expect(r.areaSqFt).toBeCloseTo(60);
    expect(r.rafters).toBe(7);
  });
  it('rejects impossible sizes', () => {
    expect(() => leanToRoof({ depthIn: 0, lowIn: 1, ratio: 1, overhangIn: 0, lengthIn: 1, spacingIn: 1 })).toThrow(RangeError);
  });
});

describe('lean-to tool', () => {
  it('defaults: 8 ft deep, 7 ft to 9 ft', () => {
    const v = evaluateLeanTo(D);
    expect(v.results?.pitch).toEqual({ value: '3/12', sub: '14.04° · 25.0% slope' });
    expect(v.results?.high.value).toBe('9′ 0″');
    expect(v.results?.rafter.value).toBe('9′ 3.3″'); // 108 × 1.0308 = 111.3 in
    expect(v.results?.area.value).toBe('111');
    expect(v.list[0].qty).toBe('7');
    expect(v.status.tone).toBe('info');
  });
  it('works from a pitch', () => {
    expect(evaluateLeanTo({ ...D, by: 'pitch', pitch: '4', hi: '' }).results?.high).toEqual({ value: '9′ 8″', sub: '32″ above the low side' });
  });
  it('warns below the material minimum and says how much to raise it', () => {
    const v = evaluateLeanTo({ ...D, hi: '8' }); // 1.5/12, needs 24 in, has 12 in
    expect(v.status.tone).toBe('warn');
    expect(v.status.text).toContain('Raise the high side by at least 12″');
    expect(evaluateLeanTo({ ...D, hi: '8', mat: 'seam' }).status.tone).toBe('info');
    expect(evaluateLeanTo({ ...D, mat: 'shingle' }).status.text).toMatch(/two layers/);
  });
  it('invalid or empty states never show numbers', () => {
    const bad = evaluateLeanTo({ ...D, hi: '6' });
    expect(bad.results).toBeNull();
    expect(bad.errors.hi).toMatch(/higher/);
    expect(evaluateLeanTo({ ...D, run: '', lo: '', hi: '' }).empty).toBe(true);
    expect(evaluateLeanTo({ ...D, run: '0' }).results).toBeNull();
  });
  it('metric gives the same roof', () => {
    const m = convertLeanToUnits(D, 'met');
    expect(m).toMatchObject({ run: '2.44', lo: '2.13', hi: '2.74', oh: '30.5', sp: '600' });
    const v = evaluateLeanTo(m);
    expect(v.results?.pitch.value).toBe('3/12');
    expect(v.results?.rafter.value).toBe('2.83 m');
    expect(v.status.tone).toBe('info');
    expect(convertLeanToUnits(m, 'imp').sp).toBe('24');
  });
});

describe('angle to pitch chart', () => {
  it('converts whole degrees', () => {
    const rows = angleChartRows([15, 30, 45]);
    expect(rows.map((r) => r.pitch)).toEqual(['3.22/12', '6.93/12', '12/12']);
    expect(rows[2].multiplier).toBe('1.414');
  });
});
