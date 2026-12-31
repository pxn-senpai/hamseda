// Keyboard, scrolling, touch and layout behaviour in both looks and both languages.
// Usage: start the demo UI (VITE_STATIC_DEMO=1 npx vite --port 5199), then `node e2e/ui-audit-check.mjs`.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE ?? 'http://127.0.0.1:5199/';
const SHOTS = process.env.SHOTS;
const WIDTHS = [360, 560, 680, 768, 1024, 1440];
let failed = 0;
let total = 0;
const check = (name, ok, detail = '') => {
	total++;
	console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + detail}`);
	if (!ok) failed++;
};

const browser = await chromium.launch();

async function open({ ui = 'classic', lang = 'fa', width = 1280, height = 800, touch = false } = {}) {
	const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
	const page = await context.newPage();
	page.errors = [];
	page.on('pageerror', (e) => page.errors.push(String(e)));
	await page.addInitScript(([ui, lang]) => {
		localStorage.setItem('hamseda.servers', JSON.stringify([{ id: 'd', mode: 'demo', name: 'Demo', address: 'demo.local', port: 9987, nickname: 'me' }]));
		localStorage.setItem('hamseda.uiStyle', ui);
		localStorage.setItem('hamseda.lang', lang);
	}, [ui, lang]);
	await page.goto(BASE);
	await page.locator(ui === 'neo' ? '.nh-go' : '.srv-card .srv-btn').first().click();
	await page.locator('.composer textarea').waitFor({ timeout: 20000 });
	await page.waitForTimeout(1500);
	return page;
}

const active = (page, fn) => page.evaluate(fn);
const openSettings = async (page) => {
	await page.locator('.user-panel [aria-label="تنظیمات"], .user-panel [aria-label="Settings"]').first().click();
	await page.locator('.modal').waitFor();
};

// ---- Dialog focus ----
for (const ui of ['classic', 'neo']) {
	const page = await open({ ui });
	const opener = page.locator('.user-panel [aria-label="تنظیمات"]').first();
	await opener.focus();
	await page.keyboard.press('Enter');
	await page.locator('.modal').waitFor();
	check(`${ui}: focus moves into the dialog`, await active(page, () => !!document.activeElement.closest('.modal-body')));
	let inside = true;
	for (let i = 0; i < 40; i++) {
		await page.keyboard.press(i % 5 === 4 ? 'Shift+Tab' : 'Tab');
		inside &&= await active(page, () => !!document.activeElement.closest('.modal'));
	}
	check(`${ui}: Tab stays inside the dialog`, inside);
	check(`${ui}: the page behind is inert`, await active(page, () => document.querySelector('.app > .shell').inert === true));
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	check(`${ui}: Escape closes and focus returns`, (await page.locator('.modal').count()) === 0 && (await opener.evaluate((el) => el === document.activeElement)));
	check(`${ui}: the page is usable again`, await active(page, () => !document.querySelector('[inert]')));

	// ---- Message menu by keyboard ----
	const more = page.locator('.msg-more').first();
	await more.focus();
	await page.keyboard.press('Enter');
	await page.locator('.ctx-menu').waitFor();
	const items = page.locator('.ctx-menu [role="menuitem"]:not(:disabled)');
	const n = await items.count();
	const at = () => active(page, () => [...document.querySelectorAll('.ctx-menu [role="menuitem"]:not(:disabled)')].indexOf(document.activeElement));
	const seen = [await at()];
	await page.keyboard.press('ArrowDown');
	seen.push(await at());
	await page.keyboard.press('End');
	seen.push(await at());
	await page.keyboard.press('ArrowDown');
	seen.push(await at());
	await page.keyboard.press('ArrowUp');
	seen.push(await at());
	await page.keyboard.press('Home');
	seen.push(await at());
	check(`${ui}: menu arrows, Home and End`, JSON.stringify(seen) === JSON.stringify([0, 1, n - 1, 0, n - 1, 0]), JSON.stringify(seen));
	check(`${ui}: local actions say so`, (await page.locator('.ctx-hint', { hasText: 'فقط این دستگاه' }).count()) >= 2);
	await page.keyboard.press('Escape');
	check(`${ui}: menu Escape returns to the button`, (await page.locator('.ctx-menu').count()) === 0 && (await more.evaluate((el) => el === document.activeElement)));

	// ---- Chat scrolling ----
	const box = page.locator('.composer textarea');
	for (let i = 0; i < 25; i++) {
		await box.fill(`line ${i}`);
		await box.press('Enter');
	}
	await page.waitForTimeout(500);
	const gap = () => page.locator('.chat-scroll').evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
	check(`${ui}: own messages keep the chat at the bottom`, (await gap()) < 5, String(await gap()));
	await page.locator('.chat-scroll').evaluate((el) => (el.scrollTop = 0));
	await page.waitForTimeout(200);
	check(`${ui}: a button to return appears`, (await page.locator('.jump-latest').count()) === 1);
	const top = await page.locator('.chat-scroll').evaluate((el) => el.scrollTop);
	// A local reaction and an edit must not move the reader.
	await page.locator('.msg').first().click({ button: 'right' });
	await page.locator('.ctx-item').nth(3).click();
	// Wait for the picker to finish its entry animation before clicking in it.
	await page.waitForTimeout(350);
	await page.locator('.emoji-pop button').first().click().catch(() => {});
	await page.waitForTimeout(300);
	const after = await page.locator('.chat-scroll').evaluate((el) => el.scrollTop);
	check(`${ui}: reactions do not scroll`, Math.abs(after - top) <= 5, `${top} -> ${after}`);
	await page.locator('.jump-latest').click();
	await page.waitForTimeout(200);
	check(`${ui}: the button goes to the newest message`, (await gap()) < 5 && (await page.locator('.jump-latest').count()) === 0);

	// ---- Role colour by keyboard ----
	if (ui === 'neo') await page.locator('.mp-fab').click();
	// Target a role section that always has people, so a random talker moving sections cannot
	// swap the button under the test.
	const secSel = ui === 'neo' ? '.mp-sec' : '.mem-sec';
	const titleSel = ui === 'neo' ? '.mp-sec-title' : '.mem-title';
	const colour = page
		.locator(secSel)
		.filter({ has: page.locator(titleSel, { hasText: /^MANAGEMENT$/ }) })
		.locator('.role-color-btn')
		.first();
	await colour.focus();
	await page.keyboard.press('Enter');
	await page.locator('.swatch-row').waitFor();
	await page.waitForTimeout(200);
	await page.keyboard.press('Escape');
	await page.waitForTimeout(200);
	check(`${ui}: role colour opens by keyboard and focus returns`, (await page.locator('.swatch-row').count()) === 0 && (await colour.evaluate((el) => el === document.activeElement)));
	check(`${ui}: no page errors`, page.errors.length === 0, page.errors.join(' | '));
	await page.context().close();
}

// ---- A drawer left open must not stay a dialog once the window is wide again ----
{
	const page = await open({ width: 900 });
	await page.locator('.head-members').click();
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.waitForTimeout(300);
	check('widening the window ends the drawer', (await page.locator('.members[role="dialog"]').count()) === 0);
	// A trap would wrap from the first control of the list back to its last one.
	await page.locator('.members .mem-search input').focus();
	await page.keyboard.press('Shift+Tab');
	check('Tab is free again', await active(page, () => !document.activeElement.closest('.members')));
	await page.context().close();
}

// ---- Layout at every width, both looks, both languages ----
for (const ui of ['classic', 'neo']) {
	for (const lang of ['fa', 'en']) {
		for (const width of WIDTHS) {
			const tag = `${ui} ${lang} ${width}px`;
			const page = await open({ ui, lang, width, touch: width <= 768 });
			const sideways = () => active(page, () => document.documentElement.scrollWidth - innerWidth);
			const visible = (sel) => active(page, `(() => { const e = document.querySelector('${sel}'); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, h: r.height, vw: innerWidth }; })()`);
			check(`${tag}: no sideways scroll`, (await sideways()) <= 1);
			const composer = await visible('.composer textarea');
			check(`${tag}: message box usable`, composer && composer.w >= 150 && composer.l >= -1 && composer.r <= composer.vw + 1, JSON.stringify(composer));

			// Members must be reachable.
			let opened = false;
			if (ui === 'neo' && width > 680) {
				await page.locator('.mp-fab').click();
				opened = (await page.locator('.mp').count()) === 1;
				const panel = await visible('.mp');
				check(`${tag}: member panel on screen`, panel && panel.l >= -1 && panel.r <= panel.vw + 1 && panel.w >= 220, JSON.stringify(panel));
				const dir = await active(page, () => getComputedStyle(document.querySelector('.mp')).direction);
				check(`${tag}: member panel direction`, dir === (lang === 'fa' ? 'rtl' : 'ltr'), dir);
				if (SHOTS) await page.screenshot({ path: `${SHOTS}/${ui}-${lang}-${width}.png` });
				await page.locator('.mp-x').click();
			} else {
				const toggle = page.locator(width <= 680 ? '.phone-members-btn' : '.head-members');
				const shown = await toggle.isVisible().catch(() => false);
				const always = await page.locator('.shell > .members').isVisible().catch(() => false);
				if (shown) {
					await toggle.click();
					const list = await visible('.shell > .members');
					opened = !!list && list.w >= 180 && list.l >= -1 && list.r <= list.vw + 1;
					check(`${tag}: member drawer takes focus`, await active(page, () => !!document.activeElement.closest('.members')));
					if (SHOTS) await page.screenshot({ path: `${SHOTS}/${ui}-${lang}-${width}.png` });
					await page.keyboard.press('Escape');
					await page.waitForTimeout(200);
					check(`${tag}: Escape closes the drawer`, (await page.locator('.members.open').count()) === 0);
				} else {
					opened = always;
					if (SHOTS) await page.screenshot({ path: `${SHOTS}/${ui}-${lang}-${width}.png` });
				}
			}
			check(`${tag}: member list reachable`, opened);

			if (width <= 768) {
				const more = await page.locator('.msg-more').first().isVisible();
				check(`${tag}: message actions visible on touch`, more);
			}

			// Settings fit the window.
			const cog = page.locator('.user-panel [aria-label="تنظیمات"], .user-panel [aria-label="Settings"]').first();
			if (!(await cog.isVisible().catch(() => false))) await page.locator('.phone-channels-btn').click().catch(() => {});
			if (await cog.isVisible().catch(() => false)) {
				await openSettings(page);
				let fits = true;
				let worst = '';
				for (const tab of await page.locator('.st-nav button').all()) {
					await tab.click();
					const r = await active(page, () => {
						const body = document.querySelector('.st-body').getBoundingClientRect();
						const modal = document.querySelector('.modal-body');
						return { w: body.width, l: body.left, r: body.right, extra: modal.scrollWidth - modal.clientWidth, vw: innerWidth };
					});
					const ok = r.w >= Math.min(260, width - 60) && r.l >= -1 && r.r <= r.vw + 1 && r.extra <= 1;
					if (!ok) worst = JSON.stringify(r);
					fits &&= ok;
				}
				if (SHOTS) await page.screenshot({ path: `${SHOTS}/${ui}-${lang}-${width}-settings.png` });
				check(`${tag}: settings fit`, fits, worst);
			} else check(`${tag}: settings button reachable`, false);
			check(`${tag}: no page errors`, page.errors.length === 0, page.errors.join(' | '));
			await page.context().close();
		}
	}
}

await browser.close();
console.log(`\n${total - failed}/${total} passed`);
process.exit(failed ? 1 : 0);
