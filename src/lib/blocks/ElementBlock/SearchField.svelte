<script lang="ts">
	type SearchFieldProps = {
		label: string;
		value: string;
	};

	let { label, value = $bindable() }: SearchFieldProps = $props();
</script>

<label class="rbb-element-search">
	<span class="visually-hidden">{label}</span>
	<svg inline-src="search" class="rbb-element-search-icon" />
	<input name={label} type="search" placeholder={label} bind:value />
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
		height: 40px; /* same as the AddToggle beside it */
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
