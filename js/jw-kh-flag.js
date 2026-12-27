/* «النقاط والجولات» و«الخطفة» داخل لمّة — مفتاح التشغيل (المرحلة ٣: للتجربة بس).
 * DEFAULT=false → الكل على الوضع الحالي. على جهاز واحد: jawlat.html?kh=new يشغّلها وينحفظ، و?kh=old يرجّع الحالي فوراً.
 * المفتاح يهم صفحة التلفزيون بس (الجوال يعرض اللي يوصله منها). */
(function () {
  "use strict";
  var DEFAULT = false, K = "majlis_kh", f = new URLSearchParams(location.search).get("kh"), v = null;
  try { if (f === "new" || f === "old") localStorage.setItem(K, f === "new" ? "1" : "0"); v = localStorage.getItem(K); } catch (e) {}
  if (f === "new" || f === "old") v = f === "new" ? "1" : "0";
  window.JW_KH_ON = v === null ? DEFAULT : v === "1";
})();
