import { useRef, useState } from 'react';
import { useSettings } from '../settings';
import { BackgroundFailure, removeBackground, saveBackground } from '../lib/background';

/** Background picture controls for the Appearance section (desktop only). */
export function BackgroundSettings() {
  const { t, bgUrl, setBgUrl, bgFade, setBgFade, bgBlur, setBgBlur } = useSettings();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function pick(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    try {
      setBgUrl(await saveBackground(file));
    } catch (err) {
      const code = err instanceof BackgroundFailure ? err.code : 'failed';
      setError(code === 'type' ? t('bgErrType') : code === 'size' ? t('bgErrSize') : t('bgErrFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    await removeBackground();
    setBgUrl(null);
    setError('');
  }

  return (
    <div className="field bg-settings">
      <span>{t('bgTitle')}</span>
      <p className="hint">{t('bgNote')}</p>

      {bgUrl ? (
        <>
          <div className="bg-preview" style={{ backgroundImage: `url("${bgUrl}")` }} />
          <div className="bg-actions">
            <button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}>
              {t('bgChange')}
            </button>
            <button type="button" className="btn danger" onClick={() => void remove()}>
              {t('bgRemove')}
            </button>
          </div>
          <label className="bg-slider">
            <span>{t('bgFade')}</span>
            <input type="range" min={0} max={90} value={bgFade} onChange={(e) => setBgFade(Number(e.target.value))} />
            <output dir="ltr">{bgFade}%</output>
          </label>
          <label className="bg-slider">
            <span>{t('bgBlur')}</span>
            <input type="range" min={0} max={20} value={bgBlur} onChange={(e) => setBgBlur(Number(e.target.value))} />
            <output dir="ltr">{bgBlur}px</output>
          </label>
          <div className="bg-actions">
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                setBgFade(10);
                setBgBlur(6);
              }}
            >
              {t('bgReset')}
            </button>
          </div>
        </>
      ) : (
        <div className="bg-empty">
          <span>{t('bgDrop')}</span>
          <small>{t('bgFormats')}</small>
          <button type="button" className="btn primary" disabled={busy} onClick={() => input.current?.click()}>
            {t('bgChoose')}
          </button>
        </div>
      )}

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {error && <p className="hint bg-error" role="alert">{error}</p>}
    </div>
  );
}
