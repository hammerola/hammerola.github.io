/* "A real project from a hub": the static output of two builds of one hub project.
   Every number shown is read from hub/project.json, which tools/build_hub_assets.py writes
   from the hub's own build log; the meshes are the hub's STL exports split into parts. */
(function () {
  "use strict";
  var H = (window.hammerola = window.hammerola || {});
  var box = document.getElementById("hp");
  if (!box) return;
  var BASE = "hub/";
  var COL = { base: "#8b7a22", case: "#8b7a22", lid: "#3b7676", board: "#6f6f72" };
  var LABEL = { base: "Base", case: "Case (block)", lid: "Lid", board: "Board (mock)" };
  var state = { rev: 2, view: "assembled", hidden: {}, cut: false, cutx: 0 };
  var data = null;
  var viewer = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function num(v, d) {
    var s = Number(v).toFixed(d == null ? 1 : d);
    return s.replace("-", "−");
  }
  function getText(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + " " + r.status); return r.text(); }); }
  function rev() { for (var i = 0; i < data.revisions.length; i++) if (data.revisions[i].id === state.rev) return data.revisions[i]; return null; }
  function partsFor(r, view) {
    var names = Object.keys(r.parts);
    if (view === "print") return names.map(function (n) { return { name: n, file: "print-" + n + ".stl" }; });
    var list = names.concat(["board"]);
    if (view === "inside") list = list.filter(function (n) { return n !== "lid" && n !== "case"; });
    return list.map(function (n) { return { name: n, file: n + ".stl" }; });
  }

  /* ---------- Revisions ---------- */
  function renderRevs() {
    var g = $("hp-revs");
    g.textContent = "";
    data.revisions.forEach(function (r) {
      var b = el("button", "hp-rev");
      b.type = "button";
      b.setAttribute("aria-pressed", String(r.id === state.rev));
      var top = el("span", "hp-rev-top");
      top.appendChild(el("span", "hp-rev-n", String(r.id)));
      top.appendChild(el("code", null, r.sha.slice(0, 7)));
      top.appendChild(el("span", "hp-rev-date", r.date));
      b.appendChild(top);
      b.appendChild(el("span", "hp-rev-msg", r.message.split(":")[0]));
      b.title = r.message;
      b.addEventListener("click", function () { setRev(r.id); });
      g.appendChild(b);
    });
  }
  function setRev(id) {
    state.rev = id;
    state.hidden = {};
    renderRevs();
    renderParts();
    renderMetrics();
    var r = rev();
    $("hp-sheet").src = BASE + "rev" + id + "/hub-views.png";
    $("hp-plate").src = BASE + "rev" + id + "/hub-print.png";
    if (logShown) loadLog();
    if (viewer) viewer.show();
  }

  /* ---------- Views and parts ---------- */
  var viewBtns = box.querySelectorAll("#hp-views [data-v]");
  viewBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      state.view = b.getAttribute("data-v");
      viewBtns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      renderParts();
      if (viewer) viewer.show(true);
    });
  });
  function renderParts() {
    var g = $("hp-parts");
    g.textContent = "";
    partsFor(rev(), state.view).forEach(function (p) {
      var b = el("button", "chip part");
      b.type = "button";
      b.setAttribute("aria-pressed", String(!state.hidden[p.name]));
      var sw = el("span", "sw");
      sw.style.background = COL[p.name];
      b.appendChild(sw);
      b.appendChild(document.createTextNode(LABEL[p.name] || p.name));
      b.addEventListener("click", function () {
        state.hidden[p.name] = !state.hidden[p.name];
        b.setAttribute("aria-pressed", String(!state.hidden[p.name]));
        if (viewer) viewer.visibility();
      });
      g.appendChild(b);
    });
  }

  /* ---------- Numbers ---------- */
  function renderMetrics() {
    var r = rev(), m = $("hp-metrics");
    m.textContent = "";
    var t = el("table", "hp-table");
    var cap = el("caption", null, "Revision " + r.id + ": " + r.checks_passed + " checks passed");
    t.appendChild(cap);
    var head = el("tr");
    ["Part", "Volume", "Size", "Overhang"].forEach(function (h) { var th = el("th", null, h); th.scope = "col"; head.appendChild(th); });
    var thead = el("thead"); thead.appendChild(head); t.appendChild(thead);
    var tb = el("tbody");
    function cell(tr, label, v, u) {
      var td = el("td"); td.setAttribute("data-label", label);
      td.appendChild(el("span", "v", v));
      if (u) { td.appendChild(document.createTextNode(" ")); td.appendChild(el("span", "u", u)); }
      tr.appendChild(td);
    }
    Object.keys(r.parts).forEach(function (n) {
      var p = r.parts[n], tr = el("tr");
      var th = el("th", null, LABEL[n] || n); th.scope = "row"; tr.appendChild(th);
      cell(tr, "Volume", num(p.volume_cm3, 2), "cm³");
      cell(tr, "Size", p.bbox_mm.map(function (x) { return num(x, 1); }).join(" × "), "mm");
      cell(tr, "Overhang", num(p.overhang_mm2, 1), "mm²");
      tb.appendChild(tr);
    });
    var a = r.assembly, tr = el("tr", "total");
    var th = el("th", null, "Assembly"); th.scope = "row"; tr.appendChild(th);
    cell(tr, "Volume", num(a.volume_cm3, 2), "cm³");
    cell(tr, "Size", a.bbox_mm.map(function (x) { return num(x, 1); }).join(" × "), "mm");
    tb.appendChild(tr);
    t.appendChild(tb);
    m.appendChild(t);
    m.appendChild(el("p", "hp-note", r.estimates + " values in the model are estimates; each one names what would settle it."));
  }

  /* ---------- Tabs ---------- */
  var tabs = Array.prototype.slice.call(box.querySelectorAll(".tabstrip [role=tab]"));
  var loaders = { "hpp-diff": loadDiff, "hpp-log": loadLog, "hpp-code": loadCode };
  var done = {};
  var logShown = false;
  function select(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j, p = $(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (p) p.hidden = !on;
      if (on) {
        var id = t.getAttribute("aria-controls");
        if (id === "hpp-log") logShown = true;
        if (loaders[id] && !done[id]) { done[id] = true; loaders[id](); }
      }
    });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(i, false); });
    t.addEventListener("keydown", function (e) {
      var n = tabs.length, j = null;
      if (e.key === "ArrowRight") j = (i + 1) % n;
      else if (e.key === "ArrowLeft") j = (i - 1 + n) % n;
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = n - 1;
      if (j !== null) { e.preventDefault(); select(j, true); }
    });
  });

  function loadDiff() {
    var out = $("hp-diff");
    getText(BASE + "diff.txt").then(function (txt) {
      out.textContent = "";
      out.classList.remove("hp-loading");
      var geo = txt.split("geometry:")[1].split("code:")[0];
      var code = txt.split("code:")[1] || "";
      var ul = el("ul", "hp-geo");
      geo.split("\n").map(function (l) { return l.trim(); }).filter(Boolean).forEach(function (l) {
        var li = el("li");
        var k = l.indexOf(":");
        var name = l.slice(0, k), rest = l.slice(k + 1).trim();
        var tag = /^new part/.test(rest) ? "NEW" : /^gone/.test(rest) ? "GONE" : "CHANGED";
        li.appendChild(el("span", "tag " + tag.toLowerCase(), tag));
        li.appendChild(el("b", null, name));
        li.appendChild(el("span", null, " " + rest.replace(/^new part, |^gone /, "")));
        ul.appendChild(li);
      });
      out.appendChild(el("h3", "hp-sub", "Geometry"));
      out.appendChild(ul);
      out.appendChild(el("h3", "hp-sub", "Code"));
      var pre = el("pre", "hp-pre diff");
      pre.tabIndex = 0;
      code.split("\n").forEach(function (l) {
        var s = l.replace(/^  /, "");
        var cls = /^\+(?!\+\+)/.test(s) ? "add" : /^-(?!--)/.test(s) ? "del" : /^@@/.test(s) ? "hunk" : "";
        var line = el("span", cls, s + "\n");
        pre.appendChild(line);
      });
      out.appendChild(pre);
    }, function () { out.textContent = "Could not load the diff."; });
  }

  function loadLog() {
    var pre = $("hp-log");
    var r = rev();
    $("hp-log-lead").textContent = "The build log of revision " + r.id + " (" + r.sha.slice(0, 7) + "). Estimates are marked; the checks line says what the hub verified before it let the push in.";
    getText(BASE + "rev" + r.id + "/build-log.txt").then(function (txt) {
      pre.textContent = "";
      txt.split("\n").forEach(function (l) {
        var cls = /^estimate:/.test(l) ? "est" : /^checks: \d+ passed|^build ok/.test(l) ? "ok" : /^\S.*:$/.test(l) ? "head" : "";
        pre.appendChild(el("span", cls, l + "\n"));
      });
    }, function () { pre.textContent = "Could not load the log."; });
  }

  function loadCode() {
    var pre = $("hp-code");
    getText(BASE + "model.py.txt").then(function (txt) {
      pre.textContent = "";
      txt.split("\n").forEach(function (l, i) {
        var line = el("span", "ln");
        line.appendChild(el("span", "no", String(i + 1)));
        var m = /^(\s*)(#.*)$/.exec(l);
        if (m) { line.appendChild(document.createTextNode(m[1])); line.appendChild(el("span", "cm", m[2])); }
        else {
          var parts = l.split(/(checklib\.(?:measured|derived|estimated))/);
          parts.forEach(function (p) {
            if (/^checklib\./.test(p)) line.appendChild(el("span", "kw " + p.split(".")[1], p));
            else line.appendChild(document.createTextNode(p));
          });
        }
        line.appendChild(document.createTextNode("\n"));
        pre.appendChild(line);
      });
    }, function () { pre.textContent = "Could not load the code."; });
  }

  function renderFiles() {
    var ul = $("hp-files");
    ul.textContent = "";
    var what = { "3mf": "print plate, both parts", step: "CAD exchange", stl: "mesh" };
    data.files.forEach(function (f) {
      var li = el("li");
      var a = el("a", null, f.name);
      a.href = BASE + "files/" + f.name;
      a.setAttribute("download", "");
      li.appendChild(a);
      var ext = f.name.split(".").pop();
      li.appendChild(el("span", "hp-file-what", what[ext] || ""));
      var sz = el("span", "hp-file-size");
      sz.appendChild(el("span", "v", num(f.bytes / 1024, 0)));
      sz.appendChild(document.createTextNode(" "));
      sz.appendChild(el("span", "u", "kB"));
      li.appendChild(sz);
      ul.appendChild(li);
    });
  }

  /* ---------- Compare slider ---------- */
  (function () {
    var c = $("hp-compare"), r = $("hp-compare-r");
    if (!c || !r) return;
    function upd() { c.style.setProperty("--pos", r.value + "%"); }
    r.addEventListener("input", upd);
    upd();
  })();

  /* ---------- 3D ---------- */
  function startViewer() {
    H.libs([H.THREE_URL, H.ORBIT_URL, H.STL_URL]).then(function () {
      try { viewer = makeViewer(); viewer.show(true); }
      catch (e) { failViewer(); if (window.console) console.warn(e); }
    }, failViewer);
  }
  function failViewer() {
    box.classList.add("failed");
    var f = box.querySelector(".hp-stage .stage-fallback");
    if (f) f.hidden = false;
  }

  function makeViewer() {
    var T = window.THREE;
    if (!T || !T.OrbitControls || !T.STLLoader) throw new Error("three.js not loaded");
    var canvas = $("hp-canvas"), stage = box.querySelector(".hp-stage");
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.localClippingEnabled = true;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    box.classList.add("ready");
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(30, 1, 1, 2000);
    var controls = new T.OrbitControls(camera, canvas);
    controls.enableDamping = !reduce;
    controls.dampingFactor = 0.12;
    scene.add(new T.HemisphereLight(0xffffff, 0x8a8f99, 0.9));
    var sun = new T.DirectionalLight(0xffffff, 0.7); sun.position.set(80, 140, 120); scene.add(sun);
    var back = new T.DirectionalLight(0xffffff, 0.3); back.position.set(-100, -40, -120); scene.add(back);
    /* Hub frame is z up; this scene is y up. */
    var root = new T.Group(); root.rotation.x = -Math.PI / 2; scene.add(root);
    var plane = new T.Plane(new T.Vector3(-1, 0, 0), 0);
    var loader = new T.STLLoader();
    var cache = {};
    var meshes = {};
    var edgeMat = new T.LineBasicMaterial({ color: ink(), transparent: true, opacity: 0.35 });
    function ink() { return new T.Color(getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#1c1f23"); }
    function geo(url) {
      if (!cache[url]) cache[url] = new Promise(function (ok, no) { loader.load(url, function (g) { g.computeVertexNormals(); ok(g); }, undefined, no); });
      return cache[url];
    }
    var needs = true, raf = 0, visible = true, gen = 0;
    function dirty() { needs = true; loop(); }
    controls.addEventListener("change", dirty);
    function loop() {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var moved = controls.update();
        if (needs || moved) { renderer.render(scene, camera); needs = false; }
        if (visible && moved) loop();
      });
    }
    function size() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty();
    }
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(stage); else addEventListener("resize", size);
    size();
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) dirty(); }).observe(stage);
    document.addEventListener("hammerola:theme", function () { edgeMat.color = ink(); dirty(); });

    function applyClip() {
      var planes = state.cut ? [plane] : null;
      plane.constant = state.cutx;
      Object.keys(meshes).forEach(function (k) {
        meshes[k].material.clippingPlanes = planes;
        meshes[k].children.forEach(function (c) { c.material.clippingPlanes = planes; });
      });
      edgeMat.clippingPlanes = planes;
      dirty();
    }
    function visibility() {
      Object.keys(meshes).forEach(function (k) { meshes[k].visible = !state.hidden[k]; });
      dirty();
    }
    var home = null;
    function fit() {
      var b = new T.Box3().setFromObject(root);
      if (b.isEmpty()) return;
      var c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()).length();
      var dir = new T.Vector3(0.9, 0.75, 1.1).normalize();
      home = { pos: c.clone().add(dir.multiplyScalar(s * 2.8)), target: c };
      camera.position.copy(home.pos); controls.target.copy(home.target);
      camera.near = s / 50; camera.far = s * 20; camera.updateProjectionMatrix();
      controls.minDistance = s * 0.4; controls.maxDistance = s * 6;
      controls.update(); dirty();
    }
    function show(refit) {
      var my = ++gen, r = rev(), list = partsFor(r, state.view);
      Promise.all(list.map(function (p) { return geo(BASE + "rev" + r.id + "/" + p.file); })).then(function (geos) {
        if (my !== gen) return;
        Object.keys(meshes).forEach(function (k) { root.remove(meshes[k]); });
        meshes = {};
        list.forEach(function (p, i) {
          var m = new T.Mesh(geos[i], new T.MeshStandardMaterial({ color: COL[p.name], roughness: 0.75, metalness: 0.02, side: T.DoubleSide }));
          var e = new T.LineSegments(new T.EdgesGeometry(geos[i], 35), edgeMat);
          m.add(e);
          root.add(m);
          meshes[p.name] = m;
        });
        visibility();
        applyClip();
        if (refit || !home) fit();
      }, failViewer);
    }
    box.querySelectorAll("[data-hview]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-hview");
        if (v === "reset") return fit();
        var off = camera.position.clone().sub(controls.target);
        if (v === "left" || v === "right") off.applyAxisAngle(new T.Vector3(0, 1, 0), (v === "left" ? -1 : 1) * Math.PI / 6);
        else off.multiplyScalar(v === "in" ? 0.8 : 1.25);
        camera.position.copy(controls.target.clone().add(off));
        controls.update(); dirty();
      });
    });
    return { show: show, visibility: visibility, clip: applyClip };
  }

  /* Section controls */
  (function () {
    var cut = $("hp-cut"), r = $("hp-cutx"), o = $("hp-cutx-o");
    function upd() {
      state.cut = cut.checked; state.cutx = +r.value; r.disabled = !cut.checked;
      o.querySelector(".v").textContent = num(+r.value, 1);
      if (viewer) viewer.clip();
    }
    cut.addEventListener("change", upd);
    r.addEventListener("input", upd);
  })();

  /* Boot: data first, then the 3D view when the section comes near. */
  H.whenNear(box, function () {
    getText(BASE + "project.json").then(function (txt) {
      data = JSON.parse(txt);
      $("hp-title").textContent = data.title;
      renderRevs();
      renderParts();
      renderMetrics();
      renderFiles();
      select(0, false);
      startViewer();
    }, function () { box.classList.add("failed"); failViewer(); });
  });
})();
