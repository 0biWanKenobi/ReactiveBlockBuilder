import { getContext, setContext } from 'svelte';

/** Where a host shows one dialog. */
export type DialogContainer = {
	/** The dialog's header, body and actions are mounted here. */
	target: HTMLElement;
	/** Called once the dialog closes, also after the user dismissed the container. */
	close: () => void;
};

/**
 * Opens a container of the host's own, such as an Obsidian modal, for one dialog.
 * Call `ondismiss` when the user closes the container.
 */
export type DialogHost = (ondismiss: () => void) => DialogContainer;

const key = Symbol('dialog host');

/** Dialogs below the calling component open in `host` instead of a `<dialog>`. */
export const setDialogHost = (host: DialogHost) => setContext(key, host);
export const getDialogHost = () => getContext<DialogHost | undefined>(key);
