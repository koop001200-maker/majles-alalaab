#!/usr/bin/env node
/*
 * الجربوع 🐭 — يفحص «مجلس الألعاب» كله، بكل الطرق.
 *
 *   node jerboa/jerboa.js                    # الفحص الكامل (كل الوحدات)
 *   node jerboa/jerboa.js --quick            # نسخة سريعة (للتحقق قبل النشر)
 *   node jerboa/jerboa.js --only static,flows   # وحدات محددة
 *   node jerboa/jerboa.js --seed 7           # إعادة نفس التقلّبات العشوائية
 *   node jerboa/jerboa.js --page codenames   # صفحة وحدة (للتقلّب الشامل)
 *
 * الوحدات: static (فحص ثابت لكل الملفات والبيانات) · flows (دخول كل لعبة من الرئيسية)
 *          sweep (مشي + تقلّبات عشوائية: كل صفحة × زائر/مشترك/داكن × كل الأحجام)
 *          fuzz (تخريب localStorage) · contrast (تباين الألوان فاتح/داكن) · suites (اختبارات المنطق والواجهة)
 * النتيجة: أخطاء ❌ (تكسر الخروج بكود ≠ 0) وتحذيرات ⚠️ (للمراجعة). يحتاج playwright.
 */
const { arg, QUICK, SEED, problems } = require('./lib');
const ALL = ['static', 'flows', 'suites', 'fuzz', 'contrast', 'sweep'];
const only = arg('only', null); const mods = only && only !== true ? only.split(',') : ALL;
(async () => {
  console.log(`🐭 الجربوع — seed ${SEED}${QUICK ? ' (سريع)' : ''} — الوحدات: ${mods.join(' · ')}`);
  const summary = [];
  for (const m of mods) {
    const t0 = Date.now(); process.stdout.write(`▶ ${m} … `);
    try { const r = await require('./' + m + '.js')(); summary.push([m, r, ((Date.now() - t0) / 1000).toFixed(0)]); console.log(`تم (${((Date.now() - t0) / 1000).toFixed(0)}ث) ${JSON.stringify(r || {})}`); }
    catch (e) { problems.push({ level: 'error', mod: m, where: 'runner', msg: 'انهارت الوحدة: ' + e.message }); console.log('انهارت: ' + e.message); }
  }
  const E = problems.filter(p => p.level === 'error'), W = problems.filter(p => p.level === 'warn');
  const show = (arr, ic) => { const by = {}; arr.forEach(p => (by[p.mod] = by[p.mod] || []).push(p)); Object.entries(by).forEach(([m, a]) => { console.log(`\n${ic} ${m} (${a.length})`); a.slice(0, 60).forEach((p, i) => console.log(`  ${i + 1}. [${p.where}] ${p.msg}`)); if (a.length > 60) console.log(`  … و${a.length - 60} إضافية`); }); };
  if (!E.length) console.log('\n✅ الجربوع ما لقى أخطاء.'); else { console.log(`\n❌ ${E.length} خطأ`); show(E, '❌'); }
  if (W.length) { console.log(`\n⚠️ ${W.length} تحذير`); show(W, '⚠️'); }
  console.log(`\nأعد التشغيل: node jerboa/jerboa.js${QUICK ? ' --quick' : ''} --seed ${SEED}`);
  if (process.env.PROBLEMS_OUT) try { require('fs').writeFileSync(process.env.PROBLEMS_OUT, JSON.stringify(problems)); } catch (e) {} // (1.58) كل المشاكل بملف JSON (الطباعة تقف عند ٦٠ لكل وحدة)
  process.exit(Math.min(E.length, 99));
})();
