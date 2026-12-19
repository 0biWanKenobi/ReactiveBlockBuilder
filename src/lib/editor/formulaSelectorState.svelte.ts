/** What to do once the user picks a formula for a newly dropped formula block, or gives up. */
export type FormulaSelectorRequest = {
	onconfirm: (formulaId: string) => void;
	oncancel: () => void;
};

/** The open request, or null while no formula selector is shown. */
export const formulaSelector = $state<{ current: FormulaSelectorRequest | null }>({
	current: null
});
