// Admin panel (ServerQuery) in the browser demo: Persian labels, tabs, search, sorting,
// two-step confirmations, demo actions, neo/light/English layouts.
// Usage: start the demo UI (VITE_STATIC_DEMO=1 npx vite --port 5199), then `node e2e/query-panel-check.mjs`.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE ?? 'http://127.0.0.1:5199/';
const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

let failed = 0;
let total = 0;
const check = (name, ok, detail = '') => {
	total++;
	console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + detail}`);
	if (!ok) failed++;
};

const browser = await chromium.launch();

async function openPanel({ ui = 'classic', lang = 'fa', theme = 'dark', width = 1360, height = 900 } = {}) {
	const context = await browser.newContext({ viewport: { width, height } });
	const page = await context.newPage();
	page.errors = [];
	page.on('pageerror', (e) => page.errors.push(String(e)));
	await page.addInitScript(([ui, lang, theme]) => {
		localStorage.clear();
		localStorage.setItem('hamseda.servers', JSON.stringify([{ id: 'd', mode: 'demo', name: 'Demo', address: 'demo.local', port: 9987, nickname: 'me' }]));
		localStorage.setItem('hamseda.uiStyle', ui);
		localStorage.setItem('hamseda.lang', lang);
		localStorage.setItem('hamseda.theme', theme);
	}, [ui, lang, theme]);
	await page.goto(BASE);
	await page.locator(ui === 'neo' ? '.nh-go' : '.srv-card .srv-btn').first().click();
	await page.locator('.composer textarea').waitFor({ timeout: 20000 });
	await page.waitForTimeout(1200);
	await page.locator('.pane-head .icon-btn').first().click();
	await page.locator('.menu [role="menuitem"]', { hasText: lang === 'fa' ? 'پنل ادمین' : 'Admin panel' }).click();
	await page.locator('.modal').waitFor({ timeout: 10000 });
	await page.locator('.qp-card').first().waitFor({ timeout: 10000 });
	await page.waitForTimeout(300);
	return page;
}

const tab = (page, name) => page.getByRole('tab', { name, exact: true });
const headers = (page) => page.locator('.query-table thead th').allInnerTexts();
const rowCount = (page) => page.locator('.query-table tbody tr').count();
const shot = async (page, name) => {
	if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

// ---- Persian, classic, dark: server info ----
{
	const page = await openPanel();
	check('panel opens from the server menu in the browser demo', (await page.locator('.modal-head h2').innerText()) === 'پنل ادمین');
	check('unencrypted warning is shown', (await page.locator('.query-warn').innerText()).includes('رمزنگاری ندارد'));
	check('demo badge is shown', (await page.locator('.query-demo-badge').innerText()) === 'داده‌ی نمونه');
	const tabs = await page.locator('.query-tabs button').allInnerTexts();
	check('six Persian tabs', tabs.join('|') === 'اطلاعات سرور|کاربران|کانال‌ها|نقش‌های سرور|بن‌ها|دسترسی‌ها', tabs.join('|'));
	const cards = await page.locator('.qp-card').allInnerTexts();
	check('server info cards are Persian', cards.some((c) => c.includes('نام سرور') && c.includes('جغدهای شب')) && cards.some((c) => c.includes('کاربران آنلاین')));
	const labels = await page.locator('.query-server-table th[scope="row"]').allInnerTexts();
	check('server fields have Persian labels', labels.includes('نام سرور') && labels.includes('نسخه') && labels.includes('سیستم‌عامل') && labels.includes('پورت'), labels.slice(0, 8).join('|'));
	check('no raw virtualserver_* labels', !labels.some((l) => l.startsWith('virtualserver_')), labels.filter((l) => l.startsWith('virtualserver_')).join('|'));
	await shot(page, 'query-server-fa-dark');

	// ---- clients ----
	await tab(page, 'کاربران').click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	const clientHeaders = await headers(page);
	check('client columns are Persian', ['نام', 'نوع کاربر', 'شناسه‌ی یکتا', 'سیستم‌عامل', 'آخرین اتصال', 'میکروفون بی‌صدا', 'نقش‌ها'].every((h) => clientHeaders.includes(h)), clientHeaders.join('|'));
	check('no raw client_* headers', !clientHeaders.some((h) => h.startsWith('client_')), clientHeaders.filter((h) => h.startsWith('client_')).join('|'));
	check('client rows loaded', (await rowCount(page)) === 9, String(await rowCount(page)));
	const miraRow = page.locator('.query-table tbody tr', { hasText: 'Mira' }).first();
	check('group ids are shown as Persian group names', (await miraRow.innerText()).includes('مدیر'));
	check('boolean columns are Persian', (await page.locator('.query-table tbody tr', { hasText: 'Dariush' }).first().innerText()).includes('بله'));
	await shot(page, 'query-clients-fa-dark');

	// search
	await page.locator('.query-search input').fill('Sara');
	await page.waitForTimeout(150);
	check('search filters rows', (await rowCount(page)) === 1, String(await rowCount(page)));
	await page.locator('.query-clear').click();
	await page.waitForTimeout(150);
	check('clearing search restores rows', (await rowCount(page)) === 9, String(await rowCount(page)));

	// sorting
	const nameSort = page.locator('.query-table thead .qp-sort').filter({ hasText: /^نام$/ });
	await nameSort.click();
	await page.waitForTimeout(150);
	const firstAsc = await page.locator('.query-table tbody tr').first().innerText();
	check('sort ascending changes the first row', firstAsc.includes('Arman'), firstAsc.slice(0, 40));
	check('aria-sort marks ascending', (await nameSort.evaluate((el) => el.closest('th')?.getAttribute('aria-sort'))) === 'ascending');
	await nameSort.click();
	await page.waitForTimeout(150);
	const firstDesc = await page.locator('.query-table tbody tr').first().innerText();
	check('sort descending changes the first row', firstDesc.includes('ServerQuery') || firstDesc.includes('Sara'), firstDesc.slice(0, 40));
	await nameSort.click();
	await page.waitForTimeout(150);

	// kick with two-step confirm
	const bardia = page.locator('.query-table tbody tr', { hasText: 'Bardia' }).first();
	await bardia.getByRole('button', { name: 'اخراج', exact: true }).click();
	check('kick asks for a second click', (await bardia.getByRole('button', { name: 'برای اخراج دوباره بزن', exact: true }).count()) === 1);
	await bardia.getByRole('button', { name: 'برای اخراج دوباره بزن', exact: true }).click();
	await page.waitForTimeout(300);
	check('kick removes the client', (await rowCount(page)) === 8, String(await rowCount(page)));
	check('kick shows a Persian notice', (await page.locator('.query-notice').innerText()).includes('کاربر اخراج شد'));

	// ban with two-step confirm
	const leila = page.locator('.query-table tbody tr', { hasText: 'Leila' }).first();
	await leila.getByRole('button', { name: 'بن', exact: true }).click();
	await leila.getByRole('button', { name: 'برای بن دوباره بزن', exact: true }).click();
	await page.waitForTimeout(300);
	check('ban removes the client', (await rowCount(page)) === 7, String(await rowCount(page)));
	check('ban shows a Persian notice', (await page.locator('.query-notice').innerText()).includes('کاربر بن شد'));

	// ---- bans ----
	await tab(page, 'بن‌ها').click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	const banHeaders = await headers(page);
	check('ban columns are Persian', ['شناسه‌ی بن', 'نام', 'شناسه‌ی یکتا', 'زمان ایجاد', 'مدت', 'دلیل', 'بن‌کننده'].every((h) => banHeaders.includes(h)), banHeaders.join('|'));
	check('new ban is listed', (await page.locator('.query-table tbody tr', { hasText: 'Leila' }).count()) === 1);
	check('permanent ban shows Forever', (await page.locator('.query-table tbody tr', { hasText: 'Kian' }).first().innerText()).includes('برای همیشه'));
	await shot(page, 'query-bans-fa-dark');

	// add ban
	await page.locator('.query-ban-form input').nth(0).fill('NewTroll');
	await page.locator('.query-ban-form input').nth(1).fill('تست');
	await page.getByRole('button', { name: 'افزودن بن', exact: true }).click();
	await page.getByRole('button', { name: 'برای افزودن بن دوباره بزن', exact: true }).click();
	await page.waitForTimeout(300);
	check('adding a ban works', (await page.locator('.query-table tbody tr', { hasText: 'NewTroll' }).count()) === 1);
	check('add ban shows a Persian notice', (await page.locator('.query-notice').innerText()).includes('بن اضافه شد'));

	// unban
	const troll = page.locator('.query-table tbody tr', { hasText: 'NewTroll' }).first();
	await troll.getByRole('button', { name: 'حذف بن', exact: true }).click();
	await troll.getByRole('button', { name: 'برای حذف بن دوباره بزن', exact: true }).click();
	await page.waitForTimeout(300);
	check('unban removes the ban', (await page.locator('.query-table tbody tr', { hasText: 'NewTroll' }).count()) === 0);

	// remove all bans
	await page.getByRole('button', { name: 'حذف همه‌ی بن‌ها', exact: true }).click();
	await page.getByRole('button', { name: 'برای حذف همه‌ی بن‌ها دوباره بزن', exact: true }).click();
	await page.waitForTimeout(300);
	check('remove all bans empties the list', (await page.locator('.query-empty').innerText()).includes('چیزی برای نمایش نیست'));

	// ---- channels ----
	await tab(page, 'کانال‌ها').click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	const channelHeaders = await headers(page);
	check('channel columns are Persian', ['شناسه‌ی کانال', 'نام کانال', 'موضوع', 'کدک', 'حداکثر کاربر', 'رمزدار', 'کاربران کانال'].every((h) => channelHeaders.includes(h)), channelHeaders.join('|'));
	const lobby = page.locator('.query-table tbody tr', { hasText: 'لابی' }).first();
	check('codec is shown by name', (await lobby.innerText()).includes('Opus Voice'));
	check('channel flags are Persian', (await page.locator('.query-table tbody tr', { hasText: 'حمله ۲' }).first().innerText()).includes('بله'));
	await shot(page, 'query-channels-fa-dark');

	// ---- groups ----
	await tab(page, 'نقش‌های سرور').click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	const groupHeaders = await headers(page);
	check('group columns are Persian', ['شناسه‌ی نقش', 'نام', 'نوع', 'شناسه‌ی آیکون', 'ذخیره در دیتابیس', 'ترتیب'].every((h) => groupHeaders.includes(h)), groupHeaders.join('|'));
	check('group type is Persian', (await page.locator('.query-table tbody tr', { hasText: 'مدیر' }).first().innerText()).includes('عادی'));
	await shot(page, 'query-groups-fa-dark');

	// create group
	await page.locator('.query-group-form input').fill('پشتیبان');
	await page.getByRole('button', { name: 'ساخت نقش', exact: true }).click();
	await page.waitForTimeout(300);
	check('creating a group works', (await page.locator('.query-table tbody tr', { hasText: 'پشتیبان' }).count()) === 1);
	check('create group shows a Persian notice', (await page.locator('.query-notice').innerText()).includes('نقش ساخته شد'));

	// members of the new group
	const backup = page.locator('.query-table tbody tr', { hasText: 'پشتیبان' }).first();
	await backup.getByRole('button', { name: 'اعضا', exact: true }).click();
	await page.waitForTimeout(250);
	check('members panel opens with a Persian empty state', (await page.locator('.query-members').innerText()).includes('این نقش عضوی ندارد'));
	await page.locator('.query-members .icon-btn').click();

	// view permissions of the new group
	await backup.getByRole('button', { name: 'دیدن دسترسی‌ها', exact: true }).click();
	await page.waitForTimeout(300);
	check('view permissions switches to the permissions tab', (await tab(page, 'دسترسی‌ها').getAttribute('aria-selected')) === 'true');
	check('new group has no permissions yet', (await page.locator('.query-empty').innerText()).includes('دسترسی‌ای پیدا نشد'));

	// delete the new group
	await tab(page, 'نقش‌های سرور').click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	const backup2 = page.locator('.query-table tbody tr', { hasText: 'پشتیبان' }).first();
	await backup2.getByRole('button', { name: 'حذف نقش', exact: true }).click();
	await backup2.getByRole('button', { name: 'برای حذف نقش دوباره بزن', exact: true }).click();
	await page.waitForTimeout(300);
	check('deleting a group works', (await page.locator('.query-table tbody tr', { hasText: 'پشتیبان' }).count()) === 0);

	// ---- permissions ----
	await tab(page, 'دسترسی‌ها').click();
	await page.locator('.query-perms select').first().waitFor();
	await page.waitForTimeout(250);
	await page.locator('.query-perms select').first().selectOption({ label: 'ناظر' });
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	const permHeaders = await headers(page);
	check('permission columns are Persian', ['شناسه‌ی دسترسی', 'دسترسی', 'مقدار', 'معکوس', 'نادیده‌گرفته'].every((h) => permHeaders.includes(h)), permHeaders.join('|'));
	const pokeRow = page.locator('.query-table tbody tr', { hasText: 'b_client_poke' }).first();
	check('common permissions have Persian names', (await pokeRow.innerText()).includes('تکان دادن (Poke) کاربر'));
	await shot(page, 'query-perms-fa-dark');

	// search permissions by Persian name
	await page.locator('.query-search input').fill('تکان دادن');
	await page.waitForTimeout(150);
	check('permission search matches Persian names', (await rowCount(page)) === 1, String(await rowCount(page)));
	await page.locator('.query-clear').click();
	await page.waitForTimeout(150);

	// add a custom permission
	await page.locator('.query-perm-name input').fill('b_test_perm');
	await page.getByRole('button', { name: 'افزودن دسترسی', exact: true }).click();
	await page.waitForTimeout(300);
	check('adding a permission works', (await page.locator('.query-table tbody tr', { hasText: 'b_test_perm' }).count()) === 1);
	check('add permission shows a Persian notice', (await page.locator('.query-notice').innerText()).includes('دسترسی اضافه شد'));

	// remove the custom permission
	const testPerm = page.locator('.query-table tbody tr', { hasText: 'b_test_perm' }).first();
	await testPerm.getByRole('button', { name: 'حذف', exact: true }).click();
	await testPerm.getByRole('button', { name: 'برای حذف دوباره بزن', exact: true }).click();
	await page.waitForTimeout(300);
	check('removing a permission works', (await page.locator('.query-table tbody tr', { hasText: 'b_test_perm' }).count()) === 0);

	// add a common permission from the picker
	await page.locator('.query-perm-common select').selectOption('b_client_ban_delete');
	await page.waitForTimeout(100);
	check('common permission picker fills the name and shows its label', (await page.locator('.query-perm-name input').inputValue()) === 'b_client_ban_delete' && (await page.locator('.query-perm-preview').innerText()).includes('حذف بن'));
	await page.getByRole('button', { name: 'افزودن دسترسی', exact: true }).click();
	await page.waitForTimeout(300);
	check('common permission can be added', (await page.locator('.query-table tbody tr', { hasText: 'b_client_ban_delete' }).count()) === 1);

	check('no page errors in the classic Persian run', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}

// ---- neo, light, English, mobile ----
{
	const page = await openPanel({ ui: 'neo' });
	check('neo: panel opens with the grid layout', await page.evaluate(() => getComputedStyle(document.querySelector('.qp')).display === 'grid'));
	check('neo: server cards are visible', (await page.locator('.qp-card').count()) >= 6);
	await shot(page, 'query-server-fa-neo');
	await tab(page, 'کاربران').click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	await shot(page, 'query-clients-fa-neo');
	check('neo: no page errors', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}
{
	const page = await openPanel({ theme: 'light' });
	check('light: panel opens', (await page.locator('.qp-card').count()) >= 6);
	await tab(page, 'کاربران').click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	await shot(page, 'query-clients-fa-light');
	check('light: no page errors', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}
{
	const page = await openPanel({ lang: 'en' });
	check('English: title', (await page.locator('.modal-head h2').innerText()) === 'Admin panel');
	const tabs = await page.locator('.query-tabs button').allInnerTexts();
	check('English: tabs', tabs.join('|') === 'Server info|Clients|Channels|Server groups|Bans|Permissions', tabs.join('|'));
	check('English: warning', (await page.locator('.query-warn').innerText()).includes('not encrypted'));
	await tab(page, 'Clients').click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(250);
	const clientHeaders = await headers(page);
	check('English: client columns', ['Name', 'Client type', 'Unique ID', 'Platform', 'Last connected', 'Mic muted', 'Roles'].every((h) => clientHeaders.includes(h)), clientHeaders.join('|'));
	await shot(page, 'query-clients-en-dark');
	check('English: no page errors', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}
{
	// The channel pane (and its server menu) is hidden on narrow screens, so open the panel
	// at a desktop width and then shrink the window to check the modal still fits.
	const page = await openPanel({ width: 1024, height: 800 });
	await page.setViewportSize({ width: 390, height: 844 });
	await page.waitForTimeout(300);
	check('mobile: panel stays open after resizing', (await page.locator('.qp-card').count()) >= 6);
	const overflow = await page.evaluate(() => {
		const modal = document.querySelector('.modal');
		return modal ? modal.getBoundingClientRect().width > window.innerWidth + 1 : true;
	});
	check('mobile: modal fits the viewport', !overflow);
	await shot(page, 'query-server-fa-mobile');
	check('mobile: no page errors', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}

await browser.close();
console.log(failed === 0 ? `RESULT: PASS (${total} checks)` : `RESULT: ${failed} of ${total} FAILED`);
process.exit(failed ? 1 : 0);
