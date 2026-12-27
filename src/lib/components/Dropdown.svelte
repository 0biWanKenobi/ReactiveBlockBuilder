<script lang="ts" generics="T extends string">
	import type { Snippet } from 'svelte';

	interface OptionHelpers {
		/** For the element with role="option": the combobox points at it. */
		id: string;
		select: (value: T) => void;
		active: boolean;
		index: number;
		selected: boolean;
		className: string;
	}

	type Option = { value: T; label: string };

	type DropdownProps = {
		value: T;
		options: readonly Option[];
		label: string;
		disabled?: boolean;
		fullWidth?: boolean;
		hint?: string;
		option?: Snippet<[item: Option, helpers: OptionHelpers]>;
		selected?: Snippet<[item: Option, className: string]>;
	};

	let {
		value = $bindable(),
		options,
		label,
		disabled = false,
		fullWidth = false,
		hint,
		option,
		selected
	}: DropdownProps = $props();

	const id = $props.id();
	let trigger: HTMLButtonElement;
	let menu: HTMLDivElement;
	let open = $state(false);
	let activeIndex = $state(0);
	let search = '';
	let lastInput = 0;
	let selectedLabel = $derived(options.find((option) => option.value === value)?.label ?? '');

	function close() {
		menu?.hidePopover();
		open = false;
	}

	function show() {
		if (disabled || !options.length) return;
		menu.showPopover({ source: trigger });
	}

	function beforetoggle(event: ToggleEvent) {
		open = event.newState === 'open';
		if (open) {
			activeIndex = Math.max(
				0,
				options.findIndex((option) => option.value === value)
			);
			search = '';
		}
	}

	function choose(index: number) {
		value = options[index].value;
		close();
		trigger.focus({ preventScroll: true });
	}

	function keydown(event: KeyboardEvent) {
		if (event.key === 'Tab') {
			close();
			return;
		}
		if (event.key === 'Escape') {
			if (open) {
				// Escape closes only the menu, not a dialog the dropdown sits in.
				event.preventDefault();
				event.stopPropagation();
				close();
			}
			return;
		}
		if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
			event.preventDefault();
			if (!open) show();
			else if (event.key === 'ArrowDown') activeIndex = (activeIndex + 1) % options.length;
			else if (event.key === 'ArrowUp')
				activeIndex = (activeIndex + options.length - 1) % options.length;
			if (event.key === 'Home') activeIndex = 0;
			if (event.key === 'End') activeIndex = options.length - 1;
		} else if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			if (open) choose(activeIndex);
			else show();
		} else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
			event.preventDefault();
			if (!open) show();
			const now = Date.now();
			search = (now - lastInput < 700 ? search : '') + event.key.toLowerCase();
			lastInput = now;
			const found = options.findIndex((option) => option.label.toLowerCase().startsWith(search));
			if (found >= 0) activeIndex = found;
		}
	}

	$effect(() => {
		if (disabled) close();
	});
	$effect(() => {
		if (open)
			menu.querySelectorAll('[role="option"]')[activeIndex]?.scrollIntoView({ block: 'nearest' });
	});
</script>

<div class="dropdown-menu" class:full-width={fullWidth}>
	<button
		bind:this={trigger}
		class="trigger"
		type="button"
		role="combobox"
		aria-label={label}
		aria-haspopup="listbox"
		aria-expanded={open}
		aria-controls={`${id}-options`}
		aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
		popovertarget={`${id}-options`}
		disabled={disabled || !options.length}
		onkeydown={keydown}
	>
		{#if selected}
			{@render selected(
				{
					label: selectedLabel,
					value
				},
				'value'
			)}
		{:else}
			<span class={['value', { hint: !selectedLabel }]}>{selectedLabel || hint}</span>
		{/if}
		<svg inline-src="chevron-down" class="arrow" />
	</button>
	<div
		bind:this={menu}
		id={`${id}-options`}
		class="options"
		popover="auto"
		role="listbox"
		tabindex="-1"
		aria-label={label}
		onbeforetoggle={beforetoggle}
		onpointerdown={(event) => event.preventDefault()}
		onkeydown={keydown}
	>
		{#if option}
			{#each options as item, index (item.value)}
				{@render option(item, {
					id: `${id}-option-${index}`,
					select: () => choose(index),
					index,
					active: activeIndex === index,
					selected: value === item.value,
					className: 'dropdown-option'
				})}
			{/each}
		{:else}
			{#each options as option, index (option.value)}
				<button
					type="button"
					role="option"
					id={`${id}-option-${index}`}
					aria-selected={value === option.value}
					class={[{ highlighted: activeIndex === index }, 'dropdown-option']}
					tabindex="-1"
					onpointermove={() => (activeIndex = index)}
					onclick={() => choose(index)}
				>
					<span>{option.label}</span>
					<span class="check" aria-hidden="true">{value === option.value ? '✓' : ''}</span>
				</button>
			{/each}
		{/if}
	</div>
</div>

<style>
	.dropdown-menu {
		display: inline-flex;
		min-width: 0;
		anchor-scope: --dropdown-trigger;
	}
	.full-width,
	.full-width .trigger {
		width: 100%;
	}
	.trigger {
		anchor-name: --dropdown-trigger;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
		min-width: 0;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
		padding: 8px 12px;
		color: var(--ui-text);
		font: inherit;
		text-align: left;

		:global {
			.value {
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;

				&.hint {
					color: var(--ui-text-muted);
					font-size: 0.8rem;
				}
			}
		}
	}

	.arrow {
		width: 14px;
		height: 14px;
		flex-shrink: 0;
		stroke-width: 2.25; /* 1.5px at 16px, in the icon's 24-unit viewBox */
	}
	.trigger:focus-visible,
	.trigger[aria-expanded='true'] {
		outline: 2px solid var(--ui-focus);
		outline-offset: 2px;
	}
	.trigger:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.options {
		position: fixed;
		position-anchor: --dropdown-trigger;
		position-area: block-end span-inline-end;
		position-try-fallbacks:
			flip-block,
			flip-inline,
			flip-block flip-inline;
		position-try-order: most-block-size;
		position-visibility: anchors-visible;
		inset: auto;
		margin-block: 4px;
		margin-inline: 0;
		inline-size: max-content;
		min-inline-size: anchor-size(inline);
		max-inline-size: calc(100dvi - 16px);
		max-block-size: min(280px, calc(100% - 8px));
		box-sizing: border-box;
		overflow: auto;
		padding: 4px;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
		color: var(--ui-text-muted);
		box-shadow: 0 8px 24px color-mix(in srgb, var(--ui-shadow) 15%, transparent);
		font: inherit;
		font-size: var(--ui-font-size-s);

		:global {
			.dropdown-option {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 16px;
				width: 100%;
				padding: 8px 10px;
				border: none;
				border-radius: var(--ui-radius-s);
				background: transparent;
				color: inherit;
				font: inherit;
				text-align: left;
				cursor: pointer;

				&[aria-selected='true'] {
					font-weight: 700;
				}

				&.highlighted {
					background: var(--ui-bg-hover);
				}
			}
		}
	}
	.check {
		width: 1em;
		flex-shrink: 0;
		color: var(--ui-text-accent);
	}
</style>
