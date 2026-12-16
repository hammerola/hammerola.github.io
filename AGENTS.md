# Agent Instructions — hammerola_site

Сайт организации hammerola: https://hammerola.github.io/ — лендинг с роликом и описанием хаба. Решения владельца —
`docs/SPEC.md`. Сам хаб — репозиторий `github.com/hammerola/hammerola` (рабочая копия
`/Users/vvzvlad/Data/Projects/hammerola`, origin — Gitea `projects/hammerola`, GitHub — push-mirror).

## Структура проекта

- `index.html`, `style.css` — единственная страница, дизайн Sega (https://seguar.github.io/hammerola-redesign/,
  перенесён целиком, кроме его самодельного вьювера «A real project from a hub»): ролик с лентой моментов, пять шагов
  «How it works», вьювер, «From a message to a printed case», карточки; светлая и тёмная тема; без сборки; `.nojekyll` — Pages отдаёт файлы как есть
- `js/site.js` — тема, лента моментов, шаги. `MOMENTS` в нём и `data-moments` карточек в `index.html` — секунды
  ролика; перемонтировали ролик — переставить их по кадрам
- `js/viewer.js` + `_v/` + `project/c4dc5028b593/1210364…/` — настоящий вьювер хаба в «Try the viewer»: статическая
  копия страницы сборки ревизии колонки из ролика, по тем же путям, что на хабе (поэтому `_v/` и `project/` лежат в
  корне сайта), в рамке `name="hmr-pane"` — так хаб называет вторую половину сплит-вида: без шапки, тему ей шлёт
  `js/viewer.js`. Тему корню на хабе ставит сервер по cookie `hammerola.theme`; здесь `js/viewer.js` держит эту
  cookie равной теме сайта и красит корень рамки, а `js/hubtheme.js` красит корень отдельной страницы вьювера. К хабу
  страница не обращается. Откуда взято: `_v/*` — с хаба без токена; данные ревизии
  (`meta.json`, виды, `kicad/`) — с хаба с токеном; `variants.json` проекта; `index.html` ревизии — шаблон
  `templates/build.html` хаба (без `og:` и `hmr-feature-*`, в которых живой HTML несёт домен хаба, и со строкой
  `<script src="/js/hubtheme.js">` в `<head>`).
  Лицензии `_v/ecad-viewer-LICENSE.md`, `_v/wasm-gerber-renderer-LICENSE.txt` — из `static/_v/` хаба
- `js/flow.js`, `flow/` — раздел Sega о корпусе ESP32 от просьбы до печати
- `video/hammerola-promo.mp4` — веб-копия ролика, `video/poster.jpg` — кадр-обложка; делает `make video` из мастера
  `SRC` (по умолчанию `../hammerola/promo/hammerola-promo-v4.mp4`; `promo/` в репозитории хаба не отслеживается).
  Ролик хранится здесь, а не в репозитории с кодом (владелец: «ролик будет хранится в репе сайта, а не в репе с
  кодом»). GitHub не принимает файл больше 100 МБ, а Pages не отдаёт LFS — ролик лежит обычным файлом
- Шапка (`#hs`, по образцу первой картинки https://microgui.com/): `img/hero/*.webp` — окно хаба из кадров мастера
  ролика (cabinet 101,8 с, board 81,0 с, revision 146,0 с), текст терминала в `index.html` — строки из
  `../hammerola/promo/build/term-s1.txt`, `term-s4.txt`, `term-s7.txt`; перемонтировали ролик — переснять и стереть
  курсор мыши
- `img/favicon.svg` — копия `static/_v/favicon.svg` из репозитория хаба
- Счётчик посетителей — Rybbit `rybbit.vvzvlad.xyz`, `site_id 8`: тег `<script … data-site-id="8">` перед `</head>`
- `tools/phone.html` — рамка 390 px для `make shots`: headless Chrome не открывает окно уже ~500 px
- `Makefile` — `make serve` (http://localhost:8000; страницу открывать через него, а не `file://`: вьювер и разделы
  Sega грузят файлы через `fetch`), `make shots PAGE=<страница>` (снимает то, что отдаёт запущенный
  `make serve`: `build/desktop.png` 1440 px, `build/phone.png` 390 px), `make video SRC=<мастер> POSTER_AT=<секунда>`

## Публикация

- Репозиторий — `github.com/hammerola/hammerola.github.io`, прямо на GitHub, без Gitea; Pages собирает ветку `main`,
  корень. Пуш в `main` выкладывает сайт (`gh api repos/hammerola/hammerola.github.io/pages/builds/latest --jq .status`
  → `built`).
- Описание и сайт организации — `gh api -X PATCH orgs/hammerola -f description=... -f blog=...` (токен `gh`
  владельца, роль admin).

## Соглашения

- Тексты сайта — на английском; комментарии и сообщения коммитов — на английском. Отчёты пользователю — на русском.
- Каждое утверждение о хабе на странице — из README репозитория хаба или из того, что показывает ролик; изменилось
  там — поправить здесь (правило агента, создавшего сайт, не слово владельца).
- Домена хаба владельца на сайте нет, и в этом репозитории тоже: в ролике он размыт. Перед коммитом — `git grep`
  по имени его хоста (`HUB_URL` из `~/.config/hammerola/env`) пусто (правило агента).
- Ветка по умолчанию — `main`.
