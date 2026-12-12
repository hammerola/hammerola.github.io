/* hammerola site: theme switch, folds, film chapters, the loop steps. Each feature skips itself if its markup is missing. */
(function () {
  "use strict";
  var H = (window.hammerola = window.hammerola || {});
  var KEY = "hammerola-redesign:";
  var root = document.documentElement;

  function store(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(KEY + k);
      localStorage.setItem(KEY + k, v);
    } catch (e) { return null; }
  }
  H.store = store;

  /* Script loading shared by the viewers: each URL loads once, in order. */
  H.THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js";
  H.ORBIT_URL = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js";
  H.STL_URL = "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/STLLoader.js";
  var loading = {};
  function lib(url) {
    if (!loading[url]) {
      loading[url] = new Promise(function (ok, no) {
        var s = document.createElement("script");
        s.src = url;
        s.onload = ok;
        s.onerror = function () { delete loading[url]; no(new Error("could not load " + url)); };
        document.head.appendChild(s);
      });
    }
    return loading[url];
  }
  H.libs = function (urls) {
    return urls.reduce(function (p, u) { return p.then(function () { return lib(u); }); }, Promise.resolve());
  };
  /* Run fn once, when el comes within 400 px of the viewport. */
  H.whenNear = function (el, fn) {
    if (!("IntersectionObserver" in window)) return fn();
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
    }, { rootMargin: "400px 0px" });
    io.observe(el);
  };
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- Theme ---------- */
  (function () {
    var mq = matchMedia("(prefers-color-scheme: dark)");
    var btns = $$("[data-theme-set]");
    function apply(choice) {
      var t = choice === "auto" ? (mq.matches ? "dark" : "light") : choice;
      root.setAttribute("data-theme", t);
      btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-theme-set") === choice)); });
      document.dispatchEvent(new CustomEvent("hammerola:theme", { detail: t }));
    }
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var c = b.getAttribute("data-theme-set");
        store("theme", c);
        apply(c);
      });
    });
    if (mq.addEventListener) mq.addEventListener("change", function () { if (store("theme") === "auto") apply("auto"); });
    apply(store("theme") || "light");
  })();

  /* ---------- Folds ---------- */
  (function () {
    var folds = $$("main details");
    var all = $(".fold-all");
    function setAll(open) {
      folds.forEach(function (f) { f.open = open; });
      if (all) { all.textContent = open ? "Collapse all" : "Expand all"; all.setAttribute("aria-pressed", String(open)); }
    }
    if (all) all.addEventListener("click", function () { setAll(all.getAttribute("aria-pressed") !== "true"); });
    function openToHash() {
      var id = decodeURIComponent(location.hash.slice(1));
      var t = id && document.getElementById(id);
      for (var p = t; p; p = p.parentElement) if (p.tagName === "DETAILS") p.open = true;
    }
    addEventListener("hashchange", openToHash);
    openToHash();
    var before = [];
    addEventListener("beforeprint", function () {
      before = folds.map(function (f) { var o = f.open; f.open = true; return o; });
    });
    addEventListener("afterprint", function () {
      folds.forEach(function (f, i) { if (i < before.length) f.open = before[i]; });
    });
  })();

  /* ---------- Film chapters ----------
     Times in seconds, read off the film frame by frame. step = the loop step the moment shows. */
  var MOMENTS = [
    { t: 12, step: 1, label: "The agent models the cabinet" },
    { t: 23, step: 2, label: "Checks pass, the cabinet is pushed" },
    { t: 25, step: 3, label: "The cabinet in the hub" },
    { t: 31, step: 4, label: "Hide parts, make them translucent" },
    { t: 39, step: 4, label: "A section through the cabinet" },
    { t: 46, step: 4, label: "The swivel joint" },
    { t: 54, step: 1, label: "The agent draws the amplifier board" },
    { t: 62, step: 2, label: "The board is pushed" },
    { t: 67, step: 3, label: "Schematic, board and 3D, linked" },
    { t: 74, step: 4, label: "Split view" },
    { t: 86, step: 4, label: "Gerbers" },
    { t: 90, step: 4, label: "BOM" },
    { t: 96, step: 4, label: "Assembly helper" },
    { t: 101, step: 4, label: "Notes on the model and the board" },
    { t: 122, step: 5, label: "The agent reads the notes" },
    { t: 137, step: 5, label: "Before and after, side by side" },
    { t: 147, step: 4, label: "Access to the project" }
  ];
  var DURATION = 168;
  var video = $("#film");

  function fmt(t) { var s = Math.floor(t); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  function byTime(t) { for (var i = 0; i < MOMENTS.length; i++) if (MOMENTS[i].t === t) return MOMENTS[i]; return null; }
  function current(t) {
    var m = null;
    for (var i = 0; i < MOMENTS.length; i++) if (t + 0.25 >= MOMENTS[i].t) m = MOMENTS[i];
    return m;
  }

  function play(t, scroll) {
    if (!video) return;
    if (video.readyState < 1) {
      video.addEventListener("loadedmetadata", function once() { video.removeEventListener("loadedmetadata", once); try { video.currentTime = t; } catch (e) {} });
      video.load();
    } else {
      try { video.currentTime = t; } catch (e) {}
    }
    var p = video.play();
    if (p && p.catch) p.catch(function () {});
    if (scroll) {
      var r = video.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) video.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }

  function momentButton(m, cls, scroll) {
    var b = el("button", cls);
    b.type = "button";
    b.setAttribute("data-t", m.t);
    var tm = el("span", "tm", fmt(m.t));
    b.appendChild(tm);
    b.appendChild(el("span", "lb", m.label));
    b.addEventListener("click", function () { play(m.t, scroll); });
    return b;
  }

  /* Timeline under the film */
  (function () {
    var tl = $("#timeline");
    if (!tl || !video) return;
    tl.hidden = false;
    var marks = $(".tl-marks", tl);
    var played = $(".tl-played", tl);
    var nowStep = $(".tl-step", tl);
    var nowLabel = $(".tl-label", tl);
    MOMENTS.forEach(function (m) {
      var b = el("button", "tl-mark s" + m.step);
      b.type = "button";
      b.style.left = (100 * m.t / DURATION) + "%";
      b.setAttribute("aria-label", fmt(m.t) + ", " + m.label);
      b.setAttribute("data-t", m.t);
      b.appendChild(el("span", "tl-tip", fmt(m.t) + "  " + m.label));
      b.addEventListener("click", function () { play(m.t, false); });
      marks.appendChild(b);
    });
    var last = null;
    function tick() {
      var d = video.duration || DURATION;
      played.style.width = (100 * video.currentTime / d) + "%";
      var m = current(video.currentTime);
      if (m === last) return;
      last = m;
      $$(".tl-mark", marks).forEach(function (b) { b.classList.toggle("on", m && +b.getAttribute("data-t") === m.t); });
      $$("[data-t]").forEach(function (b) {
        if (b.classList.contains("tl-mark")) return;
        if (m && +b.getAttribute("data-t") === m.t) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
      nowStep.textContent = m ? "Step " + m.step : "";
      nowLabel.textContent = m ? m.label : "Pick a moment, or a step below";
      $$(".steps [role=tab]").forEach(function (t, i) { t.classList.toggle("playing", !!m && !video.paused && m.step === i + 1); });
    }
    video.addEventListener("timeupdate", tick);
    video.addEventListener("seeked", tick);
    video.addEventListener("play", function () { last = undefined; tick(); });
    video.addEventListener("pause", function () { last = undefined; tick(); });
  })();

  /* The loop: tabs, each with its moments in the film */
  (function () {
    var tabs = $$(".steps [role=tab]");
    if (!tabs.length) return;
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    $$(".moments[data-step]").forEach(function (box) {
      var s = +box.getAttribute("data-step");
      var h = el("p", "moments-h", "In the film");
      box.appendChild(h);
      MOMENTS.filter(function (m) { return m.step === s; }).forEach(function (m) { box.appendChild(momentButton(m, "moment", true)); });
    });
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        if (panels[j]) panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
      store("step", String(i));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false); });
      t.addEventListener("keydown", function (e) {
        var n = tabs.length, k = e.key, j = null;
        if (k === "ArrowRight" || k === "ArrowDown") j = (i + 1) % n;
        else if (k === "ArrowLeft" || k === "ArrowUp") j = (i - 1 + n) % n;
        else if (k === "Home") j = 0;
        else if (k === "End") j = n - 1;
        if (j !== null) { e.preventDefault(); select(j, true); }
      });
    });
    var saved = parseInt(store("step"), 10);
    select(saved >= 0 && saved < tabs.length ? saved : 0, false);
  })();

  /* Cards: their moments in the film */
  $$("[data-moments]").forEach(function (card) {
    var box = el("div", "watch");
    box.appendChild(el("span", "watch-h", "In the film"));
    card.getAttribute("data-moments").split(",").forEach(function (t) {
      var m = byTime(+t);
      if (m) box.appendChild(momentButton(m, "chip", true));
    });
    var d = $("details", card);
    card.insertBefore(box, d || null);
  });

  H.fmt = fmt;
  H.moments = MOMENTS;
})();
