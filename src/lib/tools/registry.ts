import { roofingSpec } from './roofing-tool';
import { fenceSpec } from './fence-tool';
import { deckSpec } from './deck-tool';
import { leanToSpec } from './leanto-tool';
import { rafterSpec } from './rafter-tool';
import { fenceCostSpec } from './fence-cost-tool';
import type { ToolSpec } from './types';

export const SPECS = { roofing: roofingSpec, fence: fenceSpec, deck: deckSpec, leanto: leanToSpec, rafter: rafterSpec, fencecost: fenceCostSpec } satisfies Record<string, ToolSpec>;
export type SpecId = keyof typeof SPECS;
