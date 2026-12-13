import { resolve, type Sheet } from '#lib/formula/engine.ts';

type Params = {
	sheet: Sheet;
	field: string;
};

export function resolveFormula(params: Params) {
	try {
		return { value: resolve(params.sheet, params.field), error: '' };
	} catch (error) {
		return { value: null, error: error instanceof Error ? error.message : String(error) };
	}
}
