/* «المافيا» — تشفير فوق WshNet: الرسائل تمر على وسيط عام، والدور لازم ما يقراه إلا صاحبه.
 * كل جوال له مفتاح خاص (ECDH P-256) يبقى عنده، والمضيف له مفتاحه: يطلع لكل جوال مفتاح AES-GCM يعرفه هو والمضيف بس.
 * الباركود فيه بصمة مفتاح المضيف (k) فما يقدر أحد ينتحل الغرفة. وكل الرسائل محشوّة لنفس الطول، فطولها ما يفضح دور. */
(function () {
  "use strict";
  var sub = window.crypto && window.crypto.subtle, EC = { name: "ECDH", namedCurve: "P-256" }, PAD = 3072;
  var enc = window.TextEncoder ? new TextEncoder() : null, dec = window.TextDecoder ? new TextDecoder() : null;
  function b64(buf) { var a = new Uint8Array(buf), s = ""; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function un64(s) { var t = atob(String(s)), a = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
  function rid(n) { var a = new Uint8Array(n || 12); window.crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return (x % 36).toString(36); }).join(""); }
  function newKeys() { // {priv: JWK, pub: base64}
    return sub.generateKey(EC, true, ["deriveKey"]).then(function (k) { return Promise.all([sub.exportKey("jwk", k.privateKey), sub.exportKey("raw", k.publicKey)]); })
      .then(function (r) { return { priv: r[0], pub: b64(r[1]) }; });
  }
  function shared(keys, otherPub) {
    return Promise.all([sub.importKey("jwk", keys.priv, EC, false, ["deriveKey"]), sub.importKey("raw", un64(otherPub), EC, false, [])])
      .then(function (k) { return sub.deriveKey({ name: "ECDH", public: k[1] }, k[0], { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); });
  }
  function seal(key, obj, dir) {
    var j = enc.encode(JSON.stringify(obj)), n = Math.ceil((j.length + 1) / PAD) * PAD, buf = new Uint8Array(n), iv = window.crypto.getRandomValues(new Uint8Array(12));
    buf.fill(32); buf.set(j); // مسافات بالآخر: JSON يتجاهلها
    return sub.encrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(dir) }, key, buf).then(function (c) { return { iv: b64(iv), c: b64(c) }; });
  }
  function open(key, e, dir) {
    return sub.decrypt({ name: "AES-GCM", iv: un64(e.iv), additionalData: enc.encode(dir) }, key, un64(e.c)).then(function (b) { return JSON.parse(dec.decode(b)); });
  }
  function rawKey() { return b64(window.crypto.getRandomValues(new Uint8Array(32))); }
  function importRaw(k) { return sub.importKey("raw", un64(k), "AES-GCM", false, ["encrypt", "decrypt"]); }
  function finger(pub) { return sub.digest("SHA-256", un64(pub)).then(function (h) { return b64(h).replace(/[^A-Za-z0-9]/g, "").slice(0, 12); }); }

  /* ---------------- جوال اللاعب ----------------
     h: onMsg(رسالة مفكوكة) · onStatus(s) · onNeed(pub) لما الجوال الوارث يطلب جزء المفتاح */
  function client(code, pid, keys, k, h) {
    var key = null, hostPub = null, closed = false, good = 0, gen = 0;
    var net = window.WshNet.ns("maf").join(code, pid, { onMsg: got, onOpen: hi, onStatus: function (s) { h.onStatus && h.onStatus(s); } });
    function hi() { if (net && !closed) net.send({ t: "hi", pub: keys.pub }); }
    function got(m) {
      if (closed || !m) return;
      if (m.t === "key" && m.pub) {
        if (m.pub === hostPub && key) { gen = m.gen || 0; return; }
        if (good) return; // عندنا مضيف نفهمه: ما نبدّله برسالة غير مشفّرة
        finger(m.pub).then(function (f) {
          if (k && f !== k) { h.onStatus && h.onStatus("badkey"); return null; }
          return shared(keys, m.pub).then(function (x) { key = x; hostPub = m.pub; gen = m.gen || 0; send({ t: "hello" }); });
        }).catch(function () {});
      } else if (m.t === "rekey") hi();
      else if (m.t === "need" && m.pub) h.onNeed && h.onNeed(m.pub, function (o) { net.send(o); });
      else if (m.e && key) open(key, m.e, "h").then(function (o) { good = Date.now(); h.onMsg(o); }).catch(function () {});
    }
    function send(o) { if (key && !closed) return seal(key, o, "p").then(function (e) { if (!closed) net.send({ e: e }); }); hi(); }
    var iv = setInterval(function () { if (key) send({ t: "ping" }); else hi(); }, 3000);
    hi();
    return { send: send, last: function () { return good; }, ready: function () { return !!key; }, close: function () { closed = true; clearInterval(iv); net.close(); } };
  }
  window.MAFIA_NET = { ok: !!(sub && enc && window.Promise), newKeys: newKeys, shared: shared, seal: seal, open: open, finger: finger, rawKey: rawKey, importRaw: importRaw, rid: rid, client: client };
})();
