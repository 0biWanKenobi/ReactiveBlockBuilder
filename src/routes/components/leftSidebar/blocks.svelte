<script lang="ts">
	import { popoverTrigger } from '#lib/attachments/popoverTrigger.ts';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import PopoverMenu from '#lib/components/popover/PopoverMenu.svelte';
	import type { SaveBehavior } from './leftSidebar.svelte';
	import type { Snippet } from 'svelte';

	type BlocksProps = {
		stockOpen: boolean;
		customOpen: boolean;
		customBlockNr: number;
		saveBehavior: SaveBehavior;
		stockBlockPalette: Snippet;
		customBlockPalette: Snippet;
	};

	let {
		stockOpen = $bindable(),
		customOpen = $bindable(),
		customBlockNr,
		saveBehavior = $bindable(),
		stockBlockPalette,
		customBlockPalette
	}: BlocksProps = $props();

	// svelte-ignore non_reactive_update
	let headerBlocksTitle: HTMLElement;
	// svelte-ignore non_reactive_update
	let customBlocksTitle: HTMLElement;
</script>

<div class="blocks-section">
	{@render HelpIcon('stock-help', 'Stock Blocks: help', headerBlocksTitle)}
	<details bind:open={stockOpen}>
		<summary class="panel-heading">Stock </summary>
		<div class="section-body">
			{@render stockBlockPalette()}
		</div>
	</details>
</div>
<div class="blocks-section">
	{@render HelpIcon('custom-help', 'Custom Blocks: help', customBlocksTitle)}
	<details bind:open={customOpen}>
		<summary class="panel-heading">
			Custom <span class="count">{customBlockNr}</span>
		</summary>
		<div class="section-body">
			<div class="property">
				<span>After saving a custom block</span>
				<Dropdown
					label="After saving a custom block"
					bind:value={saveBehavior}
					options={[
						{ value: 'ask', label: 'Ask every time' },
						{ value: 'replace', label: 'Replace original with custom block' },
						{ value: 'keep', label: 'Keep original unchanged' }
					]}
					fullWidth
				/>
			</div>
			{#if customBlockNr}
				{@render customBlockPalette()}
			{:else}
				<p class="muted">Custom blocks you save will appear here.</p>
			{/if}
		</div>
	</details>
</div>

<PopoverMenu bind:to={headerBlocksTitle} ariaLabel="Help" positionAnchor="--block-palette-help">
	<p class="muted">
		Drag blocks onto the sheet, inside containers or between blocks.<br />Use the canvas gutters for
		top-level placement.
	</p>
</PopoverMenu>
<PopoverMenu
	bind:to={customBlocksTitle}
	ariaLabel="Help"
	positionAnchor="--customblock-palette-help"
>
	<p class="muted">
		Right-click a container on the sheet and save it as a custom block to reuse it here.
	</p>
</PopoverMenu>

{#snippet HelpIcon(className: string, label: string, trigger: HTMLElement)}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<span
		class={['help', className]}
		tabindex="0"
		role="tooltip"
		aria-label={label}
		onclick={(event) => event.preventDefault()}
		onkeydown={(event) => event.key === 'Enter' && event.preventDefault()}
		{@attach popoverTrigger(() => trigger)}
	>
		<svg inline-src="help" />
	</span>
{/snippet}

<style>
	.blocks-section {
		position: relative;
		.panel-heading {
			margin-left: 20px;
		}
		.help {
			position: absolute;
			top: 12px;
		}
	}

	details {
		border-bottom: 1px solid var(--ui-border);
		interpolate-size: allow-keywords;
	}

	summary {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 12px 0;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary::after {
		content: '';
		width: 6px;
		height: 6px;
		margin-left: auto;
		border-right: 1.5px solid var(--ui-text-faint);
		border-bottom: 1.5px solid var(--ui-text-faint);
		transform: rotate(-45deg);
		transition: transform 220ms ease;
	}

	details[open] > summary::after {
		transform: rotate(45deg);
	}

	/* Animates to and from `auto` height; browsers without support snap open. */
	details::details-content {
		block-size: 0;
		overflow-y: clip;
		transition:
			block-size 220ms ease,
			content-visibility 220ms allow-discrete;
	}

	details[open]::details-content {
		block-size: auto;
	}

	.section-body {
		padding-bottom: 16px;

		:global(.palette) {
			margin-top: 0;
		}
	}

	.count {
		padding: 1px 6px;
		border-radius: 999px;
		background: var(--ui-bg-sunken);
		color: var(--ui-text-muted);
		font-size: 0.62rem;
		letter-spacing: 0;
		font-variant-numeric: tabular-nums;
	}

	.help {
		display: inline-flex;
		cursor: pointer;
		&.stock-help {
			anchor-name: --block-palette-help;
		}
		&.custom-help {
			anchor-name: --customblock-palette-help;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		details::details-content,
		summary::after {
			transition: none;
		}
	}
</style>
