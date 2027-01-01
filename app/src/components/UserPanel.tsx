import type { ReactNode } from 'react';
import { Headphones, HeadphoneOff, LocateFixed, Mic, MicOff, PhoneOff, Settings } from 'lucide-react';
import { useSettings } from '../settings';
import type { Client } from '../types';
import { Avatar } from './Avatar';

interface Props {
  nickname: string;
  self?: Client;
  /** False while connecting, disconnected or after an error. */
  connected?: boolean;
  channelName?: string;
  onToggleMic: () => void;
  onToggleDeaf: () => void;
  onSettings: () => void;
  /** Leaves the server. Shown while connected or connecting. */
  onLeave?: () => void;
  /** Extra button among the actions, e.g. screen sharing. */
  shareSlot?: ReactNode;
  /** Jumps back to the channel you are connected to. Shown only when you are viewing another channel. */
  onReturnToVoice?: () => void;
}

export function UserPanel({ nickname, self, connected = true, channelName, onToggleMic, onToggleDeaf, onSettings, onLeave, shareSlot, onReturnToVoice }: Props) {
  const { t, status } = useSettings();
  const statusLabel = {
    online: t('statusOnline'),
    idle: t('statusIdle'),
    dnd: t('statusDnd'),
    invisible: t('statusInvisible'),
  }[status];

  const disabled = !self;
  const micOff = Boolean(self?.inputMuted);
  const deaf = Boolean(self?.outputMuted);

  return (
    <div className="user-panel">
      <div className="user-id">
        <span className="avatar-wrap">
          <Avatar name={nickname} size={34} talking={self?.talking} />
          <i className={`dot ${connected ? status : 'offline'}`} />
        </span>
        <span className="user-text">
          <strong>{nickname}</strong>
          <small>{channelName ? `${t('inChannel')} ${channelName}` : connected ? statusLabel : t('disconnected')}</small>
        </span>
      </div>
      <div className="user-actions">
        <button
          className={`icon-btn mic${micOff ? ' danger' : ''}`}
          onClick={onToggleMic}
          disabled={disabled}
          title={disabled ? t('noSelf') : micOff ? t('unmute') : t('mute')}
          aria-label={micOff ? t('unmute') : t('mute')}
          aria-pressed={micOff}
        >
          {micOff ? <MicOff size={18} /> : <Mic size={18} />}
        </button>
        <button
          className={`icon-btn deaf${deaf ? ' danger' : ''}`}
          onClick={onToggleDeaf}
          disabled={disabled}
          title={disabled ? t('noSelf') : deaf ? t('undeafen') : t('deafen')}
          aria-label={deaf ? t('undeafen') : t('deafen')}
          aria-pressed={deaf}
        >
          {deaf ? <HeadphoneOff size={18} /> : <Headphones size={18} />}
        </button>
        {onReturnToVoice && (
          <button
            className="icon-btn return-voice"
            onClick={onReturnToVoice}
            title={t('returnToVoice')}
            aria-label={t('returnToVoice')}
          >
            <LocateFixed size={18} />
          </button>
        )}
        {shareSlot}
        <button className="icon-btn" onClick={onSettings} title={t('settings')} aria-label={t('settings')}>
          <Settings size={18} />
        </button>
        {onLeave && (
          <button
            className="icon-btn leave"
            onClick={onLeave}
            title={t('leaveServer')}
            aria-label={t('leaveServer')}
          >
            <PhoneOff size={18} />
            <span className="leave-label">{t('leaveShort')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
