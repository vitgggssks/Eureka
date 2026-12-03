# Eureka — Global Discovery AI · Cloud Control Center

Прототип хмарної SaaS-екосистеми: control plane поверх реальних хмарних провайдерів (AWS, GCP, Azure, Cloudflare, Hetzner, DigitalOcean) — без фіктивної «власної хмари».

- **Live (production):** https://eureka-snowy-three.vercel.app
- **Repo:** https://github.com/vitgggssks/Eureka

## Запуск локально

```bash
node server.js
# Cloud Control Center → http://localhost:4173
```

Залежності не потрібні (чистий Node.js ≥ 18).

## Структура

| Компонент | Опис |
|---|---|
| `index.html`, `css/`, `js/` | SPA-консоль Cloud Control Center: Global Overview, Infrastructure (compute, GPU, storage, DB, network, K8s, registry, CDN), Security, Backup, Monitoring, Logs, Cost Management/FinOps, Cloud Providers (multi-cloud), Deployments, SaaS Tenants, Billing, AI Computing Layer, Global Data Processing, Developer Platform, Admin Control Center |
| `api/` | Serverless-функції Vercel (`/api/state`, `/api/live`, `/api/events`, developer API `/api/v1/*` з автентифікацією `x-api-key`) |
| `api/_lib/platform.js` | Control-plane API + модель даних платформи (симульовані provider-адаптери) |
| `server.js` | Локальний dev-сервер (Node.js, без залежностей) |
| `docs/ARCHITECTURE.md` | Повна архітектура: multi-tenancy, billing pipeline, AI gateway, data fleet, HA/DR, roadmap |

## Демо API

```bash
curl -H 'x-api-key: gda_live_demo_0000' https://eureka-snowy-three.vercel.app/api/v1/search?q=battery+materials
curl -H 'x-api-key: gda_live_demo_0000' https://eureka-snowy-three.vercel.app/api/v1/status
```

## Деплой на Vercel

Проєкт розгорнуто як статика + serverless-функції (zero-config, без `vercel.json`/`package.json` у деплої — конфіг-файли на цьому акаунті вмикають build-ланцюг, який не проходить). Повторний деплой:

```bash
VERCEL_TOKEN=... node deploy/vercel-deploy.js   # скрипт поза репо, у робочому просторі
```

## Важливо

У демо-режимі адаптери хмарних провайдерів симульовані (`mode: demo` у відповіді API). Production підключає офіційні SDK провайдерів через контракт `ProviderDriver` без зміни вищих шарів — деталі в `docs/ARCHITECTURE.md`.
