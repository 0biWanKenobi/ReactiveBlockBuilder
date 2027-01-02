<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import PopoverMenu from '#lib/components/popover/PopoverMenu.svelte';
	import PopoverMenuItem from '#lib/components/popover/PopoverMenuItem.svelte';
	import Switch from '#lib/components/Switch.svelte';
	import SheetSettingsDialog from '#lib/panels/SheetSettingsDialog.svelte';
	import UnappliedJsonDialog from '#lib/components/UnappliedJsonDialog.svelte';
	import type { Tab } from '#lib/types/shared';
	import { getViewState } from '#lib/viewState.svelte';
	import { getWorkspace } from '#lib/workspace/workspace.svelte';

	export type EditorMode = 'design' | 'play';

	let { mode = $bindable('design') }: { mode: EditorMode } = $props();

	const viewState = getViewState();
	const workspace = getWorkspace();

	let savePrompt = $state<{ labels: string[]; previewChanged: boolean } | null>(null);

	/** Saves the workspace, first asking what to do with any panel's unapplied JSON. */
	function save() {
		const unapplied = workspace.unappliedDrafts();
		if (!unapplied.length) return void workspace.save();
		savePrompt = {
			labels: unapplied.map(({ provider }) => provider.label),
			previewChanged: unapplied.some(({ previewChanged }) => previewChanged)
		};
	}

	async function open(picker: HTMLInputElement) {
		const file = picker.files?.[0];
		if (!file) return;
		await workspace.load(file);
		// Let the same archive be picked again.
		picker.value = '';
	}

	let settingsOpen = $state(false);

	let definitionMenu: HTMLDivElement;
</script>

<header class="topbar" class:playing={mode == 'play'}>
	<div class="center-header-actions">
		<Switch
			values={['sheet', 'JSON', 'CSS'] satisfies Tab[]}
			labels={['📝 Editor', '{ } Definition', '🖌️ Style']}
			bind:active={
				() => viewState.tab,
				(v) => {
					viewState.tab = v;
					if (v != 'JSON') {
						return;
					}
					definitionMenu.showPopover();
				}
			}
			aria-label="Tabs"
		/>
		<div class="sheet-actions">
			<Button title="Save" onclick={save}>💾</Button>
			<Button title="Export" onclick={() => workspace.exportArchive()}>📤</Button>
			<input
				id="file-picker"
				type="file"
				accept=".zip"
				onchange={(e) => open(e.currentTarget)}
				hidden
			/>
			<Button title="Open" elemType="label" id="file-open-btn" for="file-picker">📂</Button>
			<Button
				title="Sheet settings"
				aria-label="Sheet settings"
				onclick={() => (settingsOpen = true)}
			>
				⚙️
			</Button>
		</div>

		<PopoverMenu
			ariaLabel="View Definition Menu"
			positionAnchor="--definition-kind-menu"
			style="top: calc(anchor(bottom) + 12px);"
			bind:to={definitionMenu}
		>
			<PopoverMenuItem
				label="Sheet"
				selected={viewState.json == 'Document'}
				onclick={() => {
					viewState.json = 'Document';
					definitionMenu.hidePopover();
				}}
			/>
			<hr />
			<PopoverMenuItem
				label="Formulas"
				selected={viewState.json == 'Formulas'}
				onclick={() => {
					viewState.json = 'Formulas';
					definitionMenu.hidePopover();
				}}
			/>
		</PopoverMenu>
	</div>
	<Switch
		values={['design', 'play']}
		labels={['✎ Design', '▶ Play']}
		bind:active={mode}
		aria-label="Editor mode"
	/>
</header>

{#if settingsOpen}
	<SheetSettingsDialog onclose={() => (settingsOpen = false)} />
{/if}

{#if savePrompt}
	<UnappliedJsonDialog
		labels={savePrompt.labels}
		previewChanged={savePrompt.previewChanged}
		onSavePreview={() => void workspace.save()}
		onApplyAndSave={() => void workspace.save({ applyDrafts: true })}
		onClose={() => (savePrompt = null)}
	/>
{/if}

<style>
	.center-header-actions {
		transition:
			transform,
			height var(--ui-animation);
		transform: translateX(0);

		:global(.switch button:nth-child(2)) {
			/** open the sheet JSON or the formulas one*/
			anchor-name: --definition-kind-menu;
		}
	}

	.topbar {
		--ui-animation: 460ms cubic-bezier(0.2, 0.7, 0.2, 1);
		transition:
			padding,
			gap var(--ui-animation);
		interpolate-size: allow-keywords;
		:global(.switch:nth-child(2)) {
			transition: all var(--ui-animation);
			transition-property: gap, padding;

			:global(button) {
				white-space: nowrap;
			}

			:global(button:nth-child(2)) {
				transition: all var(--ui-animation);
				transition-property: width, padding, border-width, opacity;
			}
		}
	}

	.topbar.playing {
		padding: 5px 30px;
		gap: 0;
		.center-header-actions {
			transform: translateY(-90px);
			height: 0;
			gap: 0;
		}

		:global(.switch:nth-child(2)) {
			padding: 0;
			gap: 0px;
		}

		:global(.switch:nth-child(2) button:nth-child(2)) {
			width: 0;
			padding: 0;
			border-width: 0;
			opacity: 0;
			overflow: hidden;
		}
	}

	.topbar {
		display: flex;
		flex-shrink: 0;
		justify-content: space-between;
		gap: 20px;
		align-items: center;
		padding: 24px 30px;
		background: var(--ui-header-bg);
		color: var(--ui-header-text);

		.sheet-actions {
			:global(label),
			:global(button) {
				border: 1px solid var(--ui-border-control);
				border-radius: var(--ui-radius-m);
				background: var(--ui-bg-sunken);
				color: var(--ui-text-muted);
				padding: 8px 11px;
				font: inherit;
				font-size: var(--ui-font-size-s);
				cursor: pointer;
			}
		}
	}

	.center-header-actions {
		display: flex;
		flex-direction: row;
		align-items: center;
		flex-wrap: wrap;
		column-gap: 10px;
	}

	@media (prefers-reduced-motion: reduce) {
		.topbar {
			--ui-animation: 0ms;
		}
	}

	@media (max-width: 620px) {
		.topbar {
			flex-direction: column;
			align-items: flex-start;
		}
	}
</style>
