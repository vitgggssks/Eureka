const VIEWS_PLATFORM = {
  tenants: function (S) {
    const rows = table([
      { key: 'name', label: 'Tenant', render: r => '<b>' + esc(r.name) + '</b><div class="dim" style="font-size:11px">' + esc(r.type) + '</div>' },
      { key: 'plan', label: 'Plan', render: r => badge(r.plan, 'violet') },
      { key: 'seats', label: 'Seats', align: 'right' },
      { key: 'mrr', label: 'MRR', align: 'right', render: r => '<span class="mono">' + money(r.mrr) + '</span>' },
      { key: 'searches', label: 'Searches 30d', align: 'right', render: r => fmt(r.searches) },
      { key: 'aiTasks', label: 'AI tasks 30d', align: 'right', render: r => fmt(r.aiTasks) },
      { key: 'apiCalls', label: 'API calls 30d', align: 'right', render: r => fmt(r.apiCalls) },
      { key: 'isolation', label: 'Data isolation', render: r => badge(r.isolation, r.isolation.indexOf('dedicated') === 0 ? 'emerald' : 'slate') },
      { key: 'domain', label: 'Domain', render: r => '<span class="dim mono">' + esc(r.domain) + '</span>' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
    ], S.tenants);

    return pageHead('SaaS Tenants', 'Багатокористувацька архітектура: ізольовані робочі простори, організації, команди, ролі та кастомні домени.') +
      '<div class="grid kpi-row">' +
      kpiCard('Total tenants', '2,274', '+3.1%', [4, 5, 6, 6, 7, 8, 9, 10], PAL.indigo) +
      kpiCard('Enterprise tenants', '34', '+2', [6, 7, 7, 8, 8, 9, 9, 10], PAL.violet) +
      kpiCard('Dedicated-DB tenants', '12', '+1', [4, 4, 5, 5, 6, 6, 7, 8], PAL.emerald) +
      kpiCard('Avg tenant health', '96.4%', '+0.6%', [9, 9, 9, 10, 10, 10, 10, 10], PAL.cyan) +
      '</div>' +
      panel('Tenant directory (sample)', rows, { wide: true }) +
      '<div class="grid cols-3" style="margin-top:16px">' +
      panel('Isolation models', kvList([
        ['shared-schema', '<span class="dim">FREE → PROFESSIONAL · RLS tenant_id</span>'],
        ['schema-per-tenant', '<span class="dim">BUSINESS</span>'],
        ['dedicated-database', '<span class="dim">ENTERPRISE · VPC peering</span>']
      ])) +
      panel('Workspace features', kvList([
        ['Tenant management', badge('built-in', 'emerald')],
        ['Teams & RBAC', badge('18 roles', 'emerald')],
        ['Custom branding', badge('ENTERPRISE', 'violet')],
        ['Custom domains', badge('wildcard TLS', 'cyan')],
        ['API keys per tenant', badge('scoped', 'cyan')]
      ])) +
      panel('Onboarding flows', kvList([
        ['Individual / Startup', '<span class="dim">self-serve, 2 min</span>'],
        ['Company / Investor', '<span class="dim">guided, billing verify</span>'],
        ['University / Research', '<span class="dim">academic pricing</span>'],
        ['Government / Enterprise', '<span class="dim">security review + DPA</span>']
      ])) + '</div>';
  },

  billing: function (S) {
    const b = S.billing;
    const planCards = '<div class="grid" style="grid-template-columns:repeat(5,1fr);margin-bottom:16px">' + b.plans.map(p =>
      '<div class="plan-card' + (p.id === 'professional' ? ' hot' : '') + '">' +
      '<div class="plan-name">' + esc(p.name) + '</div>' +
      '<div class="plan-price">' + (typeof p.price === 'number' ? '$' + p.price : 'Custom') + '<small> / mo</small></div>' +
      p.features.slice(0, 4).map(f => '<div class="plan-feature">' + esc(f) + '</div>').join('') +
      '<div class="dim" style="font-size:10.5px;margin-top:auto">SLA ' + esc(p.sla) + '</div>' +
      '</div>').join('') + '</div>';

    return pageHead('Subscriptions & Billing', 'Плани FREE → ENTERPRISE, monthly/annual/usage-based billing, credit-система та інтеграція з платіжними шлюзами через офіційні API.') +
      planCards +
      '<div class="grid kpi-row">' +
      kpiCard('MRR', money(b.revenue.mrr), '+9.2%', S.costs.series.slice(-20), PAL.emerald) +
      kpiCard('ARR', money(b.revenue.arr), '+11%', [4, 5, 5, 6, 7, 7, 8, 9], PAL.indigo) +
      kpiCard('Net revenue retention', b.revenue.nrr + '%', '+3%', [8, 9, 9, 9, 10, 10, 10, 10], PAL.cyan) +
      kpiCard('Monthly churn', b.revenue.churn + '%', '-0.4%', [4, 4, 3, 3, 3, 2, 2, 2], PAL.violet) +
      '</div>' +
      '<div class="grid cols-2">' +
      panel('Credit system', table([
        { key: 'name', label: 'Credit pool' },
        { key: 'unit', label: 'Unit' },
        { key: 'pool', label: 'Pool size', align: 'right', render: r => '<span class="mono">' + esc(r.pool) + '</span>' },
        { key: 'consumed', label: 'Consumed', render: r => meter(parseInt(r.consumed), 100, PAL.indigo) },
        { key: 'rollover', label: 'Rollover', render: r => r.rollover ? badge('yes', 'emerald') : badge('no', 'slate') }
      ], b.credits)) +
      panel('Payment gateways', b.gateways.map(g =>
        '<div class="alert-item"><div>' + statusBadge(g.status === 'connected' ? 'connected' : 'pending') + '</div>' +
        '<div><div class="a-title">' + esc(g.name) + '</div><div class="a-meta">' + esc(g.coverage) + ' · ' + esc(g.methods) + '</div></div></div>').join('') +
        '<div style="margin-top:10px">' + kvList([
          ['Metering pipeline', '<span class="dim" style="font-size:10.5px">' + esc(b.meteringPipeline[0]) + '</span>'],
          ['PCI compliance', badge('SAQ-A · tokenized', 'emerald')],
          ['Billing models', 'Monthly · Annual · Usage-based · PAYG']
        ]) + '</div>') +
      '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' +
      panel('Plan limits', table([
        { key: 'name', label: 'Plan', render: r => badge(r.name, 'indigo') },
        { key: 'searches', label: 'Searches', align: 'right', render: r => r.limits.searches },
        { key: 'aiTasks', label: 'AI tasks', align: 'right', render: r => r.limits.aiTasks },
        { key: 'apiCalls', label: 'API calls', align: 'right', render: r => r.limits.apiCalls },
        { key: 'seats', label: 'Seats', align: 'right', render: r => r.limits.seats },
        { key: 'storage', label: 'Storage', align: 'right', render: r => r.limits.storage },
        { key: 'sla', label: 'SLA', align: 'right', render: r => esc(r.sla) }
      ], b.plans)) +
      panel('Recent invoices', table([
        { key: 'id', label: 'Invoice', render: r => '<span class="mono">' + esc(r.id) + '</span>' },
        { key: 'tenant', label: 'Tenant' },
        { key: 'amount', label: 'Amount', align: 'right', render: r => '<span class="mono">' + money(r.amount) + '</span>' },
        { key: 'date', label: 'Date', align: 'right', render: r => '<span class="dim">' + esc(r.date) + '</span>' },
        { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
      ], b.invoices)) + '</div>';
  },

  ai: function (S) {
    const a = S.ai;
    const models = panel('AI Model Gateway — model catalog', table([
      { key: 'name', label: 'Model', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'provider', label: 'Backend', render: r => badge(r.provider, r.provider.indexOf('self-hosted') === 0 ? 'emerald' : 'cyan') },
      { key: 'modality', label: 'Modality' },
      { key: 'p50ms', label: 'p50', align: 'right', render: r => r.p50ms + ' ms' },
      { key: 'costIn', label: '$/1M in · out', align: 'right', render: r => '<span class="mono">$' + r.costIn + ' · $' + r.costOut + '</span>' },
      { key: 'tpm', label: 'Tokens/min', align: 'right', render: r => fmt(r.tpm) },
      { key: 'success', label: 'Success', align: 'right', render: r => r.success + '%' },
      { key: 'share', label: 'Traffic share', render: r => '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' + r.share + '%' + meter(r.share, 100, PAL.violet) + '</div>' }
    ], a.models));

    return pageHead('AI Computing Layer', 'LLM Routing, Model Selection, Load Balancing, Embeddings, RAG-інфраструктура, AI Agents Runtime, batch-обробка та token tracking.') +
      '<div class="grid kpi-row">' +
      kpiCard('AI tasks 24h', fmt(a.usage.tasks24h), '+16%', [4, 5, 6, 6, 7, 8, 9, 10], PAL.violet) +
      kpiCard('Tokens 24h', fmt(a.usage.tokens24h), '+22%', S.live.series.ai, PAL.indigo) +
      kpiCard('AI spend 24h', '$' + a.usage.cost24h, '-4%', [4, 4, 3, 3, 3, 2, 2, 2], PAL.rose) +
      kpiCard('Routing savings / mo', money(a.usage.savedByRouting), '+12%', [5, 6, 6, 7, 8, 8, 9, 10], PAL.emerald) +
      '</div>' +
      '<div class="grid cols-2">' +
      panel('AI load — tokens/min', areaChart(S.live.series.ai, { color: PAL.violet, height: 180 })) +
      panel('LLM routing policy', kvList([
        ['Policy', '<span class="dim">' + esc(a.routing.policy) + '</span>'],
        ['Fallback chain', esc(a.routing.fallbacks)],
        ['Response cache hit', a.routing.cacheHitRatio + '%'],
        ['Burst mode', esc(a.routing.burstMode)],
        ['Budget guard', '<span class="dim">' + esc(a.routing.budgetGuard) + '</span>'],
        ['Supported backends', 'OpenAI API · Anthropic API · open-source · self-hosted GPU · local models']
      ])) +
      '</div>' +
      '<div style="margin-top:16px">' + models + '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' +
      panel('AI task queues', table([
        { key: 'name', label: 'Queue', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
        { key: 'depth', label: 'Depth', align: 'right', render: r => fmt(r.depth) },
        { key: 'rate', label: 'Throughput', align: 'right', render: r => '<span class="mono">' + esc(r.rate) + '</span>' },
        { key: 'workers', label: 'Workers', align: 'right' },
        { key: 'sla', label: 'SLA', align: 'right', render: r => '<span class="dim">' + esc(r.sla) + '</span>' }
      ], a.usage.queue)) +
      panel('RAG infrastructure', kvList([
        ['Vector store', esc(a.rag.vectorStore)],
        ['Indexed documents', fmt(a.rag.documents)],
        ['Collections', a.rag.collections],
        ['Recall@10', a.rag.recall],
        ['Retrieve + rerank p95', a.rag.p95ms + ' ms'],
        ['Pipeline', '<span class="dim" style="font-size:10.5px">' + esc(a.rag.pipeline) + '</span>']
      ])) + '</div>';
  },

  data: function (S) {
    const d = S.dataFleet;
    const workers = panel('Processing workers (autoscaled pools)', table([
      { key: 'name', label: 'Worker pool', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'count', label: 'Instances', align: 'right' },
      { key: 'queue', label: 'Queue depth', align: 'right', render: r => fmt(r.queue) },
      { key: 'throughput', label: 'Throughput', align: 'right', render: r => '<span class="mono">' + esc(r.throughput) + '</span>' },
      { key: 'lag', label: 'Lag', align: 'right' },
      { key: 'autoscale', label: 'Autoscale policy', render: r => badge(r.autoscale, 'cyan') },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
    ], d.workers), { wide: true });

    return pageHead('Global Data Processing', 'Розподілений кластер збору й обробки даних: crawling, OCR, переклад, класифікація, entity extraction, dedup, embeddings, indexing.') +
      '<div class="grid kpi-row">' +
      kpiCard('Total workers', d.workers.reduce((s, w) => s + w.count, 0), '+24', [4, 5, 6, 6, 7, 8, 9, 10], PAL.cyan) +
      kpiCard('Event bus throughput', d.bus.throughput, '+8%', [4, 5, 5, 6, 7, 7, 8, 9], PAL.indigo) +
      kpiCard('Pages crawled 24h', '82.4M', '+18%', [3, 4, 5, 6, 7, 8, 9, 10], PAL.violet) +
      kpiCard('Documents indexed 24h', '14.2M', '+11%', [4, 5, 5, 6, 7, 8, 8, 9], PAL.emerald) +
      '</div>' +
      workers +
      '<div class="grid cols-2" style="margin-top:16px">' +
      panel('Event bus', kvList([
        ['Technology', esc(d.bus.technology)],
        ['Topics / partitions', d.bus.topics + ' / ' + fmt(d.bus.partitions)],
        ['Retention', esc(d.bus.retention)],
        ['Sustained throughput', '<span class="mono">' + esc(d.bus.throughput) + '</span>'],
        ['Orchestration', '<span class="dim">' + esc(d.orchestration) + '</span>'],
        ['Storage target', '<span class="dim">' + esc(d.storageTarget) + '</span>']
      ])) +
      panel('Pipeline stages', '<div class="topo-row"><div class="topo-node">Collect / Crawl</div><div class="topo-arrow">→</div><div class="topo-node">Extract (OCR, docs)</div></div>' +
        '<div class="topo-row"><div class="topo-node">Translate</div><div class="topo-arrow">→</div><div class="topo-node">Classify + Entities</div></div>' +
        '<div class="topo-row"><div class="topo-node">Deduplicate</div><div class="topo-arrow">→</div><div class="topo-node">Embed</div></div>' +
        '<div class="topo-row"><div class="topo-node">Index (OpenSearch + Vector)</div><div class="topo-arrow">→</div><div class="topo-node">Serve (Search API)</div></div>' +
        note('Автоскейлінг залежно від глибини черги та бюджету: budget-aware scaling policy (KEDA).')) +
      '</div>';
  },

  developer: function (S) {
    const d = S.developer;
    return pageHead('Developer Platform', 'API Documentation, API Keys, Rate Limits, Webhooks, SDK (6 мов), REST + GraphQL, Sandbox та developer billing. Зовнішні розробники будують застосунки на GLOBAL DISCOVERY AI.') +
      '<div class="grid kpi-row">' +
      kpiCard('External developers', '1,840', '+14%', [4, 5, 6, 6, 7, 8, 9, 10], PAL.indigo) +
      kpiCard('API calls 24h', '6.86M', '+12%', S.live.series.rps, PAL.cyan) +
      kpiCard('GraphQL queries 24h', fmt(d.graphql.queries24h), '+9%', [4, 4, 5, 5, 6, 7, 7, 8], PAL.violet) +
      kpiCard('Webhook deliveries 24h', '214.7K', '+6%', [4, 5, 5, 6, 6, 7, 8, 8], PAL.emerald) +
      '</div>' +
      '<div class="grid cols-2">' +
      panel('API keys', table([
        { key: 'name', label: 'Key', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
        { key: 'prefix', label: 'Prefix', render: r => '<span class="mono dim">' + esc(r.prefix) + '</span>' },
        { key: 'tenant', label: 'Tenant', render: r => '<span class="dim">' + esc(r.tenant) + '</span>' },
        { key: 'scopes', label: 'Scopes', render: r => r.scopes.map(s => badge(s, 'slate')).join(' ') },
        { key: 'calls24h', label: 'Calls 24h', align: 'right', render: r => fmt(r.calls24h) },
        { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
      ], d.keys)) +
      panel('SDK packages', table([
        { key: 'lang', label: 'Language' },
        { key: 'pkg', label: 'Package', render: r => '<span class="mono dim">' + esc(r.pkg) + '</span>' },
        { key: 'version', label: 'Version', align: 'right', render: r => '<span class="mono">' + esc(r.version) + '</span>' },
        { key: 'installs', label: 'Installs', align: 'right', render: r => '<span class="mono">' + esc(r.installs) + '</span>' }
      ], d.sdks)) +
      '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' +
      panel('Webhooks', table([
        { key: 'event', label: 'Event', render: r => '<span class="mono">' + esc(r.event) + '</span>' },
        { key: 'endpoints', label: 'Endpoints', align: 'right' },
        { key: 'deliveries24h', label: 'Deliveries 24h', align: 'right', render: r => fmt(r.deliveries24h) },
        { key: 'success', label: 'Success', align: 'right', render: r => r.success + '%' }
      ], d.webhooks)) +
      panel('Public API surface', kvList([
        ['REST', '<span class="mono dim">GET /api/v1/search · /api/v1/ai/models · /api/v1/tenants · /api/v1/status</span>'],
        ['Auth', '<span class="dim">x-api-key header · scoped tokens</span>'],
        ['Sandbox', esc(d.sandbox.url) + ' · ' + d.sandbox.rateLimit],
        ['GraphQL', badge('public', 'emerald') + ' <span class="dim">depth limit ' + d.graphql.depthLimit + '</span>'],
        ['Docs', '<span class="dim">' + esc(d.docs.join(' · ')) + '</span>'],
        ['OpenAPI', badge('3.1 spec published', 'cyan')]
      ])) + '</div>' +
      '<div style="margin-top:16px">' + panel('Try the live API', '<pre class="mono" style="background:var(--bg-2);border:1px solid var(--line);border-radius:10px;padding:14px;overflow-x:auto;font-size:11.5px">' +
        esc("curl -H 'x-api-key: gda_live_demo_0000' \\\n  'https://<preview-host>/api/v1/search?q=battery+materials'\n\n# response\n{ \"query\": \"battery materials\", \"took\": 84, \"total\": 14820, \"creditsCharged\": 1, … }") +
        '</pre>' + note('Demo-ключ gda_live_demo_0000 активний у цьому середовищі. У production — повний API key lifecycle з scopes, бюджетами та rate limits.')) + '</div>';
  },

  admin: function (S) {
    const a = S.admin;
    return pageHead('Administrator Control Center', 'Глобальне управління платформою: сервіси, користувачі, feature flags, налаштування та compliance.') +
      '<div class="grid kpi-row">' +
      kpiCard('Platform uptime (30d)', '99.97%', '+0.01%', [9, 9, 10, 10, 10, 10, 10, 10], PAL.emerald) +
      kpiCard('Registered users', fmt(S.security.iam.users), '+1.8%', [4, 5, 5, 6, 7, 7, 8, 9], PAL.indigo) +
      kpiCard('Organizations', fmt(S.security.iam.orgs), '+2.4%', [4, 5, 5, 6, 6, 7, 8, 8], PAL.cyan) +
      kpiCard('Open incidents', '2', '-3', [6, 5, 5, 4, 3, 3, 2, 2], PAL.amber) +
      '</div>' +
      '<div class="grid cols-2">' +
      panel('Platform services', table([
        { key: 'name', label: 'Service' },
        { key: 'uptime', label: 'Uptime 30d', align: 'right', render: r => '<span class="mono">' + esc(r.uptime) + '</span>' },
        { key: 'p95', label: 'p95', align: 'right', render: r => r.p95 + ' ms' },
        { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
      ], a.services)) +
      panel('Feature flags', table([
        { key: 'key', label: 'Flag', render: r => '<span class="mono">' + esc(r.key) + '</span>' },
        { key: 'state', label: 'State', render: r => badge(r.state, r.state === 'on' ? 'emerald' : 'slate') },
        { key: 'rollout', label: 'Rollout', align: 'right', render: r => '<span class="mono">' + esc(r.rollout) + '</span>' },
        { key: 'segment', label: 'Segment', render: r => '<span class="dim">' + esc(r.segment) + '</span>' }
      ], a.featureFlags)) +
      '</div>' +
      '<div class="grid cols-3" style="margin-top:16px">' +
      panel('Platform settings', kvList([
        ['Platform', esc(a.settings.platformName)],
        ['Version', '<span class="mono">' + esc(a.settings.version) + '</span>'],
        ['Default region', esc(a.settings.defaultRegion)],
        ['Data retention', a.settings.dataRetentionDays + ' days'],
        ['Registration', esc(a.settings.registration)]
      ])) +
      panel('SLA targets', kvList([
        ['FREE', 'best effort'],
        ['STARTER', '99.5%'],
        ['PROFESSIONAL', '99.9%'],
        ['BUSINESS', '99.95%'],
        ['ENTERPRISE', '99.99%']
      ])) +
      panel('Compliance', a.settings.compliance.map(c => '<div class="plan-feature">' + esc(c) + '</div>').join('') +
        '<div class="kv-row" style="margin-top:10px"><span>Audit logs</span><b>full coverage</b></div>' +
        '<div class="kv-row"><span>Data residency</span><b>EU / US regions</b></div>') +
      '</div>';
  }
};
