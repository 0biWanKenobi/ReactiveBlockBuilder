import type { SheetNodeType } from "#lib";

export type SelectedBlock = {
    type: SheetNodeType;
    pos: number;
    attrs: Record<string, unknown>;
    customParent?: number;
};