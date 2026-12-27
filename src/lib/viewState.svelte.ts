import { createContext, type Snippet } from 'svelte';
import type { BlockLibrary } from './custom-blocks/types';
import type { JsonPanel, Tab, ViewMode } from './types/shared';

/** What to do once the user picks a formula for a newly dropped formula block, or gives up. */
export type FormulaSelectorRequest = {
	onconfirm: (formulaId: string) => void;
	oncancel: () => void;
};

/** Where a header adds blocks: before or after the ones it already holds. */
export type BlockPosition = 'top' | 'bottom';

/** What to do once the user configures a newly dropped header block, or gives up. */
export type HeaderSelectorRequest = {
	onconfirm: (
		title: string,
		selectedBlockType: string,
		position: BlockPosition,
		itemClass: string
	) => void;
	oncancel: () => void;
};

/** The UI state of one open sheet, shared by its canvas, blocks and panels. */
export class ViewState {
	tab = $state<Tab>('sheet');
	json = $state<JsonPanel>(null);
	mode = $state<ViewMode>('design');
	/** The host renders this while it is set: whoever shows a dialog provides all of it. */
	dialog = $state<Snippet>();
	/** The host shows a `FormulaSelector` for this while it is set. */
	formulaRequest = $state<FormulaSelectorRequest>();
	/** The host shows a `HeaderConfigurationDialog` for this while it is set. */
	headerRequest = $state<HeaderSelectorRequest>();
	/** The custom blocks a header can add; without it, only stock blocks. */
	library = $state.raw<BlockLibrary>();

	/** Shows `ui`; call the returned function to close it. */
	showDialog(ui: Snippet) {
		this.dialog = ui;
		return () => (this.dialog = undefined);
	}
}

export const [getViewState, setViewState] = createContext<ViewState>();
