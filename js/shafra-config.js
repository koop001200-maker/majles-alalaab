/* إعداد اللعبة كله هنا: الاسم والروابط ومفتاح التشغيل. تغيير الاسم = تعديل هذا الملف بس.
 * DEFAULT=false → النسخة القديمة للكل. codenames.html?cn=new يشغّل الجديدة على هذا الجهاز، و?cn=old يرجّع القديمة فوراً (majlis_cn2). */
(function () {
  "use strict";
  var C = { DEFAULT: false, name: "شفرة المجلس", short: "الشفرة", icon: "🗝️", page: "codenames.html", oldPages: ["codenames.html"], published: false };
  var K = "majlis_cn2", q = new URLSearchParams(location.search), f = q.get("cn"), v = null;
  try { if (f === "new" || f === "old") localStorage.setItem(K, f === "new" ? "1" : "0"); v = localStorage.getItem(K); } catch (e) {}
  if (f === "new" || f === "old") v = f === "new" ? "1" : "0";
  var fam = window.MAJLIS_FAM_TEAMS && MAJLIS_FAM_TEAMS(); // داخل بطولة المجلس تبقى القديمة: الجديدة ما تنربط نتيجتها بالبطولة للحين
  C.on = q.has("room") || q.has("tv") || !fam && (v === null ? C.DEFAULT : v === "1"); // رابط غرفة = دايماً النسخة الجديدة
  window.SHAFRA_CFG = C;
})();
