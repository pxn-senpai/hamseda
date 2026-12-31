// Demo mode: fake servers so you can try the UI without any TeamSpeak server.
// Everything here is invented data. It also simulates people talking and chatting.
// Each server has an English and a Persian copy; the UI passes its language when connecting.

const DATASETS = [
  {
    en: {
      name: 'Night Owls (demo)',
      welcome: 'Welcome to the demo server. Nothing here is real.',
      // Shaped like the user's TeaSpeak server: decorative names, New Member is the default
      // group with sort id 38, and every member also carries it.
      groups: [
        { id: 316, name: '┃● FOUNDER', sortId: 9, color: 'var(--role-4)' },
        { id: 15, name: '┃● MANAGEMENT', sortId: 10, color: 'var(--role-1)' },
        { id: 341, name: '┃● MANAGER', sortId: 15, color: 'var(--role-6)' },
        { id: 29, name: '┃● Member', sortId: 38, color: 'var(--role-5)' },
        { id: 20, name: '┃● New Member', sortId: 38, color: 'var(--role-3)' },
      ],
      // order = position among siblings (0 is first). parentId 0 = top level.
      channels: [
        { id: 1, parentId: 0, order: 0, name: '[cspacer]Welcome', isSpacer: true },
        { id: 2, parentId: 0, order: 1, name: 'Lobby', topic: 'Say hi and pick a room' },
        { id: 3, parentId: 0, order: 2, name: 'Chill Zone', topic: 'Music and relaxed talk' },
        { id: 4, parentId: 0, order: 3, name: '[cspacer]Games', isSpacer: true },
        { id: 5, parentId: 0, order: 4, name: 'Strategy Room', maxClients: 6 },
        { id: 6, parentId: 0, order: 5, name: 'Raid Hub', topic: 'Pick a raid room below' },
        { id: 7, parentId: 6, order: 0, name: 'Raid 1' },
        { id: 8, parentId: 6, order: 1, name: 'Raid 2', password: true },
        { id: 9, parentId: 0, order: 6, name: '[cspacer]Away', isSpacer: true },
        { id: 10, parentId: 0, order: 7, name: 'AFK' },
      ],
      clients: [
        { id: 11, channelId: 2, nickname: 'Mira', avatarKey: 'demo-Mira', groupIds: [316, 15, 29] },
        { id: 12, channelId: 2, nickname: 'Kian', avatarKey: 'demo-Kian', groupIds: [341, 29] },
        { id: 13, channelId: 2, nickname: 'Am1Lone', avatarKey: 'demo-Am1Lone', groupIds: [15, 29], away: true, awayMessage: '' },
        { id: 14, channelId: 2, nickname: 'GUTS', avatarKey: 'demo-GUTS', groupIds: [15, 29] },
        { id: 15, channelId: 5, nickname: 'Nika', avatarKey: 'demo-Nika', groupIds: [29] },
        { id: 16, channelId: 2, nickname: 'MONKEY D LUFFY', avatarKey: 'demo-MONKEY', groupIds: [15, 29] },
        { id: 17, channelId: 2, nickname: 'Parham', avatarKey: 'demo-Parham', groupIds: [15, 29], inputMuted: true },
        { id: 18, channelId: 3, nickname: 'Sara', avatarKey: 'demo-Sara', groupIds: [29] },
        { id: 19, channelId: 3, nickname: 'Dariush', avatarKey: 'demo-Dariush', groupIds: [29], inputMuted: true },
        { id: 20, channelId: 5, nickname: 'Arman', avatarKey: 'demo-Arman', groupIds: [15, 29], outputMuted: true },
        { id: 21, channelId: 7, nickname: 'Leila', avatarKey: 'demo-Leila', groupIds: [29] },
        { id: 22, channelId: 5, nickname: 'Seyed', avatarKey: 'demo-Seyed', groupIds: [15, 29] },
        { id: 23, channelId: 10, nickname: 'Bardia', avatarKey: 'demo-Bardia', groupIds: [20], away: true, awayMessage: 'brb' },
      ],
      chat: [
        { channelId: 2, from: 'Mira', text: 'Welcome everyone! Grab a room whenever you like.' },
        { channelId: 2, from: 'Kian', text: 'Raid starts at 21:00, voice in Raid 1.' },
        { channelId: 3, from: 'Sara', text: 'سلام! امشب کسی بازی می‌کنه؟' },
      ],
    },
    fa: {
      name: 'جغدهای شب (دمو)',
      welcome: 'به سرور دمو خوش آمدید. هیچ‌چیز اینجا واقعی نیست.',
      groups: [
        { id: 316, name: '┃● FOUNDER', sortId: 9, color: 'var(--role-4)' },
        { id: 15, name: '┃● MANAGEMENT', sortId: 10, color: 'var(--role-1)' },
        { id: 341, name: '┃● MANAGER', sortId: 15, color: 'var(--role-6)' },
        { id: 29, name: '┃● Member', sortId: 38, color: 'var(--role-5)' },
        { id: 20, name: '┃● New Member', sortId: 38, color: 'var(--role-3)' },
      ],
      channels: [
        { id: 1, parentId: 0, order: 0, name: '[cspacer]خوش‌آمد', isSpacer: true },
        { id: 2, parentId: 0, order: 1, name: 'لابی', topic: 'سلام کن و یک اتاق انتخاب کن' },
        { id: 3, parentId: 0, order: 2, name: 'گوشه‌ی آرام', topic: 'موسیقی و گپ راحت' },
        { id: 4, parentId: 0, order: 3, name: '[cspacer]بازی‌ها', isSpacer: true },
        { id: 5, parentId: 0, order: 4, name: 'اتاق استراتژی', maxClients: 6 },
        { id: 6, parentId: 0, order: 5, name: 'پایگاه حمله', topic: 'یکی از اتاق‌های حمله را پایین انتخاب کن' },
        { id: 7, parentId: 6, order: 0, name: 'حمله ۱' },
        { id: 8, parentId: 6, order: 1, name: 'حمله ۲', password: true },
        { id: 9, parentId: 0, order: 6, name: '[cspacer]دور', isSpacer: true },
        { id: 10, parentId: 0, order: 7, name: 'غایب' },
      ],
      clients: [
        { id: 11, channelId: 2, nickname: 'Mira', avatarKey: 'demo-Mira', groupIds: [316, 15, 29] },
        { id: 12, channelId: 2, nickname: 'Kian', avatarKey: 'demo-Kian', groupIds: [341, 29] },
        { id: 13, channelId: 2, nickname: 'Am1Lone', avatarKey: 'demo-Am1Lone', groupIds: [15, 29], away: true, awayMessage: '' },
        { id: 14, channelId: 2, nickname: 'GUTS', avatarKey: 'demo-GUTS', groupIds: [15, 29] },
        { id: 15, channelId: 5, nickname: 'Nika', avatarKey: 'demo-Nika', groupIds: [29] },
        { id: 16, channelId: 2, nickname: 'MONKEY D LUFFY', avatarKey: 'demo-MONKEY', groupIds: [15, 29] },
        { id: 17, channelId: 2, nickname: 'Parham', avatarKey: 'demo-Parham', groupIds: [15, 29], inputMuted: true },
        { id: 18, channelId: 3, nickname: 'Sara', avatarKey: 'demo-Sara', groupIds: [29] },
        { id: 19, channelId: 3, nickname: 'Dariush', avatarKey: 'demo-Dariush', groupIds: [29], inputMuted: true },
        { id: 20, channelId: 5, nickname: 'Arman', avatarKey: 'demo-Arman', groupIds: [15, 29], outputMuted: true },
        { id: 21, channelId: 7, nickname: 'Leila', avatarKey: 'demo-Leila', groupIds: [29] },
        { id: 22, channelId: 5, nickname: 'Seyed', avatarKey: 'demo-Seyed', groupIds: [15, 29] },
        { id: 23, channelId: 10, nickname: 'Bardia', avatarKey: 'demo-Bardia', groupIds: [20], away: true, awayMessage: 'brb' },
      ],
      chat: [
        { channelId: 2, from: 'Mira', text: 'خوش آمدید! هر وقت خواستید یک اتاق انتخاب کنید.' },
        { channelId: 2, from: 'Kian', text: 'حمله ساعت ۲۱:۰۰ شروع می‌شود، صدا در حمله ۱.' },
        { channelId: 3, from: 'Sara', text: 'سلام! امشب کسی بازی می‌کنه؟' },
      ],
    },
  },
  {
    en: {
      name: 'Study Group (demo)',
      welcome: 'Quiet study rooms. Be kind.',
      groups: [
        { id: 1, name: 'Teacher', sortId: 1 },
        { id: 2, name: 'Student', sortId: 2 },
        { id: 20, name: 'Guest', sortId: 38 },
      ],
      channels: [
        { id: 1, parentId: 0, order: 0, name: 'Common Room', topic: 'Announcements and hellos' },
        { id: 2, parentId: 0, order: 1, name: '[cspacer]Study Rooms', isSpacer: true },
        { id: 3, parentId: 0, order: 2, name: 'Math' },
        { id: 4, parentId: 0, order: 3, name: 'Programming' },
        { id: 5, parentId: 0, order: 4, name: 'Languages', topic: 'English / فارسی / Deutsch' },
      ],
      clients: [
        { id: 11, channelId: 1, nickname: 'Ms. Rad', avatarKey: 'demo-Ms. Rad', groupIds: [1] },
        { id: 12, channelId: 4, nickname: 'Pouya', avatarKey: 'demo-Pouya', groupIds: [2] },
        { id: 13, channelId: 4, nickname: 'Ali', avatarKey: 'demo-Ali', groupIds: [2] },
        { id: 14, channelId: 5, nickname: 'Hana', avatarKey: 'demo-Hana', groupIds: [2], inputMuted: true },
      ],
      chat: [
        { channelId: 1, from: 'Ms. Rad', text: 'Homework is due on Sunday.' },
        { channelId: 4, from: 'Pouya', text: 'Does anyone know how to start with React?' },
      ],
    },
    fa: {
      name: 'گروه درس (دمو)',
      welcome: 'اتاق‌های مطالعه‌ی آرام. مهربان باشید.',
      groups: [
        { id: 1, name: 'استاد', sortId: 1 },
        { id: 2, name: 'دانشجو', sortId: 2 },
        { id: 20, name: 'مهمان', sortId: 38 },
      ],
      channels: [
        { id: 1, parentId: 0, order: 0, name: 'اتاق عمومی', topic: 'اطلاعیه‌ها و احوال‌پرسی' },
        { id: 2, parentId: 0, order: 1, name: '[cspacer]اتاق‌های مطالعه', isSpacer: true },
        { id: 3, parentId: 0, order: 2, name: 'ریاضی' },
        { id: 4, parentId: 0, order: 3, name: 'برنامه‌نویسی' },
        { id: 5, parentId: 0, order: 4, name: 'زبان‌ها', topic: 'انگلیسی / فارسی / آلمانی' },
      ],
      clients: [
        { id: 11, channelId: 1, nickname: 'Ms. Rad', avatarKey: 'demo-Ms. Rad', groupIds: [1] },
        { id: 12, channelId: 4, nickname: 'Pouya', avatarKey: 'demo-Pouya', groupIds: [2] },
        { id: 13, channelId: 4, nickname: 'Ali', avatarKey: 'demo-Ali', groupIds: [2] },
        { id: 14, channelId: 5, nickname: 'Hana', avatarKey: 'demo-Hana', groupIds: [2], inputMuted: true },
      ],
      chat: [
        { channelId: 1, from: 'Ms. Rad', text: 'تکلیف تا یکشنبه تحویل داده شود.' },
        { channelId: 4, from: 'Pouya', text: 'کسی می‌داند چطور با React شروع کند؟' },
      ],
    },
  },
];

const SELF_ID = 1;

export function createDemoSession(opts, send) {
  const { connId } = opts;
  const entry = DATASETS[Math.abs(hash(opts.address)) % DATASETS.length];
  const dataset = entry[opts.lang === 'en' ? 'en' : 'fa'];
  const en = opts.lang === 'en';
  // Demo roles: the first group has a server icon, the others have none (like most real
  // servers), and every member also has a channel role and talk power.
  const GROUP_ICON_ID = 1001;
  const GROUP_ICON_SVG =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="#f59e0b"/><path d="M5 17h14l-2-9-3.5 4L12 6l-1.5 6L7 8z" fill="#fff"/></svg>',
    );
  // Like a real TeaSpeak server: every client is in the default server group (New Member,
  // sort id 38), which must never outrank a client's explicit roles.
  const DEFAULT_SERVER_GROUP = 20;
  const groups = dataset.groups.map((g, i) => ({ ...g, iconId: i === 0 ? GROUP_ICON_ID : 0 }));
  const channelGroups = [
    { id: 5, name: en ? 'Channel Admin' : 'مدیر کانال', sortId: 0, iconId: 0 },
    { id: 6, name: 'Operator', sortId: 1, iconId: 0 },
    { id: 7, name: 'Voice', sortId: 2, iconId: 0 },
    { id: 8, name: 'Guest', sortId: 3, iconId: 0 },
  ];
  const timers = new Set();
  let closed = false;
  let nextMessageId = 1;

  const later = (fn, ms) => {
    const t = setTimeout(() => {
      timers.delete(t);
      if (!closed) fn();
    }, ms);
    timers.add(t);
    return t;
  };

  // Deep copy so two connections to the same demo do not share state.
  const guestOnly = dataset.clients.length - 1;
  const state = {
    channels: dataset.channels.map((c) => ({
      ...c,
      neededTalkPower: /Strategy|استراتژی/.test(c.name) ? 50 : 0,
      forcedSilence: false,
    })),
    clients: dataset.clients.map((c, i) => ({
      ...c,
      // One person is talking at the start, so the talking section is visible right away.
      talking: i === 1,
      // The last person only has the default server role and the default channel group,
      // to show a real guest next to members with explicit roles.
      groupIds: i === guestOnly ? [DEFAULT_SERVER_GROUP] : [...c.groupIds, DEFAULT_SERVER_GROUP],
      databaseId: 100 + i,
      channelGroupId: i === 0 ? 5 : i === 1 ? 6 : i === guestOnly ? 8 : 7,
      talkPower: i === 0 ? 75 : i === 1 ? 60 : 50,
      isTalker: i === 0,
      isPrioritySpeaker: i === 0,
      talkPowerRequest: i === 4,
      talkPowerRequestMessage: i === 4 ? (en ? 'May I speak in the strategy room?' : 'برای صحبت در اتاق استراتژی اجازه می‌خواهم') : undefined,
    })),
  };
  const firstRoom = state.channels.find((c) => !c.isSpacer && c.parentId === 0);
  const self = {
    id: SELF_ID,
    channelId: firstRoom.id,
    nickname: opts.nickname,
    groupIds: [],
    databaseId: 1000,
    channelGroupId: 7,
    talkPower: 50,
    isTalker: false,
    isPrioritySpeaker: false,
    talkPowerRequest: false,
    isSelf: true,
    inputMuted: false,
    outputMuted: false,
    talking: false,
  };
  state.clients.push(self);

  const status = (s, message) => send({ type: 'status', connId, state: s, message });

  const sendSnapshot = () => {
    send({
      type: 'snapshot',
      connId,
      selfId: SELF_ID,
      server: {
        name: dataset.name,
        welcome: dataset.welcome,
        defaultServerGroup: DEFAULT_SERVER_GROUP,
        defaultChannelGroup: 8,
        defaultChannelAdminGroup: 5,
      },
      groups,
      channelGroups,
      channels: state.channels,
      clients: state.clients,
    });
    send({ type: 'groupIcon', connId, iconId: GROUP_ICON_ID, dataUrl: GROUP_ICON_SVG });
  };

  const patch = (clientId, changes) => {
    const c = state.clients.find((x) => x.id === clientId);
    if (!c) return;
    Object.assign(c, changes);
    send({ type: 'clientPatch', connId, clientId, changes });
  };

  const sendChat = (channelId, from, text) => {
    // `from` is either a nickname (for the scripted chat) or {id, nickname}.
    const sender =
      typeof from === 'string'
        ? { id: state.clients.find((c) => c.nickname === from)?.id ?? 0, nickname: from }
        : from;
    send({
      type: 'message',
      connId,
      channelId,
      message: {
        id: `${connId}-${nextMessageId++}`,
        from: sender,
        text,
        ts: Date.now(),
      },
    });
  };

  // Pretend the connection takes a moment, like a real one.
  status('connecting');
  later(() => {
    status('connected');
    sendSnapshot();
    dataset.chat.forEach((m, i) => {
      later(() => sendChat(m.channelId, m.from, m.text), 300 + i * 500);
    });
    simulateTalking();
  }, 700);

  function simulateTalking() {
    const tick = () => {
      const candidates = state.clients.filter((c) => !c.isSelf && !c.inputMuted && !c.away);
      if (candidates.length) {
        const c = candidates[Math.floor(Math.random() * candidates.length)];
        if (!c.talking) {
          patch(c.id, { talking: true });
          later(() => patch(c.id, { talking: false }), 1200 + Math.random() * 1800);
        }
      }
      later(tick, 1500 + Math.random() * 1500);
    };
    later(tick, 1500);
  }

  return {
    handle(msg) {
      if (msg.type === 'joinChannel') {
        const ch = state.channels.find((c) => c.id === msg.channelId && !c.isSpacer);
        if (!ch) return;
        if (ch.password && !msg.password) {
          send({
            type: 'notice',
            connId,
            code: 'channel-password',
            message: 'This channel needs a password.',
          });
          return;
        }
        patch(SELF_ID, { channelId: ch.id });
      } else if (msg.type === 'setSelfState') {
        const changes = {};
        if (typeof msg.inputMuted === 'boolean') changes.inputMuted = msg.inputMuted;
        if (typeof msg.outputMuted === 'boolean') changes.outputMuted = msg.outputMuted;
        if (Object.keys(changes).length) patch(SELF_ID, changes);
      } else if (msg.type === 'sendMessage') {
        const text = String(msg.text ?? '').slice(0, 1000);
        if (!text.trim()) return;
        sendChat(msg.channelId, { id: SELF_ID, nickname: self.nickname }, text);
      } else if (msg.type === 'sendPrivate') {
        const clientId = Number(msg.clientId);
        if (!state.clients.some((c) => c.id === clientId && !c.isSelf)) return;
        const text = String(msg.text ?? '').slice(0, 1000);
        if (!text.trim()) return;
        send({
          type: 'message',
          connId,
          channelId: 0,
          pmWith: clientId,
          message: {
            id: `${connId}-pm-${nextMessageId++}`,
            from: { id: SELF_ID, nickname: self.nickname },
            text,
            ts: Date.now(),
          },
        });
      }
    },
    close() {
      closed = true;
      for (const t of timers) clearTimeout(t);
      timers.clear();
    },
  };
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
