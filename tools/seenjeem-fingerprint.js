/* بصمة أسئلة «سين جيم»: عددها ونصوصها — تثبت إن التطوير ما لمس سؤال. node tools/seenjeem-fingerprint.js [ملف] (‎--write يكتب data/seenjeem-fingerprint.json) */
const fs = require("fs"), path = require("path"), crypto = require("crypto"), R = path.join(__dirname, "..");
module.exports = function (file) {
  const w = {}; new Function("window", fs.readFileSync(file, "utf8"))(w); const D = w.SJ_DATA, per = {};
  D.questions.forEach(q => { const k = q.c + "|" + q.p; per[k] = (per[k] || 0) + 1; });
  const sha = crypto.createHash("sha256").update(D.questions.map(q => [q.id, q.c, q.p, q.q, q.a].join("\u0001")).join("\n") + "\n#" + JSON.stringify(D.cats)).digest("hex");
  return { questions: D.questions.length, cats: D.cats.length, sha256: sha, per };
};
if (require.main === module) {
  const f = process.argv.slice(2).filter(a => a[0] !== "-")[0] || path.join(R, "js/seenjeem-data.js"), o = module.exports(f);
  if (process.argv.includes("--write")) fs.writeFileSync(path.join(R, "data/seenjeem-fingerprint.json"), JSON.stringify(o, null, 1) + "\n");
  console.log(o.questions, "سؤال", o.cats, "فئة", o.sha256);
}
