import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Moon, Sun, MonitorSmartphone, Droplets, Keyboard, Mic, Volume2, Bell, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { listAudioDevices } from '../bridge';
import type { AudioDevices } from '../bridge';
import { useSettings } from '../settings';
import type { ThemeSetting, TransmitSetting, UserStatus } from '../settings';
import type { Lang } from '../i18n';
import { Modal } from './Modal';
import { UpdateSection } from './UpdateSection';
import { ACTION_KEYS, DEFAULT_BINDINGS, bindingFromEvent, bindingLabel, validateBinding } from '../lib/keys';
import type { ActionKey, BindingError } from '../lib/keys';

// Lets the user change the mute, deafen and push-to-talk keys.
function ShortcutsEditor() {
  const { t, bindings, setBindings } = useSettings();
  const [recording, setRecording] = useState<ActionKey | null>(null);
  const [error, setError] = useState<BindingError | null>(null);

  useEffect(() => {
    if (!recording) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      // Stop here so the key does not also trigger the app or close the dialog.
      e.stopPropagation();
      if (e.code === 'Escape') {
        setRecording(null);
        setError(null);
        return;
      }
      const next = bindingFromEvent(e);
      // Only a modifier was pressed so far: wait for the real key.
      if (!next) return;
      const err = validateBinding(recording, next, { ...bindings, [recording]: next });
      if (err) {
        setError(err);
        return;
      }
      setBindings({ ...bindings, [recording]: next });
      setRecording(null);
      setError(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [recording, bindings, setBindings]);

  const labels: Record<ActionKey, string> = {
    mute: t('shortcutMute'),
    deafen: t('shortcutDeafen'),
    ptt: t('shortcutPtt'),
  };

  return (
    <div className="field">
      <span>{t('shortcuts')}</span>
      <ul className="shortcuts">
        {ACTION_KEYS.map((a) => (
          <li key={a}>
            <em>{labels[a]}</em>
            <kbd dir="ltr">{bindingLabel(bindings[a])}</kbd>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setError(null);
                setRecording(recording === a ? null : a);
              }}
            >
              {recording === a ? t('shortcutPress') : t('shortcutChange')}
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="hint" role="alert">{t(`shortcutErr_${error}` as const)}</p>}
      <p className="hint">{t('setShortcutsHint')}</p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setRecording(null);
          setError(null);
          setBindings(DEFAULT_BINDINGS);
        }}
      >
        {t('shortcutReset')}
      </button>
    </div>
  );
}

export function SettingsDialog({ onClose, onClearPrivate }: { onClose: () => void; onClearPrivate?: () => void }) {
  // Two clicks needed to delete all private messages.
  const [clearArmed, setClearArmed] = useState(false);
  // Two clicks needed to reset all settings.
  const [resetArmed, setResetArmed] = useState(false);
  const [notifyDenied, setNotifyDenied] = useState(false);
  const {
    t,
    lang,
    setLang,
    theme,
    setTheme,
    status,
    setStatus,
    transmit,
    setTransmit,
    audioInput,
    audioOutput,
    setAudioInput,
    setAudioOutput,
    sounds,
    setSounds,
    desktopNotify,
    setDesktopNotify,
    resetSettings,
    voiceThreshold,
    setVoiceThreshold,
    micGain,
    setMicGain,
    noiseSuppression,
    setNoiseSuppression,
  } = useSettings();
  const [section, setSection] = useState<'app' | 'input' | 'output' | 'keys' | 'notify' | 'advanced'>('app');
  const [devices, setDevices] = useState<AudioDevices>({ inputs: [], outputs: [] });

  useEffect(() => {
    listAudioDevices().then(setDevices);
  }, []);

  const themes: { id: ThemeSetting; label: string; icon: ReactNode }[] = [
    { id: 'dark', label: t('themeDark'), icon: <Moon size={16} /> },
    { id: 'light', label: t('themeLight'), icon: <Sun size={16} /> },
    { id: 'system', label: t('themeSystem'), icon: <MonitorSmartphone size={16} /> },
    { id: 'amoled', label: t('themeAmoled'), icon: <Moon size={16} /> },
    { id: 'ocean', label: t('themeOcean'), icon: <Droplets size={16} /> },
  ];
  const statuses: { id: UserStatus; label: string }[] = [
    { id: 'online', label: t('statusOnline') },
    { id: 'idle', label: t('statusIdle') },
    { id: 'dnd', label: t('statusDnd') },
    { id: 'invisible', label: t('statusInvisible') },
  ];

  const sections: { id: typeof section; label: string; icon: ReactNode }[] = [
    { id: 'app', label: t('setSecApp'), icon: <SlidersHorizontal size={15} /> },
    { id: 'input', label: t('setSecInput'), icon: <Mic size={15} /> },
    { id: 'output', label: t('setSecOutput'), icon: <Volume2 size={15} /> },
    { id: 'keys', label: t('shortcuts'), icon: <Keyboard size={15} /> },
    { id: 'notify', label: t('setSecNotify'), icon: <Bell size={15} /> },
    { id: 'advanced', label: t('setSecAdvanced'), icon: <RefreshCw size={15} /> },
  ];

  return (
    <Modal title={t('settings')} onClose={onClose} wide>
      <div className="st-wrap">
        <nav className="st-nav" aria-label={t('settings')}>
          {sections.map((x) => (
            <button
              key={x.id}
              type="button"
              className={section === x.id ? 'on' : ''}
              aria-current={section === x.id ? 'page' : undefined}
              onClick={() => setSection(x.id)}
            >
              {x.icon}
              {x.label}
            </button>
          ))}
        </nav>

        <div className="st-body form">
          {section === 'app' && (
            <>
              <div className="field">
                <span>{t('language')}</span>
                <div className="segmented" role="radiogroup" aria-label={t('language')}>
                  {(['fa', 'en'] as Lang[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      role="radio"
                      aria-checked={lang === l}
                      className={lang === l ? 'on' : ''}
                      onClick={() => setLang(l)}
                    >
                      {l === 'fa' ? t('language_fa') : t('language_en')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span>{t('theme')}</span>
                <div className="segmented wrap" role="radiogroup" aria-label={t('theme')}>
                  {themes.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      role="radio"
                      aria-checked={theme === x.id}
                      className={theme === x.id ? 'on' : ''}
                      onClick={() => setTheme(x.id)}
                    >
                      {x.icon}
                      {x.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span>{t('status')}</span>
                <div className="segmented wrap" role="radiogroup" aria-label={t('status')}>
                  {statuses.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      role="radio"
                      aria-checked={status === x.id}
                      className={status === x.id ? 'on' : ''}
                      onClick={() => setStatus(x.id)}
                    >
                      <i className={`dot ${x.id}`} />
                      {x.label}
                    </button>
                  ))}
                </div>
                <p className="hint">{t('statusLocalNote')}</p>
              </div>
            </>
          )}

          {section === 'input' && (
            <div className="field">
              <label className="select-row">
                {t('microphone')}
                <select value={audioInput} onChange={(e) => setAudioInput(e.target.value)}>
                  <option value="">{t('systemDefault')}</option>
                  {devices.inputs.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <span>{t('transmitMode')}</span>
              <div className="segmented wrap" role="radiogroup" aria-label={t('transmitMode')}>
                {(['voice', 'ptt'] as TransmitSetting[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={transmit === m}
                    className={transmit === m ? 'on' : ''}
                    onClick={() => setTransmit(m)}
                  >
                    {m === 'voice' ? t('transmitVoice') : t('transmitPtt')}
                  </button>
                ))}
              </div>
              {transmit === 'voice' && (
                <div className="select-row">
                  <span>
                    {t('voiceThreshold')}: <b dir="ltr">{voiceThreshold} dB</b>
                  </span>
                  <input
                    type="range"
                    min={-70}
                    max={-10}
                    step={1}
                    value={voiceThreshold}
                    aria-label={t('voiceThreshold')}
                    onChange={(e) => setVoiceThreshold(Number(e.target.value))}
                  />
                </div>
              )}
              <p className="hint">{t('voiceThresholdNote')}</p>
              <div className="select-row">
                <span>
                  {t('micGain')}: <b dir="ltr">{micGain}%</b>
                </span>
                <input
                  type="range"
                  min={0}
                  max={400}
                  step={5}
                  value={micGain}
                  aria-label={t('micGain')}
                  onChange={(e) => setMicGain(Number(e.target.value))}
                />
              </div>
              <p className="hint">{t('micGainNote')}</p>
              <label className="select-row">
                {t('noiseSuppression')}
                <input
                  type="checkbox"
                  checked={noiseSuppression}
                  onChange={(e) => setNoiseSuppression(e.target.checked)}
                />
              </label>
              <p className="hint">{t('noiseSuppressionNote')}</p>
              <p className="hint">{t('audioNote')}</p>
            </div>
          )}

          {section === 'output' && (
            <div className="field">
              <label className="select-row">
                {t('speaker')}
                <select value={audioOutput} onChange={(e) => setAudioOutput(e.target.value)}>
                  <option value="">{t('systemDefault')}</option>
                  {devices.outputs.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <p className="hint">{t('setVolumeHint')}</p>
            </div>
          )}

          {section === 'keys' && <ShortcutsEditor />}

          {section === 'notify' && (
            <div className="field">
              <label className="select-row">
                {t('soundsLabel')}
                <input type="checkbox" checked={sounds} onChange={(e) => setSounds(e.target.checked)} />
              </label>
              <p className="hint">{t('soundsNote')}</p>
              <label className="select-row">
                {t('desktopNotify')}
                <input
                  type="checkbox"
                  checked={desktopNotify}
                  onChange={async (e) => {
                    const on = e.target.checked;
                    if (!on) {
                      setNotifyDenied(false);
                      setDesktopNotify(false);
                      return;
                    }
                    // Ask the system for permission the first time; without it nothing can show.
                    let permission: NotificationPermission = 'denied';
                    try {
                      permission = Notification.permission === 'granted'
                        ? 'granted'
                        : await Notification.requestPermission();
                    } catch {
                      permission = 'denied';
                    }
                    setNotifyDenied(permission !== 'granted');
                    setDesktopNotify(permission === 'granted');
                  }}
                />
              </label>
              <p className="hint">{notifyDenied ? t('desktopNotifyDenied') : t('desktopNotifyNote')}</p>
            </div>
          )}

          {section === 'advanced' && (
            <div className="st-plain">
              {onClearPrivate && (
                <div className="field">
                  <span>{t('privateData')}</span>
                  <button
                    type="button"
                    className={`btn${clearArmed ? ' armed-danger' : ''}`}
                    onClick={() => {
                      if (clearArmed) {
                        setClearArmed(false);
                        onClearPrivate();
                      } else {
                        setClearArmed(true);
                      }
                    }}
                    onBlur={() => setClearArmed(false)}
                  >
                    {clearArmed ? t('deleteConfirm') : t('clearAllPrivate')}
                  </button>
                  <p className="hint">{t('clearAllPrivateHint')}</p>
                </div>
              )}
              <div className="field">
                <span>{t('resetSettings')}</span>
                <button
                  type="button"
                  className={`btn${resetArmed ? ' armed-danger' : ''}`}
                  onClick={() => {
                    if (resetArmed) {
                      setResetArmed(false);
                      resetSettings();
                    } else {
                      setResetArmed(true);
                    }
                  }}
                  onBlur={() => setResetArmed(false)}
                >
                  {resetArmed ? t('deleteConfirm') : t('resetSettings')}
                </button>
                <p className="hint">{t('resetSettingsHint')}</p>
              </div>
              <UpdateSection />
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
