<script lang="ts">
	import type { Snippet } from 'svelte';

	type DialogProps = {
		open?: boolean;
		labelledBy?: string;
		describedBy?: string;
		header?: Snippet;
		children?: Snippet;
		actions?: Snippet;
	};

	let {
		open = $bindable(false),
		labelledBy,
		describedBy,
		header,
		children,
		actions
	}: DialogProps = $props();

	let dialog = $state<HTMLDialogElement>();

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});

	function close() {
		dialog?.close();
		open = false;
	}
</script>

<dialog
	bind:this={dialog}
	class="rbb-dialog"
	aria-labelledby={labelledBy}
	aria-describedby={describedBy}
	onclose={() => (open = false)}
	onkeydown={(event) => {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	}}
>
	<div class="dialog-header">
		{@render header?.()}
	</div>
	<div class="dialog-body">
		{@render children?.()}
	</div>
	{#if actions}
		<div class="dialog-actions">{@render actions()}</div>
	{/if}
</dialog>

<style>
	.rbb-dialog {
		box-sizing: border-box;
		width: min(480px, calc(100vw - 32px));
		max-height: calc(100dvh - 32px);
		margin: auto;
		padding: 0;
		overflow: auto;
		overscroll-behavior: contain;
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
	.rbb-dialog[open] {
		animation: appear 160ms ease-out;
	}
	.rbb-dialog::backdrop {
		background: var(--ui-backdrop);
		backdrop-filter: blur(3px);
		overscroll-behavior: contain;
	}
	:global(html:has(dialog.rbb-dialog[open])) {
		scrollbar-gutter: stable;
	}
	:global(body:has(dialog.rbb-dialog[open])) {
		overflow: hidden;
	}

	.dialog-header {
		display: flex;
		padding: 16px 24px;
		align-items: center;
		gap: 16px;
		border-bottom: 1px solid var(--ui-border);
	}

	.dialog-body {
		padding: 32px 24px;
	}

	.dialog-actions {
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
		.rbb-dialog[open] {
			animation: none;
		}
	}
	@media (max-width: 480px) {
		.dialog-header {
			gap: 12px;
			padding: 22px 20px;
		}
		.dialog-actions {
			padding: 16px 20px;
		}
	}
</style>
