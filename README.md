# CampusFlow — лабораторная работа №4

Учебный планировщик задач. Fullstack-интеграция HTML/CSS/JavaScript с FastAPI и базой данных. Интерфейс продолжает макет Figma из лабораторной №1.

## Публикация

- Сайт GitHub Pages: добавить фактическую ссылку после публикации.
- REST API Render: добавить фактическую ссылку после публикации.
- Swagger UI: адрес сервера + `/docs`.

## Структура

- `frontend/index.html` — семантическая разметка, формы и навигация.
- `frontend/css/style.css` — адаптивный интерфейс, Flexbox, Grid, Loader.
- `frontend/js/app.js` — Fetch API, async/await, события, динамический UI, try/catch.
- `frontend/js/config.js` — базовый адрес сервера без `/api`.
- `backend/main.py` — FastAPI, валидация и CORS.
- `backend/db.py`, `backend/schema.sql` — база данных, таблицы subjects и tasks (1:M).
- `tests/test_api.py` — тесты API.
- `render.yaml` — конфигурация сервера и PostgreSQL.
- `.github/workflows/pages.yml` — публикация клиентской части.

## API

| Метод | URL | Назначение |
|---|---|---|
| GET | `/api/health` | Проверка сервера и БД |
| GET | `/api/tasks` | Все задачи |
| GET | `/api/tasks/{id}` | Задача по ID |
| POST | `/api/tasks` | Создание задачи |
| PUT | `/api/tasks/{id}` | Изменение задачи |
| DELETE | `/api/tasks/{id}` | Удаление задачи |
| GET | `/api/subjects` | Список дисциплин |

Пример POST (JSON):

```json
{"name":"Подготовить доклад","subject":"Python","date":"2027-01-20","priority":"plan","done":false}
```

## Локальный запуск

Python 3.10+. Windows: `run.bat`. Linux/macOS: `sh run.sh`. Открыть http://127.0.0.1:8000/ и http://127.0.0.1:8000/docs. По умолчанию SQLite, при первом запуске 8 тестовых задач.

## Публикация на Render и GitHub Pages

1. Создать публичный репозиторий `campusflow` и загрузить содержимое проекта, включая `.github/workflows/pages.yml`. Не загружать `.env` и реальные данные.
2. Render → New → Blueprint → публичный URL репозитория. Имя `campusflow-lab4`. Проверить бесплатные планы перед подтверждением. В `CORS_ORIGINS` ввести `https://ИМЯ-ПОЛЬЗОВАТЕЛЯ.github.io` (без пути и завершающего слеша). DATABASE_URL задаётся автоматически из PostgreSQL.
3. После успешного развёртывания открыть URL сервиса и `/api/health`, `/docs`. Проверить создание и получение задач.
4. GitHub → Settings → Secrets and variables → Actions → Variables → New repository variable. Имя `CAMPUSFLOW_API_URL`, значение — фактический HTTPS-адрес Render без `/api` и без пути.
5. Settings → Pages → Source: GitHub Actions. Если скрытая папка `.github` не загрузилась, создать файл `.github/workflows/pages.yml` через GitHub и скопировать код из архива.
6. Actions → Deploy CampusFlow → Run workflow (main). После успешного выполнения открыть ссылку из Settings → Pages.
7. Проверить GET, POST, обновление без перезагрузки, сохранение после F5, Loader и ошибку при Offline в DevTools. Заполнить реальные ссылки в начале README.

Публичный проект является учебным демо без авторизации: использовать только вымышленные данные. Не добавлять личную информацию. Проверить срок действия бесплатной БД и стоимость в панели Render.
