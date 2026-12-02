/* «تحدي الصور» — بنك الألغاز (فكرة: تركيب الكلمة من أجزاء كلمات الصور).
 * كل صورة تدل على كلمة (w). الإجابة = جزء من بداية كلمة الصورة الأولى + (أجزاء من وسط الصور الوسطى) + جزء من نهاية كلمة الصورة الأخيرة.
 * مثال: 🪡 ابرة (نأخذ «ابر» من البداية) + 👥 فريق (نأخذ «يق» من النهاية) = «ابريق».
 * كل لغز يتحقق منه SW_CHECK: لازم الأجزاء تركّب الإجابة حرفاً بحرف، والجزء الأول من بداية كلمته، والأخير من نهاية كلمته.
 * الإيموجي كلها من إصدارات قديمة (حتى 2019) وبدون أعلام عشان تظهر على كل الأجهزة. */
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
  /* R(مجال، مستوى، الإجابة، [[إيموجي، الكلمة، الجزء المأخوذ، ملاحظة اختيارية], ...]) */
  function R(c, l, a, ps, t) { RAW.push({ c: c, l: l, a: a, ps: ps, t: t || "" }); }

  /* تطبيع الحروف للمقارنة: التشكيل، الهمزات، التاء المربوطة، الألف المقصورة */
  function norm(s) {
    return String(s || "").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, "");
  }
  /* يرجع "" إذا اللغز سليم، أو رسالة الخطأ */
  function check(answer, pics) {
    var n = pics.length; if (n < 2) return "لازم صورتين على الأقل.";
    var out = "";
    for (var i = 0; i < n; i++) {
      var p = pics[i], w = norm(p.w), f = norm(p.f), k = i === 0 ? "start" : i === n - 1 ? "end" : "mid", nm = "الصورة " + (i + 1);
      if (!w) return nm + ": اكتبوا الكلمة اللي تدل عليها الصورة.";
      if (!f) return nm + ": اكتبوا الجزء المأخوذ من كلمة «" + p.w + "».";
      if (k === "start" && w.indexOf(f) !== 0) return nm + ": «" + p.f + "» لازم تكون من بداية كلمة «" + p.w + "».";
      if (k === "end" && w.slice(-f.length) !== f) return nm + ": «" + p.f + "» لازم تكون من نهاية كلمة «" + p.w + "».";
      if (k === "mid" && w.indexOf(f) < 0) return nm + ": «" + p.f + "» ما هي موجودة في كلمة «" + p.w + "».";
      out += f;
    }
    if (out !== norm(answer)) return "الأجزاء مع بعض تعطي «" + pics.map(function (p) { return p.f; }).join("") + "» وهذا غير الإجابة «" + answer + "».";
    return "";
  }
  function tmpl(p) { return p.pics.length === 2 ? "بداية الصورة الأولى + نهاية الصورة الثانية" : "بداية الأولى + جزء من وسط كل صورة وسطى + نهاية الأخيرة"; }
  /* يكمّل الحقول المشتقة: وصف الصورة، الشرح، العلاقة */
  function finish(p) {
    var n = p.pics.length;
    if (!p.pics.every(function (q) { return q.w && q.f; })) return p;
    p.pics.forEach(function (q, i) { q.d = q.w + " ← «" + q.f + "»"; });
    if (!p.r) p.r = "كل صورة كلمة: " + tmpl(p) + " — وركّبوا الأجزاء.";
    p.x = p.pics.map(function (q, i) { return (q.e || "🖼️") + " " + q.w + " ← «" + q.f + "» (" + (i === 0 ? "البداية" : i === n - 1 ? "النهاية" : "الوسط") + ")"; }).join("  +  ") + "  =  " + p.a;
    p.t = p.t || "كلمة";
    return p;
  }

  /* ===== الألغاز (كلها محققة آلياً بـ SW_CHECK) ===== */
  R("obj", 3, "ابريق", [["🪡", "ابرة", "ابر"], ["👥", "فريق", "يق"]]);
  R("sport", 3, "فريق", [["🦋", "فراشة", "فر"], ["🔥", "حريق", "يق"]]);
  R("place", 2, "قلعة", [["✏️", "قلم", "قل"], ["🕯️", "شمعة", "عة"]]);
  R("place", 3, "بحيرة", [["🌊", "بحر", "بح"], ["🏝️", "جزيرة", "يرة"]]);
  R("obj", 3, "بطاقة", [["🦆", "بطة", "بط"], ["💐", "باقة", "اقة"]]);
  R("obj", 2, "كتاب", [["🐥", "كتكوت", "كت"], ["🚪", "باب", "اب"]]);
  R("place", 2, "مطار", [["🌧️", "مطر", "مط"], ["🔥", "نار", "ار"]]);
  R("pers", 3, "سلطان", [["🧺", "سلة", "سل"], ["🦀", "سرطان", "طان"]]);
  R("anim", 2, "بركان", [["🍊", "برتقال", "بر"], ["🏪", "دكان", "كان"]]);
  R("comp", 3, "جمال", [["🐪", "جمل", "جم"], ["🌙", "هلال", "ال"]]);
  R("comp", 2, "جبال", [["🧀", "جبن", "جب"], ["🌙", "هلال", "ال"]]);
  R("anim", 3, "خريف", [["🐑", "خروف", "خر"], ["🍞", "رغيف", "يف"]]);
  R("place", 3, "ساحل", [["⏰", "ساعة", "سا"], ["🐝", "نحل", "حل"]]);
  R("heri", 3, "خيمة", [["🐎", "خيل", "خي"], ["☁️", "غيمة", "مة"]]);
  R("comp", 2, "سلام", [["🧺", "سلة", "سل"], ["🕊️", "حمام", "ام"]]);
  R("anim", 3, "سحاب", [["🦎", "سحلية", "سح"], ["🚪", "باب", "اب"]]);
  R("obj", 2, "بستان", [["🍪", "بسكويت", "بس"], ["👗", "فستان", "تان"]]);

  /* ===== تجهيز البيانات ===== */
  var catSeq = {};
  function words(s) { return String(s).trim().split(/\s+/).filter(Boolean); }
  function firstLetter(a) {
    var w = words(a)[0] || ""; if (/^ال./.test(w) && w.length > 3) return "تبدأ بـ«ال» وبعدها حرف «" + w.charAt(2) + "»"; return "أول حرف: «" + w.charAt(0) + "»";
  }
  function makeHints(p) {
    var letters = p.a.replace(/\s+/g, "").length, P = p.pics || [], rebus = P.length > 1 && P.every(function (q) { return q.w && q.f; });
    if (!rebus) return [p.t ? "النوع: " + p.t : "اسمٌ أو عبارة مألوفة", words(p.a).length === 1 ? "كلمة واحدة (" + letters + " حروف)" : words(p.a).length + " كلمات", p.r ? "العلاقة: " + p.r : "اجمعوا معنى الصور كلها", firstLetter(p.a), "آخر حرف من الإجابة: «" + p.a.replace(/\s+/g, "").slice(-1) + "»"];
    return [
      "كلمة من " + letters + " حروف",
      "كل صورة تدل على كلمة — خذوا " + (P.length === 2 ? "بداية كلمة الصورة الأولى ونهاية كلمة الثانية" : "بداية الأولى ونهاية الأخيرة وجزءاً من وسط الباقي") + " وركّبوها",
      "الصورة الأولى = «" + P[0].w + "»",
      "الصورة الأخيرة = «" + P[P.length - 1].w + "»",
      "الجزء الأول من الإجابة: «" + P[0].f + "»"
    ];
  }
  function picOf(s) { var i = s.indexOf("|"); return { e: i < 0 ? s : s.slice(0, i), d: i < 0 ? "" : s.slice(i + 1) }; }
  function build(r) {
    var seq = (catSeq[r.c] = (catSeq[r.c] || 0) + 1);
    var p = { id: r.c + "-" + seq, c: r.c, l: r.l, a: r.a, alt: [], t: r.t, r: "", x: "", m: "", pics: r.ps.map(function (q) { return { e: q[0], w: q[1], f: q[2] }; }) };
    var err = check(p.a, p.pics); if (err) { (window.SW_ERRORS = window.SW_ERRORS || []).push(p.a + ": " + err); return null; }
    finish(p); p.h = makeHints(p);
    return p;
  }
  window.SW_CATS = CATS; window.SW_LEVELS = LEVELS; window.SW_PUZZLES = RAW.map(build).filter(Boolean); window.SW_MAKE_HINTS = makeHints; window.SW_CHECK = check; window.SW_FINISH = finish;
})();
