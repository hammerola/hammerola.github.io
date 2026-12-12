# hammerola.github.io

The site of hammerola, <https://hammerola.github.io/>: the film and what the hub is for. The hub itself —
code, documentation, how to run one — is [github.com/hammerola/hammerola](https://github.com/hammerola/hammerola).

The site is one static page, `index.html` with `style.css` and the scripts in `js/`, served by GitHub Pages from
`main`; its design is Sega's redesign study, <https://seguar.github.io/hammerola-redesign/>. The film is
`video/hammerola-promo.mp4`, a web copy of the master cut that `make video` encodes, with `video/poster.jpg` beside
it. "Try the viewer" is the hub's own viewer: the hub's build page of the cabinet from the film, copied as static
files under `_v/` and `project/` at the paths the hub serves them, so the page never calls a hub. `flow/` and `hub/`
hold an ESP32 case taken from a request to a print, with its build output as static files. The page carries the tag
of the Rybbit counter at rybbit.vvzvlad.xyz. `make serve` shows it on <http://localhost:8000>; `make shots` takes
screenshots at desktop and phone width into `build/`.
