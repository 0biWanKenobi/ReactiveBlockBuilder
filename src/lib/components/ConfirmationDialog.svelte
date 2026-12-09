<script lang="ts">
	import type { Snippet } from 'svelte';
	import Dialog from './Dialog.svelte';

	export type DialogButton = {
		text: string;
		primary?: boolean;
		danger?: boolean;
		keepOpen?: boolean;
		action?: () => void;
	};

	type BaseDialogProps = {
		open?: boolean;
		title: string;
		buttons?: readonly DialogButton[];
	};

	type DialogProps = BaseDialogProps &
		({ message: string; children?: never } | { message?: never; children: Snippet });

	let { open = $bindable(false), title, message, children, buttons = [] }: DialogProps = $props();

	const id = $props.id();

	function choose(button: DialogButton) {
		if (!button.keepOpen) open = false;
		button.action?.();
	}
</script>

<Dialog
	bind:open
	actions={buttons.length ? buttonRow : undefined}
	labelledBy={`${id}-title`}
	describedBy={message ? `${id}-message` : undefined}
>
	{#snippet header()}
		<div class="dialog-icon" aria-hidden="true">?</div>
		<div class="dialog-title">
			<h2 id={`${id}-title`}>{title}</h2>
		</div>
	{/snippet}

	{#if children}
		{@render children()}
	{:else}
		<p id={`${id}-message`}>{message}</p>
	{/if}
</Dialog>

{#snippet buttonRow()}
	{#each buttons as button, index (index)}
		<button
			type="button"
			class:primary={button.primary}
			class:danger={button.danger}
			onclick={() => choose(button)}
		>
			{button.text}
		</button>
	{/each}
{/snippet}

<style>
	.dialog-title {
		min-width: 0;
		overflow-wrap: anywhere;
		h2 {
			margin: 0;
			font-size: 1.05rem;
			line-height: 1.35;
			font-weight: 750;
		}
	}

	.dialog-icon {
		display: grid;
		flex: 0 0 40px;
		place-items: center;
		height: 40px;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-l);
		background: var(--ui-bg-hover);
		color: var(--ui-text-accent);
		font-size: 1.3rem;
		font-weight: 750;
	}

	p {
		margin: 0;
		color: var(--ui-text-muted);
		font-size: 0.85rem;
		line-height: 1.65;
		white-space: pre-line;
	}

	button {
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
		color: var(--ui-text-muted);
		padding: 10px 14px;
		font: inherit;
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		user-select: none;
	}
	button:hover {
		filter: brightness(0.97);
	}
	button:focus-visible {
		outline: 2px solid var(--ui-focus);
		outline-offset: 3px;
	}
	button.primary {
		border-color: var(--ui-accent);
		background: var(--ui-accent);
		color: var(--ui-text);
		font-weight: 750;
	}
	button.danger {
		border-color: var(--ui-danger-border);
		background: var(--ui-danger-bg);
		color: var(--ui-danger);
	}
	button.primary.danger {
		border-color: var(--ui-danger);
		background: var(--ui-danger);
		color: var(--ui-bg-panel);
	}
</style>
