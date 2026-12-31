import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  /** The control the popover points at; clicks on it are left to the control (toggle). */
  anchor: HTMLElement | null;
  onClose: () => void;
  children: ReactNode;
  /** Accessible name of the popover. */
  label: string;
  className?: string;
  /** Called on Escape after closing, usually to return focus to the anchor. */
  restoreFocus?: boolean;
}

const GAP = 6;
const EDGE = 8;

/** A small floating panel (role list, filter, sort, colour palette) that escapes scrolling
 *  containers: it renders on the document body next to its anchor and closes on Escape or
 *  a click outside. */
export function Popover({ anchor, onClose, children, label, className, restoreFocus = true }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useLayoutEffect(() => {
    const place = () => {
      const el = ref.current;
      if (!el || !anchor) return;
      const ar = anchor.getBoundingClientRect();
      const pr = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let top = ar.bottom + GAP;
      if (top + pr.height > vh - EDGE) top = Math.max(EDGE, ar.top - pr.height - GAP);
      let left = ar.left + ar.width / 2 - pr.width / 2;
      left = Math.max(EDGE, Math.min(left, vw - pr.width - EDGE));
      setPos({ left, top });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      closeRef.current();
      if (restoreFocus) anchor?.focus?.();
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (ref.current?.contains(target)) return;
      if (anchor && (anchor === target || anchor.contains(target))) return;
      closeRef.current();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onDown, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onDown, true);
    };
  }, [anchor, restoreFocus]);

  return createPortal(
    <div
      ref={ref}
      className={`pop${className ? ` ${className}` : ''}`}
      role="dialog"
      aria-label={label}
      style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, visibility: pos ? 'visible' : 'hidden' }}
    >
      {children}
    </div>,
    document.body,
  );
}
