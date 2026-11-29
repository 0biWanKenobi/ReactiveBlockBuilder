/** Field ids are used inside formulas as {ID}, so they must be plain identifiers. */
export function validateId(id: string): string | null {
	return /^[A-Za-z_][A-Za-z0-9_]*$/.test(id)
		? null
		: 'Use letters, digits, and underscores; start with a letter or underscore';
}
