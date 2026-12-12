/* From a message to a printed case: stage tabs, chat replay, photo zoom, timelapse speed. */
(function () {
  "use strict";
  var root = document.getElementById("fl");
  if (!root) return;
  var H = window.hammerola || {};
  var store = H.store || function () { return null; };
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }

  var tabs = $$(".fl-rail [role=tab]", root);
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
  var prev = $("#fl-prev"), next = $("#fl-next"), count = $("#fl-count");
  var video = $("#fl-video");
  var cur = 0;

  function select(i, focus) {
    i = Math.max(0, Math.min(tabs.length - 1, i));
    cur = i;
    tabs.forEach(function (t, k) {
      var on = k === i;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle("done", k < i);
      panels[k].hidden = !on;
    });
    if (focus) tabs[i].focus();
    prev.disabled = i === 0;
    next.disabled = i === tabs.length - 1;
    count.textContent = "Stage " + (i + 1) + " of " + tabs.length;
    if (video && panels[i].contains(video) === false && !video.paused) video.pause();
    store("flow", String(i + 1));
  }

  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i); });
    t.addEventListener("keydown", function (e) {
      var k = e.key, j = null;
      if (k === "ArrowRight") j = (i + 1) % tabs.length;
      else if (k === "ArrowLeft") j = (i - 1 + tabs.length) % tabs.length;
      else if (k === "Home") j = 0;
      else if (k === "End") j = tabs.length - 1;
      if (j !== null) { e.preventDefault(); select(j, true); }
    });
  });
  prev.addEventListener("click", function () { select(cur - 1); });
  next.addEventListener("click", function () { select(cur + 1); });
  $$("[data-fl-goto]", root).forEach(function (b) {
    b.addEventListener("click", function () { select(+b.getAttribute("data-fl-goto") - 1, true); });
  });

  var saved = parseInt(store("flow"), 10);
  select(saved >= 1 && saved <= tabs.length ? saved - 1 : 0);

  /* Replay the chat one message at a time, at a reader's pace, not the real minutes. */
  var chat = $("#fl-chat"), replay = $("#fl-replay"), timers = [];
  if (chat && replay) {
    var reduce = matchMedia("(prefers-reduced-motion: reduce)");
    replay.addEventListener("click", function () {
      timers.forEach(clearTimeout);
      timers = [];
      if (reduce.matches) return;
      var msgs = $$(".msg", chat);
      chat.classList.add("replay");
      msgs.forEach(function (m) { m.classList.remove("shown"); });
      msgs.forEach(function (m, k) {
        timers.push(setTimeout(function () { m.classList.add("shown"); }, 250 + k * 900));
      });
      timers.push(setTimeout(function () {
        chat.classList.remove("replay");
        msgs.forEach(function (m) { m.classList.remove("shown"); });
      }, 250 + msgs.length * 900 + 400));
    });
  }

  /* Photo zoom in a dialog. */
  var dlg = $("#fl-dialog"), dimg = $("#fl-dialog-img");
  $$(".zoom", root).forEach(function (b) {
    b.addEventListener("click", function () {
      var img = $("img", b.closest(".mk-img") || b);
      if (!dlg || typeof dlg.showModal !== "function") { window.open(b.getAttribute("data-full")); return; }
      dimg.src = b.getAttribute("data-full");
      dimg.alt = img ? img.alt : "";
      dlg.showModal();
    });
  });
  if (dlg) dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });

  /* Numbered marks on the photos: a pin and its legend line light up together. */
  $$(".mk", root).forEach(function (fig) {
    var parts = $$("[data-mk]", fig);
    var held = null;
    function light(k) {
      parts.forEach(function (p) { p.classList.toggle("on", k !== null && p.getAttribute("data-mk") === k); });
    }
    parts.forEach(function (p) {
      var k = p.getAttribute("data-mk");
      p.addEventListener("mouseenter", function () { light(k); });
      p.addEventListener("mouseleave", function () { light(held); });
      p.addEventListener("focus", function () { light(k); });
      p.addEventListener("blur", function () { light(held); });
      p.addEventListener("click", function () { held = held === k ? null : k; light(held); });
    });
  });
  var toggles = $$(".mk-toggle", root);
  function marks(on) {
    root.classList.toggle("mk-off", !on);
    toggles.forEach(function (t) { t.setAttribute("aria-pressed", String(on)); });
    store("marks", on ? "1" : "0");
  }
  toggles.forEach(function (t) {
    t.addEventListener("click", function () { marks(t.getAttribute("aria-pressed") !== "true"); });
  });
  marks(store("marks") !== "0");

  /* Timelapse speed. */
  var rates = $$(".fl-speed [data-rate]", root);
  rates.forEach(function (b) {
    b.addEventListener("click", function () {
      var r = parseFloat(b.getAttribute("data-rate"));
      if (video) {
        video.defaultPlaybackRate = r;
        video.playbackRate = r;
        if (video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
      }
      rates.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });
})();
