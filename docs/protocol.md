# قرارداد پیام: رابط ↔ پل (bridge)

رابط (React) و پل (Node.js) با WebSocket روی `ws://127.0.0.1:8787` حرف می‌زنند. پیام‌ها JSON هستند و هر پیام یک فیلد `type` و در بیشتر موارد `connId` دارد. `connId` شناسه‌ی یک اتصال به یک سرور است، پس می‌شود هم‌زمان به چند سرور وصل بود.

در مرحله‌ی ۲ همین قرارداد را یک هسته‌ی Rust با tsclientlib پیاده می‌کند. رابط تغییر نمی‌کند.

## از رابط به پل

| `type` | فیلدها | معنی |
| --- | --- | --- |
| `connect` | `connId`, `mode` (`demo` یا `serverquery`), `address`, `port`, `nickname`, `password?`, `query?` | وصل شو. اگر `connId` از قبل باز بود، اتصال قبلی بسته می‌شود. |
| `disconnect` | `connId` | قطع کن. |
| `joinChannel` | `connId`, `channelId`, `password?` | برو به کانال. رمز برای کانال‌های رمزدار. |
| `setSelfState` | `connId`, `inputMuted?`, `outputMuted?` | میکروفون یا صدای خودت را قطع/وصل کن. |
| `sendMessage` | `connId`, `channelId`, `text` | پیام بفرست (حداکثر ۱۰۰۰ کاراکتر). |

## از پل به رابط

| `type` | فیلدها | معنی |
| --- | --- | --- |
| `status` | `connId`, `state` (`connecting`، `connected`، `disconnected`، `error`), `message?`, `code?` | وضعیت اتصال. |
| `snapshot` | `connId`, `selfId`, `server`, `groups`, `channelGroups`, `channels`, `clients` | کل وضعیت سرور؛ بعد از اتصال و بعد از هر تغییر مهم فرستاده می‌شود. |
| `clientPatch` | `connId`, `clientId`, `changes` | فقط تغییرات یک کاربر (مثلاً صحبت می‌کند یا میکروفونش قطع شد). |
| `message` | `connId`, `channelId`, `message` | یک پیام چت جدید. |
| `notice` | `connId`, `code`, `message` | پیام کوتاه برای کاربر (مثلاً «فقط مشاهده»). |
| `poke` | `connId`, `from`, `message` | یک کاربر به شما پوک داد؛ `from` فرستنده و `message` متن پوک است. |

## شکل داده‌ها

```text
channel: { id, parentId (0 = بالاترین سطح), order (از 0), name, topic?, maxClients?, password?, isSpacer?,
           neededTalkPower?, forcedSilence? }
client:  { id, channelId, nickname, talking?, inputMuted?, outputMuted?, away?, awayMessage?,
           groupIds[], channelGroupId?, channelGroupInheritedChannelId?, databaseId? (cldbid),
           talkPower?, isTalker?, talkPowerRequest?, talkPowerRequestMessage?, isPrioritySpeaker?,
           isSelf?, isQuery?, avatarKey? }
group:   { id, name, sortId (کمتر = مهم‌تر), iconId (0 = بدون آیکون), namingMode (0 هیچ، 1 قبل از نام، 2 بعد از نام) }
server:  { name, welcome?, version?, defaultServerGroup?, defaultChannelGroup?, defaultChannelAdminGroup? }
message: { id, from: { id, nickname }, text, ts (میلی‌ثانیه) }
```

- `groups` گروه‌های سرور و `channelGroups` گروه‌های کانال هستند. **همه‌ی گروه‌های عادی نقش‌اند**؛ آیکون اختیاری است و گروه بدون آیکون با حرف اول نامش نمایش داده می‌شود.
- `defaultServerGroup` و `defaultChannelGroup` گروه‌های پیش‌فرض سرور (معمولاً Guest) هستند. گروه سرور پیش‌فرض جایگزین است و نقش محسوب نمی‌شود: اگر کاربر نقش دیگری داشته باشد پنهان می‌شود و هرگز از نقش‌های دیگر بالاتر نمی‌آید؛ فقط کاربری که هیچ نقش دیگری ندارد Guest را نشان می‌دهد. گروه کانال پیش‌فرض هم به‌عنوان نقش کانال نمایش داده نمی‌شود.
- `iconId` شناسه‌ی فایل `/icon_<id>` روی سرور است؛ تصویر از طریق رویداد `groupIcon` می‌آید. آیکون گروه‌های کانال هم با همان رویداد فرستاده می‌شود.
- `channelGroupId` نقشی است که کاربر فقط داخل کانال فعلی دارد؛ `channelGroupInheritedChannelId` کانالی است که این نقش از آن به ارث رسیده (۰ یعنی روی همین کانال تنظیم شده).
- `talkPower` قدرت صحبت کاربر است؛ در کانالی که `neededTalkPower` دارد، کاربر بدون `isTalker` نمی‌تواند صحبت کند و می‌تواند با `talkPowerRequest` درخواست بدهد.
- `databaseId` همان `client_database_id` (cldbid) واقعی TeamSpeak است که در ServerQuery هم دیده می‌شود.

## قوانین

- `selfId` در حالت ServerQuery صفر است، چون اتصال کوئری یک کاربر قابل‌دیدن نیست.
- کانال‌های `[cspacer]عنوان` در رابط به‌صورت عنوان دسته نشان داده می‌شوند.
- حالت ServerQuery فقط‌مشاهده است؛ پیام‌هایی مثل `joinChannel` با `notice` کد `read-only` جواب داده می‌شوند.
- پل فقط از مبدأهای مجاز (پیش‌فرض `localhost:5173`) می‌پذیرد تا سایت‌های دیگر نتوانند به آن وصل شوند.

## حالت دسکتاپ (هسته‌ی Rust)

در برنامه‌ی دسکتاپ (Tauri) رابط مستقیم با هسته‌ی Rust حرف می‌زند، نه با پل Node. دو فرمان Tauri جای پیام‌های بالا را می‌گیرند:

| فرمان | آرگومان‌ها | معنی |
| --- | --- | --- |
| `connect_server` | `connId`, `address`, `port`, `nickname`, `password?` | وصل شدن به سرور TeamSpeak. |
| `send_action` | `connId`, `action` | فرستادن یک کنش (همان پیام‌های «از رابط به پل»). |

`action` شکل همان پیام‌های جدول اول را دارد، با این تفاوت‌ها:

- `joinChannel` به `{ type: 'join', channelId, password? }` تبدیل می‌شود.
- `setSelfState` به `{ type: 'setMuted', inputMuted?, outputMuted? }` تبدیل می‌شود.
- `sendMessage` به `{ type: 'chat', target: { kind: 'channel' }, text }` و `sendPrivate` به `{ type: 'chat', target: { kind: 'client', clientId }, text }` تبدیل می‌شود.
- کنش‌های دیگر (`ptt`, `setAudioDevices`, `setTransmit`, `setMicGain`, `setNoiseSuppression`, `setAutoGain`, `setEchoCancel`, `setMicHighPass`, `setNoiseAmount`, `setSpeakerVolume`, `setSpeakerLimiter`, `setClientVolume`, `setAvatar`, `playSound`, `poke`, `kick`, `ban`, `moveClient`, `setAway`, `requestTalkPower`, `grantTalkPower`, `usePrivilegeKey`, `listFiles`, `whisperToggle`, `whisperClear`, `createChannel`, `editChannel` (با فیلد اختیاری `neededTalkPower`), `deleteChannel`, `sendFile`, `fetchFile`, `streamRequest`, `disconnect`) با همان نام و فیلدها فرستاده می‌شوند.

هسته رویدادها را با همان شکل «از پل به رابط» برمی‌گرداند (`status`, `snapshot`, `notice`, `message`). چند رویداد فقط در هسته‌ی دسکتاپ وجود دارد: `talking` (فهرست شناسه‌ی کسانی که الان صحبت می‌کنند)، `groupIcon` و `avatar` (تصویر به‌صورت `data:` URL)، `fileList` (فهرست فایل‌های یک پوشه) و `whisperTargets` (هدف‌های ویسپر).

### پنل ادمین (ServerQuery / WebQuery)

پنل ادمین یک دستور مجاز را با آرگومان‌های `name=value` و گزینه‌های خط‌تیره (مثل `-permsid` و `-names`) اجرا می‌کند. درخواست `query_run` فیلد اختیاری `protocol` دارد: `auto` (پیش‌فرض؛ اول پورت خام 10011 و اگر جواب نداد WebQuery روی 10080)، `raw` یا `http`. پاسخ WebQuery به‌صورت JSON (`{"body":[...],"status":{"code":0,"message":"ok"}}`) خوانده و به همان ردیف‌های `name=value` تبدیل می‌شود. اگر سرور `servergrouplist` یا `channelgrouplist` را رد کند، هسته یک `notice` با کد `group_list_denied` یا `channel_group_list_denied` می‌فرستد.
