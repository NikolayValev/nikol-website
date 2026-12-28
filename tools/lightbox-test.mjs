// The enlarged picture view on Headshots (the gallery has none): close button, arrows,
// keyboard, swipe, page-coloured background, no lines, everything on screen.
// Needs the local server: node tools/serve.mjs
import puppeteer from 'puppeteer';

const b = await puppeteer.launch({ headless: 'new' });
let bad = 0;
const say = (l, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${l}${d ? '  — ' + d : ''}`); };

for (const url of ['/headshots']) {
  for (const [w, h] of [[1376, 833], [820, 1180], [390, 844], [844, 390]]) {
    const p = await b.newPage();
    const at = `${url} ${w}x${h}`;
    await p.setViewport({ width: w, height: h, hasTouch: w < 1000 });
    await p.goto('http://localhost:8080' + url, { waitUntil: 'load' });
    const hrefs = await p.$$eval('[data-lightbox]', (a) => a.map((x) => x.getAttribute('href')));
    const n = hrefs.length;
    const src = () => p.$eval('.lightbox img', (i) => i.getAttribute('src'));
    const open = () => p.$eval('.lightbox', (d) => d.open);
    await p.click('[data-lightbox]');
    const misplaced = [];
    for (let i = 0; i < n; i++) {
      await p.waitForFunction(() => { const i = document.querySelector('.lightbox img'); return i.complete && i.naturalWidth; });
      if (await src() !== hrefs[i]) misplaced.push(`#${i + 1} wrong picture`);
      misplaced.push(...await p.evaluate((k) => {
        const out = [], r = document.querySelector('.lightbox img').getBoundingClientRect();
        if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push(`#${k} picture off screen`);
        for (const x of document.querySelectorAll('.lightbox button')) {
          const c = x.getBoundingClientRect();
          if (c.left < 0 || c.top < 0 || c.right > innerWidth || c.bottom > innerHeight) out.push(`#${k} ${x.className} off screen`);
          if (c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top) out.push(`#${k} ${x.className} covers the picture`);
        }
        return out;
      }, i + 1));
      await p.click('.lightbox-next');
    }
    say(`${at}: next goes through all ${n}, all on screen, nothing covered`, misplaced.length === 0, misplaced.join(' ; '));
    const wrapped = await src() === hrefs[0];
    await p.click('.lightbox-prev');
    say(`${at}: wraps round, and previous works`, wrapped && await src() === hrefs[n - 1]);
    if (w < 1000) {
      const y = h / 2;
      await p.touchscreen.touchStart(w * 0.7, y); await p.touchscreen.touchMove(w * 0.3, y); await p.touchscreen.touchEnd();
      const fwd = await src() === hrefs[0];
      await p.touchscreen.touchStart(w * 0.3, y); await p.touchscreen.touchMove(w * 0.7, y); await p.touchscreen.touchEnd();
      say(`${at}: swipes both ways`, fwd && await src() === hrefs[n - 1]);
    }
    const look = await p.evaluate(() => {
      const d = getComputedStyle(document.querySelector('.lightbox'));
      return { same: d.backgroundColor === getComputedStyle(document.body).backgroundColor, line: d.outlineStyle };
    });
    say(`${at}: background is the page's, no line`, look.same && look.line === 'none', JSON.stringify(look));
    await p.click('.lightbox-close');
    const shut = !(await open());
    await p.click('[data-lightbox]');
    await p.keyboard.press('ArrowRight');
    const key = await src() === hrefs[1];
    await p.keyboard.press('Escape');
    say(`${at}: close button, arrow key and Esc work`, shut && key && !(await open()));
    await p.close();
  }
}
const g = await b.newPage();
await g.goto('http://localhost:8080/gallery', { waitUntil: 'load' });
await g.click('.mosaic .figure');
const still = await g.evaluate(() => ({ path: location.pathname, dialogs: document.querySelectorAll('dialog').length, links: document.querySelectorAll('main a').length }));
say('gallery pictures do not open or link anywhere', still.path === '/gallery' && still.dialogs === 0 && still.links === 0, JSON.stringify(still));
await b.close();
console.log(bad ? `\n${bad} FAILED` : '\nALL CHECKS PASSED');
process.exit(bad ? 1 : 0);
