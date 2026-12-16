# Дом, в котором есть место добру

Новогодняя страница SPOT LAB на Next.js App Router. Статический экспорт для https://chernyshevn-dev.github.io/spotlab-house/.

## Локальный запуск

Node.js 26.15.0 LTS и npm. Выполните `nvm use`, `npm ci`, `npm run dev` и откройте http://localhost:3000/spotlab-house/.

## Сборка и публикация

`npm ci && npm run build` создаёт каталог `out/`. Для локальной проверки выполните `npx vite preview --outDir out --base /spotlab-house/`. Весь сайт, включая JS, CSS и картинки, использует префикс `/spotlab-house/`. Индексация выключена по умолчанию.

Workflow Pages собирает и публикует один и тот же сайт при push в `feat/house-62` и `main`. Обе ветки должны быть разрешены в окружении github-pages. Доступен и ручной запуск из Actions.

## Данные и тесты

В `content/` лежат тексты, ссылки, данные команды, координаты окон и шаров в процентах. Пути из assets.json и team.json заданы относительно public/. Для MVP разрешены номерные имена из `partners.json`. Перед финальным выпуском замените их реальными именами. Команда `npm run build:release` дополнительно проверяет черновые данные и вывод в out/.

- `npm run lint && npm run typecheck && npm test`
- После сборки выполните `npx playwright install chromium webkit` и `npm run test:e2e`. Тесты запускают статическое превью на порту 4176. Для системного Chromium задайте CHROMIUM_PATH. Для временных снимков в `/tmp` задайте `SHOTS=1`.
