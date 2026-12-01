import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { dictionaries } from './i18n';
import { setSoundsEnabled } from './sounds';
import type { Key, Lang } from './i18n';
import { DEFAULT_BINDINGS, parseBindings } from './lib/keys';
import type { Bindings } from './lib/keys';

export type ThemeSetting = 'dark' | 'light' | 'system' | 'amoled' | 'ocean';
export type UserStatus = 'online' | 'idle' | 'dnd' | 'invisible';
export type TransmitSetting = 'voice' | 'ptt';

interface Settings {
  lang: Lang;
  theme: ThemeSetting;
  status: UserStatus;
  transmit: TransmitSetting;
  setTransmit: (m: TransmitSetting) => void;
  /** Device names; empty string means the system default. */
  audioInput: string;
  audioOutput: string;
  setAudioInput: (name: string) => void;
  setAudioOutput: (name: string) => void;
  /** Join and leave sounds on or off. */
  sounds: boolean;
  /** Nicknames of music bots (they connect like people, so they are listed here). */
  botNames: string[];
  setBotNames: (names: string[]) => void;
  setSounds: (on: boolean) => void;
  /** Voice activation level in dBFS: sound quieter than this is not sent. */
  voiceThreshold: number;
  setVoiceThreshold: (db: number) => void;
  /** Microphone gain in percent: 100 is unchanged, up to 400. */
  micGain: number;
  setMicGain: (percent: number) => void;
  /** Background noise suppression on or off. */
  noiseSuppression: boolean;
  setNoiseSuppression: (on: boolean) => void;
  /** Keyboard shortcuts for mute, deafen and push-to-talk. */
  bindings: Bindings;
  setBindings: (next: Bindings) => void;
  /** Desktop notifications for new private messages when the window is in the background. */
  desktopNotify: boolean;
  setDesktopNotify: (on: boolean) => void;
  /** Resets every setting in this list to its default. Servers and private chats are kept. */
  resetSettings: () => void;
  setLang: (l: Lang) => void;
  setTheme: (t: ThemeSetting) => void;
  setStatus: (s: UserStatus) => void;
  t: (key: Key) => string;
}

const Ctx = createContext<Settings | null>(null);

function load<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    if (v && (allowed as readonly string[]).includes(v)) return v as T;
  } catch {
    /* storage can be blocked; fall back */
  }
  return fallback;
}

function loadText(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function loadList(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

const VOICE_THRESHOLD_DEFAULT = -45;
const VOICE_THRESHOLD_MIN = -70;
const VOICE_THRESHOLD_MAX = -10;
const MIC_GAIN_DEFAULT = 100;
const MIC_GAIN_MAX_PERCENT = 400;

function loadNumber(key: string, min: number, max: number, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    const v = Number(raw);
    if (raw !== null && Number.isFinite(v) && v >= min && v <= max) return v;
  } catch {
    /* storage blocked */
  }
  return fallback;
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => load('hamseda.lang', ['fa', 'en'], 'fa'));
  const [theme, setThemeState] = useState<ThemeSetting>(() =>
    load('hamseda.theme', ['dark', 'light', 'system', 'amoled', 'ocean'], 'dark'),
  );
  const [status, setStatusState] = useState<UserStatus>(() =>
    load('hamseda.status', ['online', 'idle', 'dnd', 'invisible'], 'online'),
  );
  const [transmit, setTransmitState] = useState<TransmitSetting>(() =>
    load('hamseda.transmit', ['voice', 'ptt'], 'voice'),
  );
  const [sounds, setSoundsState] = useState(() => load('hamseda.sounds', ['on', 'off'], 'on') === 'on');
  const [botNames, setBotNamesState] = useState<string[]>(() => loadList('hamseda.botNames'));
  const [audioInput, setAudioInputState] = useState(() => loadText('hamseda.audioInput'));
  const [audioOutput, setAudioOutputState] = useState(() => loadText('hamseda.audioOutput'));
  const [voiceThreshold, setVoiceThresholdState] = useState(() =>
    loadNumber('hamseda.voiceThreshold', VOICE_THRESHOLD_MIN, VOICE_THRESHOLD_MAX, VOICE_THRESHOLD_DEFAULT),
  );
  const [micGain, setMicGainState] = useState(() =>
    loadNumber('hamseda.micGain', 0, MIC_GAIN_MAX_PERCENT, MIC_GAIN_DEFAULT),
  );
  const [noiseSuppression, setNoiseSuppressionState] = useState(
    () => load('hamseda.noiseSuppression', ['on', 'off'], 'off') === 'on',
  );
  const [bindings, setBindingsState] = useState<Bindings>(() => {
    try {
      return parseBindings(localStorage.getItem('hamseda.keys'));
    } catch {
      return DEFAULT_BINDINGS;
    }
  });
  const [desktopNotify, setDesktopNotifyState] = useState(
    () => load('hamseda.desktopNotify', ['on', 'off'], 'off') === 'on',
  );
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Language decides text direction: Persian is right-to-left.
  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.title = lang === 'fa' ? 'اوا | ava' : 'ava';
  }, [lang]);

  useEffect(() => {
    const resolved = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;
    document.documentElement.dataset.theme = resolved;
  }, [theme, systemDark]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    save('hamseda.lang', l);
  }, []);
  const setTheme = useCallback((t: ThemeSetting) => {
    setThemeState(t);
    save('hamseda.theme', t);
  }, []);
  const setStatus = useCallback((s: UserStatus) => {
    setStatusState(s);
    save('hamseda.status', s);
  }, []);
  const setTransmit = useCallback((m: TransmitSetting) => {
    setTransmitState(m);
    save('hamseda.transmit', m);
  }, []);
  const setSounds = useCallback((on: boolean) => {
    setSoundsState(on);
    setSoundsEnabled(on);
    save('hamseda.sounds', on ? 'on' : 'off');
  }, []);
  useEffect(() => setSoundsEnabled(sounds), [sounds]);
  const setBotNames = useCallback((names: string[]) => {
    setBotNamesState(names);
    save('hamseda.botNames', JSON.stringify(names));
  }, []);
  const setAudioInput = useCallback((name: string) => {
    setAudioInputState(name);
    save('hamseda.audioInput', name);
  }, []);
  const setAudioOutput = useCallback((name: string) => {
    setAudioOutputState(name);
    save('hamseda.audioOutput', name);
  }, []);

  const setVoiceThreshold = useCallback((db: number) => {
    const v = Math.min(VOICE_THRESHOLD_MAX, Math.max(VOICE_THRESHOLD_MIN, Math.round(db)));
    setVoiceThresholdState(v);
    save('hamseda.voiceThreshold', String(v));
  }, []);
  const setMicGain = useCallback((percent: number) => {
    const v = Math.min(MIC_GAIN_MAX_PERCENT, Math.max(0, Math.round(percent)));
    setMicGainState(v);
    save('hamseda.micGain', String(v));
  }, []);
  const setNoiseSuppression = useCallback((on: boolean) => {
    setNoiseSuppressionState(on);
    save('hamseda.noiseSuppression', on ? 'on' : 'off');
  }, []);
  const setBindings = useCallback((next: Bindings) => {
    setBindingsState(next);
    save('hamseda.keys', JSON.stringify(next));
  }, []);
  const setDesktopNotify = useCallback((on: boolean) => {
    setDesktopNotifyState(on);
    save('hamseda.desktopNotify', on ? 'on' : 'off');
  }, []);

  // Only settings keys are removed. Bookmarks, private chats and the profile stay.
  const resetSettings = useCallback(() => {
    const keys = [
      'hamseda.lang', 'hamseda.theme', 'hamseda.status', 'hamseda.transmit', 'hamseda.sounds',
      'hamseda.botNames', 'hamseda.audioInput', 'hamseda.audioOutput', 'hamseda.desktopNotify',
      'hamseda.voiceThreshold', 'hamseda.micGain', 'hamseda.noiseSuppression', 'hamseda.keys',
    ];
    try {
      keys.forEach((k) => localStorage.removeItem(k));
    } catch {
      /* storage blocked: nothing to remove */
    }
    // Reloading applies the defaults everywhere at once (language, theme, devices, sounds).
    window.location.reload();
  }, []);

  const value = useMemo<Settings>(
    () => ({
      lang,
      theme,
      status,
      transmit,
      setTransmit,
      audioInput,
      audioOutput,
      setAudioInput,
      setAudioOutput,
      desktopNotify,
      setDesktopNotify,
      resetSettings,
      voiceThreshold,
      setVoiceThreshold,
      micGain,
      setMicGain,
      noiseSuppression,
      setNoiseSuppression,
      bindings,
      setBindings,
      sounds,
      setSounds,
      botNames,
      setBotNames,
      setLang,
      setTheme,
      setStatus,
      t: (key) => dictionaries[lang][key],
    }),
    [lang, theme, status, transmit, setTransmit, audioInput, audioOutput, setAudioInput, setAudioOutput, sounds, setSounds, botNames, setBotNames, setLang, setTheme, setStatus, desktopNotify, setDesktopNotify, resetSettings, voiceThreshold, setVoiceThreshold, micGain, setMicGain, noiseSuppression, setNoiseSuppression, bindings, setBindings],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): Settings {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSettings must be used inside <SettingsProvider>');
  return v;
}
