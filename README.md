# bip — 9:16 Multi-Platform Traffic Analytics

Единый аналитический сервис для арбитражников, медиабайеров и контент-мейкеров, заливающих вертикальный 9:16 трафик на несколько платформ одновременно.

## Поддерживаемые 9:16 платформы
- **YouTube Shorts** (`YOUTUBE_SHORTS`)
- **TikTok** (`TIKTOK`)
- **Instagram Reels** (`INSTAGRAM_REELS`)
- **VK Клипы** (`VK_CLIPS`)
- **Snapchat Spotlight** (`SNAPCHAT_SPOTLIGHT`)
- **Likee** (`LIKEE`)
- **Rutube Shorts** (`RUTUBE_SHORTS`)

## Основные возможности
- **Сводный дашборд по всем платформам**: просмотры, лайки, комментарии, репосты, сохранения, ER, средний досмотр, часы просмотра, клики по ссылкам (CTR), конверсии (CR), доход (монетизация + офферы), расход, прибыль, ROI и RPM.
- **Детализация по уровням**: Все платформы → Конкретная платформа → Конкретный канал → Конкретное видео (с кривой удержания Retention Curve, 3s Hook Rate, Swipe-Away Rate, источниками трафика и GEO аудитории).
- **Перезаливы / Креативы**: сравнение одного и того же 9:16 видео на разных платформах в одной таблице с автоматическим выделением лучшей площадки.
- **Проекты / Сетки и ROI**: группировка аккаунтов по нишам и офферам, сравнение фактического ROI с целевым.
- **Реальная OAuth-архитектура + Demo-режим**: встроенный генератор реалистичных каналов и 30-дневной статистики + готовые OAuth-адаптеры в `.env`.
- **Командный доступ**: авторизация, рабочие пространства, роли (`OWNER`, `ADMIN`, `EDITOR`, `ANALYST`), приглашения и журнал синхронизации.

## Быстрый старт

```bash
# Если Node.js установлен локально в .tools/node (автоматически настроено):
export PATH="$PWD/.tools/node/bin:$PATH"

npm install
npm run db:push
npm run db:seed
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000) и нажмите **«Войти в демо-студию (1 клик)»** (или используйте `demo@bip.app` / `demo1234`).

## Подключение реальных API-ключей (OAuth)
Заполните нужные ключи в `.env` (см. `.env.example`):
- `YOUTUBE_CLIENT_ID` / `YOUTUBE_CLIENT_SECRET`
- `TIKTOK_CLIENT_KEY` / `TIKTOK_CLIENT_SECRET`
- `INSTAGRAM_APP_ID` / `INSTAGRAM_APP_SECRET`
- `VK_APP_ID` / `VK_APP_SECRET`
- `SNAPCHAT_CLIENT_ID` / `SNAPCHAT_CLIENT_SECRET`
- `LIKEE_APP_ID` / `LIKEE_APP_SECRET`
- `RUTUBE_CLIENT_ID` / `RUTUBE_CLIENT_SECRET`

После перезапуска на странице `/integrations` кнопка **OAuth** автоматически переключится в боевой режим.
