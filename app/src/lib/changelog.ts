// What changed in each release, shown once to users after they update.
// Add an entry for every new version before publishing it.
export const CHANGELOG: Record<string, { fa: string[]; en: string[] }> = {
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
  '0.2.48': {
    fa: [
      'خروج تمیز: هنگام بستن برنامه یا «خروج» در سینی، از سرورها درست قطع می‌شود',
      'پیام‌های «کل سرور» حالا در چت کانال فعلی با برچسب [سرور] دیده می‌شوند',
      'تاریخچه‌ی چت خصوصی با هویت ثابت هر کاربر ذخیره می‌شود و با عوض‌شدن شماره‌ی اتصال گم نمی‌شود',
      'وقتی صحبت تمام می‌شود، پایان صدا به سرور اعلام می‌شود',
      'خطای یک فریم صدا دیگر کل اتصال را قطع نمی‌کند',
      'امنیت: سیاست امنیت محتوا (CSP) سخت‌گیرانه، و بازگردانی بک‌آپ هنگام قفل بودن رمز اصلی رد می‌شود',
    ],
    en: [
      'Clean exit: closing the app or choosing Exit in the tray now disconnects from servers properly',
      'Server-wide messages now show in the current channel chat with a [server] label',
      'Private chat history is saved under each person\'s stable identity, so it is not lost when the connection id changes',
      'The end of speech is now announced to the server when you stop talking',
      'One bad audio frame no longer ends the whole connection',
      'Security: a strict content security policy, and restoring a backup is refused while the master password is locked',
    ],
  },
  '0.2.47': {
    fa: [
      'پیام‌های دیگران در کانال و پیام خصوصی دوباره دریافت می‌شوند (ثبت‌نام پیام‌های متنی روی سرور اضافه شد)',
    ],
    en: [
      'Messages from others in channels and private chats are received again (text notifications are now registered with the server)',
    ],
  },
  '0.2.46': {
    fa: [
      'پیام‌های کانال که خودت می‌فرستی بلافاصله در صفحه‌ی خودت دیده می‌شوند',
      'اگر نوشتن فایل لاگ انجام نشود، یک پیام روی صفحه نشان داده می‌شود',
      'هر بار شروع برنامه، نسخه و اطلاعات شروع در لاگ دیباگ ثبت می‌شود',
    ],
    en: [
      'Your own channel messages appear at once in your chat',
      'If a log file cannot be written, a message is shown on screen',
      'Each start writes the version and a start line to the debug log',
    ],
  },
  '0.2.45': {
    fa: [
      'پنجره‌ی تنظیمات با لیکوید گلس و رنگ تم فعال',
      'منوی تنظیمات: با روی‌رفتن ماوس کمی جابه‌جا می‌شود و بخش فعال با نوار رنگی مشخص است',
      'کادرهای تنظیمات هنگام تایپ حاشیه‌ی رنگی تم می‌گیرند',
    ],
    en: [
      'Settings panel uses liquid glass tinted by the active theme',
      'Settings menu: hover moves an item slightly and the active section has a coloured bar',
      'Settings fields show a theme-coloured border while you type',
    ],
  },
  '0.2.44': {
    fa: [
      'صفحه‌ی اصلی: نوار بالا، جستجو، فیلتر و کارت‌ها با لیکوید گلس و رنگ تم فعال',
      'دکمه‌ی «ورود» روی کارت سرور با رنگ تم، برق کوتاه هنگام روی‌رفتن ماوس و کمی حرکت',
      'لوزی‌های تم در تنظیمات سه‌بعدی شدند؛ روی هر لوزی که بروی بلند و کج می‌شود و تم فعال آرام شناور است',
    ],
    en: [
      'Home page: the top bar, search, filter and cards use liquid glass tinted by the active theme',
      'The Log in button on server cards takes the theme colour, with a shine and a small lift on hover',
      'Theme diamonds in Settings are 3D: they lift and tilt on hover, and the active theme floats gently',
    ],
  },
  '0.2.43': {
    fa: [
      'آیکن گرد پیام‌های خصوصی دوباره بالای نوار سرورها برگشت',
      'دکمه‌ی بزرگ «پیام‌های خصوصی» بالای صفحه‌ی سرور حذف شد',
    ],
    en: [
      'The round private-messages button is back at the top of the server bar',
      'The wide “Private messages” bar above the server page is removed',
    ],
  },
  '0.2.42': {
    fa: [
      'کلید صحبت کردن یکجا: کلیدی که برای پوش تو تاک انتخاب می‌کنید، هم داخل برنامه و هم وقتی داخل بازی یا برنامه‌ی دیگری هستید کار می‌کند',
      'پوش تو تاک بعد از رفتن به صفحه‌ی اصلی یا تنظیمات هم کار می‌کند، تا وقتی به سرور وصل هستید',
      'یادآوری: اگر یک حرف یا Space را کلید صحبت کردن کنید، آن حرف در جای دیگر تایپ نمی‌شود',
      'فاصله‌ی باکس‌های سرور در صفحه‌ی اصلی در همه‌ی اندازه‌های پنجره یکسان شد',
      'دکمه‌ی پیام‌های خصوصی از بالای نوار سرورها حذف شد؛ پیام‌های خصوصی از صفحه‌ی اصلی در دسترس است',
      'متن‌های کم‌رنگ داخل چت (تاریخ، ساعت و راهنما) خواناتر شدند',
      'متن راهنمای کادر پیام و نوار کانال وصل‌شده در فارسی راست‌به‌چپ درست نمایش داده می‌شوند',
      'نور بالای صفحه‌ی چت نرم‌تر شد',
      'خطای «buffer underrun or overrun» میکروفون دیگر پیام خطا نشان نمی‌دهد',
    ],
    en: [
      'One talk key for everything: the key you pick for push-to-talk works inside the app and while you are in a game or another program',
      'Push-to-talk keeps working after you go to Home or Settings, as long as you are connected',
      'Note: if you use a letter or Space as the talk key, that letter is not typed in other programs',
      'Server cards on the home screen keep the same gap at every window width',
      'The private messages button is removed from the top of the server bar; private messages are on the home screen',
      'Faint text in the chat (dates, times and hints) is easier to read',
      'The message box hint and the joined-channel bar follow the right-to-left direction in Persian',
      'The glow at the top of the chat is softer',
      'Microphone “buffer underrun or overrun” messages no longer show as errors',
    ],
  },
  '0.2.41': {
    fa: [
      'لیکوید رنگی برای هر تم: کارت‌های کانال و بخش اعضا با رنگ اکسنت همان تم ساخته می‌شوند',
      'کانال‌های وصل‌شده با نوار رنگی کنار کارت مشخص می‌شوند',
      'فاصله‌ی کارت‌های کانال کمتر شده تا بهتر دیده شوند',
    ],
    en: [
      'Liquid-glass channel and member cards, tinted with each theme’s own accent colour',
      'Joined channels are marked with a coloured bar at the side of the card',
      'Smaller gap between channel cards',
    ],
  },
  '0.2.40': {
    fa: [
      'تصویر زمینه‌ی جدا برای صفحه‌ی اصلی و داخل سرور: در تنظیمات ظاهر هر کدام تصویر خودشان را دارند',
      'کلید «یک تصویر برای هر دو بخش»: اگر روشن باشد، همان تصویر صفحه‌ی اصلی داخل سرورها هم نشان داده می‌شود',
      'هر بخش تیرگی و تاری جدا دارد و با اسلایدرهای خودش تنظیم می‌شود',
    ],
    en: [
      'Separate background pictures for the home screen and inside a server, in Appearance settings',
      'New switch “One picture for both places”: when on, the home picture is also used inside servers',
      'Each place has its own darkness and blur sliders',
    ],
  },
  '0.2.39': {
    fa: [
      'پیام «اشتراک صفحه تنظیم نشده است» از بالای گفتگو حذف شد، چون اشتراک صفحه در این نسخه فعال نیست',
      'تصویر زمینه حالا به‌خوبی دیده می‌شود: پنل‌ها شفاف‌تر شده‌اند و تصویر زیر لایه‌ی تم قرار نمی‌گیرد',
      'تیرگی تصویر زمینه: در تنظیمات ظاهر، با اسلایدر «تیرگی» (۰ تا ۹۰٪) خودتان تنظیمش کنید؛ پیش‌فرض ۳۰٪ است',
      'تاری تصویر زمینه: با اسلایدر «تاری» (۰ تا ۲۰ پیکسل) تنظیم کنید',
      'برچسب‌ها و ساعت پیام‌ها روی تصویر زمینه خواناتر شده‌اند',
    ],
    en: [
      'The “screen share is not set up” message above the chat is gone, because screen share is off in this version',
      'The background picture is clearly visible now: panels are more see-through and the theme no longer covers it',
      'Background darkness: set it in Appearance with the Darkness slider (0 to 90%); default is 30%',
      'Background blur: set it with the Blur slider (0 to 20 px)',
      'Labels and message times are easier to read over a background picture',
    ],
  },
  '0.2.38': {
    fa: [
      'صدای قطع و وصل میکروفون: وقتی میکروفون را خاموش یا روشن می‌کنید صدای کوتاه و متفاوتی پخش می‌شود',
      'صدای دکمه‌ی پوش تو تاک: هنگام فشردن و رها کردن دکمه یک صدای کوتاه متفاوت شنیده می‌شود',
      'صدای پیام خصوصی: هنگام رسیدن پیام خصوصی سه نت صعودی پخش می‌شود',
      'صدای اتصال و قطع اتصال به سرور: وقتی به سرور وصل می‌شوید یا اتصال قطع می‌شود، صدای مخصوص آن شنیده می‌شود',
      'صدای خطای میکروفون: وقتی میکروفون دچار خطا می‌شود، دو نت کوتاه پخش می‌شود',
      'پیام خوش‌آمدگویی: هنگام اولین ورود به هر سرور، یک کارت شیشه‌ای با نام سرور نشان داده می‌شود و خودش محو می‌شود',
    ],
    en: [
      'Microphone mute and unmute sounds: a short, different sound plays when you turn the microphone off or on',
      'Push-to-talk sound: a short distinct sound plays when you press and when you release the key',
      'Private message sound: three rising notes when a private message arrives',
      'Connect and disconnect sounds: a sound plays when you connect to a server and when the connection is lost',
      'Microphone error sound: two short notes play when the microphone reports an error',
      'Welcome card: the first time you join a server, a glass card greets you with the server name and fades by itself',
    ],
  },
  '0.2.37': {
    fa: [
      'دکمه‌ی اشتراک صفحه از نوار سرورها موقتاً پنهان شد',
      'آیکون زنگوله‌ی «تازه‌ها» در صفحه‌ی اصلی: تعداد نسخه‌های جدیدی که ندیده‌اید را نشان می‌دهد',
      'بخش «تازه‌ها»: تغییرات همه‌ی نسخه‌ها از جدیدترین به قدیمی‌ترین، همراه با شماره‌ی نسخه',
    ],
    en: [
      'The screen share button in the server bar is hidden for now',
      'Bell icon “What’s new” on the home page: shows how many new versions you have not read',
      'What’s new section: the changes of every version, newest first, with the version number',
    ],
  },
  '0.2.36': {
    fa: [
      'طراحی جدید بخش تم: تم‌ها دایره‌ای‌ها حالا لوزی هستند، گروه‌بندی شده‌اند و تم فعال مشخص است',
      'فونت‌های فارسی واقعی: وزیرمتن، نوتو سنز و نوتو نسخ؛ متن فارسی حالا با فونت انتخابی نمایش داده می‌شود',
      'افزودن فونت دلخواه: فونت TTF، OTF یا WOFF2 خودتان را تا ۱۰ مگابایت اضافه کنید',
      'صدای خروج از ویس: وقتی خودتان از کانال خارج می‌شوید، صدایی متفاوت با صدای ورود پخش می‌شود',
    ],
    en: [
      'Redesigned theme picker: diamond swatches, grouped themes and a clear active theme',
      'Real Persian fonts: Vazirmatn, Noto Sans and Noto Naskh; Persian text now uses the chosen font',
      'Add your own font: TTF, OTF or WOFF2 up to 10 MB',
      'Leaving voice: when you leave a channel, you hear a sound that is different from the join sound',
    ],
  },
  '0.2.35': {
    fa: [
      'بخش جدید «ظاهر» در تنظیمات: تم و تصویر زمینه به این بخش منتقل شدند',
      'سبک آیکون‌ها: آیکون‌های داخل برنامه را خطی، معمولی یا پررنگ کنید',
      'فونت و اندازه‌ی متن: فونت برنامه (وزیرمتن، Inter یا Fira Sans) و اندازه‌ی متن (کوچک، متوسط، بزرگ) را انتخاب کنید',
      'رنگ آیکون تری: آیکون کوچک کنار ساعت را آبی، طلایی، سبز یا صورتی کنید. آیکون فایل نصب ثابت می‌ماند',
    ],
    en: [
      'New Appearance section in Settings: the theme and the background picture moved here',
      'Icon style: make the icons inside the app thin, normal or bold',
      'Font and text size: pick the app font (Vazirmatn, Inter or Fira Sans) and the text size (small, medium, large)',
      'Tray icon color: make the small icon near the clock blue, gold, green or pink. The app file icon stays the same',
    ],
  },
  '0.2.34': {
    fa: [
      'شش تم رنگی جدید: کاشی ایرانی، شفق شمالی، گیلاس بهاری، جنگل، غروب کویر و شبکه‌ی نئون. هر کدوم فقط رنگ‌های خودشون رو دارن',
      'تصویر زمینه‌ی دلخواه: یک عکس JPG از خودت پشت برنامه بذار. کم‌رنگی و تاری‌اش رو تنظیم کن. عکس فقط روی همین دستگاه ذخیره می‌شه',
      'عکس‌های بزرگ قبل از ذخیره خودکار کوچک می‌شن و حداکثر ۱۵ مگابایت پذیرفته می‌شه',
    ],
    en: [
      'Six new color themes: Persian tile, Aurora, Sakura, Forest, Desert sunset and Neon cyber. Each one has only its own colors',
      'Your own background picture: put a JPG behind the app, and adjust its fade and blur. The picture is saved only on this computer',
      'Large pictures are made smaller automatically before saving, up to 15 MB',
    ],
  },
  '0.2.33': {
    fa: [
      'کلید صحبت: در حالت «فشار دادن برای صحبت»، کلید را خودتان انتخاب کنید. انتخاب سریع، پیش‌فرض، و تست همان‌جا: کلید را نگه دارید تا ببینید کار می‌کند',
      'نشانگر صحبت: حلقه‌ی دور آواتار و نوار موج کنار اسم کسی که حرف می‌زند، حالا روی سرورهای واقعی هم نشان داده می‌شود',
      'بات‌های موزیک: اتاق‌هایی که داخل دسته‌ی بالایی‌شان آدم هست، دیگر با بستن آن دسته مخفی نمی‌شوند',
      'صدای ورود: وقتی خودتان وارد کانال می‌شوید، صدای جدای سه‌نتی پخش می‌شود. صدای ورود دیگران به کانال شما همان قبلی است',
      'انیمیشن دکمه‌ها: هر دکمه بسته به کاری که می‌کند حرکت متفاوتی دارد (ارسال با موج، حذف با لرزش، و …). اگر «کاهش حرکت» در سیستم روشن باشد، انیمیشنی نیست',
    ],
    en: [
      'Talk key: in push-to-talk mode, choose your own key. Quick picks, a default button, and a test in place: hold the key to see that it works',
      'Speaking indicator: the ring around the avatar and the wave next to the name of whoever is talking now also show on real servers',
      'Music bots: rooms with people in them are no longer hidden when the category above them is collapsed',
      'Join sound: when you enter a channel you hear a separate three-note sound. The sound for someone else joining your channel is unchanged',
      'Button animations: each button moves in a way that fits what it does (send ripples, delete shakes, and so on). If reduced motion is on in your system, there is no animation',
    ],
  },
  '0.2.32': {
    fa: [
      'قفل با رمز اصلی (اختیاری): با یک رمز، برنامه قفل می‌شود و هویت‌های شما رمزدار ذخیره می‌شوند. از بخش «امنیت» در تنظیمات فعال کنید',
      'قفل خودکار بعد از ۰، ۵، ۱۵ یا ۳۰ دقیقه بیکاری، و دکمه‌ی «قفل کردن فوری»',
      'پشتیبان رمزدار: یک فایل پشتیبان از هویت‌ها بسازید و هر وقت لازم شد برگردانید. هنگام بازیابی، برای هر هویت متناقض انتخاب کنید کدام نگه داشته شود',
      'اگر رمز اصلی را فراموش کردید، با یک فایل پشتیبان و رمز آن می‌توانید رمز جدید تعیین کنید',
    ],
    en: [
      'Master password (optional): lock ava with one password. Your identities are then stored encrypted. Turn it on in Settings, Security',
      'Auto-lock after 0, 5, 15 or 30 minutes of inactivity, and a "Lock now" button',
      'Encrypted backup: make a backup file of your identities and restore it any time. When restoring, choose which copy to keep for each conflicting identity',
      'If you forget the master password, you can set a new one with a backup file and its password',
    ],
  },
  '0.2.31': {
    fa: [
      'اعلان پیام کانال: انتخاب کنید فقط وقتی اسمتان گفته می‌شود اعلان بدهد، یا برای همه‌ی پیام‌ها',
      'اعلان ورود و خروج کاربران به کانال شما (هر کدام جداگانه قابل روشن و خاموش شدن است)',
      'بخش جدید «لاگ‌ها» (فقط نسخه‌ی دسکتاپ): ذخیره‌ی پیام‌های چت و لاگ دیباگ روی همین سیستم، با سقف حجم ۵، ۲۰ یا ۵۰ مگابایت. متن پیام‌ها فقط در لاگ چت است',
      'ویندوز: اجرا همراه ویندوز، و بستن پنجره که برنامه را به سینی کنار ساعت می‌برد (هر دو پیش‌فرض خاموش‌اند)',
      'تغییر مهم: اعلان‌های دسکتاپ حالا با کلید «اعلان دسکتاپ» کنترل می‌شوند. اگر اعلان اسم‌گفته‌شدن نمی‌آید، این کلید را روشن کنید',
    ],
    en: [
      'Channel message popups: choose whether only messages that name you show a popup, or all messages',
      'Popups when someone joins or leaves your channel (each can be turned on or off)',
      'New Logs section (desktop only): save chat messages and a debug log on this computer, with a size limit of 5, 20 or 50 MB. Message text is only in the chat log',
      'Windows: start with Windows, and closing the window keeps ava in the tray next to the clock (both off by default)',
      'Important change: desktop popups are now controlled by the "Desktop notifications" switch. If name-mention popups stopped, turn that switch on',
    ],
  },
  '0.2.30': {
    fa: [
      'تنظیم حساسیت تشخیص صدا: در حالت «صدا» می‌توانید تعیین کنید صداهای آرام فرستاده نشوند',
      'بهره‌ی میکروفون: صدای میکروفون را تا ۴۰۰٪ بلندتر یا تا ۰٪ آرام‌تر کنید',
      'حذف نویز پس‌زمینه: نویزهای ثابت مثل پنکه و کیبورد کم می‌شوند',
      'میانبرهای قطع میکروفون، قطع صدا و نگه داشتن برای صحبت قابل تغییر شدند',
    ],
    en: [
      'Voice activation level: in voice mode you can choose which quiet sounds are not sent',
      'Microphone gain: make your microphone louder or quieter, from 0% to 400%',
      'Background noise suppression: steady noise such as fans and keyboards is reduced',
      'Mute, deafen and push-to-talk shortcuts can now be changed',
    ],
  },
  '0.2.29': {
    fa: [
      'اشتراک صفحه‌نمایش جدید: دکمه‌ی اشتراک در نوار سرورها، و نوار «تماشای اشتراک» بالای چت کانال',
      'هر اشتراک حداکثر ۴ بیننده دارد و کیفیتش ۷۲۰p است',
      'نکته: این قابلیت به یک سرور اشتراک نیاز دارد که هنوز فعال نشده؛ تا آن موقع پیام «تنظیم نشده» نمایش داده می‌شود',
    ],
    en: [
      'New screen sharing: a share button in the server bar, and a "Watch screen share" bar above the channel chat',
      'Each share allows up to 4 viewers at 720p',
      'Note: this needs a sharing server that is not active yet; until then the app shows a "not set up" message',
    ],
  },
  '0.2.28': {
    fa: [
      'اتصال به سرور TeamSpeak 3 پایدارتر شد: میکروفون و بلندگو جداگانه باز می‌شوند، و اگر یکی‌شان نبود، برنامه باز می‌ماند و خطا را نشان می‌دهد',
      'خطاهای سرور و خطاهای دستگاه صوتی حالا به‌صورت اعلان نمایش داده می‌شوند',
      'بعد از قطع و وصل مجدد به یک سرور، پیام‌های اتصال قبلی دیگر به اتصال جدید نمی‌آیند',
      'اشتراک صفحه‌نمایش TeamSpeak 6 موقتاً از برنامه خارج شده است؛ کدش برای بعد نگه داشته شده',
    ],
    en: [
      'More reliable TeamSpeak 3 connection: microphone and speaker open separately, and if one is missing the app keeps running and shows the error',
      'Server errors and audio device errors now appear as notices',
      'After reconnecting to a server, events from the old connection no longer reach the new one',
      'TeamSpeak 6 screen sharing is temporarily removed from the app; its code is kept for later',
    ],
  },
  '0.2.26': {
    fa: [
      'منوی راست‌کلیک روی پیام‌ها: پاسخ دادن، کپی متن و شناسه، افزودن واکنش و حذف از این دستگاه',
      'منوی راست‌کلیک روی کاربران در درخت کانال: پیام خصوصی، تنظیم صدا و کپی نام یا شناسه‌ی عددی',
      'نوار پاسخ بالای کادر نوشتن پیام؛ پاسخ به‌صورت منشن ارسال می‌شود',
    ],
    en: [
      'Right-click menu on messages: reply, copy text or ID, add reaction, and delete from this computer',
      'Right-click menu on people in the channel tree: private message, adjust volume, copy name or numeric ID',
      'Reply bar above the message box; replies are sent as a mention',
    ],
  },
  '0.2.25': {
    fa: [
      'پیام‌های خصوصی را می‌توانید حذف کنید: یک گفتگو از لیست، یک پیام داخل گفتگو، یا همه‌ی پیام‌های خصوصی از بخش پیشرفته‌ی تنظیمات',
      'حذف پیام‌ها فقط روی همین کامپیوتر انجام می‌شود و از کامپیوتر طرف مقابل پاک نمی‌شود',
    ],
    en: [
      'You can now delete private messages: a whole conversation from the list, a single message inside a conversation, or all private messages from Settings → Advanced',
      'Deleting only happens on this computer; the other person’s copy is not removed',
    ],
  },
  '0.2.24': {
    fa: [
      'پنل کاربر پایین صفحه مرتب‌تر شد: دکمه‌ی خروج از سرور جدا و با حاشیه‌ی قرمز نمایش داده می‌شود تا به‌اشتباه زده نشود',
      'نام کانال فعلی در پنل کاربر دیگر بریده نمی‌شود و برچسب قطع صدا فارسی شد',
    ],
    en: [
      'The user panel is tidier: the leave button is separate and outlined in red so it is not hit by accident',
      'The current channel name in the user panel is no longer cut off, and the deafen label is fully in Persian',
    ],
  },
  '0.2.23': {
    fa: [
      'بخش تنظیمات مرتب‌تر شد: عنوان‌های تکراری و کارت‌های داخل کارت حذف شدند و متن‌های بلند دیگر بیرون نمی‌زنند',
      'ارتفاع پنجره‌ی تنظیمات بین بخش‌ها ثابت است و دیگر نمی‌پرد',
    ],
    en: [
      'Settings look tidier: duplicate headings and nested cards are gone, and long labels wrap instead of overflowing',
      'The settings window keeps the same height between sections',
    ],
  },
  '0.2.22': {
    fa: [
      'تنظیمات به بخش‌های مرتب تقسیم شد: برنامه، میکروفون، بلندگو، میانبرها، اعلان‌ها و به‌روزرسانی',
      'صدای ورود و خروج را از بخش اعلان‌ها می‌توانید روشن یا خاموش کنید',
    ],
    en: [
      'Settings are now split into sections: App, Microphone, Speaker, Shortcuts, Notifications and Updates',
      'Join and leave sounds can be turned on or off from the Notifications section',
    ],
  },
  '0.2.21': {
    fa: [
      'کلیک روی یک نفر در درخت کانال، کارت صدای او را باز می‌کند: می‌توانید صدایش را بین ۰ تا ۲۰۰٪ تنظیم کنید یا فقط برای خودتان بی‌صدایش کنید',
      'این تنظیم فقط روی دستگاه شما اثر دارد و نفر مقابل متوجه نمی‌شود',
    ],
    en: [
      'Click a person in the channel tree to set their volume (0 to 200%) or mute them for you only',
      'The change is only on your computer; the other person does not notice',
    ],
  },
  '0.2.20': {
    fa: [
      'صفحه‌ی چت: حباب پیام‌های خودتان، نوار ورودی شناور و واکنش‌های نرم‌تر',
      'هر کاربر یک شماره‌ی ID عددی ثابت دارد که از هویت TeamSpeak او ساخته می‌شود و روی همه‌ی سرورها یکسان است',
      'پس‌زمینه‌ی پروفایل: می‌توانید یکی از پس‌زمینه‌های آماده را انتخاب کنید یا تصویر دلخواه بگذارید',
    ],
    en: [
      'Chat page: your own message bubbles, a floating composer and softer reactions',
      'Each person has a stable numeric ID taken from their TeamSpeak identity, the same on every server',
      'Profile background: pick a ready-made background or upload your own picture',
    ],
  },
  '0.2.19': {
    fa: [
      'بات‌های موزیک که داخل کانال‌های جداکننده (اسپیسر) هستند حالا در درخت کانال دیده می‌شوند و می‌شود وارد آن‌ها شد',
      'بالای هر کانال و پیام خصوصی یک کارت خوش‌آمد زیباتر نشان داده می‌شود',
    ],
    en: [
      'Music bots parked in spacer channels now show in the channel tree and can be joined',
      'A nicer welcome block is shown at the top of every channel and private chat',
    ],
  },
  '0.2.18': {
    fa: [
      'صفحه‌ی اصلی: کارت‌های سرور با نوار رنگی وضعیت، دکمه‌های رنگی و کارت خط‌چین برای افزودن سرور',
      'درخت کانال: آیکون هر کانال، شمارنده‌ی قرمز برای کانال پر و نوار موج برای کسی که صحبت می‌کند',
      'لیست اعضا و پنل کاربری: شمارنده‌ی بخش‌ها، کارت گرد پنل کاربری و دکمه‌ی خروج قرمز',
      'تنظیمات: هر بخش داخل کارت جداگانه نمایش داده می‌شود',
    ],
    en: [
      'Home: server cards with a status-coloured top, coloured buttons and a dashed add card',
      'Channel tree: an icon for each channel, a red counter for full channels and a wave for whoever is talking',
      'Member list and user panel: section counters, a rounded user panel and a red leave button',
      'Settings: each group is shown in its own card',
    ],
  },
  '0.2.17': {
    fa: [
      'اگر کانال رمز دارد یا پر است، ورود انجام نمی‌شود و یک پیام کوتاه دلیلش را نشان می‌دهد',
    ],
    en: [
      'If a channel has a password or is full, joining is stopped and a short notice says why',
    ],
  },
  '0.2.16': {
    fa: [
      'لوگوی تازه‌ی اوا به‌عنوان آیکون برنامه و نسخه‌ی وب',
    ],
    en: [
      'New ava logo as the app icon and on the web version',
    ],
  },
  '0.2.15': {
    fa: [
      'آواتار افراد: عکس آواتار هر نفر از سرور گرفته می‌شود و عکس خودت هم برای بقیه ارسال می‌شود',
      'کسانی که عکس ندارند یک چهره‌ی کاراکتری ثابت و منحصر به فرد می‌گیرند',
      'پیام‌های خصوصی: جستجوی گفتگو، پیش‌نمایش آخرین پیام و شمارنده‌ی پیام خوانده‌نشده',
    ],
    en: [
      'Avatars: everyone\'s TeamSpeak picture is shown, and your picture is sent to the server',
      'People without a picture get a fixed, unique character avatar',
      'Private chats: search, last message preview and unread counter',
    ],
  },
  '0.2.14': {
    fa: [
      'نشانگر صحبت کردن: حلقه‌ی دور آواتار وقتی کسی صحبت می‌کند، نفس‌کشان است',
      'ورود به صفحه‌ها با انیمیشن از سمت راست',
      'کارت سرورها و دکمه‌ها با ماوس و کلیک واکنش نشان می‌دهند',
      'انیمیشن‌ها با تنظیم «کاهش حرکت» سیستم خاموش می‌شوند',
    ],
    en: [
      'Speaking indicator: the ring around an avatar pulses while someone talks',
      'Pages slide in from the right',
      'Server cards and buttons react to hover and click',
      'Animations turn off when reduced motion is on in system settings',
    ],
  },
  '0.2.13': {
    fa: [
      'دکمه‌ی اتصال در کارت سرورها کوچک‌تر و وسط‌چین شد',
    ],
    en: [
      'Connect button on server cards is smaller and centered',
    ],
  },
  '0.2.12': {
    fa: [
      'رفع خش صدا: بلندگو دیگر نمونه‌های صوتی را از دست نمی‌دهد',
      'کارت سرورها فشرده‌تر و خواناتر شد',
      'دکمه‌ی پیام‌های خصوصی در صفحه‌ی اصلی با شمارش خوانده‌نشده',
      'دکمه‌ی ربات موزیک در کارت پروفایل کامل نمایش داده می‌شود',
    ],
    en: [
      'Fixed crackle: the speaker no longer drops audio samples',
      'Tidier server cards',
      'Private messages button on home with unread count',
      'Music bot button fits fully on the profile card',
    ],
  },
  '0.2.11': {
    fa: [
      'کیفیت صدا بهتر شد: تبدیل نرخ نمونه نرم‌تر، فیلتر صدای زمزمه‌ی میکروفون و بیت‌ریت بالاتر',
      'نام برنامه به «اوا» تغییر کرد',
      'نوار سمت راست فقط گفتگوهای خصوصی خوانده‌نشده را نشان می‌دهد',
    ],
    en: [
      'Better voice quality: smoother resampling, mic rumble filter and higher bitrate',
      'App renamed to ava (اوا)',
      'The side bar shows only unread private chats',
    ],
  },
  '0.2.10': {
    fa: [
      'کارت پروفایل هر کاربر، رول‌های سرور او را با رنگ نشان می‌دهد',
      'صفحه‌ی پروفایل: تغییر نام نمایشی، بیو و عکس پروفایل',
      'اصلاح چیدمان صفحه‌ی پروفایل و حذف حالت ورودی از آن',
    ],
    en: [
      'Member profile cards show each person\'s server roles in color',
      'Profile page: change display name, bio and picture',
      'Profile layout fixes; input mode removed from the profile page',
    ],
  },
  '0.2.9': {
    fa: [
      'گفتگوهای خصوصی بالای نوار سمت راست با شمارش پیام‌های خوانده‌نشده',
      'صفحه‌ی جدا برای پیام‌های خصوصی با دکمه‌ی بازگشت',
      'پروفایل: تغییر نام نمایشی، بیو و عکس پروفایل',
      'خروج از سرور با انیمیشن برگشت به صفحه‌ی اصلی',
      'صفحه‌ی شروع با آیکون و انیمیشن، و اصلاح چیدمان صفحه‌ی اصلی',
    ],
    en: [
      'Private chats at the top of the side bar with unread counts',
      'Private messages have their own page with a back button',
      'Profile: change display name, bio and picture',
      'Leave server returns to home with an animation',
      'Startup screen with icon and animation; home layout fixes',
    ],
  },
  '0.2.8': {
    fa: [
      'صفحه‌ی شروع با نمایش آیکون برنامه و انیمیشن ورود',
      'پنل کاربری حالا صفحه‌ی جدا دارد، با دکمه‌ی بازگشت',
      'خروج از ویس فقط از کانال ویس فعلی خارج می‌کند',
      'دکمه‌ی امتحان دمو حذف شد و افزودن سرور به صفحه‌ی اصلی برگشت',
    ],
    en: [
      'Startup screen with the app icon and entry animation',
      'Profile now has its own page with a back button',
      'Leave voice leaves only the current voice channel',
      'Removed the demo button; add server is back on home',
    ],
  },
  '0.2.7': {
    fa: [
      'دکمه‌ی خروج از ویس، فقط از کانال ویس فعلی خارج می‌کند',
      'صفحه‌ی سرورها با کارت‌های مربعی، منوی ویرایش و حذف سرور',
      'پنل کاربری کامل با وضعیت و حالت ورودی صدا',
    ],
    en: [
      'Leave voice button leaves only the current voice channel',
      'Servers page with square cards, and edit and remove options',
      'Full profile page with status and voice mode',
    ],
  },
};
