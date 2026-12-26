import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../types';

/** How far from the end (px) still counts as "reading the newest messages". */
const NEAR = 80;

/** The messages that arrived after the one with id `lastId`. */
export function appendedAfter(messages: ChatMessage[], lastId: string | undefined): ChatMessage[] {
  if (lastId === undefined) return messages;
  const at = messages.findIndex((m) => m.id === lastId);
  // The old last message is gone (deleted or trimmed): nothing can be counted safely.
  return at < 0 ? [] : messages.slice(at + 1);
}

/**
 * Chat scrolling: stays at the bottom while the reader is there, leaves the position alone while
 * older messages are read, and counts what arrived meanwhile. Edits and reactions never move it.
 */
export function useStickToBottom(key: string, messages: ChatMessage[], selfId: number) {
  const ref = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);
  const [away, setAway] = useState(false);
  const [unread, setUnread] = useState(0);
  const last = useRef({ key: '', id: undefined as string | undefined });

  const toBottom = useCallback(() => {
    const el = ref.current;
    stuck.current = true;
    setAway(false);
    setUnread(0);
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  useLayoutEffect(() => {
    const before = last.current;
    const id = messages.at(-1)?.id;
    last.current = { key, id };
    // Another room or person: start at its newest message.
    if (before.key !== key) {
      toBottom();
      return;
    }
    if (before.id === id) return;
    const added = appendedAfter(messages, before.id);
    const mine = added.some((m) => m.fromSelf || m.from.id === selfId);
    if (stuck.current || mine) toBottom();
    else setUnread((n) => n + added.length);
  }, [key, messages, selfId, toBottom]);

  // The message box can grow (reply bar, long draft) or the window shrink: stay at the end.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => {
      if (stuck.current) el.scrollTop = el.scrollHeight;
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [key, messages.length]);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el || el.clientHeight === 0) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR;
    stuck.current = near;
    setAway(!near);
    if (near) setUnread(0);
  }, []);

  // A picture finished loading and made the list taller.
  const onContentLoad = useCallback(() => {
    const el = ref.current;
    if (el && stuck.current) el.scrollTop = el.scrollHeight;
  }, []);

  return { ref, onScroll, onContentLoad, toBottom, away, unread };
}
