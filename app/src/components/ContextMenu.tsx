import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export type MenuItem = {
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
  /** Short note shown on the right, e.g. why an item is unavailable. */
  hint?: string;
  danger?: boolean;
};
export type MenuEntry = MenuItem | 'sep';

interface Props {
  x: number;
  y: number;
  items: MenuEntry[];
  onClose: () => void;
}

/** Right-click menu. Closes on outside click, Escape, scroll or resize. Kept inside the window. */
export function ContextMenu({ x, y, items, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  // Where the focus was when the menu opened, so it can go back there.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  const usable = () => [...(ref.current?.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)') ?? [])];
  const restore = () => {
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  };

  // The first item that can be used gets the focus.
  useEffect(() => {
    usable()[0]?.focus({ preventScroll: true });
    return () => {
      // Closed from inside the menu (not by clicking somewhere else): give the focus back.
      const at = document.activeElement;
      if (!at || at === document.body) restore();
    };
  }, [x, y]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const list = usable();
    const at = list.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => list[(i + list.length) % list.length]?.focus();
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at < 0 ? -1 : at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(-1);
    else if (e.key === 'Escape' || e.key === 'Tab') {
      restore();
      onClose();
    } else return;
    e.preventDefault();
  };

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setPos({
      left: Math.max(8, Math.min(x, window.innerWidth - el.offsetWidth - 8)),
      top: Math.max(8, Math.min(y, window.innerHeight - el.offsetHeight - 8)),
    });
  }, [x, y]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    // Scrolling inside a long menu must not close it.
    const onScroll = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onClose);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [onClose]);

  // Drawn on the page body: a pane with backdrop blur would otherwise position it wrongly.
  return createPortal(
    <div
      ref={ref}
      className="ctx-menu"
      role="menu"
      style={{ left: pos.left, top: pos.top }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={onKeyDown}
    >
      {items.map((it, i) =>
        it === 'sep' ? (
          <div key={i} className="ctx-sep" role="separator" />
        ) : (
          <button
            key={i}
            type="button"
            role="menuitem"
            tabIndex={-1}
            className={`ctx-item${it.danger ? ' danger' : ''}`}
            disabled={it.disabled}
            onClick={() => {
              // Focus goes back first, so an action that opens a field or dialog can take it.
              restore();
              onClose();
              it.onSelect?.();
            }}
          >
            {it.icon}
            <span>{it.label}</span>
            {it.hint && <em className="ctx-hint">{it.hint}</em>}
          </button>
        ),
      )}
    </div>,
    document.body,
  );
}
