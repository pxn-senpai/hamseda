import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useSettings } from '../settings';
import {
  useVault,
  vaultBackup,
  vaultChangePassword,
  vaultDisable,
  vaultEnable,
  vaultListBackups,
  vaultRestoreApply,
  vaultRestorePreview,
  waitSecondsFrom,
  VAULT_MIN_CHARS,
} from '../lib/vault';

/** The "Security" section of the settings: master password, auto-lock, backups. Desktop only. */
export function VaultSettings() {
  const { t, autoLockMin, setAutoLockMin } = useSettings();
  const { status, refresh, lockNow } = useVault(autoLockMin);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function done(text: string) {
    setError('');
    setMessage(text);
    void refresh();
  }
  function fail(err: unknown) {
    setMessage('');
    const secs = waitSecondsFrom(err);
    setError(secs > 0 ? `${t('secWait')} (${secs})` : String(err));
  }

  return (
    <div className="field">
      <span>{t('secTitle')}</span>
      <p className="hint">{status.enabled ? t('secOn') : t('secOff')}</p>

      {!status.enabled && <EnableForm t={t} onDone={(n) => done(`${t('secEnabledDone')} ${n}`)} onError={fail} />}

      {status.enabled && (
        <>
          <button type="button" className="btn" onClick={() => void lockNow()}>
            {t('secLockNow')}
          </button>

          <ChangePasswordForm t={t} onDone={() => done(t('secPasswordChanged'))} onError={fail} />

          <div className="field">
            <span>{t('secAutoLock')}</span>
            <div className="segmented wrap" role="radiogroup" aria-label={t('secAutoLock')}>
              {[0, 5, 15, 30].map((min) => (
                <button
                  key={min}
                  type="button"
                  role="radio"
                  aria-checked={autoLockMin === min}
                  className={autoLockMin === min ? 'on' : ''}
                  onClick={() => setAutoLockMin(min)}
                >
                  {min === 0 ? t('secNever') : <span dir="ltr">{min} {t('secMinutes')}</span>}
                </button>
              ))}
            </div>
            <p className="hint">{t('secAutoLockNote')}</p>
          </div>

          <DisableForm t={t} onDone={() => done(t('secDisabledDone'))} onError={fail} />
        </>
      )}

      <BackupSection t={t} onMessage={setMessage} onError={fail} />

      {message && <p className="hint" role="status">{message}</p>}
      {error && <p className="vault-error" role="alert">{error}</p>}
    </div>
  );
}

type T = ReturnType<typeof useSettings>['t'];
interface FormProps {
  t: T;
  onDone: (n?: number) => void;
  onError: (err: unknown) => void;
}

function EnableForm({ t, onDone, onError }: FormProps) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const valid = password.length >= VAULT_MIN_CHARS && password === repeat && ack;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    try {
      const n = await vaultEnable(password);
      setPassword('');
      setRepeat('');
      setAck(false);
      onDone(n);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="vault-form">
      <input type="password" className="vault-input" dir="ltr" aria-label={t('secPassword')} placeholder={t('secPassword')} value={password} onChange={(e) => setPassword(e.target.value)} />
      <input type="password" className="vault-input" dir="ltr" aria-label={t('secPasswordRepeat')} placeholder={t('secPasswordRepeat')} value={repeat} onChange={(e) => setRepeat(e.target.value)} />
      <p className="hint">{t('secPasswordHint')}</p>
      {repeat.length > 0 && repeat !== password && <p className="hint">{t('secMismatch')}</p>}
      <label className="select-row">
        {t('secNoRecoveryAck')}
        <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
      </label>
      <button type="submit" className="btn" disabled={!valid || busy}>{t('secEnable')}</button>
    </form>
  );
}

function ChangePasswordForm({ t, onDone, onError }: FormProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const valid = current !== '' && next.length >= VAULT_MIN_CHARS && next === repeat;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    try {
      await vaultChangePassword(current, next);
      setCurrent('');
      setNext('');
      setRepeat('');
      onDone();
    } catch (err) {
      onError(err);
    }
  }

  return (
    <form onSubmit={submit} className="vault-form">
      <span>{t('secChangePassword')}</span>
      <input type="password" className="vault-input" dir="ltr" aria-label={t('secCurrentPassword')} placeholder={t('secCurrentPassword')} value={current} onChange={(e) => setCurrent(e.target.value)} />
      <input type="password" className="vault-input" dir="ltr" aria-label={t('secNewPassword')} placeholder={t('secNewPassword')} value={next} onChange={(e) => setNext(e.target.value)} />
      <input type="password" className="vault-input" dir="ltr" aria-label={t('secPasswordRepeat')} placeholder={t('secPasswordRepeat')} value={repeat} onChange={(e) => setRepeat(e.target.value)} />
      {repeat.length > 0 && repeat !== next && <p className="hint">{t('secMismatch')}</p>}
      <button type="submit" className="btn" disabled={!valid}>{t('secChangePassword')}</button>
    </form>
  );
}

function DisableForm({ t, onDone, onError }: FormProps) {
  const [password, setPassword] = useState('');
  const [ack, setAck] = useState(false);
  return (
    <form
      className="vault-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ack || password === '') return;
        try {
          await vaultDisable(password);
          setPassword('');
          setAck(false);
          onDone();
        } catch (err) {
          onError(err);
        }
      }}
    >
      <p className="hint">{t('secDisableWarn')}</p>
      <input type="password" className="vault-input" dir="ltr" aria-label={t('secCurrentPassword')} placeholder={t('secCurrentPassword')} value={password} onChange={(e) => setPassword(e.target.value)} />
      <label className="select-row">
        {t('secNoRecoveryAck')}
        <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
      </label>
      <button type="submit" className="btn danger" disabled={!ack || password === ''}>{t('secDisable')}</button>
    </form>
  );
}

function BackupSection({ t, onMessage, onError }: { t: T; onMessage: (s: string) => void; onError: (err: unknown) => void }) {
  const [backupPassword, setBackupPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [backups, setBackups] = useState<string[]>([]);
  const [file, setFile] = useState('');
  const [openPassword, setOpenPassword] = useState('');
  const [conflicts, setConflicts] = useState<string[] | null>(null);
  const [choices, setChoices] = useState<Record<string, 'keep' | 'backup'>>({});

  function reloadList() {
    vaultListBackups()
      .then((list) => {
        setBackups(list);
        setFile((cur) => (list.includes(cur) ? cur : (list[0] ?? '')));
      })
      .catch(() => setBackups([]));
  }
  useEffect(reloadList, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    try {
      const name = await vaultBackup(backupPassword);
      setBackupPassword('');
      setRepeat('');
      onMessage(`${t('secBackupSaved')} ${name}`);
      reloadList();
    } catch (err) {
      onError(err);
    }
  }

  async function open(e: FormEvent) {
    e.preventDefault();
    try {
      const list = await vaultRestorePreview(file, openPassword);
      setOpenPassword('');
      setConflicts(list);
      setChoices(Object.fromEntries(list.map((name) => [name, 'keep' as const])));
      onMessage('');
    } catch (err) {
      setConflicts(null);
      onError(err);
    }
  }

  async function apply() {
    try {
      const n = await vaultRestoreApply(choices);
      setConflicts(null);
      onMessage(`${t('secRestored')} ${n}. ${t('secRestoreNote')}`);
    } catch (err) {
      onError(err);
    }
  }

  return (
    <div className="field">
      <span>{t('secBackupTitle')}</span>
      <p className="hint">{t('secBackupNote')}</p>
      <form onSubmit={create} className="vault-form">
        <input type="password" className="vault-input" dir="ltr" aria-label={t('secBackupPassword')} placeholder={t('secBackupPassword')} value={backupPassword} onChange={(e) => setBackupPassword(e.target.value)} />
        <input type="password" className="vault-input" dir="ltr" aria-label={t('secPasswordRepeat')} placeholder={t('secPasswordRepeat')} value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        <button type="submit" className="btn" disabled={backupPassword.length < VAULT_MIN_CHARS || repeat !== backupPassword}>{t('secCreateBackup')}</button>
      </form>

      <span>{t('secRestoreTitle')}</span>
      {backups.length === 0 ? (
        <p className="hint">{t('secNoBackups')}</p>
      ) : (
        <form onSubmit={open} className="vault-form">
          <label className="select-row">
            {t('secPickBackup')}
            <select value={file} onChange={(e) => setFile(e.target.value)} dir="ltr">
              {backups.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
          <input type="password" className="vault-input" dir="ltr" aria-label={t('secBackupPassword')} placeholder={t('secBackupPassword')} value={openPassword} onChange={(e) => setOpenPassword(e.target.value)} />
          <button type="submit" className="btn" disabled={file === '' || openPassword === ''}>{t('secOpenBackup')}</button>
        </form>
      )}

      {conflicts && (
        <div className="vault-form">
          {conflicts.length > 0 && (
            <>
              <p className="hint">{t('secConflictTitle')}</p>
              {conflicts.map((name) => (
                <label key={name} className="select-row">
                  <span dir="ltr">{name}</span>
                  <select value={choices[name] ?? 'keep'} onChange={(e) => setChoices({ ...choices, [name]: e.target.value as 'keep' | 'backup' })}>
                    <option value="keep">{t('secKeepCurrent')}</option>
                    <option value="backup">{t('secUseBackup')}</option>
                  </select>
                </label>
              ))}
              <button type="button" className="btn" onClick={() => setChoices(Object.fromEntries(conflicts.map((n) => [n, 'backup' as const])))}>
                {t('secApplyAll')}
              </button>
            </>
          )}
          <button type="button" className="btn primary" onClick={() => void apply()}>{t('secApply')}</button>
          <button type="button" className="btn link" onClick={() => setConflicts(null)}>{t('secCancel')}</button>
        </div>
      )}
    </div>
  );
}
