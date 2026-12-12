<script lang="ts">
	import type { Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import PropertiesEditor from './propertiesEditor.svelte';

	type ElementProps = {
		properties: Property[];
		onPropertyAdded: (property: Property) => void;
		onPropertyRemoved: (label: string) => void;
	};

	let { properties, onPropertyAdded, onPropertyRemoved }: ElementProps = $props();

	let propertiesOpen = $state(false);
</script>

<p class="muted">Shown in a popup when someone selects this block in Play mode.</p>
<div class="panel-heading">Play mode content</div>

<div class="open-buttons">
	<button type="button" class="open" onclick={() => (propertiesOpen = true)}>
		<svg
			aria-hidden="true"
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
		>
			<path d="M4 6h16M4 12h16M4 18h10" />
		</svg>
		<span class="name">Properties</span>
		<span class="count" aria-label={`${properties.length} properties`}>{properties.length}</span>
		<svg
			aria-hidden="true"
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M9 6l6 6-6 6" />
		</svg>
	</button>
</div>

<PropertiesEditor
	bind:open={propertiesOpen}
	{properties}
	onadd={onPropertyAdded}
	onremove={onPropertyRemoved}
/>

<style>
	.panel-heading {
		margin-bottom: 12px;
	}
	.open-buttons {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.open {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		min-height: 44px;
		font-weight: 700;
		text-align: left;
	}
	.name {
		flex: 1;
	}
	.count {
		display: inline-grid;
		place-items: center;
		min-width: 24px;
		height: 22px;
		padding: 0 7px;
		box-sizing: border-box;
		border-radius: 999px;
		background: var(--ui-accent);
		color: var(--ui-text);
		font-size: 0.75rem;
		font-weight: 800;
	}
</style>
