/* The hub's own viewer in #try. The frame is named "hmr-pane", the name the hub gives the second pane of its split
   view: the page inside drops its header and takes its theme from the page around it by postMessage. It listens only
   once its React page has mounted, which waits for meta.json, so the theme is sent until the frame's root wears it. */
(function () {
  var frame = document.querySelector("#try iframe[name='hmr-pane']");
  if (!frame) return;
  var timer = null;

  function wanted() { return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  function worn() {
    try { return frame.contentDocument.documentElement.getAttribute("data-theme"); } catch (e) { return null; }
  }
  function sync() {
    clearInterval(timer);
    var tries = 0;
    timer = setInterval(function () {
      if (worn() === wanted() || ++tries > 40) { clearInterval(timer); return; }
      frame.contentWindow.postMessage({ hmrSettings: { theme: wanted(), token: null } }, window.location.origin);
    }, 250);
  }

  frame.addEventListener("load", sync);
  document.addEventListener("hammerola:theme", sync);
})();
