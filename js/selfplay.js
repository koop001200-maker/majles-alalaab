/* (2.15) جوالين بس: صاحب جوال العرض يلعب من نفس الجوال — صفحة اللاعب في إطار فوق الشاشة، والمضيف شغّال تحتها. «وش الصح» و«لمّة» */
window.MAJLIS_SELF = (function () {
  var box = null;
  function drop() { if (box) { box.remove(); box = null; } }
  function hide() { if (box) box.hidden = true; }
  function show(joinUrl) {
    if (!box) {
      box = document.createElement("div"); box.className = "wsh-self";
      box.innerHTML = '<button type="button" class="btn" data-a="selfhide">📺 شاشة العرض</button><iframe title="جوابي"></iframe>';
      box.querySelector("iframe").src = location.pathname + joinUrl.slice(joinUrl.indexOf("?")) + "&p=host";
      document.body.appendChild(box);
    }
    box.hidden = false;
  }
  return { small: function () { return window.innerWidth <= 600 || (window.innerHeight <= 600 && window.matchMedia("(pointer: coarse)").matches); } /* جوال بس: لابتوب 1024×600 مو جوال */, has: function () { return !!box; }, show: show, hide: hide, drop: drop };
})();
