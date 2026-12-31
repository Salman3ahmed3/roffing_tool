import { readFileSync } from 'node:fs';
import { CHART_LINKS } from '../src/config/site';
import { describe, expect, it } from 'vitest';
import { angleFromRatio, pitchFromRatio, ratioFromAngle } from '../src/lib/calc/pitch';
import { deckMaterials } from '../src/lib/calc/deck';
import { ROOFING_DEFAULTS, evaluateRoofing } from '../src/lib/tools/roofing-tool';
import { FENCE_DEFAULTS, evaluateFence } from '../src/lib/tools/fence-tool';

/** Numbers quoted in FAQ answers and size tables must match the calculators. */
describe('numbers quoted in FAQs', () => {
  it('22.5° is about 5/12', () => {
    expect(pitchFromRatio(ratioFromAngle(22.5))).toBeCloseTo(4.97, 2);
    expect(angleFromRatio(5 / 12)).toBeCloseTo(22.62, 2);
  });
  it('24 × 24 garage at 6/12 needs 22 bundles', () => {
    const v = evaluateRoofing({ ...ROOFING_DEFAULTS, l: '24', w: '24' });
    expect(v.results?.bundles.value).toBe('22');
    expect(v.results?.squares.value).toBe('7.1');
  });
  it('200 ft fence needs 26 posts', () => {
    expect(evaluateFence({ ...FENCE_DEFAULTS, len: '200' }).results?.posts.value).toBe('26');
  });
  it('board-on-board: 5½ in boards, 3½ in spaces, 134 per layer per 100 ft', () => {
    expect(evaluateFence({ ...FENCE_DEFAULTS, len: '100', gap: '3.5' }).results?.pickets.value).toBe('134');
  });
  it('footer chart links point to real heading ids', () => {
    for (const { href } of CHART_LINKS) {
      const [path, id] = href.split('#');
      expect(readFileSync(`src/pages${path.replace(/\/$/, '')}.astro`, 'utf8')).toContain(`<h2 id="${id}"`);
    }
  });
  it('deck size table', () => {
    const boards = (l: number, d: number) =>
      deckMaterials({ lengthFt: l, depthFt: d, boardWidthIn: 5.5, gapIn: 0.125, boardLengthFt: l, joistSpacingIn: 16, wastePct: 10 }).boards;
    expect([boards(8, 8), boards(12, 10), boards(16, 12), boards(16, 16), boards(20, 12), boards(20, 20)]).toEqual([20, 25, 29, 39, 29, 48]);
  });
});
