import type { Sheet } from '#lib/formula/engine.ts';
import type { ViewMode } from '#lib/types/shared.ts';
import { createContext } from 'svelte';

/** What the details dialog shares with its panels. */
export type BlockState = {
	sheet: Sheet;
	/** Design edits with buttons always in view; Play rolls, with edits behind a menu. */
	mode: ViewMode;
};
export const [getState, setState] = createContext<BlockState>();
