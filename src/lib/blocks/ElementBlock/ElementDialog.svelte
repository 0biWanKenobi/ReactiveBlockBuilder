<script lang="ts">
	import { fly } from 'svelte/transition';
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
			onchange={(active) => {
				if (active) selectedTab = 'properties';
			}}
		/>
		<Pill
			label="Notes"
			selected={selectedTab == 'notes'}
			onchange={(active) => {
				if (active) selectedTab = 'notes';
			}}
		/>
	</div>

	<div class="panels">
		{#if selectedTab === 'properties'}
			<div class="panel" transition:fly={{ x: -50, duration: 160 }}>
				<ul>
					{#each properties as property, id (id)}
						<li>{property.label}</li>
					{/each}
				</ul>
			</div>
		{:else}
			<div class="panel" transition:fly={{ x: 50, duration: 160 }}>
				<span>Notes</span>
			</div>
		{/if}
	</div>
</div>

<style>
	.panels {
		display: grid;
		overflow: hidden; /* clip the slide */
	}
	.panel {
		grid-area: 1 / 1;
	}
</style>
