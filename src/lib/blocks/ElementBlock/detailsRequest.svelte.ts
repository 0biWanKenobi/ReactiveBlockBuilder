export type DetailsTab = 'properties' | 'notes';

/**
 * Asks the element at `pos` to open its details: callers outside the block (the context
 * menu) post here, and the matching block consumes the request and owns the dialog.
 */
export const detailsRequest = $state<{ current?: { pos: number; tab: DetailsTab } }>({});
