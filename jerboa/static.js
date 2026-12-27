/* فحص ثابت: يمر على كل ملف في المشروع بدون متصفح */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { ROOT, files, err, warn } = require('./lib');
const M = 'static';
const rel = f => path.relative(ROOT, f);
module.exports = async function () {
  let tracked = null; try { tracked = new Set(require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean).map(f => path.join(ROOT, f))); } catch (e) {}
  const all = files(ROOT).filter(f => !/\/(jerboa|\.claude)\//.test(f) && (!tracked || tracked.has(f)));
  const html = all.filter(f => f.endsWith('.html')), js = all.filter(f => f.endsWith('.js')), css = all.filter(f => f.endsWith('.css')), json = all.filter(f => f.endsWith('.json'));
  // 1. صياغة الجافاسكربت وJSON
  js.forEach(f => { try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f }); } catch (e) { err(M, rel(f), 'خطأ صياغة JS: ' + e.message); } });
  json.forEach(f => { try { JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { err(M, rel(f), 'JSON تالف: ' + e.message); } });
  html.forEach(f => { const t = fs.readFileSync(f, 'utf8'); [...t.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].forEach((m, i) => { if (/type=["']?(application\/json|text\/template)/.test(m[0])) return; try { new vm.Script(m[1]); } catch (e) { err(M, rel(f), `سكربت مضمّن #${i + 1}: ${e.message}`); } }); });
  // 2. أقواس CSS متوازنة
  css.forEach(f => { const t = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/"[^"]*"|'[^']*'/g, ''); const o = (t.match(/{/g) || []).length, c = (t.match(/}/g) || []).length; if (o !== c) err(M, rel(f), `أقواس CSS غير متوازنة { ${o} مقابل } ${c}`); });
  // 3. المراجع المحلية في html وcss
  const exists = (from, ref) => { ref = ref.replace(/^%23/i, '#'); ref = ref.split('#')[0].split('?')[0]; /* %23 = # مشفّرة: مرجع داخل SVG مضمّن (url(#g)) مو ملف */ if (!ref || /^(https?:|data:|mailto:|tel:|blob:|javascript:|\/\/)/.test(ref)) return true; return fs.existsSync(path.resolve(path.dirname(from), ref)); };
  html.forEach(f => { const t = fs.readFileSync(f, 'utf8'); [...t.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)].forEach(m => { if (!exists(f, m[1])) err(M, rel(f), 'مرجع مفقود: ' + m[1]); }); [...t.matchAll(/url\(["']?([^)"']+)["']?\)/g)].forEach(m => { if (!exists(f, m[1])) err(M, rel(f), 'url() مفقود: ' + m[1]); }); });
  css.forEach(f => { const t = fs.readFileSync(f, 'utf8'); [...t.matchAll(/url\(["']?([^)"']+)["']?\)/g)].forEach(m => { if (!exists(f, m[1])) err(M, rel(f), 'url() مفقود: ' + m[1]); }); });
  js.forEach(f => { const t = fs.readFileSync(f, 'utf8'); [...t.matchAll(/["'`]((?:img|css|js|data)\/[\w\-./]+\.(?:svg|png|jpg|jpeg|webp|css|js|json|txt))["'`]/g)].forEach(m => { if (!fs.existsSync(path.join(ROOT, m[1]))) warn(M, rel(f), 'مسار ملف مذكور في الشيفرة ولا يوجد: ' + m[1]); }); });
  // 4. معرّفات مكررة وصور بلا alt وأزرار بلا نوع داخل نماذج وlang/dir
  html.forEach(f => { const t = fs.readFileSync(f, 'utf8'); const ids = {}; [...t.matchAll(/\bid=["']([^"']+)["']/g)].forEach(m => ids[m[1]] = (ids[m[1]] || 0) + 1); Object.entries(ids).filter(([, n]) => n > 1).forEach(([k, n]) => err(M, rel(f), `id مكرر "${k}" ×${n}`)); if (!/<html[^>]*\blang=/.test(t)) warn(M, rel(f), 'بدون lang'); if (!/dir=["']rtl/.test(t)) warn(M, rel(f), 'بدون dir=rtl'); if (!/<meta[^>]*viewport/.test(t)) err(M, rel(f), 'بدون meta viewport'); if (!/<title>[^<]+<\/title>/.test(t)) warn(M, rel(f), 'بدون عنوان'); [...t.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/g)].slice(0, 3).forEach(m => warn(M, rel(f), 'صورة بلا alt: ' + m[0].slice(0, 60))); });
  // 5. ترتيب السكربتات: كل ملف يُستدعى موجود ومرة وحدة
  html.forEach(f => { const t = fs.readFileSync(f, 'utf8'); const srcs = [...t.matchAll(/<script[^>]*\bsrc=["']([^"']+)["']/g)].map(m => m[1]); srcs.forEach((s, i) => { if (srcs.indexOf(s) !== i) err(M, rel(f), 'سكربت مكرر: ' + s); }); });
  // 6. ملفات يتيمة (غير مذكورة بأي مكان)
  const text = all.filter(f => /\.(html|js|css|json|md|webmanifest)$/.test(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  all.filter(f => /\.(js|css|svg|jpg|png)$/.test(f) && !/(\/img\/(kh|av)\/)/.test(f)).forEach(f => { const b = path.basename(f); if (!text.includes(b) && !(/\/img\/wh\//.test(f) && text.includes('"id":"' + b.split('.')[0] + '"')) /* مسار «وين حنا؟» ينبني من id */ && !(/\/mp\//.test(f) && text.includes('"' + b.split('.')[0].replace(/^(.{8})w$/, '$1') + '"'))) warn(M, rel(f), 'ملف غير مستخدم (يتيم)'); });
  all.filter(f => /\/img\/kh\//.test(f) && f.endsWith('.jpg')).forEach(f => { if (!text.includes(path.basename(f))) warn(M, rel(f), 'صورة خمّن غير مستخدمة'); });
  // 7. ملفات مرفوعة بالغلط في الجذر (صور لقطات، مجلد undefined)
  fs.readdirSync(ROOT).forEach(n => { if (/\.(png|jpg)$/i.test(n) && !fs.statSync(path.join(ROOT, n)).isDirectory()) warn(M, n, 'صورة لقطة شاشة في جذر المستودع'); if (n === 'undefined') warn(M, n, 'مجلد اسمه undefined في الجذر'); });
  // 8. أسرار وتنقيح
  js.concat(html).forEach(f => { const t = fs.readFileSync(f, 'utf8'); if (/\bdebugger\b/.test(t.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))) warn(M, rel(f), 'فيه debugger'); if (/(api[_-]?key|secret|password)\s*[:=]\s*["'][A-Za-z0-9_\-]{16,}["']/i.test(t)) err(M, rel(f), 'يشبه مفتاح/سر مكتوب بالشيفرة'); if (/\bconsole\.log\(/.test(/vendor|\/tools\//.test(f) /* أدوات سطر الأوامر تطبع بالتصميم */ ? '' : t)) warn(M, rel(f), 'فيه console.log'); });
  // 9. ملاحظات التحديث: أرقام النسخ متسلسلة بدون تكرار
  try { const t = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); const nm = [...t.matchAll(/<li><b>نسخة (\d+)\.(\d+):/g)], v = nm.map(m => +m[1] * 1000 + +m[2]), lb = nm.map(m => m[1] + '.' + m[2]); v.forEach((n, i) => { if (v.indexOf(n) !== i) err(M, 'index.html', 'رقم نسخة مكرر ' + lb[i]); if (i && v[i - 1] <= n) warn(M, 'index.html', `ترتيب ملاحظات التحديث: ${lb[i - 1]} قبل ${lb[i]}`); }); /* من 0.99 صارت 1.00 ثم 1.01 … */ } catch (e) {}
  // 10. سلامة البيانات: نحمّل ملفات data بـvm ونفحص الأشكال
  const load = (file, g = {}) => { const sb = { window: g, self: g, console, localStorage: { getItem() { return null; }, setItem() {} }, navigator: {}, document: { addEventListener() {}, getElementById() { return null; }, querySelector() { return null; } } }; sb.window = sb; vm.createContext(sb); try { vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sb, { filename: file }); } catch (e) { err(M, file, 'ما يتحمّل لوحده: ' + e.message); } return sb; };
  try {
    const sb = load('js/codenames-data.js'); const D = sb.CN_DATA; if (!D) err(M, 'js/codenames-data.js', 'CN_DATA غير معرّف'); else {
      const seen = {}; D.ALL.forEach((x, i) => { if (!x.w || /\s{2,}/.test(x.w)) err(M, 'codenames-data', 'كلمة فاسدة #' + i); if (seen[x.w]) err(M, 'codenames-data', 'كلمة مكررة: ' + x.w); seen[x.w] = 1; if (!(x.l >= 0 && x.l <= 2)) err(M, 'codenames-data', 'مستوى غير صالح: ' + x.w); });
      D.CATS.forEach(c => { const n = D.ALL.filter(x => x.c === c.id || x.c === D.CATS.indexOf(c)).length; if (n < 8) warn(M, 'codenames-data', `تصنيف قليل الكلمات: ${c.name} (${n})`); });
      D.CLUSTERS.forEach(c => { if (!c.m || c.m.length < 2) err(M, 'codenames-data', 'عنقود بأقل من كلمتين: ' + c.clue); else c.m.forEach(w => { if (!D.ALL.some(x => x.w === w)) warn(M, 'codenames-data', `عنقود «${c.clue}» فيه كلمة خارج البنك: ${w}`); }); });
    }
  } catch (e) { err(M, 'codenames-data', 'فشل فحص البيانات: ' + e.message); }
  try {
    const sb = load('js/suwar-data.js'); const P = sb.SW_PUZZLES; const ans = {}, ids = {};
    P.forEach((p, i) => { if (!p.a) err(M, 'suwar-data', 'لغز بدون إجابة #' + i); if (ans[p.a]) err(M, 'suwar-data', 'إجابة مكررة: ' + p.a); ans[p.a] = 1; if (ids[p.id]) err(M, 'suwar-data', 'id مكرر: ' + p.id); ids[p.id] = 1; if (!Array.isArray(p.pics) || p.pics.length < 2) err(M, 'suwar-data', 'صور أقل من ٢: ' + p.id); else { const comp = p.pics.map((x, k) => k === 0 ? x.f : k === p.pics.length - 1 ? x.f : x.f).join(''); if (p.pics.some(x => !x.e || !x.w || !x.f)) err(M, 'suwar-data', 'جزء صورة ناقص: ' + p.id); else if (comp.replace(/\s/g, '') !== p.a.replace(/\s/g, '')) warn(M, 'suwar-data', `تركيب الأجزاء (${comp}) لا يطابق الإجابة (${p.a}): ${p.id}`); } });
  } catch (e) { err(M, 'suwar-data', 'فشل فحص البيانات: ' + e.message); }
  try {
    const q = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hurouf-questions.json'), 'utf8')); const cats = Object.keys(q.cats || {}); const seen = {}; let n = 0;
    Object.entries(q.questions || {}).forEach(([L, rows]) => rows.forEach(r => { n++; if (!r.q || !String(r.q).trim()) err(M, 'hurouf-questions', `سؤال فارغ (${L}/${r.id})`); if (!r.a || !String(r.a).trim()) err(M, 'hurouf-questions', `سؤال بلا إجابة (${L}/${r.id})`); if (cats.length && !cats.includes(r.c)) err(M, 'hurouf-questions', `تصنيف غير معرّف ${r.c} (${r.id})`); if (r.a && r.a.trim()[0] !== L && !['ال'].includes(r.a.slice(0, 2)) && !/^[آأإ]/.test(r.a) ) warn(M, 'hurouf-questions', `الإجابة «${r.a}» ما تبدأ بحرف ${L} (${r.id})`); if (seen[r.id]) err(M, 'hurouf-questions', 'id مكرر ' + r.id); seen[r.id] = 1; }));
    if (!n) err(M, 'hurouf-questions', 'لا أسئلة');
  } catch (e) { err(M, 'hurouf-questions', 'فشل الفحص: ' + e.message); }
  return { files: all.length };
};
