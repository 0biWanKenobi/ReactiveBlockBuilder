<script lang="ts">
	import type { Snippet } from 'svelte';

	type ItemMenuProps = {
		/** The item's name, e.g. "Attack": the trigger reads "More actions for Attack". */
		name: string;
		editLabel: string;
		/** Shown above the actions, e.g. the formula the property reads. */
		header?: Snippet;
		onEdit: () => void;
		onRemove: () => void;
		onopen?: () => void;
	};

	let { name, editLabel, header, onEdit, onRemove, onopen }: ItemMenuProps = $props();

	const id = $props.id();
	let trigger = $state<HTMLButtonElement>();
	let menu = $state<HTMLElement>();
	let open = $state(false);
	/** Remove works like DeleteButton: the first click arms it, the second removes. */
	let armed = $state(false);

	function close() {
		menu?.hidePopover();
		trigger?.focus();
	}

	function ontoggle(event: ToggleEvent) {
		open = event.newState === 'open';
		armed = false;
		if (!open) return;
		onopen?.();
		menu?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
	}
</script>

<button
	bind:this={trigger}
	type="button"
	class="more"
	aria-label={`More actions for ${name}`}
	title="More"
	aria-haspopup="menu"
	aria-expanded={open}
	popovertarget={`${id}-menu`}
	style:anchor-name={`--${id}-more`}
>
	<svg inline-src="more" />
</button>
<!-- The dialog closes on Escape too: keep the key here so it only closes this menu. -->
<div
	bind:this={menu}
	id={`${id}-menu`}
	class="item-menu"
	popover="auto"
	role="menu"
	tabindex="-1"
	aria-label={`Actions for ${name}`}
	style:position-anchor={`--${id}-more`}
	{ontoggle}
	onkeydown={(event) => {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		event.stopPropagation();
		close();
	}}
>
	{#if header}
		<div class="header">{@render header()}</div>
	{/if}
	<button
		type="button"
		role="menuitem"
		onclick={() => {
			close();
			onEdit();
		}}
	>
		<svg inline-src="pencil" />
		{editLabel}
	</button>
	<button
		type="button"
		role="menuitem"
		class={{ armed }}
		aria-label={armed ? `Confirm: remove ${name}` : `Remove ${name}`}
		onclick={() => {
			if (!armed) {
				armed = true;
				return;
			}
			close();
			onRemove();
		}}
		onblur={() => (armed = false)}
	>
		<svg inline-src="delete" />
		{armed ? 'Click again to remove' : 'Remove'}
	</button>
</div>

<style>
	.more {
		/* Above the rolled chip's fill strip, an absolutely placed ::before. */
		position: relative;
		flex: none;
		display: grid;
		place-items: center;
		width: 24px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: var(--ui-text-muted);
		cursor: pointer;
	}
	.more:hover,
	.more[aria-expanded='true'] {
		background: var(--ui-bg-hover);
		color: var(--ui-text);
	}
	.more:focus-visible {
		outline: 2px solid var(--ui-focus);
		outline-offset: 2px;
	}

	.item-menu {
		position: fixed;
		position-area: block-end span-inline-end;
		position-try-fallbacks:
			flip-block,
			flip-inline,
			flip-block flip-inline;
		inset: auto;
		margin: 4px;
		width: 230px;
		max-width: calc(100dvw - 16px);
		padding: 6px;
		box-sizing: border-box;
		background: var(--ui-bg-panel);
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		box-shadow: 0 10px 28px color-mix(in srgb, var(--ui-shadow) 18%, transparent);
		color: var(--ui-text);
	}
	.header {
		display: flex;
		margin-bottom: 4px;
		padding: 6px 10px 8px;
		border-bottom: 1px solid var(--ui-border);
	}
	[role='menuitem'] {
		display: flex;
		align-items: center;
		justify-content: flex-start;
		gap: 10px;
		width: 100%;
		padding: 8px 10px;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: var(--ui-text);
		font: inherit;
		font-size: var(--ui-font-size-m);
		text-align: left;
		cursor: pointer;
	}
	[role='menuitem']:hover,
	[role='menuitem']:focus-visible {
		background: var(--ui-bg-hover);
		outline: none;
	}
	/* Red only once armed, as in DeleteButton. */
	.armed,
	.armed:hover,
	.armed:focus-visible {
		background: var(--ui-danger-bg);
		color: var(--ui-danger);
		box-shadow: inset 0 0 0 1px var(--ui-danger-border);
	}
</style>
