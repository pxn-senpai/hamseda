import { useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useSettings } from '../settings';
import { useDialogFocus } from '../lib/useDialogFocus';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** A wider window, for pages with a side menu such as settings. */
  wide?: boolean;
  /** Liquid glass window, like the home page cards. */
  glass?: boolean;
}

export function Modal({ title, onClose, children, footer, wide, glass }: Props) {
  const { t } = useSettings();
  const boxRef = useRef<HTMLDivElement>(null);

  // Focus moves in, stays in, and goes back when the window closes; Escape closes it.
  useDialogFocus(boxRef, onClose);

  // Drawn on the page body, not inside the screen that opened it: a screen with an entry animation
  // would otherwise shift the dialog and its backdrop.
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal${wide ? ' wide' : ''}${glass ? ' modal-glass' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={boxRef} tabIndex={-1}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t('closeLabel')}>
            <X size={18} />
          </button>
        </header>
        <div className="modal-body" data-dialog-body>{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
