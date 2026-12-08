import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Bell, ImagePlus, MessageCircle, MoreVertical, Plus, Search, Settings, Sparkles, X } from 'lucide-react';
import { getVersion } from '@tauri-apps/api/app';
import { useSettings } from '../settings';
import type { UserStatus } from '../settings';
import type { ServerConfig, ServerState } from '../types';
import { Avatar } from './Avatar';
import { CHANGELOG } from '../lib/changelog';
import { useWhatsNew } from '../lib/whatsNew';
import { WhatsNewDialog } from './WhatsNewDialog';
import { loadProfile, saveProfile, readPicture, readBanner } from '../lib/profile';
import { BANNER_PRESETS, bannerCss } from '../lib/banners';
import { avatarColor, initial } from '../lib/util';
import type { Profile } from '../lib/profile';

type Filter = 'all' | 'online' | 'offline';

interface Props {
  servers: ServerState[];
  onOpen: (id: string) => void;
  onConnect: (server: ServerState) => void;
  onAdd: () => void;
  onEdit: (config: ServerConfig) => void;
  onRemove: (id: string) => void;
  nickname: string;
  onSettings: () => void;
  onRename: (name: string) => void;
  onOpenPrivate: () => void;
  pmUnread: number;
  /** Our own picture changed (undefined = removed). */
  onPictureChange: (picture?: string) => void;
}

/** Colour of the status ring and the status dot. */
function toneOf(status: ServerState['status']): string {
  if (status === 'connected') return '#38d39a';
  if (status === 'connecting') return '#6d8dff';
  if (status === 'error') return '#ff6b68';
  return '#f5b84d';
}

/** A stable gradient per server, so each icon keeps its colours. */
const GRADIENTS = [
  'linear-gradient(135deg,#6d8dff,#4f7cff)',
  'linear-gradient(135deg,#38d39a,#1fa67a)',
  'linear-gradient(135deg,#9b6bff,#6d8dff)',
  'linear-gradient(135deg,#f5b84d,#e0892b)',
  'linear-gradient(135deg,#ff6b68,#d9485a)',
  'linear-gradient(135deg,#4fc3f7,#2a8fd6)',
];

function gradientFor(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}

/** Shown once after the app is updated: the new version and what changed. */
function UpdateBanner() {
  const { t, lang } = useSettings();
  const [version, setVersion] = useState('');
  const [show, setShow] = useState(false);

  useEffect(() => {
    getVersion()
      .then((v) => {
        setVersion(v);
        let seen: string | null = null;
        try {
          seen = localStorage.getItem('hamseda.seenVersion');
        } catch {
          seen = null;
        }
        if (seen !== v) setShow(true);
      })
      .catch(() => setVersion(''));
  }, []);

  if (!show || !version) return null;
  const notes = CHANGELOG[version]?.[lang === 'fa' ? 'fa' : 'en'] ?? [];

  const dismiss = () => {
    try {
      localStorage.setItem('hamseda.seenVersion', version);
    } catch {
      /* storage blocked: the banner may show again next time */
    }
    setShow(false);
  };

  return (
    <section className="srv-welcome">
      <div className="srv-welcome-icon">
        <Sparkles size={22} />
      </div>
      <div className="srv-welcome-body">
        <h2>
          {t('updWelcome')} <span dir="ltr">{version}</span>
        </h2>
        {notes.length > 0 && (
          <ul>
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" className="btn small primary" onClick={dismiss}>
        {t('updGot')}
      </button>
    </section>
  );
}

/** Full profile page: redesigned to match the profile mockup (overview / friends / settings). */
function ProfilePage({
  nickname,
  onRename,
  onPictureChange,
  onBack,
  onSettings,
}: {
  nickname: string;
  onRename: (name: string) => void;
  onPictureChange: (picture?: string) => void;
  onBack: () => void;
  onSettings: () => void;
}) {
  const { t, status, setStatus } = useSettings();
  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const [draftName, setDraftName] = useState(nickname);
  const [picError, setPicError] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);
  const [bannerError, setBannerError] = useState(false);
  const [tab, setTab] = useState<'overview' | 'friends' | 'settings'>('overview');
  const [toggles, setToggles] = useState({ online: true, dms: true, share: false });
  const bioLeft = 160 - profile.bio.length;

  const updateProfile = (next: Profile) => {
    setProfile(next);
    saveProfile(next);
  };
  const pickBanner = async (file: File | undefined) => {
    if (!file) return;
    try {
      const banner = await readBanner(file);
      setBannerError(false);
      updateProfile({ ...profile, banner });
    } catch {
      setBannerError(true);
    }
  };
  const saveName = () => {
    const name = draftName.trim();
    if (!name || name === nickname) {
      setDraftName(nickname);
      return;
    }
    onRename(name);
  };
  const pickPicture = async (file: File | undefined) => {
    if (!file) return;
    try {
      const picture = await readPicture(file);
      setPicError(false);
      updateProfile({ ...profile, picture });
      onPictureChange(picture);
    } catch {
      setPicError(true);
    }
  };
  const statuses: { id: UserStatus; label: string; color: string }[] = [
    { id: 'online', label: t('statusOnline'), color: '#38d39a' },
    { id: 'idle', label: t('statusIdle'), color: '#f5b84d' },
    { id: 'dnd', label: t('statusDnd'), color: '#ff6b68' },
    { id: 'invisible', label: t('statusInvisible'), color: '#9aa1b2' },
  ];
  const current = statuses.find((s) => s.id === status) ?? statuses[0];
  const copyId = async () => {
    try { await navigator.clipboard.writeText(`ava://u/${nickname.toLowerCase()}`); } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const friends = [
    { name: 'Dryndel', status: 'online' as const, note: 'در حال بازی • Wow' },
    { name: 'motafa2', status: 'idle' as const, note: 'غیرفعال' },
    { name: 'cyrus1', status: 'offline' as const, note: 'آفلاین' },
    { name: 'BIGNIG', status: 'online' as const, note: 'آنلاین' },
  ];
  const statusColor = (s: string) => s === 'online' ? '#38d39a' : s === 'idle' ? '#f5b84d' : '#9aa1b2';

  return (
    <main className="srv-home srv-page">
      <header className="srv-page-head">
        <button type="button" className="srv-back" onClick={onBack}>
          <ArrowRight size={16} /> {t('profileBack')}
        </button>
        <h1>{t('srvProfile')}</h1>
      </header>

      <section className="srv-profile-card">
        {/* Banner */}
        <div
          className="srv-profile-banner"
          style={{ background: bannerCss(profile.banner) ?? `linear-gradient(135deg, ${avatarColor(nickname)}, var(--accent))` }}
        >
          <div className="srv-profile-banner-actions">
            <button type="button" className="srv-tool" onClick={() => bannerRef.current?.click()}>
              <ImagePlus size={15} /> {t('bannerUpload')}
            </button>
            <button type="button" className="srv-tool primary" onClick={onSettings}>
              <Settings size={15} /> {t('save')}
            </button>
          </div>
          <input
            ref={bannerRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              pickBanner(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>

        {/* Hero */}
        <div className="srv-profile-hero">
          <div className="srv-profile-avatar" onClick={() => fileRef.current?.click()} role="button" tabIndex={0} aria-label={t('profChoosePicture')}>
            <Avatar name={nickname} size={92} picture={profile.picture} />
            <span className="srv-profile-dot" style={{ background: current.color }} />
            <div className="srv-profile-avatar-overlay">
              <ImagePlus size={18} />
              <span>{t('profChoosePicture')}</span>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                pickPicture(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
          <div className="srv-profile-identity">
            <div className="srv-profile-name-row">
              <strong>{nickname}</strong>
              <span className="srv-profile-tag">#4821</span>
              <span className="srv-badge srv-badge-green">● {current.label}</span>
              <span className="srv-badge srv-badge-purple">Premium</span>
              <span className="srv-badge srv-badge-gold">★ سطح ۱۲</span>
            </div>
            <p className="srv-profile-bio">{profile.bio || '—'}</p>
            <div className="srv-profile-meta">
              <span>عضو از ۱۴۰۳/۰۷/۱۲</span>
              <span>•</span>
              <span>پلتفرم: Windows</span>
              <span>•</span>
              <span>منطقه: ایران</span>
            </div>
          </div>
        </div>
        {picError && <small className="srv-field-error">{t('profPictureError')}</small>}

        {/* Stats */}
        <div className="srv-profile-stats">
          <div className="srv-stat"><div className="srv-stat-v">1,284</div><div className="srv-stat-l">پیام ارسال‌شده</div></div>
          <div className="srv-stat"><div className="srv-stat-v">37</div><div className="srv-stat-l">دوستان</div></div>
          <div className="srv-stat"><div className="srv-stat-v">128h</div><div className="srv-stat-l">زمان در کانال صوتی</div></div>
          <div className="srv-stat"><div className="srv-stat-v">9</div><div className="srv-stat-l">نشان‌ها</div></div>
        </div>

        {/* Tabs */}
        <div className="srv-profile-tabs">
          <button type="button" className={tab === 'overview' ? 'on' : ''} onClick={() => setTab('overview')}>نمای کلی</button>
          <button type="button" className={tab === 'friends' ? 'on' : ''} onClick={() => setTab('friends')}>دوستان</button>
          <button type="button" className={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>تنظیمات</button>
        </div>

        {/* Content */}
        <div className="srv-profile-content">
          {tab === 'overview' && (
            <div className="srv-tabpane srv-profile-grid">
              <div className="srv-section">
                <h3><span className="srv-ic">📌</span> دربارهٔ من</h3>
                <p>{profile.bio || 'کاربر ava. علاقه‌مند به بازی‌های آنلاین، موسیقی و گفتگوی صوتی.'}</p>
                <div className="srv-tags">
                  <span className="srv-tag srv-tag-purple">🎮 Gamer</span>
                  <span className="srv-tag srv-tag-purple">🎵 Music</span>
                  <span className="srv-tag srv-tag-gold">🏆 Top Voice</span>
                </div>
              </div>
              <div className="srv-section">
                <h3><span className="srv-ic">🔗</span> شناسهٔ کاربر</h3>
                <div className="srv-idbox">
                  <span>ava://u/{nickname.toLowerCase()}</span>
                  <button type="button" onClick={copyId}>{copied ? 'کپی شد' : 'کپی'}</button>
                </div>
                <div style={{ marginTop: 12 }}>
                  <span className="srv-profile-label" style={{ display: 'block', marginBottom: 8 }}>وضعیت</span>
                  <div className="srv-status-picker" role="radiogroup" aria-label={t('status')}>
                    {statuses.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        role="radio"
                        aria-checked={status === s.id}
                        className={`srv-sp-item ${status === s.id ? 'on' : ''}`}
                        onClick={() => setStatus(s.id)}
                      >
                        <span className="srv-sp-dot" style={{ background: s.color, boxShadow: `0 0 0 4px ${s.color}33` }} />
                        <span className="srv-sp-text">
                          <strong>{s.label}</strong>
                          <small>{
                            s.id === 'online' ? 'دیگران می‌بینند که حاضرید.' :
                            s.id === 'idle' ? 'مدتی است فعالیت نداشته‌اید.' :
                            s.id === 'dnd' ? 'اعلان‌ها بی‌صدا می‌شوند.' :
                            'برای دیگران آفلاین نشان داده می‌شوید.'
                          }</small>
                        </span>
                        <span className="srv-sp-check">✓</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'friends' && (
            <div className="srv-tabpane srv-section">
              <h3><span className="srv-ic">👥</span> دوستان</h3>
              <div className="srv-friends">
                {friends.map((f) => (
                  <div key={f.name} className="srv-friend">
                    <div className="srv-friend-av">{f.name[0]}<span className="srv-friend-dot" style={{ background: statusColor(f.status) }} /></div>
                    <div>
                      <div className="srv-friend-name">{f.name}</div>
                      <div className="srv-friend-status">{f.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="srv-tabpane srv-profile-edit">
              <label className="srv-field">
                <span>{t('profName')}</span>
                <div className="srv-field-row">
                  <input
                    value={draftName}
                    maxLength={30}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveName()}
                  />
                  <button type="button" className="btn small" onClick={saveName} disabled={!draftName.trim() || draftName.trim() === nickname}>
                    {t('save')}
                  </button>
                </div>
              </label>

              <label className="srv-field">
                <span>
                  {t('profBio')} <small>{bioLeft}</small>
                </span>
                <textarea
                  value={profile.bio}
                  maxLength={160}
                  rows={3}
                  onChange={(e) => updateProfile({ ...profile, bio: e.target.value })}
                />
              </label>

              <div className="srv-profile-banner-edit">
                <span className="srv-profile-label">{t('bannerTitle')}</span>
                <div
                  className="srv-banner-preview"
                  style={{ background: bannerCss(profile.banner) ?? `linear-gradient(135deg, ${avatarColor(nickname)}, var(--accent))` }}
                />
                <div className="srv-banner-grid" role="radiogroup" aria-label={t('bannerTitle')}>
                  {BANNER_PRESETS.map((b, i) => (
                    <button
                      key={b.id}
                      type="button"
                      role="radio"
                      aria-checked={profile.banner === b.id}
                      className={profile.banner === b.id ? 'on' : ''}
                      style={{ background: b.css }}
                      title={String(i + 1)}
                      onClick={() => updateProfile({ ...profile, banner: b.id })}
                    />
                  ))}
                  <button type="button" className="srv-banner-upload" onClick={() => bannerRef.current?.click()}>
                    <ImagePlus size={15} /> {t('bannerUpload')}
                  </button>
                  <input
                    ref={bannerRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      pickBanner(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>
                <small className="srv-banner-hint">{t('bannerHint')}</small>
                {profile.banner && (
                  <button type="button" className="srv-tool" onClick={() => updateProfile({ ...profile, banner: undefined })}>
                    <X size={15} /> {t('bannerRemove')}
                  </button>
                )}
                {bannerError && <small className="srv-field-error">{t('profPictureError')}</small>}
              </div>

              <div style={{ marginTop: 4 }}>
                <span className="srv-profile-label" style={{ display: 'block', marginBottom: 8 }}>وضعیت</span>
                <div className="srv-status-picker" role="radiogroup" aria-label={t('status')}>
                  {statuses.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={status === s.id}
                      className={`srv-sp-item ${status === s.id ? 'on' : ''}`}
                      onClick={() => setStatus(s.id)}
                    >
                      <span className="srv-sp-dot" style={{ background: s.color, boxShadow: `0 0 0 4px ${s.color}33` }} />
                      <span className="srv-sp-text">
                        <strong>{s.label}</strong>
                        <small>{
                          s.id === 'online' ? 'دیگران می‌بینند که حاضرید.' :
                          s.id === 'idle' ? 'مدتی است فعالیت نداشته‌اید.' :
                          s.id === 'dnd' ? 'اعلان‌ها بی‌صدا می‌شوند.' :
                          'برای دیگران آفلاین نشان داده می‌شوید.'
                        }</small>
                      </span>
                      <span className="srv-sp-check">✓</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="srv-profile-row">
                <span className="srv-profile-label">تنظیمات حریم خصوصی</span>
                <div className="srv-toggles">
                  {[
                    { k: 'online' as const, l: 'نمایش وضعیت آنلاین' },
                    { k: 'dms' as const, l: 'پیام‌های مستقیم' },
                    { k: 'share' as const, l: 'اشتراک صفحه' },
                  ].map((tg) => (
                    <label key={tg.k} className="srv-toggle-row">
                      <span>{tg.l}</span>
                      <span
                        className={`srv-switch ${toggles[tg.k] ? 'on' : ''}`}
                        onClick={() => setToggles((p) => ({ ...p, [tg.k]: !p[tg.k] }))}
                        role="switch"
                        aria-checked={toggles[tg.k]}
                        tabIndex={0}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="srv-profile-row">
                <button type="button" className="srv-tool" onClick={onSettings}>
                  <Settings size={15} /> {t('settings')}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

/** Home screen: the update notice, the list of saved servers and a link to your profile. */
export function ServerHome({
  servers,
  onOpen,
  onConnect,
  onAdd,
  onEdit,
  onRemove,
  nickname,
  onSettings,
  onRename,
  onOpenPrivate,
  pmUnread,
  onPictureChange,
}: Props) {
  const { t } = useSettings();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState<'home' | 'profile'>('home');
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [confirmFor, setConfirmFor] = useState<string | null>(null);
  const whatsNew = useWhatsNew();
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  // The dialog marks the next-to-read items as new, so it keeps the value from before opening.
  const [seenAtOpen, setSeenAtOpen] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  // The saved profile picture; read again each time we come back from the profile page.
  const picture = useMemo(() => loadProfile().picture, [page]);

  // Ctrl+K puts the cursor in the search box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // A click anywhere else closes the card menu.
  useEffect(() => {
    if (!menuFor) return;
    const close = () => {
      setMenuFor(null);
      setConfirmFor(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuFor]);

  const connectedCount = servers.filter((s) => s.status === 'connected').length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return servers.filter((s) => {
      if (filter === 'online' && s.status !== 'connected') return false;
      if (filter === 'offline' && s.status === 'connected') return false;
      if (!q) return true;
      return s.config.name.toLowerCase().includes(q) || s.config.address.toLowerCase().includes(q);
    });
  }, [servers, query, filter]);

  if (page === 'profile') {
    return (
      <ProfilePage
        nickname={nickname}
        onRename={onRename}
        onPictureChange={onPictureChange}
        onBack={() => setPage('home')}
        onSettings={onSettings}
      />
    );
  }

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: t('srvAll') },
    { id: 'online', label: t('srvOnline') },
    { id: 'offline', label: t('srvOffline') },
  ];

  return (
    <main className="srv-home">
      <UpdateBanner />
      {whatsNewOpen && (
        <WhatsNewDialog seen={seenAtOpen} onClose={() => setWhatsNewOpen(false)} />
      )}

      <header className="srv-top">
        <div className="srv-title">
          <button type="button" className="srv-profile-btn" onClick={() => setPage('profile')} aria-label={t('srvProfile')} title={t('srvProfile')}>
            <Avatar name={nickname} size={42} picture={picture} />
          </button>
          <div>
            <div className="srv-eyebrow">{t('srvMy')}</div>
            <h1>
              {servers.length} {t('srvServers')}
            </h1>
            <div className="srv-sub">
              {connectedCount} {t('srvConnectedCount')}
            </div>
          </div>
          <div className="srv-title-actions">
            <button
              type="button"
              className="srv-icon-btn"
              onClick={() => {
                setSeenAtOpen(whatsNew.seen);
                whatsNew.markSeen();
                setWhatsNewOpen(true);
              }}
              aria-label={t('whatsNew')}
              title={t('whatsNew')}
            >
              <Bell size={17} />
              {whatsNew.unread > 0 && <span className="srv-icon-badge">{whatsNew.unread}</span>}
            </button>
            <button type="button" className="srv-icon-btn" onClick={onOpenPrivate} aria-label={t('privateChats')} title={t('privateChats')}>
              <MessageCircle size={17} />
              {pmUnread > 0 && <span className="srv-icon-badge">{pmUnread}</span>}
            </button>
            <button type="button" className="srv-icon-btn" onClick={onSettings} aria-label={t('settings')} title={t('settings')}>
              <Settings size={17} />
            </button>
            <button type="button" className="srv-add-btn" onClick={onAdd}>
              <Plus size={16} /> {t('addServer')}
            </button>
          </div>
        </div>

        <div className="srv-tools">
          <label className="srv-search">
            <Search size={15} />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('srvSearch')}
              aria-label={t('srvSearch')}
            />
            <kbd dir="ltr">Ctrl K</kbd>
          </label>
          <div className="srv-seg" role="radiogroup" aria-label={t('srvMy')}>
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={filter === f.id}
                className={filter === f.id ? 'on' : ''}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="srv-grid">
        {shown.map((s) => {
          const tone = toneOf(s.status);
          const open = menuFor === s.config.id;
          // A blank name falls back to the address, so the card is never empty.
          const label = s.config.name.trim() || s.config.address;
          return (
            <div
              key={s.config.id}
              className="srv-card"
              style={{ ['--c' as string]: tone, ['--grad' as string]: gradientFor(s.config.id) }}
            >
              <button
                type="button"
                className="srv-more"
                aria-label={t('srvMenu')}
                aria-expanded={open}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmFor(null);
                  setMenuFor(open ? null : s.config.id);
                }}
              >
                <MoreVertical size={14} />
              </button>
              {open && (
                <ul className="srv-menu" role="menu" onMouseDown={(e) => e.stopPropagation()}>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuFor(null);
                        onEdit(s.config);
                      }}
                    >
                      {t('srvEdit')}
                    </button>
                  </li>
                  <li role="none">
                    <button
                      type="button"
                      role="menuitem"
                      className="danger"
                      onClick={() => {
                        if (confirmFor !== s.config.id) {
                          setConfirmFor(s.config.id);
                          return;
                        }
                        setMenuFor(null);
                        setConfirmFor(null);
                        onRemove(s.config.id);
                      }}
                    >
                      {confirmFor === s.config.id ? t('srvRemoveConfirm') : t('srvRemove')}
                    </button>
                  </li>
                </ul>
              )}

              <div className="srv-avatar-wrap">
                <div className="srv-avatar">{initial(label)}</div>
                <span className="srv-dot" />
              </div>
              <div className="srv-name" title={label}>
                {label}
              </div>
              <span className="srv-status">
                <i />
                {s.status === 'connected'
                  ? t('srvStateOn')
                  : s.status === 'connecting'
                    ? t('srvStateWait')
                    : s.status === 'error'
                      ? t('srvStateErr')
                      : t('srvStateOff')}
              </span>
              {s.status === 'connected' && (
                <button type="button" className="srv-btn enter" onClick={() => onOpen(s.config.id)}>
                  {t('srvEnter')}
                </button>
              )}
              {s.status === 'connecting' && (
                <button type="button" className="srv-btn" disabled>
                  {t('connecting')}
                </button>
              )}
              {s.status === 'disconnected' && (
                <button
                  type="button"
                  className="srv-btn primary"
                  onClick={() => {
                    onConnect(s);
                    onOpen(s.config.id);
                  }}
                >
                  {t('connect')}
                </button>
              )}
              {s.status === 'error' && (
                <button
                  type="button"
                  className="srv-btn"
                  onClick={() => {
                    onConnect(s);
                    onOpen(s.config.id);
                  }}
                >
                  {t('reconnect')}
                </button>
              )}
            </div>
          );
        })}

        {shown.length === 0 && servers.length > 0 && <p className="srv-none">{t('srvNone')}</p>}

        {servers.length === 0 && (
          <section className="srv-empty">
            <div className="srv-empty-icon">
              <Plus size={26} />
            </div>
            <h2>{t('srvEmptyTitle')}</h2>
            <p>{t('srvEmptyText')}</p>
            <button type="button" className="srv-add-btn" onClick={onAdd}>
              <Plus size={16} /> {t('addServer')}
            </button>
          </section>
        )}

        {servers.length > 0 && (
        <button type="button" className="srv-card srv-add-card" onClick={onAdd}>
          <span className="srv-plus">
            <Plus size={22} />
          </span>
          <span>{t('srvAddNew')}</span>
        </button>
        )}
      </div>
    </main>
  );
}