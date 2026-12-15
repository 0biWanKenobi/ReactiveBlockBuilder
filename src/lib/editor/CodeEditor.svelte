<script lang="ts">
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { EditorView, basicSetup } from 'codemirror';
	import { json } from '@codemirror/lang-json';
	import { css } from '@codemirror/lang-css';

	let {
		value,
		language,
		label,
		onChange
	}: {
		value: string;
		language: 'json' | 'css';
		label: string;
		onChange: (next: string) => void;
	} = $props();

	let view: EditorView | undefined;
	let currentText = '';
	let synchronizing = false;

	// CodeMirror owns its DOM: let it mount into the node via `parent`.
	// Re-runs (recreating the editor) only if `language` or `label` change.
	const editor: Attachment<HTMLDivElement> = (node) => {
		currentText = untrack(() => value);
		const instance = new EditorView({
			parent: node,
			doc: currentText,
			extensions: [
				basicSetup,
				language === 'css' ? css() : json(),
				EditorView.contentAttributes.of({ 'aria-label': label }),
				EditorView.lineWrapping,
				EditorView.theme({
					'&': {
						fontSize: '12px',
						backgroundColor: 'var(--ui-bg-panel)'
					},
					'.cm-scroller': { overflow: 'auto' },
					'.cm-content': {
						padding: '10px 4px',
						fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace',
						lineHeight: '1.55'
					},
					'.cm-gutters': {
						backgroundColor: 'var(--ui-bg-panel)',
						borderRight: '1px solid var(--ui-border)',
						color: 'var(--ui-text-faint)'
					},
					'&.cm-focused': { outline: 'none' }
				}),
				EditorView.updateListener.of((update) => {
					if (update.docChanged && !synchronizing) {
						currentText = update.state.doc.toString();
						onChange(currentText);
					}
				})
			]
		});
		view = instance;
		return () => {
			instance.destroy();
			view = undefined;
		};
	};

	// Keep programmatic imports, exports and formatting in sync without
	// replacing the editor contents on each keystroke.
	$effect(() => {
		if (view && currentText !== value) {
			synchronizing = true;
			try {
				view.dispatch({
					changes: { from: 0, to: view.state.doc.length, insert: value }
				});
				currentText = value;
			} finally {
				synchronizing = false;
			}
		}
	});
</script>

<div class="code-editor" {@attach editor}></div>

<style>
	/* Let the panel size the editor instead of the document's line count. */
	.code-editor {
		display: flex;
		contain: size;

		&,
		:global(.cm-editor) {
			flex: 1;
			min-width: 0;
			min-height: 0;
		}

		:global(.cm-editor) {
			max-width: 100%;
		}
	}
</style>
