import type { Attachment } from 'svelte/attachments';

export function popoverTrigger(getTarget: () => HTMLElement | undefined): Attachment {
    return (node) => {
        const show = () => getTarget()?.showPopover();
        const hide = () => getTarget()?.hidePopover();
        const events = { mouseenter: show, focusin: show, mouseleave: hide, focusout: hide };
        for (const [e, fn] of Object.entries(events)) node.addEventListener(e, fn);
        return () => {
            for (const [e, fn] of Object.entries(events)) node.removeEventListener(e, fn);
        };
    };
}