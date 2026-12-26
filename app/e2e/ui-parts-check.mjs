// Parts the demo cannot drive (see harness.tsx).
// Usage: start the dev server (VITE_STATIC_DEMO=1 npx vite --port 5199), then `node e2e/ui-parts-check.mjs`.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE ?? 'http://127.0.0.1:5199/';
let failed = 0;
let total = 0;
const check = (name, ok, detail = '') => {
	total++;
	console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + detail}`);
	if (!ok) failed++;
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${BASE}e2e/harness.html`);
await page.locator('.msg').first().waitFor();
const scroll = () => page.locator('.chat-scroll').evaluate((el) => ({ top: el.scrollTop, gap: el.scrollHeight - el.scrollTop - el.clientHeight }));

check('chat opens at the newest message', (await scroll()).gap < 5);
await page.locator('#incoming').click();
await page.waitForTimeout(150);
check('a new message is followed while at the bottom', (await scroll()).gap < 5);
await page.locator('.chat-scroll').evaluate((el) => (el.scrollTop = 200));
await page.waitForTimeout(150);
await page.locator('#incoming').click();
await page.locator('#incoming').click();
await page.waitForTimeout(150);
check('the reader is not moved by new messages', (await scroll()).top === 200, JSON.stringify(await scroll()));
check('the new messages are counted', (await page.locator('.jump-latest').textContent()).includes('2'));
await page.locator('.jump-latest').click();
await page.waitForTimeout(150);
check('the indicator returns to the newest one', (await scroll()).gap < 5 && (await page.locator('.jump-latest').count()) === 0);

const more = page.locator('.rail-item.more');
check('chats past the eighth are behind a button', (await page.locator('.rail-item.dm:not(.more)').count()) === 8 && (await more.textContent()) === '+4');
await more.focus();
await page.keyboard.press('Enter');
await page.keyboard.press('End');
await page.keyboard.press('Enter');
check('the last chat opens from that menu', (await page.locator('#state').textContent()).startsWith('11|'));

await page.locator('#golive').focus();
await page.keyboard.press('Enter');
await page.locator('.ss-modal').waitFor();
let inside = true;
for (let i = 0; i < 20; i++) {
	await page.keyboard.press('Tab');
	inside &&= await page.evaluate(() => !!document.activeElement.closest('.ss-modal'));
}
check('share window keeps the focus', inside);
await page.keyboard.press('Escape');
await page.waitForTimeout(150);
check('Escape closes it and focus returns', (await page.locator('.ss-modal').count()) === 0 && (await page.evaluate(() => document.activeElement.id)) === 'golive');
check('Escape never stops a share', (await page.locator('#state').textContent()).endsWith('|0'));
check('no page errors', errors.length === 0, errors.join(' | '));

await browser.close();
console.log(`\n${total - failed}/${total} passed`);
process.exit(failed ? 1 : 0);
