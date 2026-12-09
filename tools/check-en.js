const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { JA } = require('./make-en');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const KEY = 'logit-calc-v1';

function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

const STEPS = [
  { name: '例題のまま', act: async () => {} },
  { name: 'Firth法', act: async p => p.click('#methodSeg button[data-v="firth"]') },
  { name: '最尤法・有意水準0.1', act: async p => { await p.click('#methodSeg button[data-v="ml"]'); await p.fill('#alphaIn', '0.1'); } },
  { name: '目標以下・目標5%', act: async p => { await p.selectOption('#goalSel', 'below'); await p.fill('#targetIn', '5'); } },
  { name: 'しきい値30%', act: async p => p.fill('#thIn', '30') },
  { name: '2乗項', act: async p => p.check('#varBody input[data-k="sq"][data-i="1"]') },
  { name: '交互作用', act: async p => { await p.uncheck('#varBody input[data-k="sq"][data-i="1"]'); await p.waitForTimeout(500); await p.check('#interBox input[data-inter="1,2"]'); } },
  { name: '区分の基準をB', act: async p => { await p.uncheck('#interBox input[data-inter="1,2"]'); await p.waitForTimeout(500); await p.selectOption('#varBody select[data-k="ref"][data-i="3"]', 'B'); } },
  { name: '水を使わない', act: async p => p.selectOption('#varBody select[data-k="role"][data-i="2"]', 'none') },
  { name: '予測の条件', act: async p => { await p.selectOption('#varBody select[data-k="role"][data-i="2"]', 'x'); await p.waitForTimeout(500); await p.fill('#predIn input[data-pred="1"]', '25'); } },
  { name: '自動', act: async p => p.click('#methodSeg button[data-v="auto"]') },
];

const col = (name, vals) => ({ name, vals, role: 'auto', type: 'auto', sq: false, ref: '' });
const BAD = [
  { name: '空', st: {} },
  { name: '結果が3種類', st: { cols: [col('Temp', ['1', '2', '3', '4', '5']), col('Result', ['A', 'B', 'C', 'A', 'B'])], nRows: 10 } },
  { name: '結果が1種類', st: { cols: [col('Temp', ['1', '2', '3', '4', '5']), col('Result', ['OK', 'OK', 'OK', 'OK', 'OK'])], nRows: 10 } },
  { name: '分離', st: { cols: [col('Temp', ['1', '2', '3', '4', '5', '6', '7', '8']), col('Result', ['OK', 'OK', 'OK', 'OK', 'NG', 'NG', 'NG', 'NG'])], nRows: 10, method: 'ml' } },
  { name: '分離・自動', st: { cols: [col('Temp', ['1', '2', '3', '4', '5', '6', '7', '8']), col('Result', ['OK', 'OK', 'OK', 'OK', 'NG', 'NG', 'NG', 'NG']), col('Group', ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'b'])], nRows: 10 } },
  { name: '空欄と文字', st: { cols: [col('Temp', ['1', '2', '', 'x', '5', '6', '7', '8', '9', '3', '4', '6']), col('Result', ['OK', 'NG', 'OK', 'NG', 'OK', 'NG', 'NG', 'OK', 'NG', 'OK', 'NG', 'OK'])], nRows: 12 } },
  { name: '値が一定', st: { cols: [col('Temp', ['1', '1', '1', '1', '1']), col('Result', ['OK', 'NG', 'OK', 'NG', 'OK'])], nRows: 10 } },
  { name: '説明変数なし', st: { cols: [col('Temp', ['1', '2', '3', '4']), col('Result', ['OK', 'NG', 'OK', 'NG'])].map((c, i) => Object.assign(c, { role: i ? 'y' : 'none' })), nRows: 10 } },
];

async function numbers(page) {
  return page.evaluate(() => [...document.querySelectorAll('#out td, #out dd, #out .card .big, #out .card .lim b')]
    .map(el => (el.textContent.replace('2乗項', '').match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g) || []).join(' ')));
}

async function leftovers(page) {
  return page.evaluate(re => {
    const ja = new RegExp(re);
    const out = [];
    document.body.innerText.replace('日本語', '').split('\n').forEach(l => { if (ja.test(l)) out.push(l); });
    document.querySelectorAll('svg text').forEach(el => { if (ja.test(el.textContent)) out.push('svg: ' + el.textContent); });
    document.querySelectorAll('[aria-label],[title],[placeholder],[alt],[data-name]').forEach(el => {
      for (const a of ['aria-label', 'title', 'placeholder', 'alt', 'data-name']) { const v = el.getAttribute(a); if (v && ja.test(v)) out.push(`${a}=${v}`); }
    });
    document.querySelectorAll('option').forEach(o => { if (ja.test(o.textContent)) out.push(o.textContent); });
    if (ja.test(document.title)) out.push(document.title);
    return out;
  }, JA.source);
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch();
  const errors = [];
  const problems = [];
  const dialogs = [];
  const open = async (url, st) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${url}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${url}: ${m.text()}`); });
    page.on('dialog', d => { dialogs.push([url, d.message()]); d.accept(); });
    await page.goto(base);
    await page.evaluate(([k, v]) => { localStorage.clear(); if (v) localStorage.setItem(k, JSON.stringify(v)); }, [KEY, st]);
    await page.goto(base + url);
    await page.waitForTimeout(300);
    return page;
  };
  const check = async (page, where) => {
    const left = await leftovers(page);
    if (left.length) problems.push(`英語版に日本語が残る（${where}）: ${left.join(' | ')}`);
  };

  const ja = await open('', null), en = await open('en/', null);
  await check(en, '開いた直後');
  for (const p of [ja, en]) { await p.click('#sampleBtn'); await p.waitForTimeout(400); }
  // 区分の変数の「基準の水準」の欄が、計算に使った基準（結果の注記）と同じ
  for (const [lang, p] of [['ja', ja], ['en', en]]) {
    const r = await p.evaluate(() => {
      const sels = [...document.querySelectorAll('#varBody select[data-k="ref"]')].map(s => [s.closest('tr').querySelector('b').textContent, s.value]);
      const hints = [...document.querySelectorAll('p.hint')].map(h => h.textContent);
      return sels.map(([name, shown]) => {
        const h = hints.find(t => t.startsWith(name + '：') || t.startsWith(name + ': ')) || '';
        const m = h.match(/基準の水準は「([^」]*)」|reference level "([^"]*)"/);
        return { name, shown, used: m ? (m[1] ?? m[2]) : null };
      });
    });
    if (!r.length) problems.push(`区分の説明変数が無く、基準の水準の欄を確かめられない（${lang}）`);
    r.filter(x => x.shown !== x.used).forEach(x => problems.push(`基準の水準の欄が「${x.shown}」で、計算の基準「${x.used}」と違う（${lang} ${x.name}）`));
  }
  let compared = 0;
  for (const step of STEPS) {
    for (const p of [ja, en]) { await step.act(p); await p.waitForTimeout(700); }
    const a = await numbers(ja), b = await numbers(en);
    if (!a.length) problems.push(`結果が出ていない（${step.name}）`);
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      const diff = a.map((x, i) => [i, x, b[i]]).filter(([, x, y]) => x !== y).slice(0, 5);
      problems.push(`数値が違う（${step.name}）: ${JSON.stringify(diff)}`);
    }
    compared++;
    await check(en, step.name);
  }
  await en.click('nav.tabs button[data-tab="explain"]');
  await check(en, '解説タブ');
  await en.click('nav.tabs button[data-tab="main"]');
  for (const b of ['#themeBtn', '#themeBtn', '#themeBtn', '#addCol']) { await en.click(b); await en.waitForTimeout(400); await check(en, `${b} の後`); }
  await en.setInputFiles('#fileIn', { name: 'broken.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('not a zip') });
  await en.waitForTimeout(300);
  await check(en, '壊れた .xlsx を読んだ後');
  await en.click('#grid th.cl .gdel');
  await en.waitForTimeout(500);
  await check(en, '列を削除した後');
  await en.click('#clearBtn');
  await en.waitForTimeout(500);
  await check(en, '入力を消した後');
  const link = await en.evaluate(() => { const a = document.querySelector('a.lang'); return [a.getAttribute('href'), a.textContent, document.querySelector('a.home').getAttribute('href')]; });
  if (link[0] !== '../' || link[1] !== '日本語' || link[2] !== 'https://kotaooka.github.io/qc-workbench/en/') problems.push('言語・ポータルのリンクが違う: ' + link);
  await en.context().close(); await ja.context().close();

  for (const c of BAD) {
    const p = await open('en/', c.st);
    await p.waitForTimeout(500);
    await check(p, c.name);
    await p.context().close();
  }
  const LATE = ['#varBody', '#eventSel', '#methodSeg', '#out'];
  let shifts = 0;
  for (const lang of ['', 'en/']) {
    const fresh = fs.readFileSync(path.join(ROOT, lang, 'index.html'), 'utf8');
    for (const width of [390, 1280]) {
      const c2 = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 800 } });
      await c2.route(/\.js$/, async r => { await new Promise(z => setTimeout(z, 400)); await r.continue(); });
      await c2.addInitScript(() => { window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
      const pg = await c2.newPage();
      await pg.goto(base + lang, { waitUntil: 'networkidle' });
      await pg.waitForTimeout(500);
      const r = await pg.evaluate(([html, sels]) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return { cls: window.__cls, grid: [doc.querySelector('#grid').innerHTML === '', document.querySelector('#grid').getBoundingClientRect().height], diff: sels.filter(s => doc.querySelector(s).outerHTML !== document.querySelector(s).outerHTML) };
      }, [fresh, LATE]);
      if (r.cls > 0.02) problems.push(`開いた直後に画面がずれる（${lang || 'ja/'} ${width}px、JS を 400 ms 遅らせて CLS ${r.cls.toFixed(3)}）`);
      if (width === 1280 && r.diff.length) problems.push(`HTML に書いた最初の表示が、スクリプトが入れる中身と違う（${lang || 'ja/'}）: ${r.diff.join(' ')}`);
      if (!r.grid[0] || r.grid[1] !== 520) problems.push(`データの表の高さが、空のときに取っておく高さ（520px）と違う（${lang || 'ja/'} ${width}px）: ${r.grid[1]}`);
      shifts++;
      await c2.close();
    }
  }
  await browser.close();
  srv.close();
  dialogs.filter(([u, m]) => u === 'en/' && JA.test(m)).forEach(([, m]) => problems.push('英語版の確認の文に日本語: ' + m));
  errors.filter(e => !e.includes('broken.xlsx') && !e.includes('Cannot read this as an Excel (.xlsx) file')).forEach(e => problems.push('コンソールのエラー ' + e));
  console.log(`日英の数値の比較 ${compared} 通り、不正な入力 ${BAD.length} 通り、確認の文 ${dialogs.length} 件の表示を確認、開いた直後のずれの確認 ${shifts} 回`);
  if (problems.length) { problems.forEach(p => console.log('✕ ' + p)); process.exit(1); }
  console.log('問題なし');
})();
