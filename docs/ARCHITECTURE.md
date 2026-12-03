# GLOBAL DISCOVERY AI — Архітектура хмарної SaaS-екосистеми

Версія: 4.12.2 · Статус: Phase 1 (single-provider core) → Phase 2 (multi-cloud)

---

## 1. Принципи

1. **Control Plane / Data Plane separation.** Cloud Control Center — це control plane: управління, політики, метрики, billing. Обчислення та дані живуть у data plane на реальних провайдерах.
2. **Немає фіктивної власної хмари.** Платформа не імітує фізичні дата-центри. Вона будує **власний логічний інфраструктурний рівень** поверх реальних хмар (AWS, GCP, Azure, Cloudflare, Hetzner, DigitalOcean) через адаптери провайдерів.
3. **Провайдеро-незалежність.** Жоден сервіс не викликає SDK конкретного хмарного провайдера напряму — лише через інтерфейс `ProviderDriver`. Це дає portability та multi-cloud з першого дня.
4. **Модульність.** Кожен шар — незалежний сервіс з власним API, метриками та SLO.
5. **Мультиарендність за замовчуванням.** Кожен запит, запис і метрика прив'язані до `tenant_id`.

---

## 2. Шари архітектури

```
┌────────────────────────────────────────────────────────────────────┐
│  EDGE LAYER — Cloudflare: CDN, WAF, DDoS, DNS, TLS, Edge Functions │
└──────────────────────────────┬─────────────────────────────────────┘
┌──────────────────────────────▼─────────────────────────────────────┐
│  API GATEWAY — routing, auth (JWT/OAuth2), rate limits, quotas,     │
│  API keys, webhooks, GraphQL/REST, metering hooks                   │
└───────┬────────────────┬────────────────┬──────────────────────────┘
┌───────▼──────┐ ┌───────▼──────┐ ┌──────▼────────┐ ┌───────────────┐
│ SEARCH ENGINE│ │ AI COMPUTING │ │ DATA PROCESS. │ │  SAAS CORE    │
│ query, index,│ │ LLM gateway, │ │ crawl, OCR,   │ │ tenants, orgs,│
│ rank, Deep   │ │ RAG, agents, │ │ translate,    │ │ billing, CRM, │
│ Discovery    │ │ embeddings   │ │ classify, ETL │ │ contacts      │
└───────┬──────┘ └──────┬───────┘ └──────┬────────┘ └──────┬────────┘
┌───────▼────────────────▼────────────────▼─────────────────▼────────┐
│  DATA LAYER — PostgreSQL (OLTP), TimescaleDB, Redis, OpenSearch,    │
│  Vector DB (Qdrant/pgvector), Data Warehouse, Object Storage (S3)   │
└────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────┐
│  CLOUD MANAGEMENT LAYER — ProviderDriver adapters:                  │
│  AWS · GCP · Azure · Cloudflare · Hetzner · DigitalOcean            │
│  IaC: OpenTofu/Terraform · Helm · Argo CD · GitHub Actions          │
└────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────┐
│  OBSERVABILITY & FINOPS — Prometheus, Grafana, OpenTelemetry, Loki, │
│  Tempo, Sentry, cost analytics, AI cost-optimization policies       │
└────────────────────────────────────────────────────────────────────┘
```

---

## 3. Cloud Management Layer (над реальними провайдерами)

### 3.1 ProviderDriver API

Єдиний контракт для всіх провайдерів (реалізація — офіційні SDK):

```
ProviderDriver
├── compute     : createVM, resizeVM, listVM, deleteVM, autoscale
├── kubernetes  : createCluster, scaleNodePool, deployRelease
├── storage     : createBucket, lifecyclePolicy, replicate
├── database    : provision, snapshot, failover, pitr
├── network     : createLB, dnsRecord, certificate, firewall
├── metrics     : cpu, ram, gpu, net, cost
└── identity    : roles, serviceAccounts, secrets
```

Реалізації: `AwsDriver` (aws-sdk v3), `GcpDriver`, `AzureDriver`, `CloudflareDriver`, `HetznerDriver`, `DigitalOceanDriver`. У демо-режимі працюють симульовані адаптери з тим самим контрактом — production підключає реальні SDK без зміни вищих шарів.

### 3.2 Infrastructure as Code

- **OpenTofu/Terraform** — модулі на кожен ресурс, стан у remote backend з lock.
- **Helm charts** — всі платформенні сервіси.
- **Argo CD** — GitOps-синхронізація кластерів.
- **GitHub Actions** — CI/CD, plan/apply з manual gate для production.

### 3.3 Multi-cloud стратегія

| Рівень | Підхід |
|---|---|
| Phase 1 | Один primary (AWS), адаптери інших провайдерів готові |
| Phase 2 | Hybrid: GPU на GCP, batch на Hetzner, edge на Cloudflare |
| Phase 3 | Active-active multi-region, автоматичний failover між провайдерами |

Workload placement вирішує **placement engine** за критеріями: ціна, латентність до користувача, доступність квот GPU, compliance-регіон (дані ЄС — лише EU-реги).

---

## 4. SaaS Multi-Tenant архітектура

### 4.1 Моделі ізоляції (обираються за планом)

| Модель | Для кого | Механізм |
|---|---|---|
| shared-schema | FREE / STARTER / PROFESSIONAL | `tenant_id` в кожній таблиці + RLS PostgreSQL |
| schema-per-tenant | BUSINESS | окрема схема на tenant |
| dedicated-database | ENTERPRISE | окрема БД/кластер + приватна мережа (VPC peering) |

### 4.2 Сутності

`Tenant → Organization → Team → User → Role (RBAC) → Permission`

- Кастомні домени (`discovery.novacore.com`) через wildcard TLS + tenant resolver.
- White label: брендований UI, email-шаблони, звіти (ENTERPRISE).
- API-ключі з scopes, бюджетами та rate limits рівня tenant.

### 4.3 Типи клієнтів

Individual · Startup · Investor · Company · Research Institution · University · Venture Capital Fund · Corporation · Government Organization · Enterprise — кожен з онбординг-флоу та пресетами квот.

---

## 5. Billing & Subscriptions

### 5.1 Плани

FREE → STARTER ($49) → PROFESSIONAL ($249) → BUSINESS ($999) → ENTERPRISE (custom). Детальні ліміти — у Cloud Control Center, розділ Billing.

### 5.2 Моделі оплати

Monthly · Annual (знижка ~17%) · Usage-based · Pay-as-you-go · Credit system (AI Credits, API Credits, Search Credits, Storage Credits, rollover-політика).

### 5.3 Metering pipeline

```
usage events → Kafka/Redpanda → Flink aggregation (1 min windows)
→ rating engine (plan + overage + credits) → invoice → Stripe API
→ revenue recognition → tenant usage dashboards
```

Платіжні шлюзи через **офіційні API**: Stripe (global), регіональні провайдери (напр. LiqPay для UA), wire transfer для enterprise. Карткові дані не зберігаються — токенізація на стороні шлюзу (PCI DSS SAQ-A).

---

## 6. AI Computing Layer

- **AI Model Gateway / LLM Router** — вибір моделі за багатокритеріальною політикою (якість 40% / ціна 35% / латентність 25%), fallback-ланцюги, budget guard на tenant.
- **Підтримувані бекенди**: OpenAI API, Anthropic API, інші комерційні LLM API, open-source моделі (Llama, Mistral), власні розгорнуті моделі на GPU-серверах (A100/H100/L40S).
- **RAG-інфраструктура**: ingest → chunk → embed (`gda-embed-v2`) → index (Qdrant + pgvector) → retrieve → rerank (`gda-ranker-v4`).
- **AI Agents Runtime** — пісочниця агентів з інструментами (пошук, браузинг, CRM-дії) та аудитом кроків.
- **Batch AI processing** — черги `ai-inference-batch`, `embedding-jobs`, `fine-tune-jobs` з пріоритетами та SLA.
- **Token usage tracking** — звіти по tenant/моделі/фічі, unit economics ($/1K tokens).

---

## 7. Global Data Processing Cloud

Redpanda (Kafka API) — єдина шина подій (84 topics, 1.2 GB/s). Worker-пули в Kubernetes з KEDA-автоскейлінгом за глибиною черги **та бюджетом** (budget-aware scaling — кількість обробників обмежується дозволеними витратами):

data-collection · web-crawling · search-api · news-processing · document-processing · ocr · translation · ai-classification · entity-extraction · deduplication · embedding · indexing.

Результат: Object Storage (raw) → OpenSearch (пошук) → Vector DB (семантика) → Warehouse (аналітика).

---

## 8. Developer Platform

- REST API (OpenAPI 3.1) + GraphQL (depth limit, persisted queries).
- API Keys з scopes, rate limits per tier, usage dashboards.
- Webhooks з підписом (HMAC), retry з exponential backoff, DLQ.
- SDK: JavaScript/TypeScript, Python, Java, PHP, Go.
- Sandbox середовище (`sandbox.api.gda.cloud`) з тестовими ключами.
- Developer billing: частка revenue-share для партнерських застосунків.

---

## 9. Observability & FinOps

- **Prometheus + Grafana** — метрики, SLO-дашборди, alert rules.
- **OpenTelemetry** — трейси через **Tempo**, логи через **Loki**, помилки через **Sentry**.
- **FinOps-дашборди**: cost per search / AI task / API request / indexed document / 1M pages / tenant.
- **AI Cost Optimization** — рекомендації оптимізації; автоматичне застосування **лише** політик заздалегідь позначених `auto-apply allowed`.

---

## 10. High Availability & Disaster Recovery

| План | SLA | RPO | RTO |
|---|---|---|---|
| FREE | best effort | 24 h | 24 h |
| STARTER | 99.5% | 6 h | 4 h |
| PROFESSIONAL | 99.9% | 1 h | 1 h |
| BUSINESS | 99.95% | 15 min | 30 min |
| ENTERPRISE | 99.99% | 5 min | 15 min |

Механізми: multi-region deployment, PITR для БД, реплікація, автобекапи, failover-тести (останній: RTO 11m / RPO 3m), health checks з автоматичним відновленням сервісів.

---

## 11. Безпека

IAM + RBAC (18 ролей, 46 політик), MFA (87% покриття, ціль 100% для admin), SSO/SAML для enterprise, Secrets Manager + SOPS з ротацією, encryption at rest (AES-256) та in transit (TLS 1.3), повний audit log, threat detection (WAF + behavioral), security monitoring 24/7. Compliance-трек: GDPR (дотримано), SOC 2 Type II (в процесі), ISO 27001 (roadmap).

---

## 12. Стек технологій

| Шар | Технології |
|---|---|
| Edge/CDN | Cloudflare (CDN, WAF, DNS, DDoS) |
| API | Node.js/NestJS, Kong/Envoy, GraphQL |
| Сервіси | Go, Python, TypeScript, Kubernetes, Helm |
| Data | PostgreSQL 16, Redis 7, OpenSearch, Qdrant/pgvector, TimescaleDB, S3-compatible |
| Streaming | Redpanda (Kafka API), Flink, KEDA |
| AI | vLLM (self-hosted), OpenAI/Anthropic API, sentence-transformers |
| IaC/DevOps | OpenTofu, Argo CD, GitHub Actions, Docker |
| Observability | Prometheus, Grafana, OTel, Loki, Tempo, Sentry |
| Billing | Stripe API + metering pipeline |
| Frontend | React/Next.js (control center SPA) |

---

## 13. Прототип (цей репозиторій)

Робочий інтерактивний прототип **Cloud Control Center**:

- Live (production): https://eureka-snowy-three.vercel.app
- `api/_lib/platform.js` — control-plane API (Node.js, без залежностей): `/api/state`, `/api/live`, `/api/events` (SSE), публічний developer API `/api/v1/*` з автентифікацією за API-ключем; на Vercel — serverless-функції в `api/`.
- `index.html`, `css/`, `js/` — SPA-консоль: Global Overview, Infrastructure (compute/GPU/storage/DB/network/K8s/registry/CDN/security/backup), Cost Management, Cloud Providers, Deployments, SaaS Tenants, Billing, AI Computing, Data Processing, Developer Portal, Admin Control Center.
- Живі метрики (CPU/RAM/GPU/RPS/черги) оновлюються кожні 2.5 s з SSE-стрімом.

**Чесне обмеження:** у демо адаптери провайдерів симульовані (`mode: demo` у відповіді API). Production замінює їх на офіційні SDK AWS/GCP/Azure/Hetzner/DO/Cloudflare без зміни контракту `ProviderDriver` та вищих шарів.

### Запуск

```bash
node server.js        # http://localhost:4173
```

---

## 14. Roadmap

1. **Phase 1 (поточна)** — control plane + один primary провайдер, повний SaaS-цикл (tenant → plan → usage → invoice).
2. **Phase 2** — реальні driver-інтеграції AWS + GCP, GPU-пул, multi-region read replicas.
3. **Phase 3** — multi-cloud placement engine, auto-failover, white-label, marketplace застосунків.
4. **Phase 4** — SOC 2 Type II / ISO 27001, federal/Government-контур, private cloud кластери замовників.
