/* (1.51) شرح اللعبة قبل ما تبدأ — رسوم متحرّكة بدل النص: ٣ خطوات (يطلع على الشاشة ← تجاوبون من الجوال ← النتيجة)
   كل خطوة لوحة صغيرة فيها شاشة تلفزيون أو جوال مصغّر وكلمتين بس. ES5. الأنيميشن كله CSS (css/jw-demo.css) ويتوقف مع «حركة أقل». */
(function () {
  "use strict";
  var TV = function (c, x) { return '<div class="dm-tv ' + (x || "") + '"><div class="dm-scr">' + c + "</div></div>"; };
  var PH = function (c, x) { return '<div class="dm-ph ' + (x || "") + '"><div class="dm-scr">' + c + "</div></div>"; };
  var FING = '<i class="dm-f" aria-hidden="true">👆</i>';
  var Q = function (t) { return '<div class="dm-q">' + t + "</div>"; };
  var OPTS = function (list, pick, cls) { return '<div class="dm-opts ' + (cls || "") + '">' + list.map(function (o, i) { return '<i class="dm-o' + (i === pick ? " pick" : "") + '">' + o + (i === pick ? FING : "") + "</i>"; }).join("") + "</div>"; };
  var RES = function (icon, pts, note) { return '<div class="dm-res"><b class="dm-ok">' + icon + '</b><span class="dm-pts">' + pts + "</span>" + (note ? '<small class="dm-note">' + note + "</small>" : "") + "</div>"; };
  var MAP = function (inner) { return '<div class="dm-mp"><i class="dm-l1"></i><i class="dm-l2"></i><i class="dm-l3"></i>' + inner + "</div>"; };
  var PIN = '<i class="dm-pin" style="right:40%;top:30%">📍</i>' + FING.replace("dm-f", "dm-f dm-fm");
  var REVMAP = MAP('<i class="dm-star" style="right:52%;top:48%">⭐</i><i class="dm-pin on" style="right:30%;top:22%">📍</i><svg class="dm-ln" viewBox="0 0 100 60" preserveAspectRatio="none"><line x1="70" y1="20" x2="48" y2="35"/></svg><b class="dm-km">٤٢٠ كم</b>');
  var DEMO = {
    fd2: [[TV('<b class="dm-flag">🇮🇹</b><div class="dm-row"><span>🍕</span><span>🍣</span><span>🌮</span><span>🥘</span><span>🍜</span></div>'), "دولة وخمس أطباق"], [PH(OPTS(["🍣", "🍕", "🌮"], 1)), "اختاروا طبقها"], [RES("✅", "+900", "⚡ الأسرع أكثر"), "الأسرع يكسب أكثر"]],
    quick: [[TV('<div class="dm-cond">اضغط 🔺</div><div class="dm-grid"><i>🟦</i><i class="dm-hit">🔺</i><i>⭕</i><i>🟨</i><i>⬛</i><i>🟩</i></div>'), "شرط وأشكال"], [PH('<div class="dm-grid"><i>🟦</i><i class="dm-o pick">🔺' + FING + "</i><i>⭕</i><i>🟨</i><i>⬛</i><i>🟩</i></div>"), "اضغطوا الشكل الصح"], [RES("⚡", "+33", "٠٫٨ ثانية"), "الأسرع أكثر نقاط"]],
    price: [[TV('<span class="dm-big">🎧</span>' + Q("كم سعرها؟")), "منتج حقيقي"], [PH('<div class="dm-chat"><i>💬 ٢٠٠؟</i><i>💬 أظنها ٢٥٠</i></div><div class="dm-in"><span class="dm-type">٢٥٠ ﷼</span></div><span class="dm-send">👑 أرسل' + FING + "</span>"), "تتشاورون والقائد يرسل"], [RES("🎯", "+60", "السعر ١٩٩ · جوابكم ٢٥٠"), "الأقرب يفوز"]],
    quiz: [[TV(Q("؟") + OPTS(["أ", "ب", "ج", "د"], -1, "four")), "سؤال وأربع خيارات"], [PH(OPTS(["أ", "ب", "ج", "د"], 1, "four")), "جاوبوا من جوالكم"], [RES("✅", "+100", "⚡ الأسرع أكثر"), "الصح الأسرع يكسب"]],
    snap: [[TV('<span class="dm-big dm-blur">🐪</span>'), "لقطة تتوضّح"], [PH('<div class="dm-in"><span class="dm-type">جمل</span></div><span class="dm-send">✔' + FING + "</span>"), "اكتبوا الجواب"], [RES("🔍", "+100", '<s>٧٠</s> <s>٤٠</s> بدري = أكثر'), "كل ما بدّرتوا زادت"]],
    num: [[TV(Q("كم عدد…؟") + '<span class="dm-big">🔢</span>'), "سؤال جوابه رقم"], [PH('<div class="dm-in"><span class="dm-type">١٬٢٠٠</span></div><span class="dm-send">👑 أرسل' + FING + "</span>"), "قدّروا الرقم"], ['<div class="dm-nl"><i class="dm-t">🎯</i><i class="dm-a">أ</i><i class="dm-b2">ب</i><u></u></div>' + RES("", "+80", "أ أقرب"), "الأقرب أكثر نقاط"]],
    draw: [[PH('<div class="dm-word">🤫 جمل</div><svg viewBox="0 0 100 60" class="dm-sv"><path class="dm-dr" d="M12 44 Q20 18 34 30 T52 26 Q60 16 70 24 L80 44 M30 30 L30 50 M44 30 L44 50 M70 24 L82 12"/></svg>'), "الرسّام يرسم كلمة سرية"], [TV('<svg viewBox="0 0 100 60" class="dm-sv"><path d="M12 44 Q20 18 34 30 T52 26 Q60 16 70 24 L80 44 M30 30 L30 50 M44 30 L44 50 M70 24 L82 12"/></svg><div class="dm-bub"><i>💬 قطة؟</i><i class="dm-win">💬 جمل!</i></div>'), "الباقي يخمّنون"], [RES("✅", "+90", "للفريق وللرسّام"), "تكسبون مع الرسّام"]],
    pin: [[TV(Q("📍 وين برج إيفل؟") + MAP("")), "سؤال عن مكان"], [PH(MAP(PIN)), "ثبّتوا الدبوس"], [TV(REVMAP), "الأقرب يفوز"]],
    desc: [[TV('<div class="dm-scene"><span>🏠</span><span>🌲</span><span>⛄</span><span>🐧</span></div><b class="dm-eye">👁️</b>'), "احفظوا التفاصيل"], [TV('<div class="dm-scene dm-gone"><span>🏠</span><span>🌲</span><span>⛄</span><span>🐧</span></div><b class="dm-qm">؟</b>'), "تختفي الصورة"], [PH(Q("كم شجرة؟") + OPTS(["١", "٢", "٣"], 1)), "جاوبوا من جوالكم"]],
    order: [[PH('<div class="dm-cards"><i>١٩٩٠</i><i>٢٠٢٠</i><i>١٩٥٠</i><i>١٩٧٠</i></div>'), "بطاقات مخلوطة"], [PH('<div class="dm-cards"><i><b class="dm-bd" style="--k:2">٣</b>١٩٩٠</i><i><b class="dm-bd" style="--k:3">٤</b>٢٠٢٠</i><i><b class="dm-bd" style="--k:0">١</b>١٩٥٠</i><i><b class="dm-bd" style="--k:1">٢</b>١٩٧٠</i></div>' + FING), "اضغطوها بالترتيب"], [PH('<div class="dm-cards sorted"><i>١٩٥٠</i><i>١٩٧٠</i><i>١٩٩٠</i><i>٢٠٢٠</i></div><b class="dm-ok sm">✅</b>'), "كل ما صحّ أكثر كسبتوا"]],
    year: [[TV('<div class="dm-photo"><span>🏛️</span></div>'), "صورة حقيقية"], [PH('<div class="dm-yr"><b class="dm-yv">١٨٦٠</b><div class="dm-sl"><i></i></div><small><span>١٩٠٠</span><span>١٨٠٠</span></small></div>'), "اختاروا السنة"], [RES("🗓️", "+700", "الصحيحة ١٨٦٢ · جوابكم ١٨٦٠"), "الأقرب يفوز"]],
    wh: [[TV('<div class="dm-photo"><span>🌆</span><b class="dm-cam">🎥</b></div>'), "مقطع من مكان بالعالم"], [PH(MAP(PIN)), "ثبّتوا دبوسكم"], [TV(REVMAP), "الأقرب يفوز"]],
    fd1: [[TV('<span class="dm-big">🍛</span><div class="dm-row chips"><span>رز</span><span>هيل</span><span>زعفران</span></div>'), "طبق واسمه مخفي"], [PH(OPTS(["🇸🇦", "🇮🇳", "🇮🇹"], 1) + '<small class="dm-hint">🧭 ٣ محاولات</small>'), "اختاروا دولته"], [RES("✅", "+1000", "🇮🇳 · محاولة أقل = أكثر"), "المحاولات الأقل أحسن"]]
  };
  function html(k) {
    var d = DEMO[k]; if (!d) return "";
    return '<div class="jw-demo" role="img" aria-label="شرح مصوّر للّعبة">' + d.map(function (s, i) { return (i ? '<i class="dm-ar" aria-hidden="true">◀</i>' : "") + '<div class="dm-st" style="--i:' + i + '"><b class="dm-n">' + (i + 1) + '</b><div class="dm-ill">' + s[0] + '</div><p class="dm-cap">' + s[1] + "</p></div>"; }).join("") + "</div>";
  }
  window.JW_DEMO = { html: html, keys: Object.keys(DEMO) };
})();
