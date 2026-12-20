<script lang="ts">
	import Button from '#lib/components/Button.svelte';

	export type NavTab = {
		title: string;
		pos: number;
	};

	type NavTabsProps = {
		items: NavTab[];
		activeTab: number;
	};

	let { items, activeTab = $bindable() }: NavTabsProps = $props();

	let sortedTabs = $derived(items.sort((a, b) => a.pos - b.pos));
</script>

<div class="sheet-tabs">
	<div>
		{#each sortedTabs as tab (tab.pos)}
			<Button
				onclick={() => (activeTab = tab.pos)}
				elemType="div"
				class={['tab', activeTab == tab.pos ? 'active' : '']}
			>
				{tab.title}
			</Button>
		{/each}
	</div>
</div>

<style>
	.sheet-tabs {
		position: fixed;
		bottom: 20px;
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: center;

		> div {
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 10px;
			padding: 10px 20px;
			background: var(--ui-bg-sunken);
			border: 1px solid var(--ui-border);
			border-radius: var(--ui-radius-m);
		}

		:global(.tab) {
			border: 1px solid var(--ui-border);
			border-radius: var(--ui-radius-m);
			background-color: var(--ui-accent);
			color: var(--ui-text-muted);
			padding: 10px;
			cursor: pointer;
			user-select: none;
			&.active {
				font-weight: bold;
				cursor: default;
			}
		}
	}
</style>
