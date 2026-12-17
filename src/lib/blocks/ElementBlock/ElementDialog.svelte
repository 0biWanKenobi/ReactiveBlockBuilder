<script lang="ts">
	import { untrack } from 'svelte';
	import Pill from '#lib/components/Pill.svelte';
	import type { Sheet } from '#lib/formula/engine.ts';
	import type { Note, Property } from './ElementBlock.svelte';
	import ElementNote from './ElementNote.svelte';
	import ElementProperty from './ElementProperty.svelte';
	import SearchField from './SearchField.svelte';

	type ElementDialogProps = {
		properties: Property[];
		notes: Note[];
		sheet: Sheet;
		/** The tab shown first; the block's click action picks it. */
		tab?: 'properties' | 'notes';
	};

	let { properties, notes, sheet, tab = 'properties' }: ElementDialogProps = $props();

	let selectedTab = $state<'properties' | 'notes'>(untrack(() => tab));
	let propertyQuery = $state('');
	let noteQuery = $state('');
	/** Shared <details name>: the browser keeps at most one note open. */
	const noteGroup = $props.id();

	/** Prefix match keeps lists predictable while typing a name. */
	const startsWith = (text: string, query: string) =>
		text.toLowerCase().startsWith(query.trim().toLowerCase());
	const visibleProperties = $derived(properties.filter((p) => startsWith(p.label, propertyQuery)));
	const visibleNotes = $derived(notes.filter((n) => startsWith(n.title, noteQuery)));
</script>

<div class="rbb-element-details">
	<div class="tabs">
		<Pill
			label="Properties"
			selected={selectedTab == 'properties'}
			onchange={() => (selectedTab = 'properties')}
		/>
		<Pill
			label="Notes"
			selected={selectedTab == 'notes'}
			onchange={() => (selectedTab = 'notes')}
		/>
	</div>

	<div class="panels">
		<div
			class={['panel', 'properties', { active: selectedTab === 'properties' }]}
			inert={selectedTab !== 'properties'}
		>
			<SearchField label="Search property" bind:value={propertyQuery} />
			<div class="scroll">
				<ul class="list">
					{#each visibleProperties as property (property.label)}
						<li><ElementProperty {property} {sheet} /></li>
					{:else}
						<li class="rbb-element-empty">
							{properties.length === 0
								? 'No properties yet.'
								: `No property starts with “${propertyQuery.trim()}”.`}
						</li>
					{/each}
				</ul>
			</div>
		</div>
		<div
			class={['panel', 'notes', { active: selectedTab === 'notes' }]}
			inert={selectedTab !== 'notes'}
		>
			<SearchField label="Search note" bind:value={noteQuery} />
			<div class="scroll">
				<ul class="list notes-list">
					{#each visibleNotes as note (note.title)}
						<li><ElementNote {note} group={noteGroup} /></li>
					{:else}
						<li class="rbb-element-empty">
							{notes.length === 0 ? 'No notes yet.' : `No note starts with “${noteQuery.trim()}”.`}
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</div>
</div>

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
	.tabs {
		display: flex;
		gap: 8px;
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
	}
	.panel.properties {
		transform: translateX(-16px);
	}
	.panel.notes {
		transform: translateX(16px);
	}
	.panel.active {
		opacity: 1;
		visibility: visible;
		transform: none;
	}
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
	}
	.list > li {
		max-width: 100%;
	}
	.notes-list {
		align-items: stretch;
		gap: 6px;
	}
	/* While one note is open, the others shrink to their title and one line. */
	.notes-list:has(:global(details[open])) :global(details:not([open]) .rbb-element-note-preview) {
		line-clamp: 1;
		-webkit-line-clamp: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.panel {
			transition: none;
		}
	}
</style>
