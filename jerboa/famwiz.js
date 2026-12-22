/* (1.69) تجهيز بطولة المجلس صار ٣ نوافذ: ١ الأسماء ← ٢ الألعاب ← ٣ القوانين. مساعد للسويتات عشان تمشي بينها من أزرار المستخدم نفسها.
   step(p,n) يروح للنافذة n · games(p, عدد أو قائمة) يختار الألعاب بالترتيب · begin(p) يكمّل الناقص ويضغط «يلا نبدأ» */
const cur = async p => +(await p.getAttribute('#fambox', 'data-fstep') || 0);
async function step(p, n) {
  if (await cur(p) === 1 && n > 2 && !(await picked(p))) await games(p, 3);
  for (let i = 0; i < 4; i++) {
    const s = await cur(p); if (!s || s === n) return;
    if (s === 2 && n > 2 && !(await picked(p))) await games(p, 3);
    await p.click('#fambox [data-f=' + (s < n ? 'nextstep' : 'prevstep') + ']'); await p.waitForTimeout(60);
    if (await cur(p) === s) throw new Error('famwiz: stuck on step ' + s + ' — ' + await p.textContent('#fambox .f-foot'));
  }
}
const picked = async p => p.locator('#fambox [data-fg][aria-pressed="true"]').count();
async function games(p, want) {
  await step(p, 2);
  for (const h of await p.$$eval('#fambox [data-fg][aria-pressed="true"]', l => l.map(x => x.getAttribute('data-fg')))) await p.click('#fambox [data-fg="' + h + '"]');
  const list = Array.isArray(want) ? want : (await p.$$eval('#fambox [data-fg]', l => l.map(x => x.getAttribute('data-fg')))).slice(0, want);
  for (const h of list) await p.click('#fambox [data-fg="' + h + '"]');
}
async function begin(p) { await step(p, 3); await p.click('#fambox [data-f=start]'); }
module.exports = { cur, step, games, begin };
