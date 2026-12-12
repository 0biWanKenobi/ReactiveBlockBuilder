<script lang="ts">
	type SearchFieldProps = {
		label: string;
		value: string;
	};

	let { label, value = $bindable() }: SearchFieldProps = $props();
</script>

<label class="rbb-element-search">
	<span class="visually-hidden">{label}</span>
	<svg
		class="rbb-element-search-icon"
		aria-hidden="true"
		width="16"
		height="16"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
	>
		<circle cx="11" cy="11" r="7" />
		<path d="M20 20l-3.5-3.5" />
	</svg>
	<input type="search" placeholder={label} bind:value />
</label>

<style>
	/* Structure only; appearance lives in the theme's Element stylesheet. */
	.rbb-element-search {
		position: relative;
		display: block;
	}
	.rbb-element-search-icon {
		position: absolute;
		left: 11px;
		top: 50%;
		translate: 0 -50%;
		pointer-events: none;
	}
	input {
		width: 100%;
		box-sizing: border-box;
		padding-left: 34px;
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
