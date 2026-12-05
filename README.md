# SADO-KHONA · САДОХОНА

**Ҳикояҳое, ки бояд шунид · Истории, которые стоит услышать · The World of Audio**

Цифровая библиотека аудиоконтента: аудиокниги, подкасты, лекции, аудиоистории.
Интерфейс на таджикском (по умолчанию), русском и английском.
Будущий домен: SADO-KHONA.TJ (пока не подключён).

> Это демо-версия. В каталоге 25 материалов-образцов. Там, где стоит метка «Садои намоишӣ / Демо-звук», играет короткий **сгенерированный тестовый звук**, а не запись произведения. Остальные материалы помечены «Аудио скоро».

## Стек

- React 19 + TypeScript
- Tailwind CSS 4 (компилируется через API `tailwindcss` в `scripts/build.mjs`)
- esbuild: сборка и минификация. Используется вместо Vite: в среде разработки не было доступа к npm-реестру, а esbuild был установлен. Структура проекта совместима с Vite, переход займёт несколько минут.
- Свой HashRouter (`src/lib/router.tsx`): работает на GitHub Pages без серверных правил
- Иконки Lucide (`react-icons/lu`)
- HTML5 Audio API, Media Session API, localStorage

## Структура

```
src/
  components/   Header, Footer, AudioPlayer, AudioCard, AudiobookCard, PodcastCard,
                CategoryCard, Collection, Search, LanguageSwitcher, Library, Cover, HeroArt…
  pages/        Home, Catalog, Audiobooks, Podcasts, Lectures, Collections (+ detail),
                Search, Work (страница произведения), Discover, Library, About, Profile
  layouts/      MainLayout: шапка, страница, подвал + плеер и поиск, общие для всех страниц
  context/      I18n, Player (глобальное аудио), Library (localStorage), Toast, Ui
  data/         works.ts (каталог), authors.ts, collections.ts, types.ts
  locales/      tg.ts (основной), ru.ts, en.ts, index.ts
  hooks/ lib/ styles/
public/
  audio/        demo-1…6.mp3: сгенерированные тестовые звуки (scripts/make-demo-audio.py)
  fonts/        Lora и Inter (подмножества с таджикскими ӣ ӯ қ ғ ҳ ҷ), лицензия SIL OFL
  images/       og-image.png, иконки
scripts/        build.mjs, serve.mjs, smoke-test.mjs, make-demo-audio.py, make-images.mjs
```

## Запуск

```bash
npm install
npm run build          # → dist/
npm run serve          # http://localhost:5173/sado-khona-audio/
npm run watch          # пересборка при изменениях (в соседнем терминале — npm run serve)
```

Проверка (нужен `npm i -D playwright` и Chrome): `node scripts/smoke-test.mjs`. Это 50 сценариев: страницы, языки, плеер при переходах, позиция, избранное, поиск, фильтры, мобильная версия.

## Как добавить аудиокнигу

1. Положите файлы глав в `public/audio/<id>/01.mp3`, `02.mp3`… (MP3, 64–96 kbps mono для речи). У каждого файла должны быть права на публикацию.
2. Если нужен новый автор, добавьте его в `src/data/authors.ts` (имя и биография на трёх языках).
3. Добавьте запись в `src/data/works.ts`. Тексты пишутся на трёх языках `{ tg, ru, en }`. Главы задаются массивом объектов, у каждой главы есть `audio: 'audio/<id>/01.mp3'`.
4. Укажите `audioStatus: 'demo'` (в будущем можно добавить статус `'full'`), обложку `cover: { tone, motif }` (tone: red | ink | cream | graphite | paper; motif: arch | star | waves | sun | lines | rings | moon | tile | eye | river) и настроения `moods`.
5. Запустите `npm run build` и проверьте страницу `#/work/<id>`.

Новый язык интерфейса: создайте `src/locales/xx.ts` с типом `Dict`, добавьте его в `src/locales/index.ts` и в тип `Lang` в `src/data/types.ts`.

## Публикация и обновление

Workflow `.github/workflows/deploy.yml` собирает сайт и публикует `dist/` на GitHub Pages **только этого репозитория** (`alijonjalilov/Sado-Khona.tj`).
После первого push в настройках репозитория выберите Settings → Pages → Source: **GitHub Actions**.
Дальше каждое обновление выглядит так: изменить файлы → commit → push в `main`. Через 1–2 минуты сайт обновится.

Все пути относительные, поэтому сайт работает и по адресу `https://alijonjalilov.github.io/Sado-Khona.tj/`, и на своём домене.
Чтобы подключить домен позже, поменяйте `SITE_URL` в workflow на `https://sado-khona.tj/` и добавьте файл `public/CNAME`.

## Панель управления (#/admin)

Вход — иконка справа вверху в шапке сайта. Панель на русском. В ней есть:
- **Обзор**: счётчики, недавно добавленные материалы, что требует внимания, сброс к демо-данным.
- **Материалы**: список с поиском и фильтром; добавление, редактирование и удаление (с подтверждением). Тексты на TJ, RU и EN, тип, категория, автор, обложка с живым превью, настроения, главы (порядок, длительность, загрузка аудио), статус аудио.
- **Авторы**: удалить автора, у которого есть материалы, нельзя.
- **Коллекции**: состав и порядок материалов, обложка. Подборки по настроению собираются автоматически.
- **Главная страница**: рекомендация дня, «Выбор редакции» и его порядок, видимость и порядок блоков.
- **Тексты и переводы**: любая надпись интерфейса на трёх языках, кнопка «Вернуть исходный текст».

Все правки сразу появляются на сайте. Код: `src/admin/*`, хранилище контента: `src/data/store.ts`.

### Демо-режим и сервер на Railway

Пока `SITE_API_URL` не задан, панель работает в **демо-режиме**: логин `admin`, пароль `sado2026`, данные хранятся в localStorage этого браузера.
Это только для просмотра: пароль, проверяемый в браузере, не защищён.

Для настоящей работы соберите сайт с адресом сервера: `SITE_API_URL=https://ваш-сервер.up.railway.app npm run build`
(в GitHub Actions — переменная `SITE_API_URL` в шаге Build). Сервер на Railway должен уметь:

| Метод | Путь | Что делает |
|---|---|---|
| POST | `/api/auth/login` | `{ login, password }` → `{ token, expiresAt }`; 401 при неверном пароле |
| GET | `/api/content` | отдаёт весь контент (формат `ContentState` из `src/data/store.ts`); открыт для всех |
| PUT | `/api/content` | сохраняет контент; только с `Authorization: Bearer <token>` |
| POST | `/api/upload` | multipart `file` → `{ url }`; только с токеном; хранить аудио в S3/R2 или в volume Railway |

Требования: пароль хранится как хеш (bcrypt/argon2), CORS разрешает домен сайта, загрузки ограничены по типу и размеру, у `/api/auth/login` ограничено число попыток.

## Сервер на Railway (папка `server/`)

Сервер на Node без зависимостей: вход администратора, хранение контента, загрузка файлов из панели в R2. Самопроверка: `cd server && node test.mjs`.

Переменные сервиса в Railway (Variables):

| Переменная | Значение |
|---|---|
| `ADMIN_LOGIN` | логин администратора |
| `ADMIN_PASSWORD` | пароль (задаётся только здесь) |
| `SESSION_SECRET` | длинная случайная строка, ≥ 24 символов |
| `ALLOWED_ORIGINS` | `https://alijonjalilov.github.io` (позже добавить `https://sado-khona.tj`) |
| `DATA_DIR` | `/data` — путь Volume, чтобы контент не терялся при обновлениях |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | ключ R2 для загрузок из панели |

Настройки сервиса: Root Directory = `server`, Start Command = `node index.mjs`, Volume смонтирован в `/data`.
Затем в GitHub: Settings → Secrets and variables → Actions → Variables → `SITE_API_URL` = адрес сервиса Railway, и перезапустить публикацию.

## Авторизация в будущем

Весь доступ к личным данным идёт через интерфейс `LibraryRepository` (`src/context/LibraryContext.tsx`).
Чтобы перейти на сервер, реализуйте его поверх API (например, `GET/PUT /api/me/library`) и подставьте вместо `LocalLibraryRepository`. Компоненты при этом менять не нужно.

## Лицензии

- Код: собственность проекта.
- Шрифты Lora и Inter: SIL Open Font License 1.1.
- Демо-звуки и обложки созданы для проекта (генеративные), чужих прав не содержат.
- Тексты описаний написаны для демо и требуют редакторской вычитки, особенно таджикские.
