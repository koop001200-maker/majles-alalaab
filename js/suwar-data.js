/* «تحدي الصور» — بنك الألغاز.
 * كل لغز: صور (إيموجي كبير أو صورة مرفوعة) كل واحدة تمثّل جزءاً من المعنى، والإجابة تطلع من ربط الصور ببعضها.
 * الحقول: c المجال · l المستوى (2 متوسط، 3 صعب، 4 خبير) · a الإجابة · alt بدائل وتهجئات مقبولة · pics الصور «رمز|دلالته»
 *         t نوع الإجابة · r وصف العلاقة (تلميح) · x شرح الحل للمقدّم · m معلومة إضافية (التلميح الأخير).
 * التلميحات الخمسة تُولَّد: النوع، عدد الكلمات، العلاقة، أول حرف، معلومة إضافية (أو آخر حرف).
 * الإيموجي كلها من إصدارات قديمة (حتى 2019) عشان تظهر على كل التلفزيونات والأجهزة، وبدون أعلام. */
(function () {
  "use strict";
  var CATS = [
    { id: "prov", name: "الأمثال والتعابير", icon: "📜" },
    { id: "comp", name: "الكلمات المركبة والأسماء", icon: "🧩" },
    { id: "anim", name: "الحيوانات والطبيعة", icon: "🐪" },
    { id: "food", name: "الأطعمة والمشروبات", icon: "🍛" },
    { id: "place", name: "المدن والمعالم", icon: "🗺️" },
    { id: "heri", name: "التراث السعودي والخليجي", icon: "☕" },
    { id: "pers", name: "الشخصيات المعروفة", icon: "🧑‍🎓" },
    { id: "film", name: "الأفلام والمسلسلات والكرتون", icon: "🎬" },
    { id: "sport", name: "الرياضة وكرة القدم", icon: "⚽" },
    { id: "obj", name: "الأشياء والأدوات اليومية", icon: "🔧" },
    { id: "jobs", name: "المهن والوظائف", icon: "👷" },
    { id: "brand", name: "العلامات التجارية والأماكن", icon: "🏷️" }
  ];
  var LEVELS = [{ id: 2, name: "متوسط", pics: 2 }, { id: 3, name: "صعب", pics: 3 }, { id: 4, name: "خبير", pics: 4 }];
  var RAW = [];
  function S(c, l, a, alt, pics, t, r, x, m) { RAW.push({ c: c, l: l, a: a, alt: alt || [], pics: pics, t: t || "", r: r || "", x: x || "", m: m || "" }); }
  function D(c, l, a, alt, groups, t, r, x) { RAW.push({ c: c, l: l, a: a, alt: alt || [], pics: [], dbl: groups, t: t || "", r: r || "", x: x || "", m: "" }); }

  /* الألغاز الجاهزة محذوفة بطلب — أضيفوا ألغازكم من «إدارة الألغاز» */


  /* ===== تجهيز البيانات ===== */
  var catSeq = {};
  function words(s) { return String(s).trim().split(/\s+/).filter(Boolean); }
  function firstLetter(a) {
    var w = words(a)[0] || ""; if (/^ال./.test(w) && w.length > 3) return "تبدأ بـ«ال» وبعدها حرف «" + w.charAt(2) + "»"; return "أول حرف: «" + w.charAt(0) + "»";
  }
  function makeHints(p) {
    var n = words(p.a).length, letters = p.a.replace(/\s+/g, "").length;
    var last = p.a.replace(/\s+/g, "").slice(-1);
    return [
      p.t ? "النوع: " + p.t : "اسمٌ أو عبارة مألوفة",
      n === 1 ? "كلمة واحدة (" + letters + " حروف)" : n === 2 ? "كلمتان (" + letters + " حرفاً)" : n + " كلمات",
      p.r ? "العلاقة: " + p.r : "اجمعوا معنى الصور كلها",
      firstLetter(p.a),
      p.m ? "معلومة: " + p.m : "آخر حرف من الإجابة: «" + last + "»"
    ];
  }
  function picOf(s) { var i = s.indexOf("|"); return { e: i < 0 ? s : s.slice(0, i), d: i < 0 ? "" : s.slice(i + 1) }; }
  function build(r) {
    var seq = (catSeq[r.c] = (catSeq[r.c] || 0) + 1);
    var p = { id: r.c + "-" + seq, c: r.c, l: r.l, a: r.a, alt: r.alt || [], t: r.t, r: r.r, x: r.x, m: r.m, pics: (r.pics || []).map(picOf) };
    if (r.dbl) { p.dbl = r.dbl.map(function (g) { return { pics: g.pics.map(picOf), a: g.a, alt: g.alt || [] }; }); p.pics = p.dbl[0].pics.concat(p.dbl[1].pics); }
    p.h = makeHints(p);
    return p;
  }
  window.SW_CATS = CATS; window.SW_LEVELS = LEVELS; window.SW_PUZZLES = RAW.map(build); window.SW_MAKE_HINTS = makeHints;
})();
