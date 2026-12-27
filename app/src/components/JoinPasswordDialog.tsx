import { useState } from 'react';
import type { FormEvent } from 'react';
import { useSettings } from '../settings';
import { Modal } from './Modal';

interface Props {
  channelName: string;
  onJoin: (password: string) => void;
  onClose: () => void;
}

/** Asks for the password of a locked voice channel before joining it. */
export function JoinPasswordDialog({ channelName, onJoin, onClose }: Props) {
  const { t } = useSettings();
  const [password, setPassword] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!password) return;
    onJoin(password);
  };

  return (
    <Modal
      glass
      title={`${t('joinPasswordTitle')} · ${channelName}`}
      onClose={onClose}
      footer={
        <>
          <button type="submit" form="join-password-form" className="btn primary" disabled={!password}>
            {t('joinButton')}
          </button>
          <button type="button" className="btn ghost" onClick={onClose}>
            {t('cancel')}
          </button>
        </>
      }
    >
      <form id="join-password-form" className="form" onSubmit={submit}>
        <p className="hint">{t('joinPasswordHint')}</p>
        <label className="field">
          <span>{t('joinPasswordLabel')}</span>
          <input
            type="password"
            dir="ltr"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
          />
        </label>
      </form>
    </Modal>
  );
}
