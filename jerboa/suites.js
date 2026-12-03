/* مجموعات اختبارات المنطق والواجهة (jerboa/suites/*.js): كل ملف يطبع ok/FAIL؛ أي FAIL أو خروج غير صفر = خطأ */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { ROOT, err, arg, QUICK } = require('./lib');
module.exports = async function () {
  const dir = path.join(__dirname, 'suites'); const only = arg('suite', null);
  const list = fs.readdirSync(dir).filter(f => f.endsWith('.js') && (!only || f.includes(only))).sort(); let ok = 0;
  for (const f of list) {
    const r = cp.spawnSync('node', ['-r', path.join(__dirname, 'noshot.js'), path.join(dir, f)], { env: { ...process.env, JROOT: ROOT, NODE_PATH: require('child_process').execSync('npm root -g').toString().trim() }, timeout: QUICK ? 90000 : 240000, encoding: 'utf8' });
    const out = (r.stdout || '') + (r.stderr || ''); const fails = out.split('\n').filter(l => /^FAIL|\bFAIL\b/.test(l) && !/^ok/.test(l));
    if (r.error && r.error.code === 'ETIMEDOUT') err('suites', f, 'انتهت المهلة'); else if (fails.length) fails.slice(0, 5).forEach(l => err('suites', f, l.slice(0, 200))); else if (r.status !== 0 && r.status !== null) err('suites', f, 'خرج بكود ' + r.status + ': ' + out.split('\n').filter(Boolean).slice(-2).join(' | ').slice(0, 200)); else ok++;
  }
  return { suites: list.length, passed: ok };
};
