import { useEffect, useRef, useState, type RefObject } from 'react';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Entry {
  box: HTMLElement;
  isolate: boolean;
}

// Open dialogs, the newest last. Only the newest one handles Escape and Tab.
const stack: Entry[] = [];

/** The visible, focusable elements inside `root`, in page order. */
function focusables(root: Element | null): HTMLElement[] {
  if (!root) return [];
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
}

/** The element of the page body that holds `el` (a dialog's own backdrop, for example). */
function bodyChild(el: HTMLElement): Element {
  let node: Element = el;
  while (node.parentElement && node.parentElement !== document.body) node = node.parentElement;
  return node;
}

/**
 * Makes everything behind the newest modal dialog inert: the app (except the toast, so it is still
 * announced) and any dialog below. Menus and pickers added to the body later stay usable.
 */
let inerted: Element[] = [];
function isolate() {
  for (const el of inerted) el.removeAttribute('inert');
  inerted = [];
  const top = [...stack].reverse().find((e) => e.isolate);
  if (!top) return;
  const app = document.querySelector('#root > .app');
  const behind: Element[] = app ? [...app.children].filter((c) => !c.classList.contains('toast')) : [];
  if (!app) {
    const root = document.getElementById('root');
    if (root) behind.push(root);
  }
  for (const e of stack) if (e !== top) behind.push(bodyChild(e.box));
  const keep = bodyChild(top.box);
  for (const el of behind) {
    if (el === keep || el.contains(top.box)) continue;
    el.setAttribute('inert', '');
    inerted.push(el);
  }
}

/** Where the cursor goes when a dialog opens: the first field, not the close button. */
function initialTarget(box: HTMLElement): HTMLElement {
  const body = box.querySelector('[data-dialog-body]') ?? box;
  return (
    body.querySelector<HTMLElement>('[data-autofocus]') ??
    focusables(body).find((el) => el.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select')) ??
    focusables(body)[0] ??
    focusables(box)[0] ??
    box
  );
}

interface Options {
  /** Off while the dialog is closed. */
  active?: boolean;
  /** Make the rest of the page inert. Off for drawers that live inside the page. */
  isolate?: boolean;
}

/**
 * Keyboard behaviour of a dialog: moves focus in, keeps Tab inside, closes with Escape and gives
 * focus back to where it was.
 */
export function useDialogFocus(ref: RefObject<HTMLElement | null>, onClose: () => void, { active = true, isolate: isolated = true }: Options = {}) {
  // Read while rendering: an autoFocus field takes the focus before any effect runs.
  const [opener] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)));
  const openerRef = useRef<HTMLElement | null>(opener);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const box = ref.current;
    if (!active || !box) return;
    if (!box.contains(document.activeElement)) openerRef.current = document.activeElement as HTMLElement | null;
    const entry: Entry = { box, isolate: isolated };
    stack.push(entry);
    isolate();
    if (!box.contains(document.activeElement)) initialTarget(box).focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== entry || e.defaultPrevented) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const at = document.activeElement as HTMLElement | null;
      // A menu or picker opened from the dialog sits outside it and handles its own keys.
      if (at && at !== document.body && !box.contains(at) && at.closest('[role="menu"], .emoji-pop')) return;
      const list = focusables(box);
      if (list.length === 0) {
        e.preventDefault();
        box.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const inside = !!at && box.contains(at);
      if (e.shiftKey && (!inside || at === first || at === box)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || at === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(entry), 1);
      isolate();
      const back = openerRef.current;
      const at = document.activeElement;
      // Do not steal the focus if something else already took it.
      if (back?.isConnected && (!at || at === document.body || box.contains(at))) back.focus({ preventScroll: true });
    };
  }, [ref, active, isolated]);
}
