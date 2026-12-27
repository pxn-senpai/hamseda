import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, ReactNode } from 'react';
import { Hash, Search, SendHorizontal, SmilePlus, Trash2, X, CornerUpLeft, Copy, Pin, MessageCircle, ChevronLeft, Paperclip, FolderDown, Volume2, Plus, Folder, Pencil, EyeOff, ArrowDown, MoreHorizontal, Users } from 'lucide-react';
import { addPad, loadPads, removePad, type PadClip } from '../lib/soundpad';
import { ContextMenu, type MenuEntry } from './ContextMenu';
import { useSettings } from '../settings';
import { formatDay, formatNumber, formatTime } from '../lib/util';
import type { Channel, ChatMessage, FileEntry } from '../types';
import { ClientAvatar } from './ClientAvatar';
import { Avatar } from './Avatar';
import { EmojiPicker } from './EmojiPicker';
import { GifPicker } from './GifPicker';
import { ServerWelcome } from './ServerWelcome';
import { appendedAfter, useStickToBottom } from '../lib/useStickToBottom';

/** A message that is only a link to a GIF from Giphy is shown as the picture. */
function gifUrl(text: string): string | null {
  const t = text.trim();
  if (/\s/.test(t) || !t.startsWith('https://')) return null;
  try {
    const u = new URL(t);
    return /(^|\.)giphy\.com$/.test(u.hostname) && /\.gif$/i.test(u.pathname) ? u.href : null;
  } catch {
    return null;
  }
}

/** A letter, digit or underscore: characters a nickname continues into. */
const WORD_CHAR = /[\p{L}\p{N}_]/u;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Where `@name` stands on its own in the text. "@Ali" is not a mention inside "@Alireza" or
 * "mail@ali.com", so the characters on both sides are checked too.
 */
function mentionRanges(text: string, name: string): [number, number][] {
  if (!name) return [];
  const re = new RegExp(`@${escapeRegExp(name)}`, 'giu');
  const ranges: [number, number][] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const start = match.index;
    const end = start + match[0].length;
    const before = start > 0 ? text[start - 1] : '';
    const after = end < text.length ? text[end] : '';
    if (!WORD_CHAR.test(before) && !WORD_CHAR.test(after)) ranges.push([start, end]);
    re.lastIndex = start + 1;
  }
  return ranges;
}

/** Is `name` mentioned in this text as a whole-word @name? */
export function mentions(text: string, name: string): boolean {
  return mentionRanges(text, name).length > 0;
}

/** Shows the text, with @name highlighted when it is you and search matches marked. */
const LINK = /(https?:\/\/[^\s<>"]+)/g;

/** A web address inside a message. A click copies it: the app cannot open a browser yet. */
function LinkChip({ url }: { url: string }) {
  const { t } = useSettings();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="msg-link"
      dir="ltr"
      title={t('copyLink')}
      onClick={() =>
        navigator.clipboard?.writeText(url).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        }, () => {})
      }
    >
      {copied ? t('copied') : url}
    </button>
  );
}

/** Plain text with its web addresses turned into link chips. */
function linked(text: string, key: string): ReactNode {
  return text.split(LINK).map((part, i) =>
    i % 2 ? <LinkChip key={`${key}-${i}`} url={part} /> : <span key={`${key}-${i}`}>{part}</span>,
  );
}

function Text({ text, name, highlight }: { text: string; name: string; highlight?: string }) {
  const needle = highlight?.trim().toLowerCase() ?? '';
  const marks: { start: number; end: number; kind: 'mention' | 'hit' }[] = mentionRanges(text, name).map(
    ([start, end]) => ({ start, end, kind: 'mention' as const }),
  );
  if (needle) {
    const lower = text.toLowerCase();
    let at = 0;
    let i = lower.indexOf(needle);
    while (i !== -1) {
      marks.push({ start: i, end: i + needle.length, kind: 'hit' });
      at = i + needle.length;
      i = lower.indexOf(needle, at);
    }
  }
  if (marks.length === 0) return <p dir="auto">{linked(text, 'all')}</p>;
  marks.sort((a, b) => a.start - b.start || b.end - a.end);
  const parts: ReactNode[] = [];
  let at = 0;
  for (const mark of marks) {
    if (mark.start < at) continue;
    if (mark.start > at) parts.push(<span key={`t${at}`}>{linked(text.slice(at, mark.start), `t${at}`)}</span>);
    parts.push(
      <mark key={`${mark.kind}${mark.start}`} className={mark.kind === 'mention' ? 'mention-tag' : 'search-hit'}>
        {text.slice(mark.start, mark.end)}
      </mark>,
    );
    at = mark.end;
  }
  if (at < text.length) parts.push(<span key="tail">{linked(text.slice(at), 'tail')}</span>);
  return <p dir="auto">{parts}</p>;
}

interface Reaction {
  count: number;
  mine: boolean;
}

interface Props {
  channel: Channel | null;
  /** Tells conversations apart, also two rooms with the same number on two servers. */
  conversationKey: string;
  /** Opens the member drawer (window widths where the list is not beside the chat). */
  onToggleMembers?: () => void;
  membersOpen?: boolean;
  /** People in the room that is shown, for the header (new look). */
  roomPeople?: { id: number; nickname: string }[];
  messages: ChatMessage[];
  selfId: number;
  /** Your own nickname, used to find @mentions. */
  selfName: string;
  canSend: boolean;
  onSend: (text: string) => void;
  /** Name of the person in a private conversation. When set, `channel` is null. */
  privateWith?: string;
  /** Removes one message of a private conversation from this computer. */
  onDeleteMessage?: (msgId: string) => void;
  /** Sends a file to the file area of this channel. */
  onSendFile?: (file: File) => void;
  /** Plays a sound-pad clip (base64 WAV) to the channel. */
  onPlayPad?: (data: string) => void;
  /** Downloads a file by name from the file area of this channel. */
  onFetchFile?: (name: string, path?: string) => void;
  /** The files in this channel's file area, and a request to refresh them. */
  files?: FileEntry[];
  onListFiles?: (path?: string) => void;
  /** First-connection welcome banner, shown under the channel header. */
  welcome?: { id: string; name: string };
  onWelcomeDone?: () => void;
  /** ServerQuery view: messages can be read but not sent. */
  readOnly?: boolean;
  /** Whether we are in this voice channel (false while only previewing it). */
  inChannel?: boolean;
  /** Joins the channel shown in the chat header. */
  onJoinChannel?: () => void;
}

/** The folder above `folder` (for example /a/b/ gives /a/). */
function parentFolder(folder: string): string {
  const parts = folder.split('/').filter(Boolean);
  parts.pop();
  return parts.length ? `/${parts.map((p) => `${p}/`).join('')}` : '/';
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** True on phone widths (matches the 680px breakpoint in the stylesheet). */
function narrowScreen(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 680px)').matches;
}

export function ChatArea({ channel, messages, selfId, selfName, canSend, onSend, privateWith, onDeleteMessage, onSendFile, onFetchFile, onPlayPad, files, onListFiles, conversationKey, onToggleMembers, membersOpen, roomPeople, welcome, onWelcomeDone, readOnly, inChannel, onJoinChannel }: Props) {
  const { t, lang, uiStyle } = useSettings();
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [panel, setPanel] = useState<'emoji' | 'gif' | 'file' | 'pad' | null>(null);
  const [folder, setFolder] = useState('/');
  // Ask the core for the file list each time the file panel opens.
  useEffect(() => {
    if (panel === 'file') onListFiles?.(folder);
  }, [panel]);
  const [pads, setPads] = useState<PadClip[]>([]);
  const [padPlaying, setPadPlaying] = useState<string | null>(null);
  const [padMsg, setPadMsg] = useState<string | null>(null);
  const padInput = useRef<HTMLInputElement>(null);
  const [fetchName, setFetchName] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const closePanel = useCallback(() => setPanel(null), []);

  // Reactions are kept on this computer only: TeamSpeak has no reaction message type.
  const [reactions, setReactions] = useState<Record<string, Record<string, Reaction>>>({});
  const [reactFor, setReactFor] = useState<string | null>(null);
  const closeReact = useCallback(() => setReactFor(null), []);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  // Two clicks on the trash icon delete a message (the first click arms it).
  const [armedMsg, setArmedMsg] = useState<string | null>(null);
  // Message the user is replying to (shown above the input).
  const [replyTo, setReplyTo] = useState<(typeof messages)[number] | null>(null);
  // Local-only changes: edits and hidden messages are shown on this screen only. Others still see the original text.
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(() => new Set());
  const [editedText, setEditedText] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const visible = useMemo(
    () =>
      messages
        .filter((m) => !hiddenIds.has(m.id))
        .map((m) => (editedText[m.id] !== undefined ? { ...m, text: editedText[m.id] } : m)),
    [messages, hiddenIds, editedText],
  );
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuEntry[] } | null>(null);

  // A new room or person starts with a clean search and no leftover file/sound-pad panel.
  useEffect(() => {
    setQuery('');
    setSearchOpen(false);
    setArmedMsg(null);
    setReplyTo(null);
    setMenu(null);
    setPanel(null);
    setFolder('/');
    setFetchName('');
    setPadMsg(null);
  }, [conversationKey]);

  // File and sound-pad panels close with Escape or a click outside the composer.
  useEffect(() => {
    if (panel !== 'file' && panel !== 'pad') return;
    const onDown = (e: MouseEvent) => {
      if (!(e.target as Element | null)?.closest?.('.composer')) setPanel(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setPanel(null);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [panel]);

  // Follow new messages only while the reader is at the bottom.
  const scroll = useStickToBottom(conversationKey, messages, selfId);

  // New look: the chat column can be folded away. The choice is remembered.
  const [chatOpen, setChatOpen] = useState(() => {
    try {
      return localStorage.getItem('hamseda.chatOpen') !== '0';
    } catch {
      return true;
    }
  });
  const [missed, setMissed] = useState(0);
  // What had already arrived, to count only messages that are new in this conversation.
  const seen = useRef({ key: conversationKey, lastId: messages.at(-1)?.id });
  useEffect(() => {
    document.documentElement.dataset.chat = chatOpen ? 'open' : 'closed';
    try {
      localStorage.setItem('hamseda.chatOpen', chatOpen ? '1' : '0');
    } catch {
      /* storage blocked: the choice is not remembered */
    }
    if (chatOpen) setMissed(0);
  }, [chatOpen]);
  useEffect(() => {
    const before = seen.current;
    seen.current = { key: conversationKey, lastId: messages.at(-1)?.id };
    if (before.key !== conversationKey) {
      setMissed(0);
      return;
    }
    const added = appendedAfter(messages, before.lastId).length;
    if (!chatOpen && added > 0) setMissed((n) => n + added);
  }, [messages, chatOpen, conversationKey]);
  useEffect(() => {
    if (uiStyle !== 'neo') return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setChatOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [uiStyle]);

  // Put text where the cursor is, then move the cursor after it.
  const insertText = (text: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? draft.length;
    const end = el?.selectionEnd ?? draft.length;
    setDraft(draft.slice(0, start) + text + draft.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + text.length, start + text.length);
    });
  };

  const toggleReaction = (msgId: string, emoji: string) => {
    setReactions((prev) => {
      const msg = prev[msgId] ?? {};
      const cur = msg[emoji] ?? { count: 0, mine: false };
      const mine = !cur.mine;
      const count = cur.count + (mine ? 1 : -1);
      const nextMsg = { ...msg };
      if (count <= 0) delete nextMsg[emoji];
      else nextMsg[emoji] = { count, mine };
      return { ...prev, [msgId]: nextMsg };
    });
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || !canSend) return;
    // TeamSpeak has no reply threads, so a reply is sent as a mention of the person.
    // A reply is sent as plain text with a short quote, so every TeamSpeak client can read it.
    onSend(replyTo ? `↪ ${replyTo.from.nickname}: «${replyTo.text.slice(0, 60)}» ${text}` : text);
    setReplyTo(null);
    setDraft('');
  };

  // Every action on a message: opened by right click, or by the "more" button (touch, keyboard).
  const openMenu = (m: ChatMessage, x: number, y: number) => {
    const local = t('localOnly');
    const items: MenuEntry[] = [
      { label: t('reply'), icon: <CornerUpLeft size={15} />, onSelect: () => { setReplyTo(m); inputRef.current?.focus(); } },
      { label: t('copyText'), icon: <Copy size={15} />, onSelect: () => navigator.clipboard?.writeText(m.text).catch(() => {}) },
      { label: t('copyMsgId'), icon: <Hash size={15} />, onSelect: () => navigator.clipboard?.writeText(m.id).catch(() => {}) },
      { label: t('react'), icon: <SmilePlus size={15} />, hint: local, onSelect: () => setReactFor(m.id) },
      ...(m.fromSelf || m.from.id === selfId
        ? [{ label: t('editMsg'), icon: <Pencil size={15} />, hint: local, onSelect: () => setEditing({ id: m.id, text: m.text }) }]
        : []),
      { label: t('hideMsg'), icon: <EyeOff size={15} />, hint: local, onSelect: () => setHiddenIds((prev) => new Set(prev).add(m.id)) },
      'sep',
      { label: t('pinMsg'), icon: <Pin size={15} />, disabled: true, hint: t('needsServer') },
    ];
    if (privateWith && onDeleteMessage) {
      items.push({ label: t('deleteMsg'), icon: <Trash2 size={15} />, hint: local, danger: true, onSelect: () => onDeleteMessage(m.id) });
    }
    setMenu({ x, y, items });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter makes a new line. Do not send while an IME is composing (Persian/Arabic keyboards).
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  };

  if (!channel && !privateWith) {
    return (
      <section className="chat">
        <div className="chat-empty">{t('noMessages')}</div>
      </section>
    );
  }

  const q = query.trim().toLowerCase();
  const shown = q ? visible.filter((m) => m.text.toLowerCase().includes(q)) : visible;

  return (
    <section className="chat">
      {uiStyle === 'neo' && (
        <button type="button" className="chat-fab" onClick={() => setChatOpen(true)} aria-label={t('chatOpen')} title={t('chatOpen') + ' (Ctrl+B)'}>
          <MessageCircle size={22} />
          {missed > 0 && <span className="chat-fab-badge">{missed > 99 ? '99+' : missed}</span>}
          <span className="chat-fab-label">{privateWith ?? channel?.name}</span>
        </button>
      )}
      <header className="chat-head">
        {uiStyle === 'neo' ? (
          <>
            <span className="chat-tile" aria-hidden="true">
              {privateWith ? <Avatar name={privateWith} size={40} /> : <Hash size={20} />}
            </span>
            <div className="chat-title">
              <strong><bdi>{privateWith ?? channel?.name}</bdi></strong>
              <small>
                {privateWith ? (
                  t('privateMessage')
                ) : (
                  <>
                    {roomPeople && roomPeople.length > 0 && (
                      <span className="title-count" title={roomPeople.map((c) => c.nickname).join('، ')}>
                        {formatNumber(roomPeople.length, lang)} {t('inRoomCount')}
                      </span>
                    )}
                    {channel?.topic && <bdi title={channel.topic}>{channel.topic}</bdi>}
                  </>
                )}
              </small>
            </div>
          </>
        ) : privateWith ? (
          <>
            <strong>{privateWith}</strong>
            <span className="topic">{t('privateMessage')}</span>
          </>
        ) : (
          <>
            <Hash size={20} />
            <strong>{channel?.name}</strong>
            {channel?.topic && <span className="topic" dir="auto">{channel.topic}</span>}
          </>
        )}
        <div className="chat-head-tools">
          {onToggleMembers && (
            <button
              type="button"
              className="icon-btn head-members"
              aria-label={t('members')}
              title={t('members')}
              aria-expanded={membersOpen}
              onClick={onToggleMembers}
            >
              <Users size={18} />
            </button>
          )}
          {uiStyle === 'neo' && (
            <button type="button" className="chat-fold" onClick={() => setChatOpen(false)} aria-label={t('chatClose')} title={t('chatClose') + ' (Ctrl+B)'}>
              <ChevronLeft size={18} />
            </button>
          )}
          {searchOpen ? (
            <label className="chat-search">
              <Search size={14} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('searchMessages')}
                autoFocus
                onKeyDown={(e) => e.key === 'Escape' && (setSearchOpen(false), setQuery(''))}
              />
              {q && <span className="search-count" aria-live="polite">{formatNumber(shown.length, lang)}</span>}
              <button
                type="button"
                className="icon-btn"
                aria-label={t('close')}
                onClick={() => {
                  setSearchOpen(false);
                  setQuery('');
                }}
              >
                <X size={14} />
              </button>
            </label>
          ) : (
            <button
              type="button"
              className="icon-btn"
              aria-label={t('searchMessages')}
              title={t('searchMessages')}
              onClick={() => setSearchOpen(true)}
            >
              <Search size={18} />
            </button>
          )}
        </div>
      </header>

      {welcome && onWelcomeDone && <ServerWelcome key={welcome.id} name={welcome.name} onDone={onWelcomeDone} />}

      <div className="chat-scroll" ref={scroll.ref} onScroll={scroll.onScroll} onLoad={scroll.onContentLoad}>
        {messages.length === 0 && (privateWith ? (
          <div className="chat-start private">
            <Avatar name={privateWith} size={48} />
            <h3>{privateWith}</h3>
            <p>{t('privateBeginning')}</p>
          </div>
        ) : (
          <div className="chat-start">
            <div className="cs-icon">
              <Hash size={22} />
            </div>
            <h3>{channel?.name}</h3>
            <p>{t('beginning')}</p>
          </div>
        ))}

        {visible.length > 0 && shown.length === 0 && <p className="chat-none">{t('noSearchResults')}</p>}

        {shown.map((m, i) => {
          const prev = shown[i - 1];
          const newDay = !prev || formatDay(prev.ts, lang) !== formatDay(m.ts, lang);
          // Same sender within 5 minutes: show as a continuation without repeating the name.
          const grouped = !newDay && prev && prev.from.id === m.from.id && m.ts - prev.ts < 5 * 60_000;
          const mentioned = mentions(m.text, selfName) && !m.fromSelf && m.from.id !== selfId;
          const msgReactions = reactions[m.id] ?? {};
          return (
            <div key={m.id}>
              {newDay && <div className="day-sep"><span>{formatDay(m.ts, lang)}</span></div>}
              <article
                className={`msg${grouped ? ' grouped' : ''}${m.fromSelf || m.from.id === selfId ? ' mine' : ''}${mentioned ? ' mention' : ''}`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  openMenu(m, e.clientX, e.clientY);
                }}
              >
                {grouped ? (
                  <time className="msg-time-side">{formatTime(m.ts, lang)}</time>
                ) : (
                  <ClientAvatar clientId={m.from.id} name={m.from.nickname} size={38} />
                )}
                <div className="msg-main">
                  {!grouped && (
                    <header>
                      <strong>{m.from.nickname}</strong>
                      <time>{formatTime(m.ts, lang)}</time>
                    </header>
                  )}
                  {/* React escapes the text, so a message can never inject HTML. dir="auto" picks RTL or LTR per message. */}
                  {editing?.id === m.id ? (
                    <form
                      className="msg-edit"
                      onSubmit={(e) => {
                        e.preventDefault();
                        setEditedText((prev) => ({ ...prev, [m.id]: editing.text }));
                        setEditing(null);
                      }}
                    >
                      <input
                        autoFocus
                        value={editing.text}
                        onChange={(e) => setEditing({ id: m.id, text: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditing(null);
                        }}
                      />
                      <small>{t('editHint')}</small>
                    </form>
                  ) : gifUrl(m.text) ? (
                    <img className="msg-gif" src={gifUrl(m.text)!} alt="GIF" loading="lazy" />
                  ) : (
                    <Text text={m.text} name={selfName} highlight={q} />
                  )}
                  {editedText[m.id] !== undefined && editing?.id !== m.id && (
                    <small className="msg-edited">{t('editedTag')}</small>
                  )}
                  {Object.keys(msgReactions).length > 0 && (
                    <div className="reactions">
                      {Object.entries(msgReactions).map(([emoji, r]) => (
                        <button
                          key={emoji}
                          type="button"
                          className={`reaction${r.mine ? ' mine' : ''}`}
                          title={t('reactLocal')}
                          onClick={() => toggleReaction(m.id, emoji)}
                        >
                          {emoji} <span>{r.count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="msg-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={t('reply')}
                    title={t('reply')}
                    onClick={() => {
                      setReplyTo(m);
                      inputRef.current?.focus();
                    }}
                  >
                    <CornerUpLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`${t('react')} (${t('localOnly')})`}
                    title={`${t('react')} (${t('localOnly')})`}
                    onClick={() => setReactFor((cur) => (cur === m.id ? null : m.id))}
                  >
                    <SmilePlus size={16} />
                  </button>
                  {privateWith && onDeleteMessage && (
                    <button
                      type="button"
                      className={`icon-btn msg-del${armedMsg === m.id ? ' armed' : ''}`}
                      aria-label={armedMsg === m.id ? t('deleteConfirm') : `${t('deleteMsg')} (${t('localOnly')})`}
                      title={armedMsg === m.id ? t('deleteConfirm') : `${t('deleteMsg')} (${t('localOnly')})`}
                      onClick={() => {
                        if (armedMsg === m.id) {
                          setArmedMsg(null);
                          onDeleteMessage(m.id);
                        } else {
                          setArmedMsg(m.id);
                        }
                      }}
                      onBlur={() => setArmedMsg((cur) => (cur === m.id ? null : cur))}
                    >
                      {armedMsg === m.id ? t('deleteConfirm') : <Trash2 size={15} />}
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn msg-more"
                    aria-label={t('msgMore')}
                    title={t('msgMore')}
                    aria-haspopup="menu"
                    onClick={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      openMenu(m, r.left, r.bottom + 4);
                    }}
                  >
                    <MoreHorizontal size={16} />
                  </button>
                </div>
                {reactFor === m.id && (
                  <div className="react-anchor">
                    <EmojiPicker
                      onPick={(emoji) => {
                        toggleReaction(m.id, emoji);
                        closeReact();
                      }}
                      onClose={closeReact}
                    />
                  </div>
                )}
              </article>
            </div>
          );
        })}
      </div>

      <div className="jump-anchor">
        {scroll.away && (
          <button type="button" className={`jump-latest${scroll.unread ? ' has-new' : ''}`} onClick={scroll.toBottom}>
            <ArrowDown size={15} />
            {scroll.unread ? `${scroll.unread} ${t('newMessages')}` : t('jumpLatest')}
          </button>
        )}
        <span className="sr-only" role="status">
          {scroll.unread ? `${scroll.unread} ${t('newMessages')}` : ''}
        </span>
      </div>

      {!privateWith && channel && !readOnly && !inChannel && onJoinChannel && (
        <div className="join-bar" role="status">
          <span>{channel.password ? t('joinChannelLockedHint') : t('joinChannelHint')}</span>
          <button type="button" className="btn small primary" onClick={onJoinChannel}>
            {channel.password ? t('joinWithPassword') : t('joinChannel')}
          </button>
        </div>
      )}

      <form className="composer" onSubmit={submit}>
        {replyTo && (
          <div className="reply-bar" role="status">
            <span className="reply-bar-line" />
            <div className="reply-bar-text">
              <b>
                {t('replyTo')} {replyTo.from.nickname}
              </b>
              <p dir="auto">{replyTo.text}</p>
            </div>
            <button type="button" className="icon-btn" aria-label={t('replyCancel')} title={t('replyCancel')} onClick={() => setReplyTo(null)}>
              <X size={16} />
            </button>
          </div>
        )}
        {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />}
        {panel === 'emoji' && <EmojiPicker onPick={(e) => insertText(e)} onClose={closePanel} />}
        {panel === 'file' && (
          <div className="file-panel" role="group" aria-label={t('fileTitle')}>
            <div className="panel-head">
              <b>{t('fileTitle')}</b>
              <button type="button" className="icon-btn" aria-label={t('closeLabel')} title={t('closeLabel')} onClick={closePanel}>
                <X size={15} />
              </button>
            </div>
            <div className="file-crumb">
              {folder !== '/' && (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t('fileUp')}
                  title={t('fileUp')}
                  onClick={() => {
                    const up = parentFolder(folder);
                    setFolder(up);
                    onListFiles?.(up);
                  }}
                >
                  ↑
                </button>
              )}
              <span dir={folder === '/' ? undefined : 'ltr'}>{folder === '/' ? t('fileRoot') : folder}</span>
            </div>
            {files && files.length > 0 ? (
              <ul className="file-list">
                {files.map((f) => (
                  <li key={f.name}>
                    {f.isFile ? (
                      <button
                        type="button"
                        onClick={() => {
                          onFetchFile?.(f.name, folder);
                          setPanel(null);
                        }}
                        disabled={!onFetchFile}
                      >
                        <span className="file-name-text" dir="auto">{f.name}</span>
                        <em>{formatSize(f.size)}</em>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const next = `${folder}${f.name}/`;
                          setFolder(next);
                          onListFiles?.(next);
                        }}
                      >
                        <span className="file-name-text" dir="auto"><Folder size={14} /> {f.name}</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="file-empty">{t('fileNone')}</p>
            )}
            <input
              className="file-name"
              value={fetchName}
              onChange={(e) => setFetchName(e.target.value)}
              placeholder={t('fileNamePh')}
              dir="auto"
            />
            <button
              type="button"
              className="icon-btn"
              disabled={!fetchName.trim() || !onFetchFile}
              aria-label={t('fileGet')}
              title={t('fileGet')}
              onClick={() => {
                onFetchFile?.(fetchName.trim(), folder);
                setFetchName('');
                setPanel(null);
              }}
            >
              <FolderDown size={18} />
            </button>
          </div>
        )}
        {panel === 'pad' && (
          <div className="pad-panel" role="group" aria-label={t('padTitle')}>
            <div className="pad-head">
              <b>{t('padTitle')}</b>
              <button type="button" className="pad-add" onClick={() => padInput.current?.click()}>
                <Plus size={15} /> {t('padAdd')}
              </button>
              <button type="button" className="icon-btn pad-close" aria-label={t('closeLabel')} title={t('closeLabel')} onClick={closePanel}>
                <X size={15} />
              </button>
              <input
                ref={padInput}
                type="file"
                accept=".wav,audio/wav"
                hidden
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const res = await addPad(file);
                  if (res.ok) {
                    setPads(loadPads());
                    setPadMsg(null);
                  } else {
                    setPadMsg(t(res.reason === 'big' ? 'padBig' : res.reason === 'full' ? 'padFull' : res.reason === 'type' ? 'padType' : 'padSave'));
                  }
                }}
              />
            </div>
            {padMsg && <p className="pad-msg" role="status">{padMsg}</p>}
            {pads.length === 0 ? (
              <p className="pad-empty">{t('padEmpty')}</p>
            ) : (
              <div className="pad-grid">
                {pads.map((c, i) => (
                  <div key={c.id} className={`pad-tile${padPlaying === c.id ? ' live' : ''}`}>
                    <button
                      type="button"
                      className="pad-play"
                      disabled={!onPlayPad}
                      title={c.name}
                      aria-label={`${t('padPlayed')}: ${c.name}`}
                      onClick={() => {
                        onPlayPad?.(c.data);
                        setPadPlaying(c.id);
                        window.setTimeout(() => setPadPlaying((p) => (p === c.id ? null : p)), Math.max(300, c.seconds * 1000));
                      }}
                    >
                      <Volume2 size={16} />
                      <span>{c.name}</span>
                    </button>
                    <small>
                      {i + 1} · {c.seconds ? `${c.seconds}s` : ''}
                    </small>
                    <button
                      type="button"
                      className="pad-del"
                      aria-label={t('padRemove')}
                      title={t('padRemove')}
                      onClick={() => setPads(removePad(c.id))}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {panel === 'gif' && (
          <GifPicker
            onPick={(url) => {
              onSend(url);
              setPanel(null);
            }}
            onClose={closePanel}
          />
        )}
        {!privateWith && onSendFile && (
          <button
            type="button"
            className="icon-btn"
            aria-label={t('fileSend')}
            title={t('fileSend')}
            disabled={!canSend}
            onClick={() => fileInput.current?.click()}
          >
            <Paperclip size={18} />
          </button>
        )}
        {!privateWith && onPlayPad && (
          <button
            type="button"
            className="icon-btn"
            aria-label={t('padOpen')}
            title={t('padOpen')}
            disabled={!canSend}
            onClick={() => {
              if (panel !== 'pad') setPads(loadPads());
              setPanel((p) => (p === 'pad' ? null : 'pad'));
            }}
          >
            <Volume2 size={18} />
          </button>
        )}
        {!privateWith && onFetchFile && (
          <button
            type="button"
            className="icon-btn"
            aria-label={t('fileGet')}
            title={t('fileGet')}
            disabled={!canSend}
            onClick={() => setPanel((p) => (p === 'file' ? null : 'file'))}
          >
            <FolderDown size={18} />
          </button>
        )}
        <input
          ref={fileInput}
          type="file"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) onSendFile?.(file);
          }}
        />
        <button
          type="button"
          className="icon-btn"
          aria-label={t('emoji')}
          title={t('emoji')}
          disabled={!canSend}
          onClick={() => setPanel((p) => (p === 'emoji' ? null : 'emoji'))}
        >
          <SmilePlus size={18} />
        </button>
        <button
          type="button"
          className="gif-btn"
          aria-label={t('gif')}
          title={t('gif')}
          disabled={!canSend}
          onClick={() => setPanel((p) => (p === 'gif' ? null : 'gif'))}
        >
          GIF
        </button>
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={
            canSend
              ? privateWith
                ? `${t('privateTo')} ${privateWith}`
                : // On a phone the box is narrow: a short hint avoids a placeholder that wraps mid-word.
                  narrowScreen()
                  ? t('chatPlaceholder')
                  : `${t('chatPlaceholder')} \u2068#${channel?.name}\u2069`
              : readOnly
                ? t('chatReadOnlyQuery')
                : t('chatReadOnly')
          }
          disabled={!canSend}
          rows={1}
          maxLength={1000}
          // Empty box: follow the page direction so the placeholder reads right-to-left in Persian.
          dir={draft ? 'auto' : document.documentElement.dir || 'auto'}
          aria-label={t('chatPlaceholder')}
        />
        <button className="icon-btn send" type="submit" disabled={!canSend || !draft.trim()} aria-label={t('send')}>
          <SendHorizontal size={18} />
        </button>
      </form>
    </section>
  );
}
