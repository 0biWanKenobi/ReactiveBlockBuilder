<svg inline-src="spinner" class="spinner" />

<style>
	.spinner {
		width: 24px;
		height: 24px;
		flex-shrink: 0;
		animation: spin 800ms linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.spinner {
			animation: none;
		}
	}
</style>
