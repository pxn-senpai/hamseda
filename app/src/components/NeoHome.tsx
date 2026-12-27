import { useMemo, useState } from 'react';
import { ArrowUpLeft, Bell, MessageCircle, Pencil, Plus, Search, Settings, Sparkles, Trash2 } from 'lucide-react';
import { useSettings } from '../settings';
import { formatNumber, hash, initial } from '../lib/util';
import type { ServerConfig, ServerState } from '../types';

interface Props {
  servers: ServerState[];
  nickname: string;
  pmUnread: number;
  onOpen: (id: string) => void;
  onConnect: (server: ServerState) => void;
  onAdd: () => void;
  onTryDemo: () => void;
  onEdit: (config: ServerConfig) => void;
  onRemove: (id: string) => void;
  onSettings: () => void;
  onOpenPrivate: () => void;
  onProfile: () => void;
  whatsNewUnread: number;
  onWhatsNew: () => void;
}

/** The home page of the "New" look: one big server to continue, and a numbered list of the rest. */
export function NeoHome({ servers, nickname, pmUnread, onOpen, onConnect, onAdd, onTryDemo, onEdit, onRemove, onSettings, onOpenPrivate, onProfile, whatsNewUnread, onWhatsNew }: Props) {
  const { t, lang } = useSettings();
  const [query, setQuery] = useState('');
  const [confirmFor, setConfirmFor] = useState<string | null>(null);

  const label = (s: ServerState) => s.config.name.trim() || s.config.address;
  const go = (s: ServerState) => {
    if (s.status === 'connected') onOpen(s.config.id);
    else if (s.status !== 'connecting') {
      onConnect(s);
      onOpen(s.config.id);
    }
  };
  const stateText = (s: ServerState) =>
    s.status === 'connected' ? t('srvStateOn') : s.status === 'connecting' ? t('srvStateWait') : s.status === 'error' ? t('srvStateErr') : t('srvStateOff');

  // The big card is the server that is already connected, else the first one.
  const featured = useMemo(() => servers.find((s) => s.status === 'connected') ?? servers[0], [servers]);
  const rest = useMemo(() => {
    const q = query.trim().toLowerCase();
    return servers
      .filter((s) => s !== featured)
      .filter((s) => !q || s.config.name.toLowerCase().includes(q) || s.config.address.toLowerCase().includes(q));
  }, [servers, featured, query]);
  const online = servers.filter((s) => s.status === 'connected').length;

  return (
    <main className="nh">
      <section className="nh-hero" style={featured ? ({ ['--nh-hue' as string]: hash(label(featured)) % 360 } as React.CSSProperties) : undefined}>
        {featured ? (
          <>
            <span className="nh-tag">{featured.status === 'connected' ? t('neoContinue') : t('neoLast')}</span>
            <h1 className="nh-big" dir="auto">{label(featured)}</h1>
            <p className="nh-addr" dir="ltr">{featured.config.address}:{featured.config.port}</p>
            <div className="nh-hero-foot">
              <span className={`nh-chip ${featured.status}`}>
                <i />
                {stateText(featured)}
              </span>
              <button type="button" className="nh-go" onClick={() => go(featured)} disabled={featured.status === 'connecting'}>
                <span>{featured.status === 'connected' ? t('srvEnter') : t('connect')}</span>
                <ArrowUpLeft size={26} />
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="nh-tag">{t('neoHello')} {nickname}</span>
            <h1 className="nh-big">{t('srvEmptyTitle')}</h1>
            <p className="nh-addr">{t('srvEmptyText')}</p>
            <ol className="nh-steps">
              <li>{t('stepAdd')}</li>
              <li>{t('stepJoin')}</li>
              <li>{t('stepTalk')}</li>
            </ol>
            <div className="nh-hero-foot">
              <button type="button" className="nh-go" onClick={onTryDemo}>
                <span>{t('tryDemo')}</span>
                <Sparkles size={24} />
              </button>
              <button type="button" className="nh-go ghost" onClick={onAdd}>
                <span>{t('addServer')}</span>
                <Plus size={24} />
              </button>
            </div>
          </>
        )}
      </section>

      <section className="nh-side">
        <header className="nh-bar">
          <button type="button" className="nh-me" onClick={onProfile} aria-label={t('srvProfile')}>
            <span>{initial(nickname)}</span>
            {nickname}
          </button>
          <div className="nh-tools">
            <button type="button" onClick={onWhatsNew} aria-label={t('whatsNew')} title={t('whatsNew')}>
              <Bell size={18} />
              {whatsNewUnread > 0 && <b>{whatsNewUnread}</b>}
            </button>
            <button type="button" onClick={onOpenPrivate} aria-label={t('privateChats')} title={t('privateChats')}>
              <MessageCircle size={18} />
              {pmUnread > 0 && <b>{pmUnread}</b>}
            </button>
            <button type="button" onClick={onSettings} aria-label={t('settings')} title={t('settings')}>
              <Settings size={18} />
            </button>
          </div>
        </header>

        <p className="nh-count">
          <b>{formatNumber(servers.length, lang)}</b> {lang === 'en' && servers.length === 1 ? t('srvServerOne') : t('srvServers')} ·{' '}
          <em>{formatNumber(online, lang)}</em> {t('srvConnectedCount')}
        </p>

        <label className="nh-search">
          <Search size={16} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('srvSearch')} aria-label={t('srvSearch')} />
        </label>

        <ol className="nh-list">
          {rest.map((s, i) => (
            <li key={s.config.id} className={`nh-row ${s.status}`}>
              <button type="button" className="nh-main" onClick={() => go(s)}>
                <span className="nh-num">{formatNumber(i + 2, lang).padStart(2, lang === 'fa' ? '۰' : '0')}</span>
                <span className="nh-names">
                  <strong dir="auto">{label(s)}</strong>
                  <small dir="ltr">{s.config.address}:{s.config.port}</small>
                </span>
                <span className={`nh-dot ${s.status}`} title={stateText(s)} />
                <ArrowUpLeft size={20} className="nh-arrow" />
              </button>
              <div className="nh-row-tools">
                <button type="button" onClick={() => onEdit(s.config)} aria-label={t('srvEdit')} title={t('srvEdit')}>
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  className={confirmFor === s.config.id ? 'danger' : ''}
                  onClick={() => (confirmFor === s.config.id ? onRemove(s.config.id) : setConfirmFor(s.config.id))}
                  onBlur={() => setConfirmFor(null)}
                  aria-label={t('srvRemove')}
                  title={confirmFor === s.config.id ? t('srvRemoveConfirm') : t('srvRemove')}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
          {rest.length === 0 && servers.length > 1 && <li className="nh-none">{t('srvNone')}</li>}
        </ol>

        {servers.length > 0 && (
          <button type="button" className="nh-add" onClick={onAdd}>
            <Plus size={18} /> {t('addServer')}
          </button>
        )}
      </section>
    </main>
  );
}
