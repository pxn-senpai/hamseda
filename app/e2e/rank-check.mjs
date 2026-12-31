// Rank/role model in the browser demo: roles without icons, the default Guest group not
// outranking explicit roles, channel roles, talk power, profile card, channel tree,
// talk-power sorting, neo member panel and the admin panel.
// Usage: start the demo UI (VITE_STATIC_DEMO=1 npx vite --port 5199), then `node e2e/rank-check.mjs`.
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

async function openDemo({ ui = 'classic', lang = 'fa', theme = 'dark', width = 1360, height = 900 } = {}) {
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
	await page.waitForTimeout(1300);
	return page;
}

const shot = async (page, name) => {
	if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

// ---- classic, Persian, dark ----
{
	const page = await openDemo();
	const members = page.locator('.members');
	await members.waitFor({ timeout: 10000 });

	const miraRow = members.locator('.member-row', { hasText: 'Mira' }).first();
	check('member list shows Mira', (await miraRow.count()) === 1);
	const miraBadges = miraRow.locator('.rank-badges i');
	check('Mira has both roles (Admin with icon + VIP without icon)', (await miraBadges.count()) === 2, String(await miraBadges.count()));
	check('one role badge uses the downloaded icon', (await miraRow.locator('.rank-badges i img').count()) === 1);
	const iconBadge = miraRow.locator('.rank-badges i:has(> img)').first();
	const iconBox = await iconBadge.boundingBox();
	const iconImgBox = await iconBadge.locator('img').boundingBox();
	const iconBg = await iconBadge.evaluate((el) => getComputedStyle(el).backgroundColor);
	check('server group icon badge stays 18px', !!iconBox && Math.abs(iconBox.width - 18) < 0.6 && Math.abs(iconBox.height - 18) < 0.6, JSON.stringify(iconBox));
	check('server group icon image fills the 18px badge', !!iconImgBox && Math.abs(iconImgBox.width - 18) < 0.6 && Math.abs(iconImgBox.height - 18) < 0.6, JSON.stringify(iconImgBox));
	check('server group icon badge has a transparent background', iconBg === 'rgba(0, 0, 0, 0)', iconBg);
	const miraNameBox = await miraRow.locator('.m-name').boundingBox();
	const miraRowBox = await miraRow.boundingBox();
	check('icon badge does not squeeze the member name', !!miraNameBox && miraNameBox.width >= 16 && !!miraRowBox && miraRowBox.height <= 46, JSON.stringify({ name: miraNameBox, row: miraRowBox }));
	const badgeTexts = await miraBadges.allInnerTexts();
	check('a role without an icon falls back to its first letter', badgeTexts.some((t) => t.trim().length > 0), badgeTexts.join('|'));
	const miraTitle = (await miraRow.locator('.rank-badges').getAttribute('title')) ?? '';
	check('default Guest role is hidden when the person has explicit roles', !miraTitle.includes('مهمان'), miraTitle);
	check('channel role badge is shown next to the name', (await miraRow.locator('.chg-badge').count()) === 1);
	check('priority speaker and talker flags are shown', (await miraRow.locator('.tp-flag.priority').count()) === 1 && (await miraRow.locator('.tp-flag.talker').count()) === 1);

	const nikaRow = members.locator('.member-row', { hasText: 'Nika' }).first();
	check('talk power request is shown to moderators', (await nikaRow.locator('.tp-request').count()) === 1);
	const nikaTitle = (await nikaRow.locator('.rank-badges').getAttribute('title')) ?? '';
	check('a Member does not show the default Guest badge', nikaTitle.includes('عضو') && !nikaTitle.includes('مهمان'), nikaTitle);
	const sectionTitles = await members.locator('h4 .mem-title').allInnerTexts();
	check('sections include roles without icons', sectionTitles.includes('ناظر') && sectionTitles.includes('عضو'), sectionTitles.join('|'));
	const guestIndex = sectionTitles.indexOf('مهمان');
	check('Guest section is listed after explicit roles', guestIndex > sectionTitles.indexOf('عضو') && guestIndex > sectionTitles.indexOf('ناظر'), sectionTitles.join('|'));
	const badgeTitles = await members.locator('.member-row .rank-badges').evaluateAll((els) => els.map((e) => e.getAttribute('title') ?? ''));
	const guestBadges = badgeTitles.filter((t) => t.includes('مهمان'));
	check('Guest badge appears only on the guest-only person', guestBadges.length === 1, guestBadges.join('|'));
	const guestSec = members.locator('section').filter({ has: page.locator('h4', { hasText: 'مهمان' }) });
	check('only the guest-only person lands in the Guest section', (await guestSec.locator('.member-row').count()) === 1 && (await guestSec.innerText()).includes('Bardia'), await guestSec.innerText().catch(() => ''));
	const bardiaRow = members.locator('.member-row', { hasText: 'Bardia' }).first();
	check('default channel group is not shown as a channel role', (await bardiaRow.locator('.chg-badge').count()) === 0);
	check('roles without icons are not hidden', (await members.locator('.rank-badges i').count()) >= 4);
	await shot(page, 'rank-members-classic');

	// profile card
	await miraRow.click();
	await page.locator('.profile-card').waitFor({ timeout: 5000 });
	const card = page.locator('.profile-card');
	const cardText = await card.innerText();
	check('profile shows all roles including VIP', cardText.includes('مدیر') && cardText.includes('وی‌آی‌پی'));
	check('profile hides the default Guest role', !cardText.includes('مهمان'));
	check('profile shows the channel role', (await card.locator('.profile-channel-role').innerText()).includes('مدیر کانال'));
	check('profile shows talk power', cardText.includes('قدرت صحبت') && cardText.includes('۷۵'));
	check('profile shows talker and priority speaker chips', cardText.includes('گوینده‌ی ویژه') && cardText.includes('اجازه‌ی صحبت'));
	check('profile shows the real database id (cldbid)', cardText.includes('شناسه‌ی دیتابیس') && cardText.includes('100'));
	check('profile labels the derived number as unique id', cardText.includes('شناسه‌ی یکتا'));
	await shot(page, 'rank-profile-classic');
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);

	// channel tree: needed talk power and badges
	const strategy = page.locator('.channel', { hasText: 'اتاق استراتژی' }).first();
	check('channel row shows needed talk power', (await strategy.locator('.ch-talk-power').innerText()).includes('۵۰'));
	const lobby = page.locator('.ch-item', { hasText: 'لابی' }).first();
	await lobby.locator('.channel-users-toggle').click();
	await page.waitForTimeout(250);
	check('channel tree shows role badges', (await lobby.locator('.channel-users .rank-badges').count()) >= 2);
	check('channel tree shows channel role badges', (await lobby.locator('.channel-users .chg-badge').count()) >= 2);
	const chIconBox = await lobby.locator('.channel-users .rank-badges i:has(> img)').first().boundingBox();
	check('channel tree icon badge stays 18px', !!chIconBox && Math.abs(chIconBox.width - 18) < 0.6 && Math.abs(chIconBox.height - 18) < 0.6, JSON.stringify(chIconBox));
	await shot(page, 'rank-channels-classic');

	// optional talk-power sorting
	const sortBtn = page.locator('button[aria-label="مرتب‌سازی بر اساس قدرت صحبت"]');
	check('talk power sort button exists', (await sortBtn.count()) === 1);
	await sortBtn.click();
	await page.waitForTimeout(250);
	check('talk power sort is pressed', (await sortBtn.getAttribute('aria-pressed')) === 'true');
	check('talk power sort is remembered', (await page.evaluate(() => localStorage.getItem('hamseda.sortByTalkPower'))) === '1');
	const firstUser = await lobby.locator('.channel-users > li .u-name').first().innerText();
	check('highest talk power comes first', firstUser.includes('Mira'), firstUser);
	await shot(page, 'rank-sort-talkpower');

	// admin panel screenshots
	await page.locator('.pane-head .icon-btn').first().click();
	await page.locator('.menu [role="menuitem"]', { hasText: 'پنل ادمین' }).click();
	await page.locator('.qp-card').first().waitFor({ timeout: 10000 });
	await page.getByRole('tab', { name: 'نقش‌های سرور', exact: true }).click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(300);
	check('admin panel shows the icon preview', (await page.locator('.qp-icon-preview-wrap').count()) >= 1);
	check('admin panel shows default groups', (await page.locator('.query-defaults').count()) === 1);
	await shot(page, 'rank-admin-groups');
	await page.getByRole('tab', { name: 'نقش‌های کانال', exact: true }).click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(300);
	check('admin panel lists channel groups', (await page.locator('.query-table tbody tr', { hasText: 'Channel Admin' }).count()) === 1);
	await shot(page, 'rank-admin-channelgroups');
	await page.getByRole('tab', { name: 'دسترسی‌ها', exact: true }).click();
	await page.locator('.query-perm-help').waitFor({ timeout: 10000 });
	await page.waitForTimeout(300);
	check('admin panel explains Skip/Negate/Grant', (await page.locator('.query-perm-help').innerText()).includes('Skip'));
	await shot(page, 'rank-admin-perms');
	await page.locator('.modal-close, .modal-head .icon-btn').first().click().catch(() => {});
	check('no page errors in classic run', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}

// ---- neo, Persian, dark ----
{
	const page = await openDemo({ ui: 'neo' });
	await page.locator('.mp-fab').click();
	await page.locator('.mp').waitFor({ timeout: 10000 });
	await page.waitForTimeout(300);
	const mp = page.locator('.mp');
	const miraRow = mp.locator('.mp-row', { hasText: 'Mira' }).first();
	check('neo: Mira row is shown', (await miraRow.count()) === 1);
	check('neo: role badges are shown', (await miraRow.locator('.rank-badges i').count()) === 2, String(await miraRow.locator('.rank-badges i').count()));
	check('neo: role without icon shows its letter', (await miraRow.locator('.rank-badges i').allInnerTexts()).some((t) => t.trim().length > 0));
	const neoIcon = miraRow.locator('.rank-badges i:has(> img)').first();
	const neoIconBox = await neoIcon.boundingBox();
	const neoImgBox = await neoIcon.locator('img').boundingBox();
	check('neo: icon badge stays 17px', !!neoIconBox && Math.abs(neoIconBox.width - 17) < 0.6 && Math.abs(neoIconBox.height - 17) < 0.6, JSON.stringify(neoIconBox));
	check('neo: icon image fills the badge', !!neoImgBox && Math.abs(neoImgBox.width - 17) < 0.6 && Math.abs(neoImgBox.height - 17) < 0.6, JSON.stringify(neoImgBox));
	check('neo: channel role badge is shown', (await miraRow.locator('.chg-badge').count()) === 1);
	check('neo: talk request is shown', (await mp.locator('.mp-row', { hasText: 'Nika' }).first().locator('.tp-request').count()) === 1);
	check('neo: role badges appear for several members', (await mp.locator('.mp-row .rank-badges').count()) >= 4);
	const neoBadgeTitles = await mp.locator('.mp-row .rank-badges').evaluateAll((els) => els.map((e) => e.getAttribute('title') ?? ''));
	check('neo: Guest badge appears only on the guest-only person', neoBadgeTitles.filter((t) => t.includes('مهمان')).length === 1, neoBadgeTitles.join('|'));
	check('neo: default channel group badge is hidden', (await mp.locator('.mp-row', { hasText: 'Bardia' }).first().locator('.chg-badge').count()) === 0);
	const neoSections = await mp.locator('.mp-list section h5').allInnerTexts();
	check('neo: member panel shows a section per role', ['ناظر', 'عضو', 'مهمان'].every((r) => neoSections.some((t) => t.includes(r))), neoSections.join('|'));
	check('neo: Guest section is listed after explicit roles', neoSections.findIndex((t) => t.includes('مهمان')) > neoSections.findIndex((t) => t.includes('عضو')), neoSections.join('|'));
	await shot(page, 'rank-members-neo');

	await miraRow.locator('.mp-main').click();
	await page.locator('.profile-card').waitFor({ timeout: 5000 });
	const cardText = await page.locator('.profile-card').innerText();
	check('neo: profile shows all roles', cardText.includes('مدیر') && cardText.includes('وی‌آی‌پی'));
	check('neo: profile shows channel role and talk power', cardText.includes('مدیر کانال') && cardText.includes('قدرت صحبت'));
	await shot(page, 'rank-profile-neo');
	check('no page errors in neo run', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}

// ---- English classic: labels ----
{
	const page = await openDemo({ lang: 'en' });
	const miraRow = page.locator('.members .member-row', { hasText: 'Mira' }).first();
	await miraRow.click();
	await page.locator('.profile-card').waitFor({ timeout: 5000 });
	const cardText = await page.locator('.profile-card').innerText();
	check('English: profile shows channel role and talk power', cardText.toLowerCase().includes('channel role') && cardText.toLowerCase().includes('talk power'));
	check('English: profile shows database id and unique id', cardText.toLowerCase().includes('database id (cldbid)') && cardText.toLowerCase().includes('unique id'));
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	const kianEn = page.locator('.members .member-row', { hasText: 'Kian' }).first();
	const kianTitle = (await kianEn.locator('.rank-badges').getAttribute('title')) ?? '';
	check('English: explicit role hides the default Guest badge', kianTitle.includes('Moderator') && !kianTitle.includes('Guest'), kianTitle);
	const bardiaEn = page.locator('.members .member-row', { hasText: 'Bardia' }).first();
	const bardiaTitle = (await bardiaEn.locator('.rank-badges').getAttribute('title')) ?? '';
	check('English: guest-only person shows Guest', bardiaTitle.includes('Guest'), bardiaTitle);
	check('no page errors in English run', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}

await browser.close();
console.log(failed === 0 ? `RESULT: PASS (${total} checks)` : `RESULT: ${failed} of ${total} FAILED`);
process.exit(failed ? 1 : 0);
