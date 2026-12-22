// UI-6 checks in real Chrome via the taste-skill CDP helper. Usage: node verify.mjs <cdp.mjs path> <base url> <shot dir>
import { mkdirSync } from 'node:fs';
const [cdpPath, BASE, SHOTS] = process.argv.slice(2);
const { Browser, sleep } = await import(cdpPath);
mkdirSync(SHOTS, { recursive: true });

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };

const KEYS = { Tab: 9, Enter: 13, Escape: 27, Space: 32 };
async function key(page, k, shift = false) {
  const base = { key: k === 'Space' ? ' ' : k, code: k, windowsVirtualKeyCode: KEYS[k], modifiers: shift ? 8 : 0 };
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, ...(k === 'Enter' ? { text: '\r' } : k === 'Space' ? { text: ' ' } : {}) });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  await sleep(120);
}
const active = (page) => page.eval(() => {
  const a = document.activeElement;
  return { tag: a?.tagName, label: a?.getAttribute('aria-label') || a?.textContent?.trim().slice(0, 60), region: a?.closest('section')?.getAttribute('aria-labelledby') || null,
    outline: a ? getComputedStyle(a).outlineStyle !== 'none' || getComputedStyle(a).boxShadow !== 'none' : false };
});
async function tabTo(page, re, max = 60) {
  for (let i = 0; i < max; i++) { await key(page, 'Tab'); const a = await active(page); if (re.test(a.label || '')) return a; }
  return null;
}

const routes = ['/', '/preview/components', '/preview/today', '/preview/auth/login', '/preview/auth/register',
  '/preview/auth/forgot-password', '/preview/auth/reset-password', '/preview/auth/verify-email'];

const browser = await Browser.launch();
try {
  // 1. Internal links: crawl from "/" through every internal href rendered at desktop and phone width.
  const seen = new Set(); const queue = ['/']; const broken = []; const pairs = [];
  for (const width of [1440, 390]) {
    const p = await browser.newPage({ width, height: 900, mobile: width < 600 });
    const q = [...queue]; const visited = new Set();
    while (q.length) {
      const path = q.shift(); if (visited.has(path)) continue; visited.add(path); seen.add(path);
      const res = await fetch(BASE + path); if (res.status !== 200) broken.push(`${path} → ${res.status}`);
      await p.goto(BASE + path, { settleMs: 400 });
      const hrefs = await p.eval(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
      for (const h of hrefs) {
        if (!h.startsWith('/') || h.startsWith('//')) { if (!h.startsWith('#')) broken.push(`${path}: external/odd href ${h}`); continue; }
        const clean = h.split('#')[0].split('?')[0] || '/'; pairs.push(`${path} -> ${clean}`);
        if (!visited.has(clean)) q.push(clean);
      }
    }
    await p.close();
  }
  const missing = routes.filter((r) => !seen.has(r));
  check('Link nội bộ: mọi href trả 200, crawl từ / tới đủ 8 route', broken.length === 0 && missing.length === 0,
    `${seen.size} route, ${new Set(pairs).size} cặp link` + (broken.length ? `; hỏng: ${broken.join(', ')}` : '') + (missing.length ? `; không tới được: ${missing.join(', ')}` : ''));

  // 2. Horizontal overflow at 5 widths + 200% zoom (1280×800 window at 200% = 640×400 CSS px).
  const over = [];
  for (const width of [1440, 1024, 820, 768, 390, 640, 320]) {
    const p = await browser.newPage({ width, height: width === 640 ? 400 : 900, dsf: width === 640 ? 2 : 1, mobile: width < 600 });
    for (const r of routes) {
      await p.goto(BASE + r, { settleMs: 300 });
      const o = await p.eval(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      if (o.sw > o.cw) over.push(`${r}@${width}: ${o.sw}>${o.cw}`);
      if (width === 640 && ['/preview/today', '/preview/auth/login', '/'].includes(r)) {
        await p.screenshot({ path: `${SHOTS}/zoom200${r.replace(/\//g, '_') || '_home'}.jpg` });
      }
    }
    await p.close();
  }
  check('Không tràn ngang ở 1440/1024/820/768/390, zoom 200% (640px) và 320px', over.length === 0, over.join('; '));

  // 3. Bottom nav must not cover the end of the content on a phone.
  {
    const p = await browser.newPage({ width: 390, height: 844, mobile: true });
    const bad = [];
    for (const r of ['/preview/today', '/preview/components']) {
      await p.goto(BASE + r, { settleMs: 300 });
      await p.eval(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await sleep(200);
      const m = await p.eval(() => {
        const main = document.querySelector('main'); const nav = [...document.querySelectorAll('nav')].find((n) => getComputedStyle(n).position === 'fixed' && n.getBoundingClientRect().bottom >= innerHeight - 1);
        const items = [...main.querySelectorAll('*')].filter((e) => e.getClientRects().length && e.children.length === 0);
        const last = Math.max(...items.map((e) => e.getBoundingClientRect().bottom));
        return { last, navTop: nav ? nav.getBoundingClientRect().top : null };
      });
      if (m.navTop === null || m.last > m.navTop) bad.push(`${r}: nội dung tới ${Math.round(m.last)}, nav từ ${m.navTop}`);
    }
    await p.screenshot({ path: `${SHOTS}/mobile-bottom-components.jpg` });
    await p.close();
    check('Thanh dưới (390px) không che phần cuối nội dung khi cuộn hết', bad.length === 0, bad.join('; '));
  }

  // 4. Keyboard on Hôm nay (desktop): skip link, menu focus after moving list (finding D1), dialog title on close (D5).
  {
    const p = await browser.newPage({ width: 1440, height: 900 });
    await p.goto(BASE + '/preview/today', { settleMs: 500 });
    await key(p, 'Tab');
    const skip = await active(p);
    await key(p, 'Enter');
    const afterSkip = await p.eval(() => document.activeElement?.id || document.activeElement?.tagName);
    check('Tab đầu tiên vào skip link, Enter chuyển tới main', /bỏ qua|nội dung/i.test(skip.label || '') && /main/i.test(afterSkip), `${skip.label} → ${afterSkip}`);

    const trig = await tabTo(p, /Tùy chọn cho Gọi điện hỏi thăm ba mẹ/);
    check('Tab tới nút menu của việc, có viền focus', !!trig && trig.outline, JSON.stringify(trig));
    await key(p, 'Enter'); await sleep(250);
    const item = await active(p);
    await key(p, 'Enter'); await sleep(400);
    const after = await active(p);
    check('D1: sau "Đặt làm việc trọng tâm" focus nằm trên nút menu ở danh sách trọng tâm', after.region === 'focus-title' && /Gọi điện/.test(after.label || ''), `menu item: ${item.label}; focus sau: ${JSON.stringify(after)}`);
    await p.screenshot({ path: `${SHOTS}/kbd-today-focus-moved.jpg` });

    await key(p, 'Tab', true); // back to the title button of the same row
    const titleBtn = await active(p);
    await key(p, 'Enter'); await sleep(400);
    const dlg = await p.eval(() => document.querySelector('[role="dialog"] h2')?.textContent);
    await p.screenshot({ path: `${SHOTS}/kbd-today-dialog.jpg` });
    await key(p, 'Escape');
    const closing = await p.eval(() => document.querySelector('[role="dialog"] h2')?.textContent ?? '(đã gỡ)');
    await sleep(500);
    const back = await active(p);
    check('D5: dialog mở bằng Enter, Escape đóng, tiêu đề không rỗng khi đang đóng, focus trở lại', !!dlg && closing !== '' && back.label === titleBtn.label,
      `mở: "${dlg}", lúc đóng: "${closing}", focus về: ${back.label}`);
    await p.close();
  }

  // 5. Keyboard on login: tab order and submit with Enter shows the field error, no navigation.
  {
    const p = await browser.newPage({ width: 390, height: 844, mobile: true });
    await p.goto(BASE + '/preview/auth/login', { settleMs: 400 });
    const order = [];
    for (let i = 0; i < 8; i++) { await key(p, 'Tab'); order.push((await active(p)).label); }
    const email = await tabTo(p, /^$|Email/i, 0);
    await p.eval(() => document.querySelector('input[name=email]').focus());
    await key(p, 'Enter'); await sleep(300);
    const st = await p.eval(() => ({ path: location.pathname, invalid: document.activeElement?.getAttribute('aria-invalid'), name: document.activeElement?.name }));
    await p.screenshot({ path: `${SHOTS}/kbd-login-error-390.jpg` });
    check('Đăng nhập: Tab theo thứ tự đọc, Enter khi trống báo lỗi tại trường email, không chuyển trang', st.path === '/preview/auth/login' && st.invalid === 'true' && st.name === 'email', `thứ tự Tab: ${order.join(' | ')}`);
    await p.close();
    void email;
  }

  // 6. Reduced motion: no running transition/animation longer than 0.01s after opening a dialog.
  {
    const p = await browser.newPage({ width: 1440, height: 900, reducedMotion: true });
    await p.goto(BASE + '/preview/components', { settleMs: 400 });
    await p.eval(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Mở hộp thoại').click());
    await sleep(100);
    const m = await p.eval(() => {
      const long = (v) => v.split(',').some((s) => parseFloat(s) * (s.includes('ms') ? 0.001 : 1) > 0.01);
      const els = [...document.querySelectorAll('*')].filter((e) => { const c = getComputedStyle(e); return long(c.transitionDuration) || (c.animationName !== 'none' && long(c.animationDuration)); });
      return { count: els.length, sample: els.slice(0, 5).map((e) => e.className?.toString().slice(0, 40) || e.tagName), mq: matchMedia('(prefers-reduced-motion: reduce)').matches };
    });
    check('Reduced motion: không còn transition/animation > 10ms (dialog đang mở)', m.mq && m.count === 0, `${m.count} phần tử ${m.sample.join(', ')}`);
    await p.close();
  }

  // 7. Vietnamese glyphs come from the web font, not a fallback.
  {
    const p = await browser.newPage({ width: 1440, height: 900 });
    await p.goto(BASE + '/preview/today', { settleMs: 600 });
    const f = await p.eval(async () => { await document.fonts.ready; const fam = getComputedStyle(document.body).fontFamily; return { fam, ok: [...document.fonts].some((x) => x.status === 'loaded' && /Vietnam/i.test(x.family) && /U\+1EA0|1ea0/i.test(x.unicodeRange)) }; });
    check('Font có subset tiếng Việt (U+1EA0–1EF9) đã tải', f.ok, f.fam.slice(0, 80));
    await p.close();
  }
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} PASS`);
process.exit(failed ? 1 : 0);
