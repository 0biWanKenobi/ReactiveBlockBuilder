<script lang="ts">
	import type { DetailsTab } from './detailsRequest.svelte.ts';
	import type { Note, Property } from './ElementBlock.svelte';
	import PropertiesPanel from './Properties/Panel.svelte';
	import NotesPanel from './Notes/Panel.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import ElementTabs from './ElementTabs.svelte';
	import type { Sheet } from '#lib/formula/engine.ts';
	import type { ViewMode } from '#lib/types/shared.ts';
	import { setState } from './state.svelte.ts';

	/** The one details dialog: Play opens it from the element, Design from the sidebar. */
	type ElementDialogProps = {
		sheet: Sheet;
		/** Design shows edit and remove on every row; Play rolls and keeps them in a menu. */
		mode: ViewMode;
		properties: Property[];
		notes: Note[];
		/** The panel shown; the tabs in the dialog header switch it. */
		tab: DetailsTab;
		onpropertieschange: (properties: Property[]) => void;
		onnoteschange: (notes: Note[]) => void;
		onclose: () => void;
	};

	let {
		sheet,
		mode,
		properties,
		notes,
		tab = $bindable(),
		onpropertieschange,
		onnoteschange,
		onclose
	}: ElementDialogProps = $props();

	const id = $props.id();

	setState({
		get sheet() {
			return sheet;
		},
		get mode() {
			return mode;
		}
	});
</script>

<Dialog variant="sheet" bind:open={() => true, (open) => !open && onclose()}>
	{#snippet header()}
		<h2>Details</h2>
		<ElementTabs bind:tab />
	{/snippet}
	<div class="rbb-element-details">
		<div class="panels">
			<div
				class={['panel', 'properties', { active: tab === 'properties' }]}
				inert={tab !== 'properties'}
			>
				<PropertiesPanel id={`${id}-properties`} {properties} onchange={onpropertieschange} />
			</div>
			<div class={['panel', 'notes', { active: tab === 'notes' }]} inert={tab !== 'notes'}>
				<NotesPanel id={`${id}-notes`} {notes} onchange={onnoteschange} />
			</div>
		</div>
	</div>
	{#snippet actions()}
		<button type="button" class="rbb-dialog-button" onclick={onclose}>Close</button>
	{/snippet}
</Dialog>

<style>
	/* A fixed height in dvh: lists scroll inside instead of stretching the dialog,
	   and switching tabs or filtering never resizes it. */
	.rbb-element-details {
		display: flex;
		flex-direction: column;
		gap: 14px;
		height: min(
			32rem,
			60dvh,
			calc(100dvh - 210px)
		); /* never more than the header and actions leave */
	}
	.panels {
		flex: 1;
		min-height: 0;
		display: grid;
		/* minmax(0, …): long chips must not widen the column past the dialog */
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		overflow: clip; /* clip the slide; unlike hidden, focus can never scroll it */
	}
	/* Both panels share one grid cell. Inactive panels are hidden, not removed,
	   so each keeps its search text and scroll position. */
	.panel {
		grid-area: 1 / 1;
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-height: 0;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 200ms ease-out,
			transform 200ms ease-out,
			visibility 200ms;

		&.properties {
			transform: translateX(-16px);
		}

		&.notes {
			transform: translateX(16px);
		}

		&.active {
			opacity: 1;
			visibility: visible;
			transform: none;
		}

		:global {
			.scroll {
				flex: 1;
				min-height: 0;
				overflow: hidden auto;
				/* room for hover shadows and focus rings; no negative margins, because the
			   clipping panels would cut the scrollbar off */
				padding: 4px 4px 16px;
			}

			.list {
				display: flex;
				flex-direction: column;
				align-items: flex-start;
				gap: 10px;
				margin: 0;
				padding: 0;
				list-style: none;
				> li {
					max-width: 100%;
				}

				/* Note rows span the panel and sit flush, as in the design-mode notes editor. */
				&.notes-list {
					align-items: stretch;
					gap: 0;
				}
			}
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.panel {
			transition: none;
		}
	}
</style>
