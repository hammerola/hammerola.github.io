# Agent Instructions — hammerola_site

Сайт организации hammerola: https://hammerola.github.io/ — лендинг с роликом и описанием хаба. Решения владельца —
`docs/SPEC.md`. Сам хаб — репозиторий `github.com/hammerola/hammerola` (рабочая копия
`/Users/vvzvlad/Data/Projects/hammerola`, origin — Gitea `projects/hammerola`, GitHub — push-mirror).

## Структура проекта

- `index.html`, `style.css` — единственная страница: шапка, ролик, шесть карточек о том, что делает хаб; без сборки;
  `.nojekyll` — Pages отдаёт файлы как есть
- `video/hammerola-promo.mp4` — веб-копия ролика, `video/poster.jpg` — кадр-обложка; делает `make video` из мастера
  `SRC` (по умолчанию `../hammerola/promo/hammerola-promo-v4.mp4`; `promo/` в репозитории хаба не отслеживается).
  Ролик хранится здесь, а не в репозитории с кодом (владелец: «ролик будет хранится в репе сайта, а не в репе с
  кодом»). GitHub не принимает файл больше 100 МБ, а Pages не отдаёт LFS — ролик лежит обычным файлом
- `img/mark.svg` — копия `brand/mark-on-dark.svg`, `img/favicon.svg` — копия `static/_v/favicon.svg` из репозитория хаба
- Счётчик посетителей — Rybbit `rybbit.vvzvlad.xyz`, `site_id 8`: тег `<script … data-site-id="8">` перед `</head>`
- `tools/phone.html` — рамка 390 px для `make shots`: headless Chrome не открывает окно уже ~500 px
- `Makefile` — `make serve` (http://localhost:8000), `make shots PAGE=<страница>` (`build/desktop.png` 1440 px,
  `build/phone.png` 390 px), `make video SRC=<мастер> POSTER_AT=<секунда>`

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
- Ветка по умолчанию — `main`.
