<script lang="ts">
	import { getAllContexts, mount, unmount, untrack, type Snippet } from 'svelte';
	import { getDialogHost } from './dialogHost';
	import HostedDialog from './HostedDialog.svelte';

	/** `ui` carries the workspace look; `sheet` exposes `rbb-dialog*` hooks styled by the theme. */
	export type DialogVariant = 'ui' | 'sheet';

	type DialogProps = {
		open?: boolean;
		variant?: DialogVariant;
		labelledBy?: string;
		describedBy?: string;
		header?: Snippet;
		children?: Snippet;
		actions?: Snippet;
	};

	let {
		open = $bindable(false),
		variant = 'ui',
		labelledBy,
		describedBy,
		header,
		children,
		actions
	}: DialogProps = $props();

	const host = getDialogHost();
	const context = getAllContexts();

	let dialog = $state<HTMLDialogElement>();

	const prefix = $derived(variant === 'sheet' ? 'rbb' : 'ui');

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});

	$effect(() => {
		if (!host || !open) return;
		return untrack(() => {
			let closing = false;
			const container = host(() => {
				if (!closing) open = false;
			});
			const mounted = mount(HostedDialog, {
				target: container.target,
				props: { content: hosted },
				context
			});
			return () => {
				closing = true;
				void unmount(mounted);
				container.close();
			};
		});
	});

	/* The native close event reports the change to `open`; setting it here too
	   would report one close twice to bound setters. */
	function close() {
		dialog?.close();
	}
</script>

{#snippet parts()}
	<div class={['dialog-header', `${prefix}-dialog-header`]}>
		{@render header?.()}
	</div>
	<div class={['dialog-body', `${prefix}-dialog-body`]}>
		{@render children?.()}
	</div>
	{#if actions}
		<div class={['dialog-actions', `${prefix}-dialog-actions`]}>{@render actions()}</div>
	{/if}
{/snippet}

{#snippet hosted()}
	<div
		class={['dialog', 'hosted', `${prefix}-dialog`]}
		role="dialog"
		aria-modal="true"
		aria-labelledby={labelledBy}
		aria-describedby={describedBy}
	>
		{@render parts()}
	</div>
{/snippet}

{#if !host}
	<dialog
		bind:this={dialog}
		class={['dialog', `${prefix}-dialog`]}
		aria-labelledby={labelledBy}
		aria-describedby={describedBy}
		onclose={() => (open = false)}
		onclick={(event) => {
			// close on click outside
			if (event.target == event.currentTarget) close();
		}}
		onkeydown={(event) => {
			// close on esc
			if (event.key === 'Escape') {
				event.preventDefault();
				close();
			}
		}}
	>
		{@render parts()}
	</dialog>
{/if}

<style>
	/* Structure shared by both variants; appearance belongs to the variant. */
	/* Header and actions never scroll away: only the body may scroll, and only as
	   a last resort when its content cannot fit the viewport. */
	.dialog {
		box-sizing: border-box;
		max-height: calc(100dvh - 32px);
		margin: auto;
		padding: 0;
		overflow: hidden;
	}
	.dialog[open] {
		display: flex;
		flex-direction: column;
	}
	/* The host's container is the frame: fill it, whatever the variant or theme says. */
	.dialog.hosted {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		width: 100%;
		min-height: 0;
		max-height: 100%;
		margin: 0;
		border: 0;
		border-radius: 0;
		box-shadow: none;
	}
	.dialog-header,
	.dialog-actions {
		flex: none;
	}
	.dialog-body {
		flex: 1 1 auto;
		min-height: 0;
		overflow: auto;
		overscroll-behavior: contain;
	}
	.dialog::backdrop {
		overscroll-behavior: contain;
	}

	/* Scrollbars inside the dialog: thin, rounded, no arrow buttons. The thumb is
	   tinted from the surrounding text colour, so both variants stay on palette.
	   Track margins keep the bar clear of rounded corners, which would otherwise cut it. */
	.dialog::-webkit-scrollbar,
	.dialog :global(*)::-webkit-scrollbar {
		width: 10px;
		height: 10px;
	}
	.dialog::-webkit-scrollbar-track,
	.dialog :global(*)::-webkit-scrollbar-track {
		margin-block: 8px;
		background: transparent;
	}
	.dialog::-webkit-scrollbar-thumb,
	.dialog :global(*)::-webkit-scrollbar-thumb {
		min-height: 32px;
		border: 2px solid transparent;
		border-radius: 999px;
		background: color-mix(in srgb, currentColor 30%, transparent) padding-box;
	}
	.dialog::-webkit-scrollbar-thumb:hover,
	.dialog :global(*)::-webkit-scrollbar-thumb:hover {
		background-color: color-mix(in srgb, currentColor 45%, transparent);
	}
	.dialog::-webkit-scrollbar-button,
	.dialog :global(*)::-webkit-scrollbar-button {
		display: none;
	}
	.dialog::-webkit-scrollbar-corner,
	.dialog :global(*)::-webkit-scrollbar-corner {
		background: transparent;
	}
	/* Firefox has no ::-webkit-scrollbar; its thin bars are already rounded. */
	@supports not selector(::-webkit-scrollbar) {
		.dialog,
		.dialog :global(*) {
			scrollbar-width: thin;
			scrollbar-color: color-mix(in srgb, currentColor 30%, transparent) transparent;
		}
	}
	:global(html:has(dialog.dialog[open])) {
		scrollbar-gutter: stable;
	}
	:global(body:has(dialog.dialog[open])) {
		overflow: hidden;
	}

	/* 
	This dialog is used both by the sheet and by the host (a web page, Obsidian, etc.),
	so uses a different theme based on the situation. The same happens for subcomponents 
	the dialog uses, so many variables below are here for those.
	A theme may leave out any --sheet-* variable: `inherit` then keeps the host's value.
	*/
	.rbb-dialog {
		--ui-bg: var(--sheet-bg, inherit);
		--ui-bg-panel: var(--sheet-surface, inherit);
		--ui-bg-sunken: var(--sheet-surface-sunken, inherit);
		--ui-bg-hover: color-mix(in srgb, var(--ui-accent) 35%, var(--ui-bg-panel));

		--ui-text: var(--sheet-text, inherit);
		--ui-text-muted: var(--sheet-text-control, inherit);
		--ui-text-faint: var(--sheet-text-muted, inherit);
		--ui-text-accent: var(--sheet-accent-strong, inherit);

		--ui-accent: var(--sheet-accent, inherit);
		--ui-text-on-accent: var(--sheet-text, inherit);
		--ui-focus: var(--sheet-focus, inherit);
		--ui-highlight: var(--sheet-accent-soft, inherit);
		--ui-border: var(--sheet-border-control, inherit);
		--ui-border-control: var(--sheet-border-control, inherit);

		--ui-danger: var(--sheet-error, inherit);
		--ui-danger-bg: color-mix(in srgb, var(--ui-danger) 8%, var(--ui-bg-panel));
		--ui-danger-border: color-mix(in srgb, var(--ui-danger) 35%, var(--ui-bg-panel));

		--ui-radius-s: var(--sheet-radius-sm, inherit);
		--ui-radius-m: var(--sheet-radius-md, inherit);
		--ui-radius-l: var(--sheet-radius-lg, inherit);
	}

	.ui-dialog {
		width: min(480px, calc(100vw - 32px));
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-xl);
		background: var(--ui-bg-panel);
		color: var(--ui-text);
		font-family:
			Inter,
			system-ui,
			-apple-system,
			sans-serif;
		box-shadow:
			0 24px 80px color-mix(in srgb, var(--ui-shadow) 25%, transparent),
			0 4px 16px color-mix(in srgb, var(--ui-shadow) 10%, transparent);
	}
	.ui-dialog[open] {
		animation: appear 160ms ease-out;
	}
	.ui-dialog::backdrop {
		background: var(--ui-backdrop);
		backdrop-filter: blur(3px);
	}

	.ui-dialog-header {
		display: flex;
		padding: 16px 24px;
		align-items: center;
		gap: 16px;
		border-bottom: 1px solid var(--ui-border);
	}

	.ui-dialog-body {
		padding: 32px 24px;
	}

	.ui-dialog-actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 10px;
		padding: 16px 24px;
		border-top: 1px solid var(--ui-border);
		background: var(--ui-bg);
	}

	@keyframes appear {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.ui-dialog[open] {
			animation: none;
		}
	}
	@media (max-width: 480px) {
		.ui-dialog-header {
			gap: 12px;
			padding: 22px 20px;
		}
		.ui-dialog-actions {
			padding: 16px 20px;
		}
	}
</style>
