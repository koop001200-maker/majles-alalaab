/* تخريب التخزين: كل مفاتيح localStorage المعروفة بقيم تالفة/غريبة، على كل صفحة. الصفحة لازم ما تنهار ولا تعرض undefined/null */
const fs = require('fs'), path = require('path');
const { chromium, ROOT, QUICK, err, warn, pages, url, files, open, pick } = require('./lib');
const BAD = ['{', 'null', '[]', '"x"', '123', '-1', '{"a":1}', '{"names":null}', '{"names":"ab"}', '{"players":[null]}', '{"teams":[null,{}]}', '[null]', '[1,2,3]', '{"idx":-4,"teams":[{"pts":null}],"games":[]}', '{"n":99999999,"mode":"zzz"}', '"' + 'ع'.repeat(5000) + '"', '{"__proto__":{"x":1}}'];
function keys() {
  const set = new Set(['majlis_who', 'majlis_names', 'majlis_mode', 'majlis_prefs', 'majlis_last', 'majlis_fam', 'majlis_honor', 'majlis_league', 'majlis_dev', 'majlis_dark', 'majlis_sets_v1', 'majlis_pick_v1', 'majlis_free_v1']);
  files(ROOT, ['.js', '.html']).filter(f => !/(vendor|jerboa|\.claude)/.test(f)).forEach(f => { const t = fs.readFileSync(f, 'utf8'); [...t.matchAll(/(?:localStorage\.(?:get|set|remove)Item|Store\.(?:get|set)|ld|sv|get|set)\(\s*["']([a-z][a-z0-9_]{2,}(?:_v\d+)?)["']/g)].forEach(m => /_/.test(m[1]) && set.add(m[1])); [...t.matchAll(/\b[A-Z_]*KEY[A-Z_]*\s*[:=]\s*["']([a-z][a-z0-9_]{2,})["']/g)].forEach(m => /_/.test(m[1]) && set.add(m[1])); [...t.matchAll(/\b(?:set|hist|used|game):\s*["']([a-z]{2,4}_[a-z0-9_]+)["']/g)].forEach(m => set.add(m[1])); });
  set.delete('majlis_sub_v1'); return [...set].sort();
}
const run = async function () {
  const K = keys(), b = await chromium.launch(); let loads = 0;
  for (const file of pages().filter(f => !require('./lib').arg('page', null) || f.includes(require('./lib').arg('page', null)))) {
    const p = await open(b, [1366, 768], { sub: true }); const name = file.replace('.html', '');
    await p.goto(url(file)); await p.waitForTimeout(150);
    const attempt = async (map, label) => {
      await p.evaluate(m => { Object.keys(m).forEach(k => { try { localStorage.setItem(k, m[k]); } catch (e) {} }); }, map);
      p.errs.length = 0; loads++;
      await p.reload({ waitUntil: 'domcontentloaded' }).catch(() => {}); await p.waitForTimeout(220);
      for (const q of ['[data-a=start]', '[data-a=go]', '[data-a=brief-go]', '[data-a=ui-setup]', '.btn.go', '.start']) { const e = await p.$(q).catch(() => null); if (e && await e.isVisible().catch(() => false)) { await e.click({ timeout: 500, noWaitAfter: true }).catch(() => {}); await p.waitForTimeout(120); } }
      const t = await p.evaluate(() => (document.body.innerText || '')).catch(() => '');
      const m = t.match(/.{0,25}(?:undefined|NaN|\[object Object\]|\bnull\b).{0,25}/); if (m) err('fuzz', `${name} / ${label}`, 'نص خاطئ على الشاشة: «' + m[0].replace(/\n/g, ' ') + '»');
      if (t.trim().length < 5 && !/hurouf-lab|encyclopedia/.test(name)) err('fuzz', `${name} / ${label}`, 'الصفحة صارت فاضية');
      p.errs.slice(0, 2).forEach(e => err('fuzz', `${name} / ${label}`, e));
      await p.evaluate(() => { const sub = localStorage.getItem('majlis_sub_v1'); localStorage.clear(); if (sub) localStorage.setItem('majlis_sub_v1', sub); });
    };
    // 1) كل المفاتيح دفعة وحدة بكل قيمة تالفة
    for (const v of BAD) await attempt(Object.fromEntries(K.map(k => [k, v])), 'all=' + v.slice(0, 24));
    // 2) كل مفتاح لحاله بقيمتين عشوائيتين
    if (!QUICK) for (const k of K) for (let i = 0; i < 2; i++) { const v = pick(BAD); await attempt({ [k]: v }, `${k}=${v.slice(0, 24)}`); }
    await p.context().close();
  }
  await b.close(); return { keys: K.length, loads };
};
module.exports = run; module.exports.keys = keys;
