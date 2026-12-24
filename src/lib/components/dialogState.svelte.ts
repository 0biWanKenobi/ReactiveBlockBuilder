import type { Snippet } from 'svelte';

/** The page renders `ui` while it is set: its owner provides the whole dialog. */
export const dialogState = $state<{ ui?: Snippet }>({});

/** Shows `ui`; call the returned function to close it. */
export function showDialog(ui: Snippet) {
	dialogState.ui = ui;
	return () => (dialogState.ui = undefined);
}
