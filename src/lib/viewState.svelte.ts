import { createContext } from 'svelte';
import type { JsonPanel, Tab, ViewMode } from './types/shared';
import { page } from '$app/state';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';

export class ViewState {
	tab = $state<Tab>('sheet');
	json = $state<JsonPanel>(null);
	mode = $state<ViewMode>('design');
	setMode = (next: ViewMode) => {
		if (this.mode == next) return;
		this.mode = next;
		void goto(resolve(`?mode=${next}`), {
			shallow: true,
			replace: true,
			state: page.state
		});
	};
}

export const [getViewState, setViewState] = createContext<ViewState>();
