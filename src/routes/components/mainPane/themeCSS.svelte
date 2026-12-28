<script lang="ts">
	import CodeEditor from '#lib/editor/CodeEditor.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import type { ThemeStyleStore } from '#lib/themes/store';
	import { themeStylesheetIds, themeSections, type ThemeStylesheet } from '#lib/themes/styles';

	let {
		themeStyles: theme,
		activeStylesheet = $bindable('base')
	}: {
		themeStyles: ThemeStyleStore;
		activeStylesheet: ThemeStylesheet;
	} = $props();

	let label = $derived(themeSections[activeStylesheet].label);
	let dirty = $derived($theme.drafts[activeStylesheet] !== $theme.saved[activeStylesheet]);
	let stylesheetOptions = $derived(
		themeStylesheetIds.map((section) => ({
			value: section,
			label:
				themeSections[section].label +
				($theme.drafts[section] !== $theme.saved[section] ? ' *' : '')
		}))
	);
	const btnDisabled = $derived($theme.loading || $theme.saving);
</script>

<div class="theme-heading">
	<div class="theme-title">
		<strong>Theme</strong>
		<Dropdown
			label="Theme stylesheet"
			bind:value={activeStylesheet}
			options={stylesheetOptions}
			disabled={$theme.loading}
		/>
	</div>
	<div class="theme-actions">
		<span>
			{$theme.loading ? 'Loading…' : dirty ? 'Live preview · unsaved' : 'Live preview · saved'}
		</span>
		<button
			class="primary"
			disabled={btnDisabled}
			onclick={() => theme.save(activeStylesheet)}
			title="Save"
		>
			💾
		</button>
		<button
			disabled={btnDisabled}
			onclick={() => theme.discard(activeStylesheet)}
			title="Discard Changes"
		>
			↩️
		</button>
		<button
			disabled={btnDisabled}
			onclick={() => theme.reset(activeStylesheet)}
			title="Reset to Default"
		>
			🔄
		</button>
		<button
			title="Format CSS"
			aria-label="Format CSS"
			disabled={btnDisabled}
			onclick={() => theme.format(activeStylesheet)}
		>
			🪄
		</button>
	</div>
</div>
<div class="theme-target">
	<p>
		{activeStylesheet === 'base'
			? 'Shared sheet appearance and theme-wide overrides.'
			: activeStylesheet === 'dialog'
				? 'Applies to dialogs opened from sheet blocks. Shared CSS can override these styles.'
				: `Applies to all ${label.toLowerCase()} blocks in this theme. Shared CSS can override these styles.`}
	</p>
</div>
{#key activeStylesheet}
	<div class="theme-source" aria-busy={$theme.loading}>
		<div class="theme-editor" inert={$theme.loading}>
			<CodeEditor
				language="css"
				label="Theme"
				value={$theme.drafts[activeStylesheet]}
				onChange={(next) => theme.edit(activeStylesheet, next)}
			/>
		</div>
		{#if $theme.loading}
			<div class="loading-overlay" role="status">
				{#await import('#lib/components/Spinner.svelte') then { default: Spinner }}
					<Spinner />
				{/await}
				<span>Loading styles…</span>
			</div>
		{/if}
	</div>
{/key}

<style>
	.theme-heading {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 11px 13px;
		border-bottom: 1px solid var(--ui-border);
		font-size: var(--ui-font-size-s);
	}
	.theme-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;

		button {
			font-size: var(--ui-font-size-m);
		}
	}
	.theme-title {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.theme-actions span,
	.theme-target p {
		color: var(--ui-text-faint);
	}
	.theme-target {
		padding: 8px 13px;
		border-bottom: 1px solid var(--ui-border);
		font-size: var(--ui-font-size-s);
	}
	.theme-target p {
		margin: 0;
	}
	.theme-source {
		position: relative;
	}
	.theme-source,
	.theme-editor {
		display: flex;
		flex: 1;
		min-height: 0;
		min-width: 0;
	}
	.loading-overlay {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		background: color-mix(in srgb, var(--ui-bg-panel) 85%, transparent);
		font-size: var(--ui-font-size-m);
	}
</style>
