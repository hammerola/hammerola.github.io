/* The hub's own viewer in #try. The frame is named "hmr-pane", the name the hub gives the second pane of its split
   view: the page inside drops its header and takes its theme from the page around it by postMessage.
   On a hub the server paints the frame's root from the theme cookie the page itself keeps, and the page starts from
   that cookie when it mounts; this static copy has no server, so the site plays its part: it keeps the cookie equal
   to its own theme and paints the frame's root itself. The message then changes a mounted page only when its theme
   differs from the one the page holds, and a page that mounts later starts from the cookie. */
(function () {
  var frame = document.querySelector("#try iframe[name='hmr-pane']");
  if (!frame) return;
  // Name of the hub's theme cookie, as the bundle in _v/hammerola.js spells it.
  var COOKIE = "hammerola.theme";

  function wanted() { return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  function stamp() {
    document.cookie = COOKIE + "=" + wanted() + ";Path=/;Max-Age=31536000;SameSite=Lax";
    try { frame.contentDocument.documentElement.setAttribute("data-theme", wanted()); } catch (e) {}
  }
  function sync() {
    stamp();
    frame.contentWindow.postMessage({ hmrSettings: { theme: wanted(), token: null } }, window.location.origin);
  }

  stamp();
  frame.addEventListener("load", sync);
  document.addEventListener("hammerola:theme", sync);
  // The pane's Split button asks the page around it to close the split; here that means the viewer on its own page.
  window.addEventListener("message", function (e) {
    if (e.source === frame.contentWindow && e.data && e.data.hmrUnsplit) location.href = frame.contentWindow.location.href;
  });
})();
