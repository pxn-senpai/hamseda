import { useEffect, useRef, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { useSettings } from '../settings';
import { IS_DESKTOP } from '../bridge';
import { bindingLabel } from '../lib/keys';
import type { Binding } from '../lib/keys';

// How Hyprland names a KeyboardEvent.code (only the keys a talk key can be).
function hyprKey(code: string): string {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return `KP_${code.slice(6)}`;
  const map: Record<string, string> = {
    Space: 'space', Tab: 'Tab', Enter: 'Return', Backquote: 'grave', Minus: 'minus', Equal: 'equal',
    BracketLeft: 'bracketleft', BracketRight: 'bracketright', Backslash: 'backslash', Semicolon: 'semicolon',
    Quote: 'apostrophe', Comma: 'comma', Period: 'period', Slash: 'slash', Insert: 'Insert', Delete: 'Delete',
    Home: 'Home', End: 'End', PageUp: 'Prior', PageDown: 'Next', ArrowUp: 'Up', ArrowDown: 'Down',
    ArrowLeft: 'Left', ArrowRight: 'Right',
  };
  return map[code] ?? code;
}

/** A plain letter, digit, space or keypad key is also typed in other programs. */
function isPlainKey(b: Binding): boolean {
  return !b.ctrl && !b.shift && !b.alt && /^(Key[A-Z]|Digit\d|Numpad\d|Space)$/.test(b.code);
}

/** Linux help for push-to-talk while another window has the focus (Hyprland binds). */
export function HyprlandPttHelp({ binding }: { binding: Binding }) {
  const { t } = useSettings();
  const isLinux = typeof navigator !== 'undefined' && /Linux/i.test(navigator.userAgent) && !/Android/i.test(navigator.userAgent);
  const [copied, setCopied] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'wait' | 'ok' | 'fail'>('idle');
  const timer = useRef<number | undefined>(undefined);
  const key = hyprKey(binding.code);
  const lines = `bind  = , ${key}, exec, ava --ptt-down\nbindr = , ${key}, exec, ava --ptt-up`;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Test: wait for one press from the Hyprland bind (the global key reaches the app as ptt-global).
  useEffect(() => {
    if (phase !== 'wait' || !IS_DESKTOP) return;
    let unlisten: (() => void) | undefined;
    let done = false;
    void listen<boolean>('ptt-global', (e) => {
      if (e.payload && !done) {
        done = true;
        setPhase('ok');
      }
    }).then((fn) => {
      if (done) fn();
      else unlisten = fn;
    });
    timer.current = window.setTimeout(() => {
      if (!done) setPhase('fail');
    }, 15_000);
    return () => {
      unlisten?.();
      window.clearTimeout(timer.current);
    };
  }, [phase]);

  if (!isLinux || !IS_DESKTOP) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard refused: the lines stay on screen to copy by hand */
    }
  };

  return (
    <div className="hypr-help">
      <h4>{t('hyprTitle')}</h4>
      <p className="hint">{t('hyprNote')}</p>
      {isPlainKey(binding) && <p className="hint ptt-error" role="alert">{t('hyprWarnLetter')}</p>}
      <pre dir="ltr" className="hypr-code">{lines}</pre>
      <div className="ptt-actions">
        <button type="button" className="btn" onClick={copy}>
          {copied ? t('hyprCopied') : t('hyprCopy')}
        </button>
        <button type="button" className="btn" onClick={() => setPhase('wait')} disabled={phase === 'wait'}>
          {t('hyprTest')}
        </button>
      </div>
      {phase === 'wait' && <p className="hint" role="status">{t('hyprTestWait')} <kbd dir="ltr">{bindingLabel(binding)}</kbd></p>}
      {phase === 'ok' && <p className="hint hypr-ok" role="status">{t('hyprTestOk')}</p>}
      {phase === 'fail' && <p className="hint ptt-error" role="alert">{t('hyprTestFail')}</p>}
    </div>
  );
}
