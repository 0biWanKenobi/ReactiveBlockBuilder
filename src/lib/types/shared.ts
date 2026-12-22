import type { SheetNodeType } from '#lib/editor/nodeTypes.ts';
import type { SvelteHTMLElements } from 'svelte/elements';

export type OpResult = { success: true; message?: string } | { success: false; message: string };

export type HtmlTag = keyof SvelteHTMLElements;

export type NativeProps<Tag extends HtmlTag> = SvelteHTMLElements[Tag];

export type Listen = <K extends keyof HTMLElementEventMap>(
	type: K,
	listener: (event: HTMLElementEventMap[K]) => void,
	capture?: boolean
) => void;

export type Tab = 'sheet' | 'JSON' | 'CSS';
export type JsonPanel = 'Document' | 'Formulas' | null;

export type ViewMode = 'design' | 'play';

export type SelectedBlock = {
	type: SheetNodeType;
	pos: number;
	attrs: Record<string, unknown>;
	customParent?: number;
};
