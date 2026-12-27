import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { useSettings } from '../settings';

type CatKey = 'emojiCatSmile' | 'emojiCatPeople' | 'emojiCatNature' | 'emojiCatFood' | 'emojiCatActivity' | 'emojiCatObjects' | 'emojiCatSymbols';

const CATEGORIES: { key: CatKey; emojis: string[] }[] = [
  {
    key: 'emojiCatSmile',
    emojis: ['😀', '😁', '😂', '🤣', '😊', '😍', '🥰', '😘', '😎', '🤩', '🤔', '😐', '😴', '😅', '😭', '😤', '😡', '🥳', '🤯', '😱', '🙂', '😉', '😋', '😜', '🤗', '🤫', '😬', '🥺'],
  },
  {
    key: 'emojiCatPeople',
    emojis: ['👍', '👎', '👏', '🙌', '🙏', '💪', '🤝', '👋', '✌️', '🫡', '👀', '🙈', '🙉', '🙊', '🧑‍💻', '🧑‍🎤', '🕺', '💃', '🤝', '👑'],
  },
  {
    key: 'emojiCatNature',
    emojis: ['🌙', '⭐', '🌈', '☀️', '🌧️', '❄️', '🌸', '🌹', '🌻', '🌳', '🔥', '💧', '🌊', '⚡', '🐱', '😺', '🐶', '🦊', '🐼', '🦄'],
  },
  {
    key: 'emojiCatFood',
    emojis: ['☕', '🍵', '🍕', '🍔', '🍟', '🍉', '🍎', '🍌', '🍇', '🍓', '🍰', '🍪', '🍩', '🍿', '🥤', '🍺'],
  },
  {
    key: 'emojiCatActivity',
    emojis: ['🎉', '🎮', '🎧', '🎤', '🎵', '🎶', '🏆', '⚔️', '🛡️', '🎯', '⚽', '🏀', '🎲', '🃏', '🎳', '🚀'],
  },
  {
    key: 'emojiCatObjects',
    emojis: ['💻', '📱', '⌨️', '🖱️', '🎁', '📷', '🔔', '💡', '📌', '📎', '✏️', '📚', '🕹️', '🎈', '💎', '🔑'],
  },
  {
    key: 'emojiCatSymbols',
    emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔', '✨', '💯', '✅', '❌', '⚠️', '🆗', '🤖', '💤', '❓', '❗', '➕', '➖'],
  },
];

interface Props {
  onPick: (emoji: string) => void;
  onClose: () => void;
}

/** A small offline emoji picker with search and categories. Nothing is downloaded. */
export function EmojiPicker({ onPick, onClose }: Props) {
  const { t } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<CatKey | 'all'>('all');

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = cat === 'all' ? CATEGORIES.flatMap((c) => c.emojis) : CATEGORIES.find((c) => c.key === cat)?.emojis ?? [];
    if (!needle) return list;
    // Emoji have no names offline, so search matches the category label and the raw characters.
    const matching = new Set(
      CATEGORIES.filter((c) => t(c.key).toLowerCase().includes(needle)).flatMap((c) => c.emojis),
    );
    return list.filter((e) => matching.has(e) || e.includes(needle));
  }, [q, cat, t]);

  return (
    <div className="emoji-pop" ref={ref} role="dialog" aria-label="Emoji">
      <label className="emoji-search">
        <Search size={14} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('emojiSearch')} aria-label={t('emojiSearch')} autoFocus />
      </label>
      <div className="emoji-cats" role="tablist" aria-label={t('emojiSearch')}>
        <button type="button" role="tab" aria-selected={cat === 'all'} className={cat === 'all' ? 'on' : ''} onClick={() => setCat('all')}>
          ✨
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={cat === c.key}
            title={t(c.key)}
            aria-label={t(c.key)}
            className={cat === c.key ? 'on' : ''}
            onClick={() => setCat(c.key)}
          >
            {c.emojis[0]}
          </button>
        ))}
      </div>
      <div className="emoji-grid">
        {shown.map((e) => (
          <button key={e} type="button" className="emoji-btn" onClick={() => onPick(e)}>
            {e}
          </button>
        ))}
        {shown.length === 0 && <p className="emoji-none">{t('noSearchResults')}</p>}
      </div>
    </div>
  );
}
