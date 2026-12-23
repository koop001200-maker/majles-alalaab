/* «شفرة المجلس» — حزم الكلمات. (المرحلة ٦: الحزمة الأساسية تنراجع كلمة كلمة قبل النشر؛ الحين مصفّاة من بنكنا الحالي) */
(function (root) {
  "use strict";
  var D = (typeof module !== "undefined" && module.exports) ? null : root.CN_DATA, OK = { gen: 1, anim: 1, food: 1, place: 1, bld: 1, sport: 1, sci: 1, daily: 1, jobs: 1, nat: 1, heri: 1 };
  var base = D ? D.ALL.filter(function (o) { return OK[o.c] && !/\s/.test(o.w) && o.w.length <= 12; }).map(function (o) { return o.w; }) : [];
  var PACKS = { base: { name: "الأساسية", icon: "🗝️", w: base } }, SYN = [["بيت", "منزل"], ["سيارة", "مركبة"], ["كلب", "جرو"], ["حصان", "فرس"], ["بحر", "محيط"], ["جبل", "تل"], ["جوال", "هاتف"], ["تلفاز", "شاشة"], ["قمر", "هلال"], ["شنطة", "حقيبة"], ["قط", "قطة"], ["حذاء", "نعال"], ["ملك", "سلطان"]];
  root.SHAFRA_WORDS = { packs: PACKS, syn: SYN, has: function (k) { return !!PACKS[k]; }, pool: function (ks) { var o = []; ks.forEach(function (k) { if (PACKS[k]) o = o.concat(PACKS[k].w); }); return o; } };
})(typeof window !== "undefined" ? window : this);
