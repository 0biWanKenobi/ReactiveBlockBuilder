import type { Snippet } from "svelte"

export type DialogState = {
    open: boolean,
    title?: string,
    body?: Snippet
}

export const dialogState = $state<DialogState>({
    open: false
})