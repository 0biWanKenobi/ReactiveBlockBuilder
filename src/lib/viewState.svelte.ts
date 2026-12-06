import { createContext } from 'svelte';
import type { JsonPanel, Tab, ViewMode } from './types/shared';

export class ViewState {
	tab = $state<Tab>('sheet');
	json = $state<JsonPanel>(null);
	mode = $state<ViewMode>('design');
}

export const [getViewState, setViewState] = createContext<ViewState>();
