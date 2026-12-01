// End-to-end check: one sharer, two viewers, two Chromium pages, real WebRTC between them.
// Usage: start the signalling server and the Vite dev server, then `node e2e/screenshare/run-test.mjs`.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.BASE ?? 'http://127.0.0.1:5199/e2e/screenshare/index.html';
const SIGNAL = process.env.SIGNAL ?? 'ws://127.0.0.1:8787';
const room = `t-${Date.now()}`;

const browser = await chromium.launch({
	args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
const open = async (role) => {
	const ctx = await browser.newContext();
	const page = await ctx.newPage();
	page.on('pageerror', (e) => console.error(`[${role}] pageerror:`, e.message));
	await page.goto(`${BASE}?role=${role}&room=${room}&signal=${encodeURIComponent(SIGNAL)}`);
	await page.evaluate(() => window.__start());
	return page;
};

const sharer = await open('sharer');
await new Promise((r) => setTimeout(r, 500));
const N = Number(process.env.VIEWERS ?? 2);
const viewers = [];
for (let i = 0; i < N; i++) viewers.push(await open('viewer'));

// Capacity check: with VIEWERS=5, the fifth viewer must be refused by the signalling server.
if (N === 5) {
	await new Promise((r) => setTimeout(r, 4000));
	const last = await viewers[4].evaluate(() => window.__log);
	console.log('fifth viewer log:', last);
	const refused = last.some((l) => l.includes('room is full'));
	console.log(refused ? 'CAPACITY: fifth viewer refused' : 'CAPACITY: fifth viewer NOT refused');
	await browser.close();
	process.exit(refused ? 0 : 1);
}

const deadline = Date.now() + 25000;
let ok = false;
while (Date.now() < deadline) {
	const logs = await Promise.all(viewers.map((v) => v.evaluate(() => window.__log)));
	if (logs.every((l) => l.includes('stream:received'))) { ok = true; break; }
	await new Promise((r) => setTimeout(r, 500));
}

const shareLog = await sharer.evaluate(() => window.__log);
console.log('sharer log:', shareLog);
viewers.forEach((v, i) => v.evaluate(() => window.__log).then((l) => console.log(`viewer ${i} log:`, l)));

// Check that the received video actually plays frames.
for (const [i, v] of viewers.entries()) {
	const frames = await v.evaluate(async () => {
		const el = document.querySelector('video');
		if (!el) return 0;
		await new Promise((r) => setTimeout(r, 1500));
		return el.getVideoPlaybackQuality?.().totalVideoFrames ?? -1;
	});
	console.log(`viewer ${i} decoded frames:`, frames);
	if (!(frames > 0)) ok = false;
}

await browser.close();
console.log(ok ? 'RESULT: PASS' : 'RESULT: FAIL');
process.exit(ok ? 0 : 1);
