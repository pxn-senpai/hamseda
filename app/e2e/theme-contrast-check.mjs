// Every theme keeps text readable: WCAG contrast of the real CSS tokens, measured in the browser.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE ?? 'http://127.0.0.1:5199/';
const THEMES = ['dark', 'light', 'amoled', 'ocean', 'persian', 'aurora', 'sakura', 'forest', 'sunset', 'cyber',
  'paper', 'lavender', 'mint', 'peach', 'mono', 'ruby', 'volt', 'terminal', 'ember', 'royal'];
const ALL_THEMES = [...THEMES, 'glass', 'liquid'];
const browser = await chromium.launch();
const p = await (await browser.newContext()).newPage();
await p.goto(BASE);
await p.waitForTimeout(800);
const rows = await p.evaluate(({ themes, all }) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const probe = document.createElement('div');
  document.body.appendChild(probe);
  const resolve = (n) => { probe.style.backgroundColor = ''; probe.style.backgroundColor = `var(${n})`; return rgb(getComputedStyle(probe).backgroundColor); };
  const out = themes.map((t) => {
    document.documentElement.dataset.theme = t;
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => rgb(cs.getPropertyValue(n).trim());
    const bgs = ['--bg-chat', '--bg-pane', '--bg-input', '--bg-panel', '--bg-rail'].map(v);
    const worst = (n) => Math.min(...bgs.map((b) => cr(v(n), b)));
    const chat = v('--bg-chat');
    return { t, text: worst('--text'), muted: worst('--text-muted'), faint: worst('--text-faint'),
      btn: cr(v('--accent-text'), v('--accent')), accent: Math.min(cr(v('--accent'), bgs[0]), cr(v('--accent'), bgs[1])),
      good: cr(v('--good'), chat), warn: cr(v('--warn'), chat), bad: cr(v('--bad'), chat) };
  });
  const roles = all.map((t) => {
    document.documentElement.dataset.theme = t;
    const bgs = ['--bg-chat', '--bg-members', '--bg-pane'].map(resolve);
    let worst = 99;
    for (let i = 1; i <= 6; i++) {
      const c = resolve(`--role-${i}`);
      for (const b of bgs) worst = Math.min(worst, cr(c, b));
    }
    return { t, worst };
  });
  probe.remove();
  return { out, roles };
}, { themes: THEMES, all: ALL_THEMES });
let ok = true;
for (const r of rows.out) {
  const bad = [];
  if (r.text < 7) bad.push('text'); if (r.muted < 4.5) bad.push('muted'); if (r.faint < 3) bad.push('faint');
  if (r.btn < 4.5) bad.push('button'); if (r.accent < 3) bad.push('accent');
  if (r.good < 3) bad.push('good'); if (r.warn < 3) bad.push('warn'); if (r.bad < 3) bad.push('bad');
  console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${r.t.padEnd(9)} text ${r.text.toFixed(1)} muted ${r.muted.toFixed(1)} faint ${r.faint.toFixed(1)} button ${r.btn.toFixed(1)} ${bad.join(',')}`);
  if (bad.length) ok = false;
}
for (const r of rows.roles) {
  const pass = r.worst >= 4.5;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${r.t.padEnd(9)} role colours ${r.worst.toFixed(1)}`);
  if (!pass) ok = false;
}

// Glass theme: measure the real composited panel background from a screenshot, not just the tokens.
{
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 850 } });
  const gp = await ctx.newPage();
  await gp.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('hamseda.servers', JSON.stringify([{ id: 'd', mode: 'demo', name: 'Night Owls', address: 'demo.local', port: 9987, nickname: 'Pxn' }]));
    localStorage.setItem('hamseda.uiStyle', 'classic');
    localStorage.setItem('hamseda.lang', 'fa');
    localStorage.setItem('hamseda.theme', 'glass');
    localStorage.setItem('hamseda.welcomed.d', '1');
  });
  await gp.goto(BASE);
  await gp.waitForSelector('.splash', { state: 'detached', timeout: 8000 }).catch(() => {});
  await gp.waitForTimeout(300);
  await gp.locator('.srv-card .srv-btn').first().click();
  await gp.waitForSelector('.msg', { timeout: 15000 });
  await gp.waitForTimeout(1500);
  const box = await gp.locator('.members').boundingBox();
  const shot = await gp.screenshot({ clip: { x: box.x + 4, y: box.y + box.height - 40, width: 40, height: 20 } });
  const res = await gp.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(Math.floor(img.width / 2), Math.floor(img.height / 2), 1, 1).data;
    const bg = [d[0], d[1], d[2]];
    const cv = document.createElement('canvas'); cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgb = (col) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = col; cx.fillRect(0, 0, 1, 1); const x = cx.getImageData(0, 0, 1, 1).data; return [x[0], x[1], x[2]]; };
    const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const h4 = getComputedStyle(document.querySelector('.members h4'));
    const name = getComputedStyle(document.querySelector('.m-name'));
    return { bg, h4: cr(rgb(h4.color), bg), name: cr(rgb(name.color), bg) };
  }, shot.toString('base64'));
  const pass = res.h4 >= 4.5 && res.name >= 4.5;
  console.log(`${pass ? 'PASS' : 'FAIL'}  glass     real panel bg ${res.bg.join(',')} header ${res.h4.toFixed(1)} name ${res.name.toFixed(1)}`);
  if (!pass) ok = false;
  await ctx.close();
}

await browser.close();
process.exit(ok ? 0 : 1);
