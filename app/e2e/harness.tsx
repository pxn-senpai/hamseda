// Test page for parts the browser demo cannot drive: messages from other people, more than eight
// unread private chats and the screen share window. Served only by the dev server (ui-parts-check).
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles/theme.css';
import '../src/styles/layout.css';
import '../src/styles/screenshare.css';
import '../src/styles/a11y.css';
import { SettingsProvider } from '../src/settings';
import { ChatArea } from '../src/components/ChatArea';
import { ServerRail } from '../src/components/ServerRail';
import { Ts6ShareStage } from '../src/components/Ts6ShareStage';
import type { Ts6ShareController } from '../src/lib/ts6share';
import type { ChatMessage } from '../src/types';

const message = (n: number): ChatMessage => ({ id: `m${n}`, from: { id: 2, nickname: 'Mira' }, text: `message ${n}`, ts: 1_700_000_000_000 + n * 600_000 });
const dms = Array.from({ length: 12 }, (_, i) => ({ key: `d${i}`, connId: 'c', clientId: i, name: `Person ${i}`, unread: 1 }));

function Harness() {
  const [messages, setMessages] = useState(() => Array.from({ length: 40 }, (_, i) => message(i)));
  const [goLive, setGoLive] = useState(false);
  const [opened, setOpened] = useState('');
  const [stopped, setStopped] = useState(0);
  const share = {
    enabled: true, goLive, setGoLive, live: false, starting: false, viewers: 0, capture: null, error: null,
    pending: [], viewing: {}, shares: [], stop: () => setStopped((n) => n + 1), start: async () => {},
  } as unknown as Ts6ShareController;
  return (
    <div className="app">
      <div className="shell">
        <ServerRail servers={[]} activeId={null} onSelect={() => {}} onAdd={() => {}} dms={dms} onOpenDm={(_, id) => setOpened(String(id))} onOpenPrivate={() => {}} pmUnread={12} />
        <div className="chat-with-share">
          <Ts6ShareStage share={share} />
          <button id="incoming" onClick={() => setMessages((m) => [...m, message(m.length)])}>incoming</button>
          <button id="golive" onClick={() => setGoLive(true)}>go live</button>
          <output id="state">{`${opened}|${stopped}`}</output>
          <ChatArea channel={{ id: 1, name: 'Lobby' } as never} conversationKey="c:1" messages={messages} selfId={1} selfName="me" canSend onSend={() => {}} />
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<SettingsProvider><Harness /></SettingsProvider>);
