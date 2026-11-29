import type { CustomBlockDefinition, BlockLibrary } from './types';

export class CustomBlockLibrary implements BlockLibrary {
	definitions = $state<CustomBlockDefinition[]>([]);
	/** Block stylesheets by typeId, kept in the same cascade order as `definitions`. */
	css = $state<Record<string, string>>({});

	list() {
		return this.definitions;
	}
	get(typeId: string) {
		return this.definitions.find((item) => item.typeId === typeId);
	}
	clone(typeId: string): CustomBlockDefinition | undefined {
		return $state.snapshot(this.get(typeId));
	}
	replace(definitions: CustomBlockDefinition[]) {
		this.definitions = definitions;
	}
	upsert(definition: CustomBlockDefinition) {
		this.definitions = [
			...this.definitions.filter((item) => item.typeId !== definition.typeId),
			definition
		];
	}
	remove(typeId: string) {
		this.definitions = this.definitions.filter((item) => item.typeId !== typeId);
	}
}
