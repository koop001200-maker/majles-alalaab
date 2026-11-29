/* «موسوعة الأسئلة» — تصفّح أسئلة حروف وألوف: بالحرف، بالموضوع، بالصعوبة، بالبحث، أو سؤال عشوائي. */
(function () {
  "use strict";
  var D = window.HU_DATA, E = window.HU_ENGINE;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var ALL = []; D.letters.forEach(function (L) { (D.questions[L] || []).forEach(function (q) { ALL.push({ id: q.id, L: L, l: q.l, c: q.c, q: q.q, a: q.a, alt: q.alt || [], nq: E.norm(q.q), na: E.norm([q.a].concat(q.alt || []).join(" ")) }); }); });
  var PAGE = 30, st = { L: "", c: "", l: 0, q: "", limit: PAGE, all: false, open: {} };
  try { st.all = sessionStorage.getItem("enc_all") === "1"; } catch (e) {}
  function fromHash() {
    var h = decodeURIComponent((location.hash || "").slice(1)), p = {}; h.split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) p[kv.slice(0, i)] = kv.slice(i + 1); });
    if (p.L && D.letters.indexOf(p.L) >= 0) st.L = p.L; if (p.c && D.cats[p.c]) st.c = p.c; if (p.l === "1" || p.l === "2") st.l = +p.l; if (p.q) st.q = p.q;
  }
  function toHash() { var a = []; if (st.L) a.push("L=" + st.L); if (st.c) a.push("c=" + st.c); if (st.l) a.push("l=" + st.l); if (st.q) a.push("q=" + st.q); try { history.replaceState(null, "", a.length ? "#" + encodeURIComponent(a.join("&")) : location.pathname + location.search); } catch (e) {} }

  function match(x, skip) {
    if (skip !== "L" && st.L && x.L !== st.L) return false;
    if (skip !== "c" && st.c && x.c !== st.c) return false;
    if (skip !== "l" && st.l && x.l !== st.l) return false;
    if (st.q) { var n = E.norm(st.q); if (n && x.nq.indexOf(n) < 0 && x.na.indexOf(n) < 0) return false; }
    return true;
  }
  function filtered() { return ALL.filter(function (x) { return match(x); }); }
  function countBy(skip, key, val) { var n = 0; ALL.forEach(function (x) { if (match(x, skip) && x[key] === val) n++; }); return n; }

  function paintFilters() {
    var tot = ALL.filter(function (x) { return match(x, "L"); }).length;
    $("#letters").innerHTML = '<button type="button" class="lt all" data-L="" aria-pressed="' + (st.L === "") + '">الكل <small style="position:static;margin-inline-start:.3em">' + tot + "</small></button>" +
      D.letters.map(function (L) { var n = countBy("L", "L", L); return '<button type="button" class="lt" data-L="' + L + '" aria-pressed="' + (st.L === L) + '"' + (n ? "" : " disabled") + ">" + L + "<small>" + n + "</small></button>"; }).join("");
    var totc = ALL.filter(function (x) { return match(x, "c"); }).length;
    $("#cats").innerHTML = '<button type="button" class="chip" data-c="" aria-pressed="' + (st.c === "") + '">كل المواضيع<small>' + totc + "</small></button>" +
      Object.keys(D.cats).map(function (c) { var n = countBy("c", "c", c); return '<button type="button" class="chip" data-c="' + c + '" aria-pressed="' + (st.c === c) + '"' + (n ? "" : " disabled") + ">" + esc(D.cats[c]) + "<small>" + n + "</small></button>"; }).join("");
    $("#lvls").innerHTML = [[0, "كل المستويات"], [1, "متوسط"], [2, "صعب"]].map(function (v) { var n = v[0] ? countBy("l", "l", v[0]) : ALL.filter(function (x) { return match(x, "l"); }).length; return '<button type="button" class="chip" data-l="' + v[0] + '" aria-pressed="' + (st.l === v[0]) + '">' + v[1] + "<small>" + n + "</small></button>"; }).join("");
  }
  function card(x) {
    var open = st.all || st.open[x.id];
    return '<article class="qc" data-id="' + x.id + '"><div class="lc" aria-hidden="true">' + x.L + '</div><div class="qt">' + esc(x.q) + '</div><div class="tags"><span class="tag">' + esc(D.cats[x.c] || x.c) + '</span><span class="tag' + (x.l === 2 ? " l2" : "") + '">' + (x.l === 2 ? "صعب" : "متوسط") + "</span></div>" +
      '<div class="ans">' + (open ? '<div class="a">' + esc(x.a) + (x.alt.length ? "<small>يُقبل أيضاً: " + x.alt.map(esc).join("، ") + "</small>" : "") + "</div>" : '<button type="button" class="show" data-show="' + x.id + '">اضغط لإظهار الجواب</button>') + "</div></article>";
  }
  var cur = [];
  function paintList() {
    cur = filtered(); var n = cur.length;
    $("#count").textContent = ALL.length + " سؤالاً في " + D.letters.length + " حرفاً و" + Object.keys(D.cats).length + " مواضيع";
    $("#meta").textContent = n === ALL.length ? "" : n ? "عرض " + Math.min(n, st.limit) + " من " + n + " نتيجة" : "";
    $("#list").innerHTML = n ? cur.slice(0, st.limit).map(card).join("") : '<div class="empty">ما لقينا شي 🤔 جرّبوا كلمة ثانية أو شيلوا بعض الفلاتر.</div>';
    $("#more").hidden = n <= st.limit;
    $("#clear").hidden = !st.q;
    var ra = $("#revall"); ra.setAttribute("aria-pressed", String(st.all)); ra.textContent = st.all ? "🙈 إخفاء الأجوبة" : "👁 إظهار كل الأجوبة";
  }
  function paint() { paintFilters(); paintList(); toHash(); }

  var rcur = null, rshow = false;
  function paintRand() {
    var b = $("#rbox"); if (!rcur) { b.hidden = true; return; }
    b.hidden = false;
    b.innerHTML = '<span class="tag">' + esc(D.cats[rcur.c] || rcur.c) + " · " + (rcur.l === 2 ? "صعب" : "متوسط") + '</span><p class="qt"><span class="bl">' + rcur.L + "</span>" + esc(rcur.q) + "</p>" +
      (rshow ? '<div class="a">' + esc(rcur.a) + (rcur.alt.length ? "<small>يُقبل أيضاً: " + rcur.alt.map(esc).join("، ") + "</small>" : "") + "</div>" : '<button type="button" class="show" id="rshow">اضغط لإظهار الجواب</button>') +
      '<div class="row"><button type="button" class="pill gold" id="rnext">🎲 سؤال ثاني</button><button type="button" class="pill" id="rclose">إغلاق</button></div>';
  }
  function random() { var pool = cur.length ? cur : ALL; var n = pool[Math.floor(Math.random() * pool.length)]; if (pool.length > 1) while (n === rcur) n = pool[Math.floor(Math.random() * pool.length)]; rcur = n; rshow = false; paintRand(); var b = $("#rbox"); if (b.scrollIntoView) b.scrollIntoView({ block: "nearest" }); }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (!t) return;
    if (t.hasAttribute("data-L")) { st.L = t.getAttribute("data-L"); st.limit = PAGE; paint(); }
    else if (t.hasAttribute("data-c")) { st.c = t.getAttribute("data-c"); st.limit = PAGE; paint(); }
    else if (t.hasAttribute("data-l")) { st.l = +t.getAttribute("data-l"); st.limit = PAGE; paint(); }
    else if (t.hasAttribute("data-show")) { st.open[t.getAttribute("data-show")] = 1; var x = ALL.filter(function (y) { return y.id === t.getAttribute("data-show"); })[0]; var art = t.closest(".qc"); if (x && art) art.outerHTML = card(x); }
    else if (t.id === "more") { st.limit += PAGE; paintList(); }
    else if (t.id === "rand") random();
    else if (t.id === "rnext") random();
    else if (t.id === "rshow") { rshow = true; paintRand(); }
    else if (t.id === "rclose") { rcur = null; paintRand(); }
    else if (t.id === "revall") { st.all = !st.all; try { sessionStorage.setItem("enc_all", st.all ? "1" : "0"); } catch (er) {} paintList(); }
    else if (t.id === "clear") { st.q = ""; $("#q").value = ""; st.limit = PAGE; paint(); $("#q").focus(); }
  });
  var tm = null;
  $("#q").addEventListener("input", function (e) { var v = e.target.value; clearTimeout(tm); tm = setTimeout(function () { st.q = v.trim(); st.limit = PAGE; paint(); }, 120); });
  document.addEventListener("keydown", function (e) { if (e.key === "/" && !/INPUT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); $("#q").focus(); } });
  fromHash(); $("#q").value = st.q; paint();
  window.ENC = { ALL: ALL, filtered: filtered, st: st };
})();
