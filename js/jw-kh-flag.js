/* «النقاط والجولات» و«الخطفة» داخل لمّة — مفتاح التشغيل. مفتوحة للكل من 1.99 (بموافقة المستخدم).
 * على جهاز واحد: jawlat.html?kh=old يطفيها وينحفظ، و?kh=new يرجّعها. المفتاح يهم صفحة التلفزيون بس (الجوال يعرض اللي يوصله منها). */
(function () {
  "use strict";
  var DEFAULT = true, K = "majlis_kh", f = new URLSearchParams(location.search).get("kh"), v = null;
  try { if (f === "new" || f === "old") localStorage.setItem(K, f === "new" ? "1" : "0"); v = localStorage.getItem(K); } catch (e) {}
  if (f === "new" || f === "old") v = f === "new" ? "1" : "0";
  window.JW_KH_ON = v === null ? DEFAULT : v === "1";
})();
