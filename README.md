# СЛОВО ✳

Игра для Telegram Mini Apps: слот слов, коллекция, шесть редкостей, темы оформления и заставка.

## Публикация на GitHub Pages

В Settings → Pages выбери **Source: GitHub Actions**. Workflow `.github/workflows/pages.yml` проверяет код и публикует только папку `dist`. Каждый push в main обновляет сайт. Папка server не публикуется как часть сайта.

HTTPS-ссылку готового сайта укажи в @BotFather через `/setmenubutton` и настрой Main Mini App. Официальная инструкция: https://core.telegram.org/bots/webapps#launching-mini-apps-from-the-menu-button

## Разработка

```sh
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Открой http://127.0.0.1:8765 . Node.js 24 нужен для проверок; зависимости приложения устанавливать не требуется.

```sh
node check.mjs
node server/check.mjs
node server/integration-check.mjs
```

Словарь — dist/words.json, редкости и шансы — dist/game.mjs. После изменения словаря актуализируй тесты состава и уникальности. Существующие id слов сохраняй, чтобы не потерять локальную коллекцию.

## Telegram и сервер рейтинга

Без сервера коллекция хранится на устройстве. Профиль берётся из Telegram SDK. Общий рейтинг и синхронизация требуют отдельного развёртывания Worker + D1 из server/ и заполнения API_URL в dist/config.js. Подробности — UPDATE.md. Токен бота хранится только в секретах Worker; никогда не добавляй его в репозиторий.

## Изображения

Источники и сведения об авторах фонов — dist/assets/SOURCES.md. Права на сторонние изображения не передаются вместе с кодом; свободная лицензия не подтверждена.
