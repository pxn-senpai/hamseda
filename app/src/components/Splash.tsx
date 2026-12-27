import { useEffect, useRef, useState } from 'react';
import { AudioLines } from 'lucide-react';
import { useSettings } from '../settings';

/** Opening animation: the app icon appears briefly, then the screen fades into the app. Click or any key skips it. */
export function Splash({ onDone }: { onDone: () => void }) {
  const { t } = useSettings();
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const finished = useRef(false);

  useEffect(() => {
    const finish = () => {
      if (finished.current) return;
      finished.current = true;
      doneRef.current();
    };
    const fade = setTimeout(() => setLeaving(true), 500);
    const done = setTimeout(finish, 800);
    const skip = () => {
      setLeaving(true);
      finish();
    };
    window.addEventListener('keydown', skip);
    return () => {
      clearTimeout(fade);
      clearTimeout(done);
      window.removeEventListener('keydown', skip);
    };
  }, []);

  return (
    <div className={`splash${leaving ? ' out' : ''}`} role="status" aria-label={t('appName')} onClick={() => { setLeaving(true); if (!finished.current) { finished.current = true; doneRef.current(); } }}>
      <div className="splash-tile">
        <AudioLines size={46} />
      </div>
      <div className="splash-name">{t('appName')}</div>
    </div>
  );
}
