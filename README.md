# Running Tracker

Telegram Mini App для учёта пробежек и цели 1000 км в год.  
React (frontend) + FastAPI (backend) + SQLite.

---

## Запуск проекта локально (Mac)

### Требования

- **macOS**
- **Python 3.10+** (проверка: `python3 --version`)
- **Node.js 18+** и **npm** (проверка: `node -v`, `npm -v`)

### Шаг 1: Бэкенд (FastAPI)

В одном терминале:

```bash
cd backend

# Виртуальное окружение
python3 -m venv .venv
source .venv/bin/activate

# Зависимости
pip install -r requirements.txt

# Запуск API (порт 8000)
uvicorn app.main:app --reload
```

Оставьте этот терминал открытым. API будет доступен по адресу:

- **API:** http://127.0.0.1:8000  
- **Документация:** http://127.0.0.1:8000/docs  

Проверка: в браузере откройте http://127.0.0.1:8000/health — должен вернуться `{"status":"ok"}`.

### Шаг 2: Фронтенд (React)

В **другом** терминале:

```bash
cd frontend

# Зависимости
npm install

# Запуск dev-сервера (порт 5173)
npm run dev
```

Откройте в браузере: **http://localhost:5173**

### Как они связаны

- Фронтенд на **5173** отправляет запросы на путь `/api/...`.
- Vite проксирует все запросы с `/api` на **http://127.0.0.1:8000** (см. `frontend/vite.config.ts`).
- Бэкенд отвечает на порту **8000** и разрешает CORS для любых источников в dev.

Итого: один раз запустить бэкенд, затем фронтенд — приложение в браузере будет работать с API автоматически.

### Режим без Telegram

В браузере (не из Telegram) приложение при старте регистрирует тестового пользователя и сохраняет его в `localStorage`. Все запросы к API идут с заголовком `X-User-Id`. Этого достаточно для локальной разработки и проверки.

---

## Запуск Mini App в Telegram (сервер на Mac)

Чтобы открывать приложение из Telegram на телефоне, нужен HTTPS-адрес. Используйте **ngrok** — он даёт временную ссылку на ваш localhost.

### Как запустить (три терминала)

**Терминал 1 — бэкенд**
```bash
cd /Users/danilsincisin/Documents/running_tracker/backend
source .venv/bin/activate
uvicorn app.main:app --reload
```

**Терминал 2 — фронтенд**
```bash
cd /Users/danilsincisin/Documents/running_tracker/frontend
npm run dev
```

**Терминал 3 — туннель ngrok**
```bash
ngrok http 5173
```

В выводе ngrok найдите строку **Forwarding** с адресом вида `https://xxxx.ngrok-free.app`. Скопируйте этот **https://...** URL.

### Настройка бота в Telegram

1. Откройте **@BotFather** в Telegram.
2. Отправьте **/mybots** → выберите своего бота.
3. **Bot Settings** → **Menu Button** → **Configure menu button**.
4. Вставьте скопированный URL (например `https://xxxx.ngrok-free.app`).
5. Готово. В чате с ботом нажмите кнопку меню (или «Open App») — откроется Mini App.

Пока работают все три процесса (бэкенд, фронт, ngrok), приложение из Telegram будет открываться. На бесплатном ngrok URL может меняться при каждом новом запуске — тогда обновите URL в BotFather.

---

## Структура репозитория

```
running_tracker/
├── backend/          # FastAPI, SQLite, SQLAlchemy
│   ├── app/
│   ├── requirements.txt
│   └── README.md
├── frontend/         # React, Vite, Tailwind, Recharts
│   ├── src/
│   ├── package.json
│   └── README.md
└── README.md         # этот файл
```

Подробнее:

- **Бэкенд:** [backend/README.md](backend/README.md) — эндпоинты, переменные окружения.
- **Фронтенд:** [frontend/README.md](frontend/README.md) — страницы, сборка под Telegram.

---

## Переменные окружения

### Бэкенд (опционально, в `backend/.env`)

| Переменная           | По умолчанию                    |
|----------------------|---------------------------------|
| `DATABASE_URL`       | `sqlite:///./running_tracker.db` |
| `GOAL_KM_PER_YEAR`   | `1000`                          |

### Фронтенд

- По умолчанию запросы идут на относительный путь `/api` (прокси в dev на бэкенд).
- Если в продакшене бэкенд на другом домене, создайте в `frontend/` файл `.env` и задайте полный URL API, например:
  ```bash
  VITE_API_BASE=http://127.0.0.1:8000
  ```
  Тогда все запросы пойдут на `http://127.0.0.1:8000/api/v1/...`.
