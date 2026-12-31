// Rank/role UX in the browser demo: role chips with a +N role list, the default role tagged
// and muted, role sections that collapse, the role filter and sort popovers, the channel
// card cap with +N, the profile card with role colours, and the server group manager in the
// admin panel (reorder with ▲▼, live preview, local colour).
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

const row = (page, scope, name) => page.locator(`${scope} .member-row`, { hasText: name }).first();

// ---- classic, Persian, dark ----
{
	const page = await openDemo();
	const members = page.locator('.members');
	await members.waitFor({ timeout: 10000 });
	await page.waitForTimeout(300);

	check('member list shows all demo people', (await members.locator('.member-row').count()) === 14, String(await members.locator('.member-row').count()));

	// ---- role chips: one chip plus +N ----
	const miraRow = row(page, '.members', 'Mira');
	check('member list shows Mira', (await miraRow.count()) === 1);
	const miraChips = miraRow.locator('.role-chip:not(.more)');
	check('one main role chip is shown per row', (await miraChips.count()) === 1, String(await miraChips.count()));
	check('the main chip is the highest role, FOUNDER', (await miraChips.first().locator('b').innerText()).trim() === 'FOUNDER', await miraChips.first().innerText());
	check('the chip keeps the raw role name as a tooltip', (await miraChips.first().getAttribute('title')) === '┃● FOUNDER');
	const more = miraRow.locator('.role-chip.more');
	check('extra roles are behind a +N chip', (await more.count()) === 1 && (await more.innerText()).includes('+۲'), await more.innerText().catch(() => ''));
	check('the +N chip is labelled', (await more.getAttribute('aria-label')) === 'نمایش همه‌ی نقش‌ها');
	const miraIcon = miraChips.first().locator('i img');
	check('a role with an icon shows the downloaded icon', (await miraIcon.count()) === 1);
	const chipIconBox = await miraChips.first().locator('i').boundingBox();
	check('the role chip icon box is 12px', !!chipIconBox && Math.abs(chipIconBox.width - 12) < 0.6 && Math.abs(chipIconBox.height - 12) < 0.6, JSON.stringify(chipIconBox));

	// +N opens the full role list without opening the profile
	await more.click();
	await page.locator('.pop.role-pop').waitFor({ timeout: 3000 });
	check('+N opens the role list, not the profile', (await page.locator('.profile-card').count()) === 0);
	const pop = page.locator('.pop.role-pop');
	check('the role list is titled with the person', (await pop.locator('h4').innerText()).includes('Mira') && (await pop.locator('h4').innerText()).includes('۴'), await pop.locator('h4').innerText());
	const popItems = await pop.locator('.pop-item .nm').allInnerTexts();
	check('the role list shows every role in rank order', popItems.join('|') === 'FOUNDER|MANAGEMENT|Member|New Member', popItems.join('|'));
	check('the hidden default group is listed and tagged', (await pop.locator('.pop-item', { hasText: 'New Member' }).locator('.tag').innerText()) === 'پیش‌فرض');
	check('the role list uses role-coloured initials', (await pop.locator('.pop-item .ini').count()) === 4);
	await shot(page, 'rank-roles-popover');
	await page.keyboard.press('Escape');
	await page.waitForTimeout(150);
	check('Escape closes the role list and returns focus to +N', (await page.locator('.pop.role-pop').count()) === 0 && (await more.evaluate((el) => el === document.activeElement)));

	// default-only guest: muted chip, no +N, no channel badge
	const bardiaRow = row(page, '.members', 'Bardia');
	check('a guest shows the default role as a muted chip', (await bardiaRow.locator('.role-chip.muted').count()) === 1 && (await bardiaRow.locator('.role-chip b').innerText()).trim() === 'New Member');
	check('a guest has no +N chip', (await bardiaRow.locator('.role-chip.more').count()) === 0);
	check('the default channel group is not shown as a channel role', (await bardiaRow.locator('.chg-badge').count()) === 0);
	check('away state is shown on the row', (await bardiaRow.locator('svg[aria-label="دور از دستگاه"]').count()) === 1);

	// Kian: MANAGER + +1, Operator channel badge
	const kianRow = row(page, '.members', 'Kian');
	check('Kian shows MANAGER and +1', (await kianRow.locator('.role-chip:not(.more) b').innerText()).trim() === 'MANAGER' && (await kianRow.locator('.role-chip.more').innerText()).includes('+۱'));
	check('the channel role badge names the channel role', ((await kianRow.locator('.chg-badge').getAttribute('title')) ?? '').includes('Operator'));

	// talk power flags and talk request
	check('priority speaker and talker flags are shown', (await miraRow.locator('.tp-flag.priority').count()) === 1 && (await miraRow.locator('.tp-flag.talker').count()) === 1);
	check('talk power is shown as a small pill', (await miraRow.locator('.tp-pill').innerText()).includes('۷۵'));
	const nikaRow = row(page, '.members', 'Nika');
	check('talk power request is shown', (await nikaRow.locator('.tp-request').count()) === 1);
	const mutedRow = row(page, '.members', 'Parham');
	check('mic muted flag is shown', (await mutedRow.locator('svg[aria-label="قطع میکروفون"]').count()) === 1);

	// names are role-coloured
	const miraColor = await miraRow.locator('.r-name').evaluate((el) => getComputedStyle(el).color);
	const bardiaColor = await bardiaRow.locator('.r-name').evaluate((el) => getComputedStyle(el).color);
	check('names are coloured by role', miraColor !== bardiaColor && miraColor !== 'rgb(255, 255, 255)', `${miraColor} vs ${bardiaColor}`);

	// ---- sections ----
	const titles = await members.locator('.mem-sec-h .mem-title').allInnerTexts();
	check('a talking section comes first', titles[0] === 'در حال صحبت', titles.join('|'));
	check('section titles strip decorative symbols', !titles.some((t) => t.includes('┃') || t.includes('●')), titles.join('|'));
	check('sections are listed from highest to lowest role', titles.indexOf('MANAGEMENT') < titles.indexOf('Member') && titles.indexOf('Member') < titles.indexOf('New Member'), titles.join('|'));
	const roleTitles = titles.filter((t) => t !== 'در حال صحبت' && t !== 'آنلاین');
	check('the default role section is the last role section', roleTitles.at(-1) === 'New Member', titles.join('|'));
	check('section headers show a count', (await members.locator('.mem-sec-h .mem-count').first().innerText()).trim().length > 0);
	await shot(page, 'rank-members-classic');

	// collapse and expand a section
	const memberSec = members.locator('.mem-sec').filter({ has: page.locator('.mem-title', { hasText: /^Member$/ }) }).first();
	check('the Member section has rows before collapsing', (await memberSec.locator('.member-row').count()) > 0);
	await memberSec.locator('.mem-sec-toggle').click();
	await page.waitForTimeout(150);
	check('collapsing a section hides its rows', (await memberSec.locator('.member-row').count()) === 0 && (await memberSec.locator('.mem-sec-toggle').getAttribute('aria-expanded')) === 'false');
	await memberSec.locator('.mem-sec-toggle').click();
	await page.waitForTimeout(150);
	check('expanding the section shows its rows again', (await memberSec.locator('.member-row').count()) > 0);

	// ---- role filter popover ----
	const toolBtns = members.locator('.mem-toolbar .tool-btn');
	check('the toolbar has a role filter and a sort button', (await toolBtns.count()) === 2);
	await toolBtns.nth(0).click();
	await page.locator('.pop.filter-pop').waitFor({ timeout: 3000 });
	const filterItems = page.locator('.pop.filter-pop .pop-item');
	check('the filter lists all roles with counts', (await filterItems.count()) === 5 && (await filterItems.allInnerTexts()).every((t) => /\d|[۰-۹]/.test(t)), (await filterItems.allInnerTexts()).join('|'));
	await page.locator('.pop.filter-pop .pop-item', { hasText: 'FOUNDER' }).locator('input').check();
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	const filteredRows = await members.locator('.member-row').allInnerTexts();
	check('filtering by FOUNDER leaves only Mira', filteredRows.length === 1 && filteredRows[0].includes('Mira'), filteredRows.join('|'));
	check('the filter button shows the active count', (await toolBtns.nth(0).innerText()).includes('۱') && (await toolBtns.nth(0).getAttribute('class'))?.includes('on'));
	await shot(page, 'rank-role-filter');
	await toolBtns.nth(0).click();
	await page.locator('.pop.filter-pop .pop-link').click();
	await page.waitForTimeout(150);
	await page.keyboard.press('Escape');
	await page.waitForTimeout(150);
	check('clearing the role filter restores everyone', (await members.locator('.member-row').count()) === 14, String(await members.locator('.member-row').count()));

	// search with no match shows the empty state and its clear button
	await members.locator('.mem-search input').fill('zzz-no-such-person');
	await page.waitForTimeout(150);
	check('an empty search shows the empty state', (await members.locator('.mem-empty').count()) === 1 && (await members.locator('.mem-empty').innerText()).includes('پاک کردن فیلترها'));
	await members.locator('.mem-empty .tool-btn').click();
	await page.waitForTimeout(150);
	check('the empty-state button clears the filters', (await members.locator('.member-row').count()) === 14);

	// ---- sort popover ----
	await toolBtns.nth(1).click();
	await page.locator('.pop.sort-pop').waitFor({ timeout: 3000 });
	const sortItems = await page.locator('.pop.sort-pop .pop-item .nm').allInnerTexts();
	check('the sort popover lists role, talk power and name', sortItems.length === 3 && sortItems.some((s) => s.includes('نقش')) && sortItems.some((s) => s.includes('قدرت صحبت')) && sortItems.some((s) => s.includes('الفبا')), sortItems.join('|'));
	await page.locator('.pop.sort-pop .pop-item', { hasText: 'الفبا' }).click();
	await page.waitForTimeout(200);
	check('choosing name sort updates the button', (await toolBtns.nth(1).innerText()).includes('الفبا'));
	const flatSec = members.locator('.mem-sec').filter({ has: page.locator('.mem-title', { hasText: 'مرتب بر اساس الفبا' }) });
	check('name sort uses one flat section', (await flatSec.count()) === 1 && (await members.locator('.mem-sec .mem-title').allInnerTexts()).includes('مرتب بر اساس الفبا'));
	const flatNames = (await flatSec.locator('.r-name').allInnerTexts()).map((t) => t.replace(/\s*\(.*\)$/, '').trim());
	const sortedInPage = await page.evaluate((names) => [...names].sort((a, b) => a.localeCompare(b)), flatNames);
	check('name sort is alphabetical', flatNames.join('|') === sortedInPage.join('|'), flatNames.join('|'));
	await toolBtns.nth(1).click();
	await page.locator('.pop.sort-pop .pop-item', { hasText: 'قدرت صحبت' }).click();
	await page.waitForTimeout(200);
	const tpSec = members.locator('.mem-sec').filter({ has: page.locator('.mem-title', { hasText: 'مرتب بر اساس قدرت صحبت' }) });
	check('talk power sort uses its own flat section', (await tpSec.count()) === 1);
	const tpValues = (await tpSec.locator('.tp-pill').allInnerTexts()).map((t) => Number(t.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[^0-9]/g, '')));
	check('talk power sort is highest first', tpValues.every((v, i) => i === 0 || tpValues[i - 1] >= v), tpValues.join('|'));
	await toolBtns.nth(1).click();
	await page.locator('.pop.sort-pop .pop-item', { hasText: 'نقش (پیش‌فرض)' }).click();
	await page.waitForTimeout(200);
	check('role sort brings the role sections back', (await members.locator('.mem-title').allInnerTexts()).some((t) => t === 'MANAGEMENT'));
	await shot(page, 'rank-sort-talkpower');

	// ---- channel card: role chips and +N ----
	const strategy = page.locator('.channel', { hasText: 'اتاق استراتژی' }).first();
	check('channel row shows needed talk power', (await strategy.locator('.ch-talk-power').innerText()).includes('۵۰'));
	const lobby = page.locator('.ch-item', { hasText: 'لابی' }).first();
	await lobby.locator('.channel-users-toggle').click();
	await page.waitForTimeout(250);
	const shownUsers = lobby.locator('.channel-users > li:not(.more-users)');
	check('a crowded channel card shows only four people', (await shownUsers.count()) === 4, String(await shownUsers.count()));
	const moreBtn = lobby.locator('.more-users .more-btn');
	check('the rest are behind a +N button', (await moreBtn.count()) === 1 && (await moreBtn.innerText()).includes('+۳'), await moreBtn.innerText().catch(() => ''));
	check('channel rows show role chips', (await lobby.locator('.channel-users .role-chip').count()) >= 3);
	check('channel rows show channel role badges', (await lobby.locator('.channel-users .chg-badge').count()) >= 2);
	const chChip = lobby.locator('.channel-users .role-chip:not(.more)').first();
	const chIconBox = await chChip.locator('i').boundingBox();
	check('channel role chip stays compact', !!chIconBox && Math.abs(chIconBox.width - 12) < 0.6, JSON.stringify(chIconBox));
	await moreBtn.click();
	await page.locator('.pop.more-users-pop').waitFor({ timeout: 3000 });
	check('+N opens the rest of the channel members', (await page.locator('.pop.more-users-pop .pop-item').count()) === 3);
	check('opening the rest does not collapse the channel', (await lobby.locator('.channel-users').count()) === 1);
	await shot(page, 'rank-channel-more');
	await page.keyboard.press('Escape');
	await page.waitForTimeout(150);
	check('Escape closes the channel member list', (await page.locator('.pop.more-users-pop').count()) === 0);
	await shot(page, 'rank-channels-classic');

	// ---- profile card ----
	await miraRow.click();
	await page.locator('.profile-card').waitFor({ timeout: 5000 });
	await page.waitForTimeout(200);
	const card = page.locator('.profile-card');
	const cardText = await card.innerText();
	const profileRoles = card.locator('.profile-role:not(.chan)');
	check('profile lists the explicit roles', (await profileRoles.count()) === 3 && cardText.includes('FOUNDER') && cardText.includes('MANAGEMENT') && cardText.includes('Member'), await profileRoles.allInnerTexts().then((a) => a.join('|')));
	check('profile marks the main role', (await profileRoles.first().locator('.profile-role-tag').innerText()) === 'نقش اصلی');
	check('profile hides the default role when the person has explicit roles', !cardText.includes('New Member'));
	check('profile shows the channel role', (await card.locator('.profile-channel-role').innerText()).includes('مدیر کانال'));
	check('profile shows talk power', (await card.locator('.profile-meter b').innerText()).trim() === '۷۵');
	check('profile shows talker, priority speaker and no request flags', cardText.includes('اجازه‌ی صحبت') && cardText.includes('گوینده‌ی ویژه') && cardText.includes('درخواست صحبت ندارد'));
	check('profile shows the real database id with #', (await card.locator('.profile-id bdi').innerText()) === '#100');
	check('profile labels the derived number as unique id', cardText.includes('شناسه‌ی یکتا'));
		await shot(page, 'rank-profile-classic');

	// role colour palette in the profile: six swatches, stored locally, updates everywhere
	const miraChipBefore = await members.locator('.member-row', { hasText: 'Mira' }).locator('.role-chip:not(.more)').evaluate((el) => getComputedStyle(el).getPropertyValue('--rc').trim());
	await card.locator('.profile-color-btn').click();
	await page.locator('.pop.palette-pop').waitFor({ timeout: 3000 });
	const swatches = page.locator('.pop.palette-pop .role-swatch');
	check('the colour palette has six role swatches', (await swatches.count()) === 6);
	check('the palette explains colours stay on this device', (await page.locator('.pop.palette-pop .pop-note').innerText()).includes('فقط روی این دستگاه'));
	await swatches.nth(2).click();
	await page.waitForTimeout(200);
	const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('hamseda.roleColors') ?? '{}'));
	check('picking a colour stores an override for the role', Object.entries(stored).some(([k, v]) => k.endsWith(':316') && v === 'var(--role-3)'), JSON.stringify(stored));
	check('the profile chip updates right away', ((await profileRoles.first().getAttribute('style')) ?? '').includes('var(--role-3)'), await profileRoles.first().getAttribute('style'));
	await shot(page, 'rank-profile-color');
	await page.locator('.pop.palette-pop .pop-link').click();
	await page.waitForTimeout(200);
	const storedAfterReset = await page.evaluate(() => JSON.parse(localStorage.getItem('hamseda.roleColors') ?? '{}'));
	check('resetting removes the override', !Object.keys(storedAfterReset).some((k) => k.endsWith(':316')), JSON.stringify(storedAfterReset));
	await page.keyboard.press('Escape');
	await page.waitForTimeout(150);
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	check('Escape closes the profile card', (await page.locator('.profile-card').count()) === 0);
	const miraChipAfter = await members.locator('.member-row', { hasText: 'Mira' }).locator('.role-chip:not(.more)').evaluate((el) => getComputedStyle(el).getPropertyValue('--rc').trim());
	check('the member chip colour returns after reset', miraChipAfter === miraChipBefore, `${miraChipBefore} -> ${miraChipAfter}`);

	// section colour button opens the modal with six swatches and returns focus
	const sectionColorBtn = members.locator('.mem-sec-h .role-color-btn').first();
	await sectionColorBtn.focus();
	await page.keyboard.press('Enter');
	await page.locator('.swatch-row').waitFor({ timeout: 3000 });
	check('the section colour dialog has six swatches', (await page.locator('.swatch-row .swatch').count()) === 6);
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	check('closing the colour dialog returns focus', (await page.locator('.swatch-row').count()) === 0 && (await sectionColorBtn.evaluate((el) => el === document.activeElement)));

	// ---- admin panel: server groups ----
	await page.locator('.pane-head .icon-btn').first().click();
	await page.locator('.menu [role="menuitem"]', { hasText: 'پنل ادمین' }).click();
	await page.locator('.qp-card').first().waitFor({ timeout: 10000 });
	await page.getByRole('tab', { name: 'نقش‌های سرور', exact: true }).click();
	await page.locator('.qp-group-row').first().waitFor({ timeout: 10000 });
	await page.waitForTimeout(300);
	const groupRows = page.locator('.qp-group-row');
	check('the admin panel lists the server groups', (await groupRows.count()) === 5, String(await groupRows.count()));
	check('the admin list shows role chips and clean names', (await groupRows.first().locator('.role-chip').count()) === 1 && (await groupRows.first().innerText()).includes('FOUNDER') && !(await groupRows.first().innerText()).includes('┃'));
	check('the editor keeps the raw server name', (await page.locator('.qp-group-edit input').first().inputValue()) === '┃● FOUNDER');
	check('the default server group is pinned last and tagged', (await groupRows.last().innerText()).includes('New Member') && (await groupRows.last().innerText()).includes('پیش‌فرض سرور'));
	check('the admin panel shows the editor with a live preview', (await page.locator('.qp-group-edit').count()) === 1 && (await page.locator('.qp-prev .role-chip').count()) >= 1);
	check('the admin editor shows six role swatches', (await page.locator('.qp-group-edit .role-swatch').count()) === 6);
	check('default groups panel is still shown', (await page.locator('.query-defaults').count()) === 1);
	await shot(page, 'rank-admin-groups');

	// reorder with ▲▼ swaps sort ids
	const founderRow = page.locator('.qp-group-row', { hasText: 'FOUNDER' }).first();
	await founderRow.click();
	await page.waitForTimeout(150);
	await founderRow.locator('.qp-move.down').click();
	await page.locator('.query-notice', { hasText: 'ترتیب نمایش به‌روز شد' }).waitFor({ timeout: 5000 });
	await page.waitForTimeout(200);
	check('moving a role down shows a notice', (await page.locator('.query-notice').innerText()).includes('ترتیب نمایش به‌روز شد'));
	const movedRows = await groupRows.allInnerTexts();
	check('the role moved after MANAGEMENT', movedRows.findIndex((r) => r.includes('MANAGEMENT')) < movedRows.findIndex((r) => r.includes('FOUNDER')), movedRows.join('|').slice(0, 160));
	check('the two sort ids were swapped', (await page.locator('.qp-group-row', { hasText: 'MANAGEMENT' }).first().innerText()).includes('sortid 9') && (await page.locator('.qp-group-row', { hasText: 'FOUNDER' }).first().innerText()).includes('sortid 10'));
	await page.locator('.qp-group-row', { hasText: 'FOUNDER' }).first().locator('.qp-move.up').click();
	await page.waitForTimeout(200);
	await page.locator('.qp-group-row', { hasText: 'FOUNDER' }).first().locator('.qp-move.down').waitFor({ timeout: 5000 });
	await page.waitForFunction(() => document.querySelector('.qp-group-row')?.textContent?.includes('FOUNDER'), null, { timeout: 5000 }).catch(() => {});
	check('moving the role back restores the order', (await groupRows.first().innerText()).includes('FOUNDER'));
	check('the default group cannot be reordered', (await page.locator('.qp-group-row', { hasText: 'New Member' }).first().locator('.qp-move.up').isDisabled()) && (await page.locator('.qp-group-row', { hasText: 'New Member' }).first().locator('.qp-move.down').isDisabled()));

	// local colour in the admin editor
	await page.locator('.qp-group-edit .role-swatch').nth(1).click();
	await page.waitForTimeout(200);
	check('picking a role colour in the admin panel shows the reset link', (await page.locator('.qp-reset-color').count()) === 1);
	const adminStored = await page.evaluate(() => JSON.parse(localStorage.getItem('hamseda.roleColors') ?? '{}'));
	check('the admin colour is stored locally', Object.entries(adminStored).some(([k, v]) => k.endsWith(':316') && v === 'var(--role-2)'), JSON.stringify(adminStored));
	await page.locator('.qp-reset-color').click();
	await page.waitForTimeout(150);
	check('the admin reset clears the local colour', (await page.locator('.qp-reset-color').count()) === 0);

	// search the group list
	await page.locator('.qp-group-search input').fill('member');
	await page.waitForTimeout(200);
	check('the admin search filters roles', (await groupRows.count()) === 2, String(await groupRows.count()));
	await page.locator('.qp-group-search input').fill('');
	await page.waitForTimeout(200);

	await page.getByRole('tab', { name: 'نقش‌های کانال', exact: true }).click();
	await page.locator('.query-table tbody tr').first().waitFor();
	await page.waitForTimeout(300);
	check('channel groups still use the table', (await page.locator('.query-table tbody tr', { hasText: 'Channel Admin' }).count()) === 1);
	await shot(page, 'rank-admin-channelgroups');
	await page.getByRole('tab', { name: 'دسترسی‌ها', exact: true }).click();
	await page.locator('.query-perm-help').waitFor({ timeout: 10000 });
	check('permissions tab explains Skip/Negate/Grant', (await page.locator('.query-perm-help').innerText()).includes('Skip'));
	await page.locator('.modal-close, .modal-head .icon-btn').first().click().catch(() => {});
	check('no page errors in classic run', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}

// ---- neo, Persian, dark ----
{
	const page = await openDemo({ ui: 'neo' });
	await page.locator('.mp-fab').click();
	await page.locator('.mp').waitFor({ timeout: 10000 });
	await page.waitForTimeout(400);
	const mp = page.locator('.mp');
	const miraRow = mp.locator('.mp-row', { hasText: 'Mira' }).first();
	check('neo: Mira row is shown', (await miraRow.count()) === 1);
	check('neo: one chip plus +N', (await miraRow.locator('.role-chip:not(.more)').count()) === 1 && (await miraRow.locator('.role-chip.more').count()) === 1);
	check('neo: the chip shows FOUNDER', (await miraRow.locator('.role-chip:not(.more) b').innerText()).trim() === 'FOUNDER');
	const neoIconBox = await miraRow.locator('.role-chip:not(.more) i').boundingBox();
	check('neo: chip icon box is 12px', !!neoIconBox && Math.abs(neoIconBox.width - 12) < 0.6, JSON.stringify(neoIconBox));
	check('neo: channel role badge is shown', (await miraRow.locator('.chg-badge').count()) === 1);
	check('neo: talk request is shown', (await mp.locator('.mp-row', { hasText: 'Nika' }).first().locator('.tp-request').count()) === 1);
	const bardiaRow = mp.locator('.mp-row', { hasText: 'Bardia' }).first();
	check('neo: guest chip is muted', (await bardiaRow.locator('.role-chip.muted').count()) === 1 && (await bardiaRow.locator('.chg-badge').count()) === 0);
	await miraRow.locator('.role-chip.more').click();
	await page.locator('.pop.role-pop').waitFor({ timeout: 3000 });
	check('neo: +N lists all roles', (await page.locator('.pop.role-pop .pop-item .nm').allInnerTexts()).join('|') === 'FOUNDER|MANAGEMENT|Member|New Member');
	await shot(page, 'rank-members-neo-popover');
	await page.keyboard.press('Escape');
	await page.waitForTimeout(150);

	const neoTitles = await mp.locator('.mp-sec .mp-sec-title').allInnerTexts();
	const neoRoleTitles = neoTitles.filter((t) => t !== 'در حال صحبت' && t !== 'آنلاین');
	check('neo: sections use the same titles', neoTitles[0] === 'در حال صحبت' && neoRoleTitles.includes('MANAGEMENT') && neoRoleTitles.includes('Member') && neoRoleTitles.at(-1) === 'New Member', neoTitles.join('|'));
	check('neo: section toggles expose expanded state', (await mp.locator('.mp-sec-toggle').first().getAttribute('aria-expanded')) === 'true');
	const memberSec = mp.locator('.mp-sec').filter({ has: page.locator('.mp-sec-title', { hasText: /^Member$/ }) }).first();
	await memberSec.locator('.mp-sec-toggle').click();
	await page.waitForTimeout(150);
	check('neo: collapsing hides the section rows', (await memberSec.locator('.mp-row').count()) === 0);
	await memberSec.locator('.mp-sec-toggle').click();
	await page.waitForTimeout(150);

	// role filter in the neo toolbar
	const toolBtns = mp.locator('.mp-toolbar .tool-btn');
	await toolBtns.nth(0).click();
	await page.locator('.pop.filter-pop').waitFor({ timeout: 3000 });
	await page.locator('.pop.filter-pop .pop-item', { hasText: 'FOUNDER' }).locator('input').check();
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	const neoFiltered = await mp.locator('.mp-row').allInnerTexts();
	check('neo: the role filter works', neoFiltered.length === 1 && neoFiltered[0].includes('Mira'), neoFiltered.join('|'));
	await toolBtns.nth(0).click();
	await page.locator('.pop.filter-pop .pop-link').click();
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	await shot(page, 'rank-members-neo');

	await miraRow.locator('.mp-main').click();
	await page.locator('.profile-card').waitFor({ timeout: 5000 });
	const cardText = await page.locator('.profile-card').innerText();
	check('neo: profile lists roles', cardText.includes('FOUNDER') && cardText.includes('MANAGEMENT') && cardText.includes('Member'));
	check('neo: profile shows channel role and talk power', cardText.includes('مدیر کانال') && cardText.includes('قدرت صحبت') && cardText.includes('۷۵'));
	await shot(page, 'rank-profile-neo');
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);

	// neo channel card: capped list with +N
	await mp.locator('.mp-x').click();
	await page.waitForTimeout(200);
	const lobbyCard = page.locator('.ch-item', { hasText: 'لابی' }).first();
	check('neo: crowded channel card caps at four and shows +N', (await lobbyCard.locator('.channel-users > li:not(.more-users)').count()) === 4 && (await lobbyCard.locator('.more-users .more-btn').count()) === 1);
	check('no page errors in neo run', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}

// ---- English classic: labels ----
{
	const page = await openDemo({ lang: 'en' });
	const miraRow = row(page, '.members', 'Mira');
	check('English: role chip uses the readable name', (await miraRow.locator('.role-chip:not(.more) b').innerText()).trim() === 'FOUNDER');
	await miraRow.click();
	await page.locator('.profile-card').waitFor({ timeout: 5000 });
	const cardText = await page.locator('.profile-card').innerText();
	check('English: profile shows channel role and talk power', cardText.toLowerCase().includes('channel role') && cardText.toLowerCase().includes('talk power'));
	check('English: profile shows database id and unique id', cardText.toLowerCase().includes('database id (cldbid)') && cardText.toLowerCase().includes('unique id'));
	check('English: profile shows flags', cardText.includes('Priority speaker') && cardText.includes('Allowed to talk'));
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	const kianEn = row(page, '.members', 'Kian');
	check('English: Kian has MANAGER and +1', (await kianEn.locator('.role-chip:not(.more) b').innerText()).trim() === 'MANAGER' && (await kianEn.locator('.role-chip.more').innerText()).trim() === '+1');
	const bardiaEn = row(page, '.members', 'Bardia');
	check('English: guest-only person shows the muted default role', (await bardiaEn.locator('.role-chip.muted b').innerText()).trim() === 'New Member');
	await bardiaEn.locator('.role-chip').click();
	await page.waitForTimeout(200);
	await page.keyboard.press('Escape');
	check('no page errors in English run', page.errors.length === 0, page.errors.join(' | '));
	await page.close();
}

await browser.close();
console.log(failed === 0 ? `RESULT: PASS (${total} checks)` : `RESULT: ${failed} of ${total} FAILED`);
process.exit(failed ? 1 : 0);
