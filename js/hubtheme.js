/* In the static copy of the hub's build page: paint the root from the hub's theme cookie before the first paint,
   which on a hub the server does. The page keeps that cookie itself, and js/viewer.js keeps it equal to the site's
   theme, so the viewer on its own page wears the theme the visitor chose on the site. */
(function () {
  var m = document.cookie.match(/(?:^|;\s*)hammerola\.theme=(dark|light)/);
  if (m) document.documentElement.setAttribute("data-theme", m[1]);
})();
