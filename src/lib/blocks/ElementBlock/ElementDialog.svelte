<script lang="ts">
	import Pill from '#lib/components/Pill.svelte';
	import type { Property } from './ElementBlock.svelte';

	type ElementDialogProps = {
		properties: Property[];
	};

	let { properties }: ElementDialogProps = $props();

	let selectedTab = $state<'properties' | 'notes'>('properties');
</script>

<div>
	<div class="header">
		<Pill
			label="Properties"
			selected={selectedTab == 'properties'}
			onchange={(_) => {
				selectedTab = 'properties';
			}}
		/>
		<Pill
			label="Notes"
			selected={selectedTab == 'notes'}
			onchange={(_) => {
				selectedTab = 'notes';
			}}
		/>
	</div>

	<div class="panels">
		<div
			class="panel properties"
			class:active={selectedTab === 'properties'}
			inert={selectedTab !== 'properties'}
		>
			<ul>
				{#each properties as property, id (id)}
					<li>{property.label}</li>
				{/each}
			</ul>
		</div>
		<div class="panel notes" class:active={selectedTab === 'notes'} inert={selectedTab !== 'notes'}>
			<span>Notes</span>
		</div>
	</div>
</div>

<style>
	.panels {
		display: grid;
		overflow: hidden; /* clip the slide */
		max-height: 50dvh;
	}
	/* Both panels share one grid cell, so the container is always as tall
	   as the taller one. Inactive panels are hidden, not removed. */
	.panel {
		grid-area: 1 / 1;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 160ms,
			transform 160ms,
			visibility 160ms;
	}
	.panel.properties {
		transform: translateX(-50px);
	}
	.panel.notes {
		transform: translateX(50px);
	}
	.panel.active {
		opacity: 1;
		visibility: visible;
		transform: none;
	}
</style>
