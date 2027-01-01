import { describe, expect, it } from 'vitest';
import { gableRafters, heelCut, stockLengthFt } from '../src/lib/calc/rafter';
import type { ToolState } from '../src/lib/tools/types';
import { RAFTER_DEFAULTS as D, convertRafterUnits, evaluateRafter } from '../src/lib/tools/rafter-tool';

const base = { widthIn: 192, ratio: 0.75, overhangIn: 0, ridgeIn: 0, boardDepthIn: 0, lengthIn: 240, spacingIn: 24 };

describe('gable rafter maths', () => {
  it('3-4-5 triangle: 8 ft run and 6 ft rise give a 10 ft rafter', () => {
    const r = gableRafters(base);
    expect(r.totalIn).toBeCloseTo(120);
    expect(r.heightIn).toBeCloseTo(72);
    expect(r.plumbDeg + r.seatDeg).toBeCloseTo(90);
    expect(r.plumbDeg).toBeCloseTo(36.87, 2);
    expect(r.rafters).toBe(22);
    expect(r.areaSqFt).toBeCloseTo(400);
  });
  it('ridge board shortens each rafter by half its thickness, along the slope', () => {
    expect(gableRafters(base).totalIn - gableRafters({ ...base, ridgeIn: 1.6 }).totalIn).toBeCloseTo(0.8 * 1.25);
  });
  it('board allowance covers parallel plumb cuts', () => {
    expect(gableRafters({ ...base, boardDepthIn: 8 }).boardIn).toBeCloseTo(126);
  });
  it('stock lengths are even feet, 8 to 24', () => {
    expect([60, 192, 192.1, 288, 289].map(stockLengthFt)).toEqual([8, 16, 18, 24, null]);
  });
  it('birdsmouth heel cut', () => expect(heelCut(3.5, 0.5)).toBe(1.75));
});

describe('rafter tool', () => {
  it('defaults: 24 ft wide at 6/12 with a 12 in overhang', () => {
    const v = evaluateRafter(D);
    expect(v.results?.rafter.value).toBe('14′ 5.6″'); // (143.25 + 12) × 1.11803 = 173.57 in
    expect(v.results?.height.value).toBe('6′ 0″');
    expect(v.results?.cut).toEqual({ value: '26.6°', sub: 'plumb cut · seat cut 63.4° · 6/12' });
    expect(v.results?.count.value).toBe('38');
    expect(v.list[0].name).toBe('Rafter boards, 2×6 × 16 ft');
  });
  it('pitch, angle and height modes agree', () => {
    const a = evaluateRafter({ ...D, by: 'angle' }).results?.rafter.value;
    const h = evaluateRafter({ ...D, by: 'height' }).results?.rafter.value;
    expect([a, h]).toEqual(['14′ 5.6″', '14′ 5.6″']);
  });
  it('warns on low slopes and very long rafters', () => {
    expect(evaluateRafter({ ...D, pitch: '2' }).status).toMatchObject({ tone: 'warn', text: expect.stringContaining('R802.4.4') });
    expect(evaluateRafter({ ...D, pitch: '3' }).status.tone).toBe('info');
    expect(evaluateRafter({ ...D, w: '50' }).status.text).toMatch(/longer than the 24 ft/);
  });
  it('invalid or empty states never show numbers', () => {
    expect(evaluateRafter({ ...D, w: '', pitch: '' }).empty).toBe(true);
    const bads: Partial<typeof D>[] = [{ pitch: '0' }, { w: '-1' }, { w: '0.1' }, { by: 'height', height: '60' }, { by: 'angle', angle: '89' }];
    for (const bad of bads) expect(evaluateRafter({ ...D, ...bad } as ToolState).results).toBeNull();
  });
  it('metric gives the same roof', () => {
    const m = convertRafterUnits(D, 'met');
    expect(m).toMatchObject({ w: '7.32', len: '7.32', oh: '30.5', ridge: '38', sp: '400' });
    const v = evaluateRafter(m);
    expect(v.results?.rafter.value).toMatch(/^4\.41\d m$/);
    expect(convertRafterUnits(m, 'imp').ridge).toBe('1.5');
  });
});
