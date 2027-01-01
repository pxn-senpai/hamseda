// What changed in each release, shown once to users after they update.
// Add an entry for every new version before publishing it.
export const CHANGELOG: Record<string, { fa: string[]; en: string[] }> = {
  '0.2.125': {
    fa: [
      'حالت کلاسیک: پنل‌ها، منوها و صفحه تنظیمات توپر شدند و دیگر شیشه‌ای و نیمه‌شفاف نیستند',
      'فهرست اعضا مرتب‌تر شد: فاصله‌ها، اندازه‌ی برچسب قدرت صحبت و نوار جستجو و فیلتر بهتر چیده شده',
      'کارت پروفایل با نقش‌های زیاد داخل صفحه می‌ماند و بخشش قابل اسکرول است',
      'صفحه تنظیمات در صفحه‌های کوتاه بیرون نمی‌زند',
    ],
    en: [
      'Classic look: panels, menus and the settings window are solid now, no more glass or see-through',
      'Tidier member list: better spacing, talk power badges, and search and filter toolbar layout',
      'Profile card stays on screen with many roles and scrolls its content',
      'Settings window fits short screens without overflowing',
    ],
  },
  '0.2.124': {
    fa: [
      'طراحی جدید رنک و رول: چیپ نقش‌ها با نام و آیکون در فهرست اعضا، کارت کانال و کارت پروفایل؛ نقش‌های بیشتر پشت دکمه‌ی +N',
      'فیلتر و مرتب‌سازی نقش‌ها در فهرست اعضا (بر اساس نقش، قدرت صحبت یا الفبا) و بخش‌های قابل‌جمع‌شدن با شمارنده‌ی هر نقش',
      'پالت رنگ نقش‌ها در کارت پروفایل و هدر هر بخش از فهرست اعضا با ذخیره‌ی محلی و امکان بازنشانی',
      'جابه‌جایی نقش‌ها با دکمه‌های بالا/پایین در پنل ادمین و ذخیره‌ی ترتیب جدید در سرور',
    ],
    en: [
      'New rank and role design: role chips with names and icons across the member list, channel cards and profile card; extra roles behind a +N button',
      'Role filtering and sorting in the member list (by role, talk power or alphabet) with collapsible sections and per-role counters',
      'Role color palette on the profile card and each member section header, saved locally with a reset option',
      'Reordering roles with up/down buttons in the admin panel, saving the new order to the server',
    ],
  },
  '0.2.123': {
    fa: [
      'نمایش رنک‌ها و نقش‌های کاربران در سرورهای TeaSpeak درست شد؛ فهرست گروه‌های سرور دیگر به‌خاطر مقدار نام‌گذاری ناشناخته دور ریخته نمی‌شود',
      'اپ دسکتاپ حالا از نسخه‌ی وصله‌شده‌ی کتابخانه‌ی ts-bookkeeping استفاده می‌کند، همان‌طور که هسته از قبل استفاده می‌کرد',
    ],
    en: [
      'Fixed user ranks and roles on TeaSpeak servers; the server group list is no longer dropped because of an unknown naming mode value',
      'The desktop app now links the patched ts-bookkeeping library, matching what the core already used',
    ],
  },
  '0.2.122': {
    fa: [
      'پنل کاربر نو طراحی شد: دکمه‌های گرد بزرگ‌تر و دکمه‌ی «خروج» با برچسب',
      'نوار بالا به شکل یک کپسول شیشه‌ای شناور در آمد',
      'دکمه‌ی اعضا هم با همان ظاهر کپسول شد',
    ],
    en: [
      'User panel redesigned: larger round controls and a labelled Leave button',
      'The top bar is now a floating glass pill',
      'The members button matches the new top bar',
    ],
  },
  '0.2.121': {
    fa: [
      'کارت‌های ویس چنل از نو طراحی شدند: رنگ جدا برای هر اتاق، توضیح اتاق، تعداد افراد و نوار ظرفیت',
      'دکمه‌ی «ورود به اتاق» روی هر کارت؛ دیگر لازم نیست دوبار کلیک کنی',
      'در اتاق‌های خلوت کاشی افراد بزرگ می‌شود و کارت را پر می‌کند',
      'اتاقی که کسی در آن حرف می‌زند می‌درخشد',
    ],
    en: [
      'Voice rooms redesigned: a colour per room, topic, head count and capacity bar',
      'A Join button on every card, so no more double-clicking',
      'In quiet rooms the people tiles grow to fill the card',
      'A room lights up while someone in it is talking',
    ],
  },
  '0.2.120': {
    fa: [
      'باگ نمایش «Guest» به‌عنوان رنک همه‌ی کاربران رفع شد؛ گروه پیش‌فرض سرور دیگر بالاتر از نقش‌های واقعی حساب نمی‌شود',
      'نشان گروه پیش‌فرض سرور کنار نقش‌های دیگر پنهان است و فقط برای اعضای بدون نقش دیگر نمایش داده می‌شود',
      'نشان گروه کانال پیش‌فرض دیگر نمایش داده نمی‌شود',
      'اندازه‌ی نشان آیکونی گروه‌ها در لیست اعضای کلاسیک به ۱۸ پیکسل برگشت و نام کاربران دیگر فشرده نمی‌شود',
    ],
    en: [
      'Fixed the bug where "Guest" was shown as every user\'s rank; the server default group no longer outranks explicit roles',
      'The default server group badge is hidden alongside other roles and only shown for members with no other roles',
      'The default channel group badge is no longer shown',
      'Server group icon badges in the classic member list are back to 18px and usernames are no longer squeezed',
    ],
  },
  '0.2.119': {
    fa: [
      'سیستم رنک و رول کامل شد: همه‌ی گروه‌های سرور به‌عنوان نقش نمایش داده می‌شوند و آیکون اختیاری است',
      'نشان گروه کانال، قدرت صحبت و مرتب‌سازی اختیاری کانال‌ها بر اساس قدرت صحبت اضافه شد',
      'پنل ادمین حالا گروه‌های کانال، دسترسی‌ها و گروه‌های پیش‌فرض سرور را کامل مدیریت می‌کند',
      'پشتیبانی از HTTP WebQuery پورت 10080 برای TeamSpeak 6 با تشخیص خودکار و مقاوم‌سازی TeaSpeak',
      'دانلود تکراری آیکون و آواتار جلوگیری شد و فهرست گروه‌ها هر ۶۰ ثانیه تازه می‌شود',
    ],
    en: [
      'The rank and role system is complete: every server group is shown as a role and icons are optional',
      'Channel group badges, talk power, and optional channel sorting by talk power were added',
      'The admin panel now fully manages channel groups, permissions, and server default groups',
      'HTTP WebQuery on port 10080 for TeamSpeak 6 with automatic detection, plus TeaSpeak hardening',
      'Duplicate icon and avatar downloads are prevented, and group lists refresh every 60 seconds',
    ],
  },
  '0.2.118': {
    fa: [
      'پنل ادمین کامل شد: شش تب اطلاعات سرور، کاربران، کانال‌ها، نقش‌های سرور، بن‌ها و دسترسی‌ها با برچسب‌های فارسی',
      'جستجو، مرتب‌سازی، تأیید دو مرحله‌ای برای کارهای حساس و نمایش خطاهای سرور در پنل ادمین اضافه شد',
      'دستورهای مجاز ServerQuery با قواعد آرگومان در هسته محدود شدند و داده‌ی نمونه‌ی مرورگر برای پنل ادمین اضافه شد',
      'پنل اعضای نقش وقتی نقش حذف می‌شود پاک می‌شود',
    ],
    en: [
      'The admin panel is complete: six tabs for server info, users, channels, server groups, bans and permissions, with Persian labels',
      'Search, sorting, two-step confirmation for sensitive actions, and server error messages were added to the admin panel',
      'Allowed ServerQuery commands are validated with argument rules in the core, and browser demo data was added for the admin panel',
      'The group members panel clears when its group is deleted',
    ],
  },
  '0.2.117': {
    fa: [
      'پنل کاربر دیگر به چت نمی‌چسبد: پایین اتاق‌ها شناور است و فقط در پنجره‌ی کوچک زیر چت می‌رود',
      'ستون چت مثل پنل اعضا در یک کادر گرد قرار گرفت',
      'عدد افراد آنلاین و داخل اتاق فارسی شد و علامت # در جعبه‌ی پیام درست نمایش داده می‌شود',
    ],
    en: [
      'The user panel no longer sticks to the chat: it floats over the rooms and moves under the chat only in small windows',
      'The chat column is framed in a rounded card, like the members panel',
      'Online and in-room counts use Persian digits, and # is placed correctly in the message box hint',
    ],
  },
  '0.2.116': {
    fa: [
      'اصلاحات کامل رابط کاربری و تجربه‌ی کاربری: هم‌ترازی پیام‌ها در چت راست‌به‌چپ، حباب‌های یکدست پیام و انتقال نوار اکشن به بالای پیام',
      'تم‌های روشن، رنگی و AMOLED حالا در ظاهر جدید (neo) هم اعمال می‌شوند و کنتراست متن‌ها و رنگ نقش‌ها بهتر شد',
      'ستون چت ظاهر جدید بازطراحی شد: حباب‌های پیام، هدر دوخطی، جعبه‌ی پیام کارتی، لینک‌های قابل کپی و نمایش اطلاعات سرور',
      'تأیید قبل از حذف سرور، حالت خطای موبایل با دکمه‌ی اتصال دوباره، دکمه‌ی ورود به کانال و بستن پنل‌ها با Esc',
      'داده‌ی نمونه‌ی دوزبانه، بنر خوش‌آمد باریک، اعداد فارسی، جستجو در ایموجی و پنل‌ها، و بهبودهای موبایل و تنظیمات',
    ],
    en: [
      'Full UI/UX fixes: RTL chat alignment, consistent message bubbles, and message actions moved above the first line',
      'Light, colorful and AMOLED themes now apply to the new look (neo) too, with better text and role contrast',
      'Redesigned neo chat column: message bubbles, two-line header, card composer, copyable links, and server info',
      'Confirm before deleting a server, mobile error state with reconnect, join-channel button, and panels closing on Esc',
      'Bilingual demo data, slim welcome banner, Persian numbers, emoji and panel search, and mobile/settings improvements',
    ],
  },
  '0.2.115': {
    fa: [
      'نمایش رنک کاربران درست شد: فقط گروه‌هایی که آیکون رنک دارند به‌عنوان نشان نمایش داده می‌شوند و گروه‌های تزئینی بدون آیکون دیگر به‌جای رنک نشان داده نمی‌شوند',
      'کاربران در لیست اعضا بر اساس بالاترین رنک دارای آیکون گروه‌بندی می‌شوند',
      'آیکون‌های گروه‌ها زودتر از آواتارها دانلود می‌شوند و خطای «فایل پیدا نشد» دیگر بی‌نهایت بار تکرار نمی‌شود',
      'اگر آیکون رنک روی سرور موجود نباشد، حرف اول نام رنک بدون نمادهای تزئینی نمایش داده می‌شود',
    ],
    en: [
      'User rank display fixed: only groups with a rank icon are shown as badges, and decorative groups without icons no longer appear as ranks',
      'Members are grouped in the member list by their highest ranked group that has an icon',
      'Group icons are fetched alongside avatars, and "file not found" errors are no longer retried endlessly',
      'If a rank icon is missing on the server, the first letter of the rank name is shown without decorative symbols',
    ],
  },
  '0.2.114': {
    fa: [
      'پوک کاربران دیگر حالا نمایش داده می‌شود: پیام پوک به‌صورت اعلان داخل برنامه و نوتیفیکیشن دسکتاپ نشان داده می‌شود',
      'صدای اعلان پوک پخش می‌شود',
    ],
    en: [
      'Pokes from other users now appear as an in-app toast and desktop notification',
      'A notification sound plays for incoming pokes',
    ],
  },
  '0.2.113': {
    fa: [
      'چت درست شد: پیام‌های کانال، پیام‌های سرور و پیام‌های خصوصی کاربران دیگر حالا نمایش داده می‌شوند',
      'پیام‌های سرور با برچسب [سرور] در چت کانال فعلی نشان داده می‌شوند',
      'درخواست‌های اضافی ثبت اعلان چت حذف شد که روی کلاینت معمولی خطای invalid client type می‌داد',
    ],
    en: [
      'Chat fixed: channel messages, server messages and private messages from other users now appear',
      'Server-wide messages are shown in the current channel chat with a [server] label',
      'Removed extra chat notification registration that caused invalid client type errors on normal clients',
    ],
  },
  '0.2.112': {
    fa: [
      'کیفیت صدا: Opus با ۹۶ کیلوبیت برای صدا و ۱۲۸ کیلوبیت برای پد، fullband و VBR',
      'سطح خودکار میکروفون (AGC) اضافه شد و پیش‌فرض روشن است؛ صدای آرام بلندتر و صدای بلند متعادل می‌شود',
      'حذف نویز و حذف اکو حالا پیش‌فرض روشن هستند و در ۴۸ کیلوهرتز پردازش می‌کنند',
      'فیلتر high-pass میکروفون مرتبه‌ی دوم شد و resampler جدید alias را حذف می‌کند',
      'بافر لرزش شبکه بهتر شد: ۲۰ میلی‌ثانیه بافر اولیه و تحمل ۱۰۰ میلی‌ثانیه قطعی',
      'fade-in کوتاه هنگام باز شدن میکروفون و fade برای کلیپ‌های پد',
    ],
    en: [
      'Audio quality: Opus at 96 kbps for voice and 128 kbps for sound-pad clips, fullband and VBR',
      'Automatic microphone level (AGC) added and on by default; quiet speech is lifted and loud speech stays steady',
      'Noise suppression and echo cancellation are now on by default and process at 48 kHz',
      'The microphone high-pass filter is now second-order, and the new resampler removes aliasing',
      'Better network jitter handling: 20 ms initial buffer and 100 ms packet-loss tolerance',
      'Short fade-in when the microphone opens and fades for sound-pad clips',
    ],
  },
  '0.2.111': {
    fa: [
      'ترتیب گروه‌ها درست شد: گروه با رتبه‌ی بالاتر (عدد کمتر) اول نشان داده می‌شود',
      'اشتراک‌گذاری صفحه: اتصال WebSocket در نسخه‌ی دسکتاپ درست کار می‌کند و بستن یا خطای اشتراک دیگر وضعیت را گیر نمی‌اندازد',
      'مرورگر فایل‌ها حالا پوشه‌ی فعلی را درست باز می‌کند و دانلود دستی فایل از همان پوشه انجام می‌شود',
      'آواتار و آیکون گروهی که سرور نمی‌دهد دیگر بی‌نهایت بار تلاش نمی‌کند',
      'کانال رمزدار: پنجره‌ی رمز نمایش داده می‌شود و ورود به کانال ممکن است',
      'گزینه‌ی «رمزها را ذخیره کن» که کار نمی‌کرد برداشته شد',
      'پنل Query فقط در نسخه‌ی دسکتاپ نمایش داده می‌شود',
      'بازنشانی رمز اصلی از فایل پشتیبان داخل پوشه‌ی Downloads هم کار می‌کند',
      'وضعیت اتصال هنگام وصل دوباره کامل پاک می‌شود (فایل‌ها، آیکون‌ها، ویسپر)',
      'رفع چند خطای کوچک: صدای پد، نشت حافظه‌ی عکس پروفایل، پیام‌های تکراری کانال در حالت دمو، و وابستگی‌های امنیتی به‌روز',
      'نسخه‌ها هماهنگ شدند و مستندات به‌روز شد',
    ],
    en: [
      'Group order fixed: the higher-ranked group (lower number) now comes first',
      'Screen sharing: the WebSocket connection works in the desktop app, and stopping or losing a share no longer leaves the state stuck',
      'The file browser now opens the current folder correctly, and manual file download uses that folder',
      'Avatars and group icons the server does not provide are no longer retried forever',
      'Password-protected channels: a password prompt is shown and joining works',
      'The "Remember passwords" option that did nothing was removed',
      'The Query panel is only shown in the desktop app',
      'Resetting the master password from a backup in the Downloads folder now works',
      'Reconnecting now clears all connection state (files, icons, whisper)',
      'Small fixes: sound-pad audio, profile-picture memory leak, duplicate channel messages in demo mode, and updated security dependencies',
      'Versions are in sync and docs are updated',
    ],
  },
  '0.2.110': {
    fa: ['مرتب‌سازی داخلی استایل‌های ظاهر جدید؛ ظاهر و کار برنامه فرقی نکرده است'],
    en: ['Internal clean-up of the new look styles; nothing should look or work differently'],
  },
  '0.2.109': {
    fa: [
      'پنجره‌ها و منوها با کیبورد بهتر کار می‌کنند (Tab، کلیدهای جهت، Esc)',
      'چت وقتی پیام‌های قدیمی را می‌خوانی دیگر نمی‌پرد؛ دکمه‌ی «پیام تازه» اضافه شد. گفت‌وگوی طولانی دیگر کادر پیام را از پنجره بیرون نمی‌برد',
      'کنار واکنش، ویرایش، پنهان و حذف پیام نوشته می‌شود که فقط روی همین دستگاه است',
      'لیست اعضا در پنجره‌ی متوسط هم در دسترس است؛ تنظیمات ظاهر جدید در صفحه‌ی کوچک جا می‌شود؛ پنل اعضا در انگلیسی چپ‌چین است',
      'روی گوشی و تبلت دکمه‌ی «⋯» کنار پیام؛ دکمه‌ی رنگ گروه؛ دکمه‌ی «+N» برای پیام‌های خصوصی بیشتر',
      'لینوکس (Hyprland): راهنما و تست کلید صحبت در تنظیمات میکروفون',
    ],
    en: [
      'Dialogs and menus work better with the keyboard (Tab, arrow keys, Esc)',
      'The chat no longer jumps while you read older messages; a new-messages button was added. A long chat no longer pushes the message box out of the window',
      'Reactions, edits, hiding and deleting now say they apply to this device only',
      'The member list is reachable on medium windows; new-look settings fit small screens; the member panel is left-to-right in English',
      'On touch screens every message has a "⋯" button; a role colour button; a "+N" button for more private chats',
      'Linux (Hyprland): push-to-talk help and key test in microphone settings',
    ],
  },
  '0.2.108': {
    fa: [
      'ظاهر جدید: لیست اعضا به شکل پنل شناور؛ با جستجو، فیلتر (همه، در اتاق من، در حال صحبت، دور از دستگاه)، گروه‌بندی و دکمه‌های پیام و رفتن به اتاق کاربر',
      'ظاهر جدید: چت قابل بستن است (Ctrl+B)؛ وقتی بسته است یک دکمه‌ی گرد با شمارنده‌ی پیام‌های تازه می‌ماند و اتاق‌ها جای بیشتری می‌گیرند',
      'ظاهر جدید: دکمه‌ی چت خصوصی از نوار بالا برداشته شد (چت خصوصی از پنل اعضا یا راست‌کلیک روی کاربر)',
    ],
    en: [
      'New look: the member list is a floating panel with search, filters (all, in my room, talking, away), groups and buttons to message a user or go to their room',
      'New look: the chat can be collapsed (Ctrl+B); when closed a round button with a new-message counter stays and rooms get more space',
      'New look: the private-chat button is gone from the top bar (use the members panel or right-click a user)',
    ],
  },
  '0.2.107': {
    fa: [
      'ظاهر جدید: صفحه‌ی «اتصال به سرور» از نو ساخته شد؛ سه قدم شماره‌دار، فیلدهای ساده و کارت پیش‌نمایش زنده‌ی سرور',
      'ظاهر جدید: پروفایل با بنر بزرگ، آواتار روی بنر، شناسه‌ی شبیه بلیت و وضعیت به‌شکل دکمه‌های گرد',
      'ظاهر جدید: «تازه‌ها» به شکل خط زمانی؛ پنل ادمین با منوی کناری و کاشی‌های شمارش؛ دیالوگ‌های دیگر هماهنگ‌تر؛ زنگ «تازه‌ها» به صفحه‌ی اصلی برگشت',
    ],
    en: [
      'New look: the "Connect to server" page is rebuilt: three numbered steps, plain fields and a live preview card of the server',
      'New look: profile with a big banner, the avatar on the banner, a ticket-style ID and round status buttons',
      'New look: "What\'s new" as a timeline; the admin panel with a side menu and count tiles; other dialogs match better; the news bell is back on the home page',
    ],
  },
  '0.2.106': {
    fa: [
      'اندازه‌ی پنجره: ستون‌های کناری و ستون چت ظاهر جدید با عرض پنجره بزرگ و کوچک می‌شوند، و نوار نوشتن پیام در ستون باریک دکمه‌ها را به خط دوم می‌برد',
      'گوشی: دکمه‌های کوچک (پاسخ، واکنش، GIF، فیلترها، جستجو، بازگشت، ذخیره، کپی) به اندازه‌ی لمس انگشت بزرگ‌تر شدند',
    ],
    en: [
      'Window size: the side columns and the chat column of the new look now scale with the window, and in a narrow chat column the composer buttons wrap to a second line',
      'Phones: small controls (reply, react, GIF, filters, search, back, save, copy) are now finger-sized',
    ],
  },
  '0.2.105': {
    fa: [
      'ظاهر جدید: اتاقی که در آن هستی می‌رود بالا و تمام‌عرض می‌شود؛ اتاق‌های شلوغ فقط ۴ نفر نشان می‌دهند و بقیه با «+N نفر دیگر» (با ماوس یا لمس) دیده می‌شوند، و اتاق شلوغ دیگر کارت‌های کناری را نمی‌کشد',
      'ظاهر جدید: ردیف کاربرها بزرگ‌تر و خواناتر شد و کسی که حرف می‌زند به‌وضوح مشخص است',
      'تیترهای تزئینی کانال‌ها (خط‌های جعبه‌ای، ایموجی، نمادها) درست نمایش داده می‌شوند؛ [*spacer] الگو را در کل عرض تکرار می‌کند و [cspacer] / [lspacer] / [rspacer] وسط، چپ و راست چین می‌شوند',
    ],
    en: [
      'New look: your own room moves to the top at full width; crowded rooms show 4 people and the rest under "+N more" (hover or tap), and a crowded room no longer stretches its neighbours',
      'New look: member rows are bigger and clearer, and whoever is talking stands out',
      'Decorative channel headers (box lines, emoji, symbols) now draw correctly; [*spacer] repeats its pattern across the width and [cspacer] / [lspacer] / [rspacer] align centre, left and right',
    ],
  },
  '0.2.104': {
    fa: [
      'ظاهر جدید کامل‌تر شد: صفحه اصلی کاملاً تازه (سرور بزرگ برای ادامه + لیست شماره‌دار)، تنظیمات تمام‌صفحه با کلیدهای روشن/خاموش، و چیدمان اتاق‌ها به‌صورت کارت',
      'ظاهر کلاسیک تغییری نکرده؛ از تنظیمات ← ظاهر می‌توانی بین دو ظاهر جابه‌جا شوی',
    ],
    en: [
      'The new look is more complete: a brand-new home page (a big server to continue + a numbered list), full-page settings with switches, and rooms as cards',
      'Classic is unchanged; switch between the two in Settings > Appearance',
    ],
  },
  '0.2.103': {
    fa: [
      'ظاهر جدید (اختیاری): در تنظیمات ← ظاهر ← «ظاهر برنامه» می‌توانی بین «جدید» و «کلاسیک» انتخاب کنی. در ظاهر جدید سرورها تب بالا و اتاق‌ها کارت هستند',
      'لینوکس: لیست میکروفون و بلندگو فقط دستگاه‌های اصلی (default، PipeWire، PulseAudio) را نشان می‌دهد',
    ],
    en: [
      'New look (optional): Settings > Appearance > Look of the app lets you pick New or Classic. In New, servers are tabs on top and rooms are cards',
      'Linux: the microphone and speaker lists show only the main devices (default, PipeWire, PulseAudio)',
    ],
  },
  '0.2.102': {
    fa: [
      'چت: ویرایش پیام خودت و پنهان کردن هر پیام، فقط روی صفحه‌ی خودت',
      'چت: پاسخ به پیام به صورت متن با نقل‌قول کوتاه، قابل خواندن برای همه‌ی کلاینت‌های TeamSpeak',
      'موبایل: متن ورودی پیام وسط کلمه نمی‌شکند و نوار سرورها باریک‌تر شده',
      'آخرین کانال لیست زیر نوار کاربر پنهان نمی‌ماند',
    ],
    en: [
      'Chat: edit your own message and hide any message, on your screen only',
      'Chat: a reply is sent as text with a short quote, readable in every TeamSpeak client',
      'Phone: the message box hint no longer wraps, and the server rail is slimmer',
      'The last channel in the list is no longer hidden under the user bar',
    ],
  },
  '0.2.101': {
    fa: [
      'نصب خودکار به‌روزرسانی‌ها (خاموش به‌صورت پیش‌فرض): ava به‌روزرسانی را بررسی و وقتی هیچ سروری وصل نیست، نصب و دوباره باز می‌کند',
      'کارت تنظیم صدای هر کاربر دیگر زیر پنجره‌ی شیشه‌ای قرار نمی‌گیرد؛ اسلایدر صدا و دکمه‌ی بی‌صدا کار می‌کنند',
      'دکمه‌ی پوک کنار هر کاربر (با نشانگر موس یا فوکوس کیبورد)',
    ],
    en: [
      'Automatic updates (off by default): ava checks for updates and, when no server is connected, installs them and restarts',
      'The per-person volume card is no longer hidden behind the glass pane, so the volume slider and mute work',
      'A poke button next to each person (shown on hover or keyboard focus)',
    ],
  },
  '0.2.100': {
    fa: [
      'لینوکس روی Wayland: دیگر به‌صورت اجباری رندر روی CPU نیست، پس انیمیشن‌ها روان‌تر اجرا می‌شوند',
      'اگر پنجره سیاه شد، با متغیر WEBKIT_DISABLE_DMABUF_RENDERER=1 اجرا کن',
    ],
    en: [
      'Linux on Wayland: rendering no longer forced onto the CPU, so animations run more smoothly',
      'If the window is black, start with WEBKIT_DISABLE_DMABUF_RENDERER=1',
    ],
  },
  '0.2.99': {
    fa: [
      'لینوکس: نسخه‌ی AppImage حالا همراه هر ریلیز ساخته و به‌روزرسانی می‌شود',
      'لینوکس: بسته‌ی نصب برای Arch و اومارچی (PKGBUILD) اضافه شد',
      'لینوکس روی Wayland: رفع پنجره‌ی سیاه یا خالی در بعضی کارت‌گرافیک‌ها',
      'لینوکس: کلید صحبت (PTT) از کلیدهای Hyprland با دستور ava --ptt-down و ava --ptt-up کار می‌کند',
    ],
    en: [
      'Linux: the AppImage is now built and updated with every release',
      'Linux: an Arch / Omarchi package (PKGBUILD) was added',
      'Linux on Wayland: fixed black or empty windows on some graphics cards',
      'Linux: push-to-talk works from Hyprland key binds with ava --ptt-down and ava --ptt-up',
    ],
  },
  '0.2.98': {
    fa: ['نشان رنک کنار کاربران در درخت کانال‌ها'],
    en: ['Rank badges next to people in the channel tree'],
  },
  '0.2.97': {
    fa: ['همگام‌سازی شماره نسخه در همه‌ی فایل‌ها'],
    en: ['Version numbers synced across all project files'],
  },
  '0.2.96': {
    fa: [
      'منوی کلیک راست کاربران: پوک، اخراج از کانال یا سرور، بن (با مدت)، انتقال به کانال من و وضعیت دور از سیستم',
      'درخواست حق صحبت در کانال‌های مدیریت‌شده، دادن یا گرفتن حق صحبت، و استفاده از توکن',
      'مرورگر فایل‌های کانال: فهرست فایل‌ها، ورود به پوشه‌ها و دانلود از داخل پوشه',
      'ساخت، ویرایش و حذف کانال از منوی کانال',
      'پنل ادمین (ServerQuery) از منوی سرور: کاربران، گروه‌ها، بن‌ها و دسترسی‌های گروه',
      'نجوا (آزمایشی): صدای شما فقط به چند کاربر انتخاب‌شده می‌رسد',
      'منوی کلیک راست حالا بالای همه‌چیز باز می‌شود و از لبه‌ی صفحه بیرون نمی‌زند',
    ],
    en: [
      'Right-click menu for people: poke, kick from channel or server, ban (with a duration), move to my channel, and away status',
      'Talk power requests in moderated channels, giving or taking talk power, and privilege tokens',
      'Channel file browser: list files, open folders and download from inside them',
      'Create, edit and delete channels from the channel menu',
      'Admin panel (ServerQuery) from the server menu: clients, server groups, bans and group permissions',
      'Whisper (experimental): your voice reaches only the chosen people',
      'The right-click menu now opens on top of everything and stays on screen',
    ],
  },
  '0.2.95': {
    fa: [
      'عکس پروفایل کاربران و آیکن رنک‌ها حالا همیشه دانلود می‌شوند (قبلن سرور درخواست‌های زیاد را رد می‌کرد)',
      'اگر یک دانلود شکست بخورد، برنامه دو بار دیگر تلاش می‌کند',
    ],
    en: [
      'User pictures and rank icons now always download (the server used to refuse many requests at once)',
      'A failed download is tried two more times',
    ],
  },
  '0.2.94': {
    fa: [
      'رنک‌ها روی سرورهایی که فهرست گروه‌ها را با یک مقدار ناشناس می‌فرستند هم نمایش داده می‌شود',
      'آیکن رنک‌ها و عکس کاربران روی سرورهایی که آدرس فایل‌ها را صفر می‌فرستند هم دانلود می‌شود',
    ],
    en: [
      'Ranks now show on servers that send the group list with one unknown value',
      'Rank icons and user pictures now download on servers that send a zero file address',
    ],
  },
  '0.2.93': {
    fa: [
      'رنک‌ها حالا روی همه‌ی سرورها می‌آیند: برنامه بعد از اتصال، فهرست گروه‌های سرور را از خود سرور می‌گیرد',
      'ترتیب رنک‌ها درست شد: گروهی که رتبه‌ی بالاتری دارد، بالاتر از بقیه نشان داده می‌شود',
      'آیکن هر رنک کنار اسم عضو و در کارت مشخصات او نمایش داده می‌شود',
      'گروه‌هایی که بعد از اتصال ساخته یا عوض می‌شوند هم بدون اتصال دوباره دیده می‌شوند',
    ],
    en: [
      'Ranks now show on every server: after connecting, the app asks the server for its group list',
      'Rank order fixed: a group with a higher rank now sits above the others',
      'Each rank icon shows next to the member name and on their profile card',
      'Groups made or changed after connecting appear without reconnecting',
    ],
  },
  '0.2.92': {
    fa: [
      'رفع مشکل نمایش رنک‌ها: رنک‌های سرور حالا کنار اسم اعضا و در کارت مشخصات دیده می‌شوند',
    ],
    en: [
      'Fixed ranks not showing: server ranks now appear next to member names and on the profile card',
    ],
  },
  '0.2.91': {
    fa: [
      'آیکون رنک‌های سرور تیم‌اسپیک کنار اسم اعضا و در کارت مشخصات نمایش داده می‌شود',
      'کارت مشخصات عضو بخش «رنک‌ها» دارد با همه‌ی رنک‌هایی که عضو گرفته',
    ],
    en: [
      'The server\'s rank icons are shown next to member names and on the profile card',
      'The profile card has a Ranks section with all the ranks the member has',
    ],
  },
  '0.2.90': {
    fa: [
      'ساوندپد: صداهای WAV خودتان را اضافه کنید و برای همه‌ی اعضای کانال پخش کنید (دکمه‌ی بلندگو کنار نوشتن پیام)',
      'ستون چنل‌های صوتی و ستون اعضا ساده‌تر و مرتب‌تر شدند',
      'تعداد اعضای هر گروه کنار عنوان آن نمایش داده می‌شود',
      'کلیک یا راست‌کلیک روی عضو، کارت مشخصات او را باز می‌کند',
      'ستون اعضا اسکرول می‌شود و همه‌ی اعضا و رباتها قابل دیدن‌اند',
      'فیلتر همه / متصل / قطع درست کار می‌کند',
    ],
    en: [
      'Sound pad: add your own WAV sounds and play them to everyone in the channel (speaker button next to the message box)',
      'Voice channel and member columns are cleaner and tidier',
      'The member count is shown next to each group title',
      'Click or right-click a member to open their profile card',
      'The member list scrolls, so every member and bot can be seen',
      'The All / Connected / Offline filter works correctly',
    ],
  },
  '0.2.89': {
    fa: [
      'کیفیت صدای ورودی بهتر شد: بیت‌ریت ۶۴ کیلوبیت، پیچیدگی بیشتر و تصحیح خطا روشن است',
      'صدای خروجی هنگام همزمانی چند صدا کمتر خش‌دار می‌شود',
    ],
    en: [
      'Better incoming voice quality: 64 kbps, higher encoder complexity and error correction on',
      'Less harsh sound when several voices talk at once',
    ],
  },
  '0.2.88': {
    fa: [
      'کارت مشخصات عضو با کلیک چپ و راست‌کلیک روی اسم باز می‌شود و دیده می‌شود',
      'ستون اعضا اسکرول می‌شود و همه‌ی اعضا و ربات‌ها قابل دیدن‌اند',
      'فیلتر همه / متصل / قطع درست کار می‌کند و قرص انتخاب زیر گزینه‌ی درست می‌نشیند',
    ],
    en: [
      'Click or right-click a member to open their profile card, which is now fully visible',
      'The member list scrolls, so every member and bot can be seen',
      'The All / Connected / Offline filter works, and its pill sits under the selected option',
    ],
  },
  '0.2.87': {
    fa: [
      'دو دایره‌ی رنگی پس‌زمینه‌ی صفحه‌ی اصلی حذف شد',
      'تم شیشه‌ای و تم Liquid بی‌رنگ‌تر و خواناتر شدند',
    ],
    en: [
      'The two coloured circles behind the home page are removed',
      'Glass and Liquid themes are more neutral and easier to read',
    ],
  },
  '0.2.86': {
    fa: [
      'تم شیشه‌ای و تم سبک اپل (Liquid) بی‌رنگ‌تر شد؛ دیگر به آبی نمی‌زند',
      'کارت‌های صفحه‌ی اصلی در تم شیشه‌ای و Liquid خواناتر شدند',
      'فیلتر اتصال (همه / متصل / قطع) در تم شیشه‌ای خواناتر است',
    ],
    en: [
      'Glass and Liquid themes are neutral now and no longer tint blue',
      'Home page cards are easier to read in the Glass and Liquid themes',
      'The connection filter (All / Connected / Offline) is easier to read in the Glass theme',
    ],
  },
  '0.2.85': {
    fa: [
      'صدای ارسالی و دریافتی دوباره واضح‌تر است: محدودکننده‌ی صدای بلندگو پیش‌فرض خاموش شد و بهره‌ی میکروفون صدای بلند را فشرده نمی‌کند',
      'حذف پژواک: گزینه‌ی جدید در تنظیمات میکروفون (پیش‌فرض خاموش)',
      'فرستادن فایل به کانال فعلی و دانلود فایل با نام آن، تا ۲۰ مگابایت، به پوشه‌ی Downloads',
      'پشتیبان هویت را می‌توان در پوشه‌ی Downloads ذخیره کرد و از آن‌جا بازیابی کرد',
    ],
    en: [
      'Voice is clearer again: the speaker soft limiter is off by default, and microphone gain no longer squeezes loud voices',
      'Echo cancellation: new option in microphone settings (off by default)',
      'Send a file to the current channel and download it by name, up to 20 MB, into Downloads',
      'Identity backups can be saved to Downloads and restored from there',
    ],
  },
  '0.2.84': {
    fa: [
      'ستون کانال‌ها همان ماتی شیشه‌ای ستون اعضا را دارد',
    ],
    en: [
      'The channel column has the same matte glass as the member list',
    ],
  },
  '0.2.83': {
    fa: [
      'ستون کانال‌ها، ستون اعضا و نوار سرورها به‌صورت کارت‌های گرد و جدا از لبه‌ی پنجره نمایش داده می‌شوند، در همه‌ی تم‌ها',
    ],
    en: [
      'The channel column, member list and server strip are rounded cards that float off the window edge, in every theme',
    ],
  },
  '0.2.82': {
    fa: [
      'نوار سرورها: دکمه‌های صفحه‌ی اصلی و چت خصوصی در یک لایه‌ی جدا، سرورها در لایه‌ی دیگر',
      'ستون اعضا: لایه‌ی آن فقط تا آخر لیست اعضا ادامه دارد',
      'چت روی والپیپر زنده: بدون لایه‌ی تیره، متن‌ها با سایه‌ی هاله‌ای خوانا هستند',
      'لیست کانال‌ها و اعضا: فاصله‌ها یکدست شدند و پنل پایین جدا شده است',
      'نوار کنار و ستون اعضا در همه‌ی تم‌ها لایه‌ی شیشه‌ای دارند',
    ],
    en: [
      'Server strip: home and private chats sit on their own layer, servers on another',
      'Member list: its layer ends where the list ends',
      'Chat over live wallpaper: no tinted layer; text is readable with a halo',
      'Channel and member lists: consistent spacing, and the self panel is a separate card',
      'The server strip and member list have a frosted layer in every theme',
    ],
  },
  '0.2.81': {
    fa: [
      'والپیپر زنده: ناحیه‌ی چت، لیست کانال‌ها و لیست اعضا روی ویدیو یک لایه‌ی شیشه‌ای دارند و متن‌ها خواناتر شدند',
    ],
    en: [
      'Live wallpaper: the chat, channel list and member list sit on a frosted layer, so text stays readable over video',
    ],
  },
  '0.2.80': {
    fa: [
      'والپیپر زنده: در تنظیمات ← ظاهر، می‌توانی برای خانه و داخل سرور یک ویدیوی تکرارشونده پشت برنامه بگذاری',
      'بخش به‌روزرسانی: دکمه‌ها و متن‌ها دیگر به هم نمی‌چسبند',
    ],
    en: [
      'Live wallpaper: in Settings → Appearance, set a looping video behind the app for home and for servers',
      'Updates section: the icon, text and button no longer crowd each other',
    ],
  },
  '0.2.79': {
    fa: [
      'تم جدید «لیکوید (مثل اپل)»: شیشه‌ی روشن و خنثی با لبه‌ی براق، شبیه سبک Liquid Glass اپل',
      'تم «شیشه‌ای کامل» شفاف‌تر و تارتر شد و بدون هیچ رنگی است',
      'حالت خالی چت: عنوان و راهنمای کوتاه به‌جای یک خط ساده',
      'لیست کانال‌ها: اسم کانال‌های بلند کوتاه می‌شود و متن خالی بودن کانال‌ها بهتر شده است',
    ],
    en: [
      'New theme "Liquid (Apple style)": a light, neutral glass with bright edges, close to Apple\'s Liquid Glass',
      'The "Full glass" theme is clearer and blurrier, and has no colour at all',
      'Empty chat: a short title and hint instead of a single line',
      'Channel list: long channel names are shortened with an ellipsis, and empty-channel messages are clearer',
    ],
  },
  '0.2.78': {
    fa: [
      'نسخه‌ی گوشی: کانال‌ها و لیست اعضا به‌صورت کشو باز می‌شوند و چت عرض کامل صفحه را می‌گیرد',
      'نسخه‌ی گوشی: فیلتر وضعیت سرورها در یک ردیف کامل نمایش داده می‌شود و کارت خوش‌آمد روی لمس گیر نمی‌کند',
      'میکروفون: صدای خیلی بلند نرم می‌شود و خش‌خش نمی‌کند؛ فیلتر غرش‌های کم‌فرکانس و شدت حذف نویز قابل تنظیم است',
      'بلندگو: بلندی صدای همه‌ی اعضا، نرم کردن صدای بلند و بلندی صدای اعلان‌ها قابل تنظیم است',
    ],
    en: [
      'Phone: channels and members open as drawers, and the chat uses the full width',
      'Phone: the status filter fits on one row, and the welcome card no longer blocks taps',
      'Microphone: loud peaks are softened without crackle; the low-rumble filter and noise strength can be adjusted',
      'Speakers: voice volume per person, a soft limiter for loud voices, and notification sound volume',
    ],
  },
  '0.2.77': {
    fa: [
      'تگ به کانال‌ها اضافه کن: با راست‌کلیک روی کانال، تا ۶ تگ رنگی برایش بگذار (فقط روی همین دستگاه)',
      'رنگ رول‌ها: با راست‌کلیک روی عنوان هر رول در لیست اعضا، رنگ دلخواه انتخاب کن (فقط روی همین دستگاه)',
    ],
    en: [
      'Channel tags: right-click a channel to add up to 6 coloured tags (kept on this device only)',
      'Role colours: right-click a role heading in the member list to pick a colour (kept on this device only)',
    ],
  },
  '0.2.76': {
    fa: [
      'پیام‌های کوتاه (مثل «تنظیمات ذخیره شد») ظاهر شیشه‌ای تازه و انیمیشن ورود نرم دارند',
      'پیام‌های کوتاه در نسخه‌ی فارسی هم دقیقاً وسط پایین صفحه نمایش داده می‌شوند',
    ],
    en: [
      'Short messages (like "Settings saved") have a new glass look and a soft slide-in animation',
      'Short messages stay centred at the bottom of the screen in the Persian version too',
    ],
  },
  '0.2.75': {
    fa: [
      'برنامه سبک‌تر شده: تنظیمات، پروفایل و اشتراک صفحه فقط وقتی لازم باشند لود می‌شوند و زمان باز شدن کمتر است',
      'کارت‌های صفحه‌ی اصلی blur سبک‌تری دارند تا روی کامپیوترهای ضعیف‌تر روان‌تر باشند',
      'انیمیشن‌های تکراری وقتی پنجره minimize است متوقف می‌شوند',
    ],
    en: [
      'The app is lighter: settings, profile and screen share load only when needed, so it opens faster',
      'Home page cards use a lighter blur so they run smoother on slower computers',
      'Looping animations pause while the window is minimised',
    ],
  },
  '0.2.74': {
    fa: [
      'صفحه‌ی اصلی دیگر نور روشن و تیز بالای صفحه ندارد؛ درخشش‌های پس‌زمینه ساده‌تر و پایدارتر شده‌اند',
      'برچسب «سرورهای من» و متن جستجو در تم‌های سبز و فیروزه‌ای خواناتر شده‌اند',
    ],
    en: [
      'The home page no longer shows a bright sharp light bar at the top; background glows are simpler and more stable',
      'The "My servers" label and search placeholder are more readable on green and cyan themes',
    ],
  },
  '0.2.73': {
    fa: [
      'دکمه‌ی همه / متصل / قطع حالا یک پیل رنگی دارد که با انیمیشن نرم بین گزینه‌ها حرکت می‌کند',
      'ویس‌چنل‌ها انیمیشن دارند: آیکن هنگام هاور بزرگ می‌شود و کانالی که در آن هستی یک حلقه‌ی سبز تپنده دارد',
      'رد نور روشن که گاهی روی صفحه‌ی اصلی بعد از هاور روی دکمه‌ی اتصال می‌ماند، برطرف شد',
    ],
    en: [
      'The all / connected / disconnected filter now has a colored pill that slides smoothly between options',
      'Voice channels have motion: the icon grows on hover, and the channel you are in has a pulsing green ring',
      'Fixed a light patch that could stay on the home page after hovering the connect button',
    ],
  },
  '0.2.72': {
    fa: [
      'بخش به‌روزرسانی بازطراحی شد: یک کارت شیشه‌ای با آیکن وضعیت، شماره‌ی نسخه و یک دکمه‌ی واضح',
      'اندازه‌ی تیک‌باکس‌ها در تنظیمات دیگر به‌هم نمی‌ریزد',
    ],
    en: [
      'Redesigned the update section: a glass card with a status icon, the version number and one clear action',
      'Checkboxes in Settings keep their size',
    ],
  },
  '0.2.71': {
    fa: [
      'منوی سه‌نقطه‌ی کارت سرور دیگر کارت را از پایین بلند نمی‌کند و روی کارت شناور می‌شود',
      'تیک‌باکس‌ها شیشه‌ای و خواناتر شدند و وقتی فعال می‌شوند رنگ آکسنت می‌گیرند',
    ],
    en: [
      'The server card menu (three dots) no longer makes the card taller; it floats over the card',
      'Checkboxes are now glass boxes that are easier to read and take the accent color when on',
    ],
  },
  '0.2.70': {
    fa: [
      'یک نام برای همه‌ی سرورها: نامی که در پروفایل می‌گذاری روی همه‌ی سرورها استفاده می‌شود و دیگر در پنجرهٔ افزودن سرور نام جداگانه نمی‌خواهد',
      'پنجرهٔ افزودن سرور و پنجرهٔ تنظیمات حالا شیشه‌ای (لیکوید گلس) هستند',
      'متن‌های این پنجره‌ها در همهٔ تم‌ها خواناتر شدند',
    ],
    en: [
      'One name for every server: the name you set on your profile is used on all servers, so the add-server window no longer asks for a separate name',
      'The add-server window and the settings window are now liquid glass',
      'Text in these windows is easier to read in every theme',
    ],
  },
  '0.2.69': {
    fa: [
      'صفحهٔ پروفایل بازطراحی شد: همهٔ بخش‌ها حالا شیشه‌ای و براق هستند، مثل صفحهٔ اصلی',
      'تصویر پروفایل دقیقاً داخل قابش جا می‌شود و لبه‌هایش گرد شده‌اند',
      'متن‌ها و دکمه‌های صفحهٔ پروفایل در همهٔ تم‌ها خواناتر شدند',
      'بیوگرافی فقط در بخش «درباره» نشان داده می‌شود و وضعیت فقط در تب پروفایل قابل تغییر است',
    ],
    en: [
      'Profile page redesigned: every block is now liquid glass, like the home page',
      'The profile picture fits exactly inside its frame with rounded corners',
      'Text and buttons on the profile page are easier to read in every theme',
      'The bio shows only in the About section, and the status can be changed only in the Profile tab',
    ],
  },
  '0.2.68': {
    fa: [
      'گیم اورلی اضافه شد: یک پنجرهٔ کوچک و شفاف بالای بازی که اسم کانال و لیست کسانی که توشن را نشان می‌دهد',
      'کسی که حرف می‌زند با نقطهٔ سبز مشخص می‌شود و کسی که میکروفنش خاموش است با آیکن بی‌صدا',
      'از تنظیمات می‌توانی اورلی را روشن کنی و کلیدش را خودت انتخاب کنی؛ کلید باید همراه Ctrl، Alt یا Shift باشد',
      'کلیک‌ها از اورلی رد می‌شوند و جلوی بازی را نمی‌گیرند',
    ],
    en: [
      'Game overlay added: a small transparent window above your game showing the channel name and who is in it',
      'A person who is talking shows a green dot, and a muted person shows a mute icon',
      'Turn the overlay on in Settings and pick its key; the key must include Ctrl, Alt or Shift',
      'Clicks pass through the overlay, so it never blocks the game',
    ],
  },
  '0.2.63': {
    fa: [
      'کنتراست همهٔ ۱۰ تم قبلی بهتر شد تا متن‌های کم‌رنگ و دکمه‌ها راحت‌تر خوانده شوند',
      '۱۰ تم کاملاً جدید اضافه شد: کاغذ کاهی، اسطوخودوس، نعنای تازه، هلوی گرم، سیاه و سفید، یاقوت سرخ، صاعقه‌ی لیمویی، ترمینال سبز، اخگر و سلطنتی',
      'رنگ دکمه‌ی «افزودن سرور» و چند جای دیگر حالا با رنگ هر تم هماهنگ است',
    ],
    en: [
      'Raised the contrast of all 10 existing themes so faint text and buttons read more easily',
      'Added 10 brand-new themes: Paper, Lavender, Fresh mint, Warm peach, Mono, Ruby, Volt lime, Green terminal, Ember and Royal indigo',
      'The "Add server" button and a few other accents now follow each theme\'s own color',
    ],
  },
  '0.2.62': {
    fa: [
      'دکمهٔ اشتراک صفحه به پنل کاربر برگشت، کنار میکروفن و هدست',
      'روی سرور TeamSpeak 6 اشتراک صفحه با خود سرور کار می‌کند و بقیه می‌توانند پخش را ببینند',
      'روی سرور TeamSpeak 3 و 5، دو نفر که هر دو اوا دارند با یک رلهٔ کوچک برای هم پخش می‌کنند',
      'کاربرهایی که با کلاینت معمولی TeamSpeak وصل هستند هیچ چیزی نمی‌بینند و کار عادی‌شان را می‌کنند',
      'آدرس رله در تنظیمات ← پیشرفته وارد می‌شود؛ رله کنار سرور خودت اجرا می‌شود',
    ],
    en: [
      'The screen share button is back in the user panel, next to the microphone and headphones',
      'On a TeamSpeak 6 server the server itself carries the share, and other people can watch it',
      'On TeamSpeak 3 and 5, two people who both run ava share through a small relay',
      'People on a normal TeamSpeak client see nothing and keep their usual flow',
      'The relay address goes in Settings, Advanced; the relay runs next to your own server',
    ],
  },
  '0.2.61': {
    fa: [
      'تنظیم «لیکویید گلس» به بخش ظاهر اضافه شد: می‌توانی بلور و شفافیت شیشه را خودت کم و زیاد کنی',
      'یک نمونهٔ زنده بالای لغزنده‌ها نشان می‌دهد شیشه با مقدارهای انتخابی چه شکلی می‌شود',
      'این مقدارها روی کارت‌های صفحهٔ اصلی، کانال‌ها، اعضا، پنل تنظیمات و صفحهٔ خوش‌آمد اثر می‌گذارند',
    ],
    en: [
      'New "Liquid glass" control in Appearance: you can change the blur and the opacity of the glass',
      'A live sample above the sliders shows how the glass looks with the values you pick',
      'The values apply to the home cards, channels, members, settings panels and the welcome card',
    ],
  },
  '0.2.60': {
    fa: [
      'صفحهٔ پروفایل درست شد: اطلاعات ساختگی حذف شد و همهٔ متن‌ها به زبان برنامه درآمدند',
      'چیدمان دسکتاپ و موبایل اصلاح شد و آواتار و بنر با یک ورودی فایل کار می‌کنند',
      'نام جدید بلافاصله نمایش داده می‌شود و انتخاب وضعیت و حذف عکس درست کار می‌کند',
    ],
    en: [
      'Profile page fixed: made-up information is gone and every text follows the app language',
      'Desktop and phone layouts corrected; the avatar and the banner use one file input each',
      'A new name shows at once, and the status picker and picture removal work as expected',
    ],
  },
  '0.2.59': {
    fa: [
      'صفحهٔ پروفایل بازطراحی شد: بنر، آواتار با هاور، نشان‌ها، آمار، تب‌های نمای کلی/دوستان/تنظیمات با انیمیشن سوییچ، انتخاب وضعیت غنی و ویرایش پروفایل',
    ],
    en: [
      'Profile page redesigned: banner, hover avatar, badges, stats, overview/friends/settings tabs with switch animation, rich status picker and profile editing',
    ],
  },
  '0.2.58': {
    fa: [
      'دکمهٔ اشتراک صفحه از سربرگ کانال به پنل کاربری منتقل شد: کنار میکروفن و هدفون، همان‌جا که در کانال صوتی هستید',
      'وقتی پخش زنده است همان دکمه قرمز می‌شود و با یک کلیک پخش قطع می‌شود؛ تعداد بیننده‌ها روی گوشهٔ دکمه نشان داده می‌شود',
    ],
    en: [
      'The screen share button moved from the channel header to the user panel: next to the microphone and headphones, where you are while in a voice channel',
      'While live the same button turns red and one click stops the stream; the viewer count sits on its corner',
    ],
  },
  '0.2.57': {
    fa: [
      'اشتراک صفحه شبیه دیسکورد اضافه شد: دکمه‌اش در سربرگ کانال کنار جست‌وجوست و روی سرورهای TeamSpeak 6 کار می‌کند',
      'کیفیت (اندازهٔ اصلی، ۱۰۸۰p، ۷۲۰p، ۴۸۰p)، نرخ فریم (۳۰ یا ۶۰) و اشتراک صدا را خودتان انتخاب می‌کنید',
      'موقع پخش، نشان LIVE با تعداد بیننده، درخواست تماشا با اجازه/رد، و صحنهٔ تماشا با دکمهٔ خروج نمایش داده می‌شود',
    ],
    en: [
      'Discord-style screen sharing: its button sits in the channel header, next to search, and works on TeamSpeak 6 servers',
      'You pick the quality (original size, 1080p, 720p, 480p), the frame rate (30 or 60) and whether sound is shared',
      'While live you get a LIVE mark with the viewer count, watch requests to allow or decline, and a stage with a leave button',
    ],
  },
  '0.2.56': {
    fa: [
      'کلید «فشار دادن برای صحبت» دیگر از برنامه‌های دیگر گرفته نمی‌شود: همان کلید هم تایپ می‌شود و هم در بازی‌ها و برنامه‌های دیگر به کار خودش می‌رسد',
      'در ویندوز کلید صحبت فقط شنوده می‌شود؛ نگه‌داشتن آن صحبت می‌کند و فشردن کوتاهش حرف را تایپ می‌کند',
    ],
    en: [
      'The push-to-talk key is no longer taken from other programs: the same key still types and still works in games and other programs',
      'On Windows the talk key is only watched: holding it talks, and a short press types the letter as usual',
    ],
  },
  '0.2.55': {
    fa: [
      'پنجرهٔ «تازه‌ها» و بقیهٔ پنجره‌ها حالا وسط صفحه و روی کل برنامه نمایش داده می‌شوند و صفحهٔ پشتشان تیره و محو است',
      'نوار روشنی که گاهی کنار صفحه می‌ماند از بین رفت',
    ],
    en: [
      'The What\'s new window and other dialogs now sit centred over the whole app, with the page behind dimmed and blurred',
      'Fixed a light strip that sometimes stayed at the side of the window',
    ],
  },
  '0.2.54': {
    fa: [
      'دکمهٔ پروفایل در صفحهٔ اصلی حالا عکس پروفایل شما را نشان می‌دهد',
      'اسم سرور با ایموجی درست نمایش داده می‌شود و سرور بدون اسم، آدرسش را نشان می‌دهد',
      'کلید Escape منوی کارت سرور را می‌بندد',
      'دکمهٔ ذخیرهٔ نام با نام خالی غیرفعال است',
      'چیدمان بالای صفحه: عکس پروفایل و عنوان کنار هم، دکمه‌ها در سر دیگر',
    ],
    en: [
      'The profile button on the home page now shows your profile picture',
      'Server names with emoji display correctly, and a server with no name shows its address',
      'Escape closes the server card menu',
      'The save-name button is disabled for a blank name',
      'Header layout: profile picture and title together, buttons at the other end',
    ],
  },
  '0.2.53': {
    fa: [
      'صفحهٔ اصلی با ظاهر liquid glass بهبود یافت: اورب‌های رنگی، کارت‌ها و پنل‌های شیشه‌ای',
      'دکمهٔ پروفایل بازطراحی شد: آواتار گوشه‌گرد بدون پس‌زمینه و حلقهٔ accent',
      'متن هدر (سرورهای من / تعداد متصل) با تایپوگرافی gradient و pill وضعیت',
    ],
    en: [
      'Home page liquid-glass look improved: coloured orbs, glass cards and panels',
      'Profile button redesigned: rounded-square avatar with no background and an accent ring',
      'Header text (My servers / connected count) with gradient typography and a status pill',
    ],
  },
  '0.2.50': {
    fa: [
      'پیام‌های خصوصی بعد از اتصال دوباره دیگر همه «خوانده‌نشده» نشان داده نمی‌شوند (نشانه‌ی خوانده‌شدن با هویت ثابت هر شخص ذخیره می‌شود)',
      'منشن با نام‌های کوتاه دیگر پیام‌های دیگران را اشتباهی پینگ نمی‌کند؛ «@علی» داخل «@علیرضا» یا آدرس ایمیل منشن حساب نمی‌شود',
      'صدای خروج از کانال کار می‌کند: وقتی از سرور خارج می‌شوی، صدای خروج پخش می‌شود',
      'اگر سیستم کلید میان‌بر «فشار برای صحبت» را رد کند، کلید قبلی از دست نمی‌رود و همان کار می‌کند',
      'ویرایش سرورهایی که با نسخه‌های قدیمی ذخیره شده‌اند دیگر برنامه را خالی نمی‌کند، و نام سرور بدون پورت نمایش داده می‌شود',
    ],
    en: [
      'Private chats are no longer all shown as unread after reconnecting (the read mark is stored under each person\'s stable identity)',
      'Short nicknames no longer trigger false mentions: "@Ali" inside "@Alireza" or an email address is not a mention',
      'The channel leave sound works: it plays when you leave the server',
      'If the system refuses the push-to-talk shortcut, the previous key is restored instead of being lost',
      'Editing servers saved by older versions no longer leaves the window blank, and a server name no longer includes the port',
    ],
  },
  '0.2.49': {
    fa: [
      'متن‌های تنظیمات (میکروفون، اعلان‌ها، میانبرها و…) دیگر از کادر بیرون نمی‌زنند و در صفحه‌ی باریک به خط بعد می‌روند',
      'دکمه‌ی «اتصال» روی کارت سرور اندازه‌ی درست دارد و تعداد کارت‌ها در هر ردیف با اندازه‌ی پنجره تنظیم می‌شود',
      'ارتفاع پنجره‌ی تنظیمات با اندازه‌ی صفحه‌ی نمایش تغییر می‌کند',
    ],
    en: [
      'Settings texts (microphone, notifications, shortcuts and more) no longer stick out of their boxes and wrap on narrow windows',
      'The Connect button on server cards has the right size, and the number of cards per row follows the window size',
      'The settings window height now follows the screen size',
    ],
  },
};
