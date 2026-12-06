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
		border: 1px solid #e4d1b2;
		border-radius: 12px;
		background: #f3e6cf;
		color: #876535;
		font-size: 1.3rem;
		font-weight: 750;
	}

	p {
		margin: 0;
		color: #74685c;
		font-size: 0.85rem;
		line-height: 1.65;
		white-space: pre-line;
	}

	button {
		border: 1px solid #d4c7b7;
		border-radius: 8px;
		background: #fdfaf5;
		color: #5e4e3f;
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
		outline: 2px solid #987451;
		outline-offset: 3px;
	}
	button.primary {
		border-color: #c9a66f;
		background: #ddbd8c;
		color: #342b20;
		font-weight: 750;
	}
	button.danger {
		border-color: #e5c8c0;
		background: #fff5f3;
		color: #a74335;
	}
	button.primary.danger {
		border-color: #a84335;
		background: #b94c3d;
		color: #fffaf5;
	}
</style>
