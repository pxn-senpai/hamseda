import { useState } from 'react';
import { Modal } from './Modal';
import { useSettings } from '../settings';

export type ChannelMode = 'create' | 'edit' | 'delete';

interface Props {
  mode: ChannelMode;
  /** The channel the action is about (its name is shown; for create it is the parent). */
  channelName: string;
  /** Current values, so editing starts from what the channel already has. */
  initialTopic?: string;
  hasPassword?: boolean;
  /** Current needed talk power (`channel_needed_talk_power`), for edit. */
  initialNeededTalkPower?: number;
  onClose: () => void;
  onConfirm: (values: { name: string; topic: string; password: string | null; neededTalkPower?: number }) => void;
}

/** Create, edit or delete a channel. The server decides if we are allowed to. */
export function ChannelDialog({
  mode,
  channelName,
  initialTopic = '',
  hasPassword = false,
  initialNeededTalkPower,
  onClose,
  onConfirm,
}: Props) {
  const { t } = useSettings();
  const [name, setName] = useState(mode === 'edit' ? channelName : '');
  const [topic, setTopic] = useState(mode === 'edit' ? initialTopic : '');
  const [password, setPassword] = useState('');
  const [clearPassword, setClearPassword] = useState(false);
  const [neededTalkPower, setNeededTalkPower] = useState(
    mode === 'edit' && initialNeededTalkPower !== undefined ? String(initialNeededTalkPower) : '',
  );

  const title =
    mode === 'create' ? `${t('chSubCreate')} · ${channelName}` : mode === 'edit' ? `${t('chEdit')} · ${channelName}` : `${t('chDelete')} · ${channelName}`;
  const canConfirm = mode === 'delete' || mode === 'edit' || name.trim().length > 0;

  const confirm = () => {
    if (!canConfirm) return;
    let pw: string | null = null;
    if (mode !== 'delete') {
      if (clearPassword) pw = '';
      else if (password) pw = password;
    }
    const powerText = neededTalkPower.trim();
    const power = mode === 'edit' && /^-?\d+$/.test(powerText) ? Number(powerText) : undefined;
    onConfirm({ name: name.trim(), topic: topic.trim(), password: pw, neededTalkPower: power });
    onClose();
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="button" className={`btn ${mode === 'delete' ? 'danger' : 'primary'}`} disabled={!canConfirm} onClick={confirm}>
            {t('modConfirm')}
          </button>
        </>
      }
    >
      {mode === 'delete' ? (
        <p>{t('chDeleteConfirm')}</p>
      ) : (
        <>
          <label className="field">
            <span>{mode === 'edit' ? t('chNewName') : t('chName')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus placeholder={mode === 'edit' ? channelName : undefined} />
          </label>
          <label className="field">
            <span>{t('chTopic')}</span>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200} />
          </label>
          <label className="field">
            <span>{t('chPassword')}</span>
            <input
              type="password"
              placeholder={mode === 'edit' && hasPassword ? t('chPasswordKeep') : undefined}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setClearPassword(false);
              }}
              maxLength={64}
              autoComplete="new-password"
            />
          </label>
          {mode === 'edit' && (
            <label className="field">
              <input type="checkbox" checked={clearPassword} onChange={(e) => setClearPassword(e.target.checked)} />
              <span>{t('chClearPassword')}</span>
            </label>
          )}
          {mode === 'edit' && (
            <label className="field">
              <span>{t('chNeededTalkPower')}</span>
              <input
                type="number"
                value={neededTalkPower}
                onChange={(e) => setNeededTalkPower(e.target.value)}
                placeholder="0"
                dir="ltr"
              />
            </label>
          )}
        </>
      )}
    </Modal>
  );
}
