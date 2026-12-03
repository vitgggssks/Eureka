const VIEWS_CONSOLE = {
  overview: function (S) {
    const L = S.live || {};
    const kpis = '<div class="grid kpi-row">' +
      kpiCard('Requests / min', '<span data-live="rps">' + fmt(L.rps) + '</span>', '+8.2%', L.series.rps, PAL.indigo) +
      kpiCard('CPU utilization', '<span data-live="cpu">' + L.cpu + '</span>%', '+2.1%', L.series.cpu, PAL.cyan) +
      kpiCard('GPU utilization', '<span data-live="gpu">' + L.gpu + '</span>%', '+11%', L.series.gpu, PAL.violet) +
      kpiCard('AI tokens / min', '<span data-live="aiTpm">' + fmt(L.aiTpm) + '</span>', '+18%', L.series.ai, PAL.emerald) +
      kpiCard('Queue depth', '<span data-live="queue">' + fmt(L.queue) + '</span>', '-6%', [4, 6, 5, 8, 7, 6, 5, 6], PAL.amber) +
      kpiCard('Infra cost / hour', '$<span data-live="costRate">' + L.costRate + '</span>', '-4%', S.costs.series.slice(-20), PAL.rose) +
      '</div>';

    const traffic = panel('Platform traffic — requests/min', areaChart(L.series.rps, { color: PAL.indigo, height: 190 }) +
      legend([{ label: 'API + edge requests', color: PAL.indigo, value: fmt(L.rps) + ' rpm' }, { label: 'Cache hit', color: PAL.cyan, value: L.cacheHit + '%' }]));

    const aiLoad = panel('AI load — tokens/min', areaChart(L.series.ai, { color: PAL.emerald, height: 190 }) +
      legend([{ label: 'Tokens processed', color: PAL.emerald }, { label: 'Routing savings today', color: PAL.violet, value: '$' + fmt(S.ai.usage.savedByRouting) }]));

    const providersPanel = panel('Cloud providers', table([
      { key: 'name', label: 'Provider' },
      { key: 'role', label: 'Role', render: r => badge(r.role, 'slate') },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) },
      { key: 'monthly', label: 'Cost / mo', align: 'right', render: r => '<span class="mono">' + money(r.monthly) + '</span>' }
    ], S.providers));

    const alerts = panel('Active alerts', S.monitoring.alerts.map(a =>
      '<div class="alert-item"><div>' + severityBadge(a.severity) + '</div><div><div class="a-title">' + esc(a.title) + '</div>' +
      '<div class="a-meta">' + esc(a.service) + ' · ' + esc(a.time) + ' · ' + esc(a.value) + '</div></div>' +
      '<div style="margin-left:auto">' + statusBadge(a.state) + '</div></div>').join(''));

    const revenue = panel('Revenue snapshot', kvList([
      ['MRR', '<span class="mono">' + money(S.billing.revenue.mrr) + '</span>'],
      ['ARR', '<span class="mono">' + money(S.billing.revenue.arr) + '</span>'],
      ['ARPU', '<span class="mono">$' + S.billing.revenue.arpu + '</span>'],
      ['Net revenue retention', S.billing.revenue.nrr + '%'],
      ['Monthly churn', S.billing.revenue.churn + '%'],
      ['Active tenants', String(S.tenants.length) + ' sampled / 2,274 total']
    ]));

    const plans = panel('Subscription distribution', donutChart(S.billing.distribution, { centerTop: '2,274', centerBottom: 'tenants' }) +
      legend(S.billing.distribution));

    return pageHead('Global Overview', 'Єдина панель Eureka (Global Discovery AI): трафік, AI-навантаження, провайдери, алерти та фінанси платформи в реальному часі.') +
      kpis +
      '<div class="grid cols-2">' + traffic + aiLoad + '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' + providersPanel + alerts + '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' + revenue + plans + '</div>';
  },

  infrastructure: function (S) {
    const strip = '<div class="stat-strip" style="margin-bottom:16px">' +
      '<div class="stat-chip"><div class="sc-label">Virtual machines</div><div class="sc-value">' + S.compute.instances.length * 6 + '</div></div>' +
      '<div class="stat-chip"><div class="sc-label">Containers running</div><div class="sc-value">' + S.live.containers + '</div></div>' +
      '<div class="stat-chip"><div class="sc-label">K8s clusters</div><div class="sc-value">' + S.kubernetes.clusters.length + '</div></div>' +
      '<div class="stat-chip"><div class="sc-label">Database clusters</div><div class="sc-value">' + S.databases.clusters.length + '</div></div>' +
      '<div class="stat-chip"><div class="sc-label">Storage used</div><div class="sc-value">249 TB</div></div>' +
      '<div class="stat-chip"><div class="sc-label">Edge PoPs</div><div class="sc-value">' + S.network.cdn.poPs + '</div></div>' +
      '</div>';

    const topo = panel('Logical topology — control plane over real providers', '<div>' +
      '<div class="topo-row"><div class="topo-node">Users / API clients</div><div class="topo-arrow">→</div><div class="topo-node">Edge (Cloudflare CDN + WAF)</div><div class="topo-arrow">→</div><div class="topo-node">API Gateway + rate limits</div></div>' +
      '<div class="topo-row"><div class="topo-node">API Gateway</div><div class="topo-arrow">→</div><div class="topo-node">Search Engine</div><div class="topo-arrow">·</div><div class="topo-node">AI Computing Layer</div><div class="topo-arrow">·</div><div class="topo-node">SaaS Core</div></div>' +
      '<div class="topo-row"><div class="topo-node">Data Processing Fleet (12 worker pools)</div><div class="topo-arrow">→</div><div class="topo-node">Object Storage</div><div class="topo-arrow">→</div><div class="topo-node">OpenSearch + Vector DB + Warehouse</div></div>' +
      '<div class="topo-row"><div class="topo-node">Cloud Control Center</div><div class="topo-arrow">→</div><div class="topo-node">ProviderDriver adapters</div><div class="topo-arrow">→</div><div class="topo-node">AWS · GCP · Azure · Hetzner · DO · Cloudflare</div></div>' +
      '</div>' + note('Demo mode: адаптери провайдерів симульовані. У production кожен ProviderDriver підключає офіційний SDK відповідного хмарного провайдера.'));

    const byProvider = panel('Resources by provider', hbarChart(S.providers.map(p => ({ label: p.name, value: p.vms + p.databases * 2, display: p.vms + ' VM · ' + p.databases + ' DB', color: PAL.indigo }))));

    const health = panel('Infrastructure health', kvList([
      ['Compute fleet', statusBadge('healthy') + ' <span class="dim">78 instances across 6 providers</span>'],
      ['Storage layer', statusBadge('healthy') + ' <span class="dim">249 TB · replication on</span>'],
      ['Database layer', statusBadge('healthy') + ' <span class="dim">8 clusters · PITR enabled</span>'],
      ['Network / edge', statusBadge('healthy') + ' <span class="dim">94.2% cache hit · 3.8 Tbps</span>'],
      ['Cloud adapters', statusBadge('degraded') + ' <span class="dim">DigitalOcean latency elevated</span>'],
      ['Backup & DR', statusBadge('ok') + ' <span class="dim">RPO 5m · RTO 15m (prod tier)</span>']
    ]));

    return pageHead('Infrastructure Overview', 'Єдиний контрольний центр над compute, storage, базами даних, мережею та безпекою — незалежно від хмарного провайдера.') +
      strip + topo +
      '<div class="grid cols-2" style="margin-top:16px">' + byProvider + health + '</div>';
  },

  compute: function (S) {
    const inst = panel('Virtual machines (sample)', table([
      { key: 'name', label: 'Instance', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'type', label: 'Type' },
      { key: 'provider', label: 'Provider', render: r => badge(r.provider, 'slate') },
      { key: 'region', label: 'Region', render: r => '<span class="dim">' + esc(r.region) + '</span>' },
      { key: 'vcpu', label: 'vCPU / RAM', render: r => r.vcpu + ' / ' + r.ramGB + ' GB' },
      { key: 'cpu', label: 'CPU', render: r => '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' + r.cpu + '%' + meter(r.cpu, 100, r.cpu > 75 ? PAL.amber : PAL.indigo) + '</div>' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) },
      { key: 'monthlyCost', label: 'Cost / mo', align: 'right', render: r => '<span class="mono">' + money(r.monthlyCost) + '</span>' }
    ], S.compute.instances));

    const scaling = panel('Auto Scaling groups', table([
      { key: 'name', label: 'Group', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'provider', label: 'Provider', render: r => badge(r.provider, 'slate') },
      { key: 'current', label: 'Nodes', render: r => r.current + ' (min ' + r.min + ' / max ' + r.max + ')' },
      { key: 'policy', label: 'Policy', render: r => '<span class="dim">' + esc(r.policy) + '</span>' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
    ], S.compute.scalingGroups));

    const lb = panel('Load balancers', table([
      { key: 'name', label: 'Name', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'type', label: 'Type' },
      { key: 'rps', label: 'RPS', align: 'right', render: r => '<span class="mono">' + fmt(r.rps) + '</span>' },
      { key: 'targets', label: 'Targets', align: 'right' },
      { key: 'p95', label: 'p95', align: 'right', render: r => r.p95 + ' ms' },
      { key: 'health', label: 'Health', render: r => statusBadge(r.health) }
    ], S.compute.loadBalancers));

    const fns = panel('Serverless functions', table([
      { key: 'name', label: 'Function', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'runtime', label: 'Runtime' },
      { key: 'invocations24h', label: 'Invocations 24h', align: 'right', render: r => fmt(r.invocations24h) },
      { key: 'p95', label: 'p95', align: 'right', render: r => r.p95 + ' ms' },
      { key: 'errors', label: 'Errors', align: 'right', render: r => r.errors + '%' }
    ], S.compute.functions));

    return pageHead('Compute Resources', 'Virtual Machines, Container Instances, Serverless Functions, Auto Scaling та Load Balancing через єдиний ProviderDriver API.') +
      '<div class="grid kpi-row">' +
      kpiCard('Active containers', '<span data-live="containers">' + S.live.containers + '</span>', '+4', [8, 9, 9, 10, 11, 10, 12, 12], PAL.cyan) +
      kpiCard('Worker processes', '<span data-live="workers">' + S.live.workers + '</span>', '+12', [6, 7, 7, 8, 9, 9, 10, 10], PAL.indigo) +
      kpiCard('Load balancer RPS', fmt(21700), '+9%', S.live.series.rps, PAL.emerald) +
      kpiCard('Serverless invocations 24h', fmt(1827600), '+14%', [3, 4, 5, 5, 6, 7, 8, 8], PAL.violet) +
      '</div>' + inst +
      '<div class="grid cols-2" style="margin-top:16px">' + scaling + lb + '</div>' +
      '<div style="margin-top:16px">' + fns + '</div>';
  },

  gpu: function (S) {
    const nodes = panel('GPU nodes', table([
      { key: 'name', label: 'Node', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'model', label: 'GPU model' },
      { key: 'provider', label: 'Provider', render: r => badge(r.provider, 'slate') },
      { key: 'gpus', label: 'GPUs', align: 'right', render: r => r.gpus + ' × ' + r.vramGB + ' GB' },
      { key: 'util', label: 'Utilization', render: r => '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' + r.util + '%' + meter(r.util, 100, PAL.violet) + '</div>' },
      { key: 'temp', label: 'Temp', align: 'right', render: r => r.temp + '°C' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) },
      { key: 'hourly', label: '$/hour', align: 'right', render: r => '<span class="mono">$' + r.hourly.toFixed(2) + '</span>' }
    ], S.gpu.nodes));

    const jobs = panel('GPU job queue', table([
      { key: 'id', label: 'Job', render: r => '<span class="mono">' + esc(r.id) + '</span>' },
      { key: 'model', label: 'Model' },
      { key: 'type', label: 'Type', render: r => badge(r.type, 'cyan') },
      { key: 'progress', label: 'Progress', render: r => '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' + r.progress + '%' + meter(r.progress, 100, PAL.emerald) + '</div>' },
      { key: 'gpu', label: 'Node', render: r => '<span class="dim mono">' + esc(r.gpu) + '</span>' },
      { key: 'eta', label: 'ETA', align: 'right' },
      { key: 'priority', label: 'Priority', render: r => badge(r.priority, r.priority === 'high' ? 'amber' : 'slate') }
    ], S.gpu.jobs));

    return pageHead('GPU Resources', 'GPU Computing для AI-інференсу, embedding-батчів та fine-tune задач з пріоритетними чергами.') +
      '<div class="grid kpi-row">' +
      kpiCard('GPU utilization', '<span data-live="gpu">' + S.live.gpu + '</span>%', '+11%', S.live.series.gpu, PAL.violet) +
      kpiCard('Total GPU memory', '1,376 GB', '—', null, PAL.indigo) +
      kpiCard('Running jobs', '11', '+2', [4, 5, 6, 6, 7, 8, 9, 11], PAL.emerald) +
      kpiCard('GPU spend / hour', '$52.90', '-3%', [4, 4, 5, 5, 4, 4, 4, 4], PAL.rose) +
      '</div>' + nodes + '<div style="margin-top:16px">' + jobs + '</div>';
  },

  storage: function (S) {
    const buckets = panel('Object / document / media storage', table([
      { key: 'name', label: 'Bucket', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'type', label: 'Type', render: r => badge(r.type, 'cyan') },
      { key: 'provider', label: 'Provider', render: r => badge(r.provider, 'slate') },
      { key: 'class', label: 'Class' },
      { key: 'usedTB', label: 'Used / quota', render: r => '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' + r.usedTB + ' / ' + r.quotaTB + ' TB' + meter(r.usedTB, r.quotaTB, PAL.cyan) + '</div>' },
      { key: 'objects', label: 'Objects', align: 'right', render: r => fmt(r.objects) },
      { key: 'monthly', label: 'Cost / mo', align: 'right', render: r => '<span class="mono">' + money(r.monthly) + '</span>' }
    ], S.storage.buckets));

    const vols = panel('Block storage volumes', table([
      { key: 'name', label: 'Volume', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'type', label: 'Type' },
      { key: 'provider', label: 'Provider', render: r => badge(r.provider, 'slate') },
      { key: 'usedTB', label: 'Used / quota', render: r => r.usedTB + ' / ' + r.quotaTB + ' TB' },
      { key: 'iops', label: 'IOPS', align: 'right', render: r => '<span class="mono">' + fmt(r.iops) + '</span>' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
    ], S.storage.volumes));

    const tiers = panel('Storage tiering policy', kvList([
      ['Hot (standard)', '<span class="dim">search index, active docs · S3 Standard</span>'],
      ['Warm (nearline)', '<span class="dim">media, recent archives · 30-day transition</span>'],
      ['Cold (cool/cold)', '<span class="dim">backups, raw crawl dumps · 90-day transition</span>'],
      ['Archive', '<span class="dim">compliance retention 1 year+ · Glacier-style</span>'],
      ['Lifecycle automation', statusBadge('active') + ' <span class="dim">policy-as-code via OpenTofu</span>']
    ]));

    return pageHead('Storage Management', 'Object, File, Block, Document, Image, Video, Backup та Archive сховища з автоматичним tiering та реплікацією.') +
      '<div class="grid kpi-row">' +
      kpiCard('Total stored', '249 TB', '+2.4%', [8, 8, 9, 9, 10, 10, 11, 12], PAL.cyan) +
      kpiCard('Objects', '557M', '+1.1%', [4, 5, 5, 6, 6, 7, 7, 8], PAL.indigo) +
      kpiCard('Storage cost / mo', '$4,330', '-2%', [4, 4, 4, 5, 4, 4, 4, 4], PAL.rose) +
      kpiCard('Egress 24h', '18.4 TB', '+6%', [3, 4, 4, 5, 5, 6, 6, 7], PAL.amber) +
      '</div>' + buckets + '<div class="grid cols-2" style="margin-top:16px">' + vols + tiers + '</div>';
  },

  databases: function (S) {
    const clusters = panel('Database infrastructure', table([
      { key: 'name', label: 'Cluster', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'engine', label: 'Engine' },
      { key: 'provider', label: 'Provider', render: r => badge(r.provider, 'slate') },
      { key: 'role', label: 'Role', render: r => badge(r.role, 'violet') },
      { key: 'sizeGB', label: 'Size', align: 'right', render: r => r.sizeGB > 1000 ? (r.sizeGB / 1000).toFixed(1) + ' TB' : r.sizeGB + ' GB' },
      { key: 'connections', label: 'Conn', align: 'right' },
      { key: 'qps', label: 'QPS', align: 'right', render: r => '<span class="mono">' + fmt(r.qps) + '</span>' },
      { key: 'p95ms', label: 'p95', align: 'right', render: r => r.p95ms + ' ms' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
    ], S.databases.clusters));

    return pageHead('Database Management', 'PostgreSQL, Distributed Database, Redis, OpenSearch, Vector Database, Time-Series та Data Warehouse — керуються як сервіси платформи.') +
      '<div class="grid kpi-row">' +
      kpiCard('Database QPS', '<span data-live="dbQps">' + fmt(S.live.dbQps) + '</span>', '+7%', S.live.series.latency, PAL.indigo) +
      kpiCard('Active connections', '3,102', '+4%', [8, 9, 9, 10, 10, 11, 11, 12], PAL.cyan) +
      kpiCard('Avg p95 latency', '12.4 ms', '-8%', [4, 4, 3, 3, 3, 2, 2, 2], PAL.emerald) +
      kpiCard('Replication lag', '< 1 s', '—', null, PAL.violet) +
      '</div>' + clusters +
      '<div style="margin-top:16px">' + panel('Performance — DB latency p95 (ms)', areaChart(S.live.series.latency, { color: PAL.cyan, height: 170 })) + '</div>';
  },

  network: function (S) {
    const n = S.network;
    const cdnP = panel('Global CDN', kvList([
      ['PoPs', '<span class="mono">' + n.cdn.poPs + '</span>'],
      ['Cache hit ratio', '<span class="mono">' + n.cdn.hitRatio + '%</span>'],
      ['Bandwidth', '<span class="mono">' + n.cdn.bandwidthTbps + ' Tbps</span>'],
      ['Requests 24h', '<span class="mono">' + fmt(n.cdn.requests24h) + '</span>'],
      ['p95 latency', n.cdn.p95ms + ' ms'],
      ['Provider', badge(n.cdn.provider, 'slate')]
    ]));

    const dnsP = panel('DNS management', table([
      { key: 'zone', label: 'Zone', render: r => '<span class="mono">' + esc(r.zone) + '</span>' },
      { key: 'provider', label: 'Provider', render: r => badge(r.provider, 'slate') },
      { key: 'records', label: 'Records', align: 'right' },
      { key: 'dnssec', label: 'DNSSEC', render: r => r.dnssec ? badge('enabled', 'emerald') : badge('off', 'slate') },
      { key: 'queries24h', label: 'Queries 24h', align: 'right', render: r => fmt(r.queries24h) }
    ], n.dns));

    const gw = panel('API gateway & security', kvList([
      ['Routes', '<span class="mono">' + n.gateway.routes + '</span>'],
      ['Gateway RPS', '<span class="mono">' + fmt(n.gateway.rps) + '</span>'],
      ['p95 / error rate', n.gateway.p95ms + ' ms · ' + n.gateway.errorRate + '%'],
      ['Rate-limited 24h', fmt(n.gateway.rateLimited24h) + ' requests'],
      ['WAF rulesets / blocked 24h', n.waf.rulesets + ' / ' + fmt(n.waf.blocked24h)],
      ['DDoS events 7d (mitigated)', n.ddos.events7d + ' (' + n.ddos.mitigated + ') · peak ' + n.ddos.peakGbps + ' Gbps'],
      ['TLS', 'TLS 1.3 everywhere · auto-renew certificates']
    ]));

    const vpn = panel('Private networks & VPN', table([
      { key: 'name', label: 'Link', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'type', label: 'Type' },
      { key: 'throughput', label: 'Throughput', align: 'right' },
      { key: 'peers', label: 'Peers', align: 'right' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
    ], n.vpn));

    return pageHead('Network Management', 'Global CDN, DNS, API Gateway, Reverse Proxy, Load Balancer, WAF, DDoS Protection, Private Networks, VPN та TLS/SSL.') +
      '<div class="grid cols-2">' + cdnP + gw + '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' + dnsP + vpn + '</div>';
  },

  kubernetes: function (S) {
    const clusters = panel('Kubernetes clusters', table([
      { key: 'name', label: 'Cluster', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'provider', label: 'Provider', render: r => badge(r.provider, 'slate') },
      { key: 'version', label: 'Version' },
      { key: 'nodes', label: 'Nodes', align: 'right' },
      { key: 'pods', label: 'Pods', align: 'right' },
      { key: 'cpu', label: 'CPU', render: r => '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' + r.cpu + '%' + meter(r.cpu, 100, PAL.indigo) + '</div>' },
      { key: 'ram', label: 'RAM', render: r => '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' + r.ram + '%' + meter(r.ram, 100, PAL.cyan) + '</div>' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
    ], S.kubernetes.clusters));

    const ns = panel('Namespaces', table([
      { key: 'name', label: 'Namespace', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'deployments', label: 'Deployments', align: 'right' },
      { key: 'pods', label: 'Pods', align: 'right' },
      { key: 'cpu', label: 'CPU', render: r => meter(r.cpu, 100, PAL.indigo) },
      { key: 'ram', label: 'RAM', render: r => meter(r.ram, 100, PAL.cyan) }
    ], S.kubernetes.namespaces));

    return pageHead('Kubernetes Management', 'Єдиний control plane над кластерами різних провайдерів: ноди, поди, неймспейси, релізи через Helm та Argo CD.') +
      clusters + '<div style="margin-top:16px">' + ns + '</div>';
  },

  registry: function (S) {
    return pageHead('Container Registry', 'Приватний registry з vulnerability scanning, підписом образів та політиками доступу.') +
      panel('Images', table([
        { key: 'repo', label: 'Repository', render: r => '<span class="mono">' + esc(r.repo) + '</span>' },
        { key: 'tag', label: 'Tag', render: r => '<span class="mono dim">' + esc(r.tag) + '</span>' },
        { key: 'sizeMB', label: 'Size', align: 'right', render: r => r.sizeMB + ' MB' },
        { key: 'pulls24h', label: 'Pulls 24h', align: 'right', render: r => fmt(r.pulls24h) },
        { key: 'scanned', label: 'Scan', render: r => r.scanned ? badge('passed', 'emerald') : badge('pending', 'amber') },
        { key: 'signed', label: 'Signing', render: r => r.signed ? badge('cosign', 'cyan') : badge('—', 'slate') },
        { key: 'pushed', label: 'Pushed', align: 'right', render: r => '<span class="dim">' + esc(r.pushed) + '</span>' }
      ], S.registry.images)) +
      note('Політика: production-деплой дозволений лише для сканованих та підписаних образів (Sigstore/cosign).');
  },

  apiManagement: function (S) {
    const products = panel('API products', table([
      { key: 'name', label: 'Product' },
      { key: 'version', label: 'Version', render: r => '<span class="mono">' + esc(r.version) + '</span>' },
      { key: 'calls24h', label: 'Calls 24h', align: 'right', render: r => fmt(r.calls24h) },
      { key: 'p95', label: 'p95', align: 'right', render: r => r.p95 + ' ms' },
      { key: 'errorRate', label: 'Errors', align: 'right', render: r => r.errorRate + '%' },
      { key: 'planAccess', label: 'Access', render: r => badge(r.planAccess, 'violet') }
    ], S.apiMgmt.products));

    const limits = panel('Rate limits by plan', table([
      { key: 'tier', label: 'Tier', render: r => badge(r.tier, 'indigo') },
      { key: 'rpm', label: 'Requests / min', align: 'right', render: r => '<span class="mono">' + r.rpm + '</span>' },
      { key: 'rpd', label: 'Requests / day', align: 'right', render: r => '<span class="mono">' + r.rpd + '</span>' },
      { key: 'burst', label: 'Burst', align: 'right', render: r => '<span class="mono">' + r.burst + '</span>' }
    ], S.apiMgmt.rateLimits));

    return pageHead('API Management', 'REST + GraphQL API платформи: продукти, версії, rate limits, ключі та аналітика використання.') +
      '<div class="grid kpi-row">' +
      kpiCard('API calls 24h', '6.86M', '+12%', [4, 5, 5, 6, 6, 7, 8, 8], PAL.indigo) +
      kpiCard('Active API keys', '2,410', '+3%', [6, 7, 7, 8, 8, 9, 9, 10], PAL.cyan) +
      kpiCard('Avg p95', '112 ms', '-5%', [4, 4, 3, 3, 3, 3, 2, 2], PAL.emerald) +
      kpiCard('Rate-limited 24h', '12.8K', '+8%', [2, 3, 3, 4, 4, 5, 5, 6], PAL.amber) +
      '</div>' + products + '<div style="margin-top:16px">' + limits + '</div>';
  },

  cdn: function (S) {
    const c = S.network.cdn;
    return pageHead('CDN Management', 'Edge-мережа Cloudflare: кешування, правила, TLS, purge та гео-розподіл трафіку.') +
      '<div class="grid kpi-row">' +
      kpiCard('Cache hit ratio', c.hitRatio + '%', '+0.4%', [8, 9, 9, 9, 10, 10, 10, 10], PAL.emerald) +
      kpiCard('Bandwidth', c.bandwidthTbps + ' Tbps', '+5%', [4, 5, 5, 6, 6, 7, 7, 8], PAL.cyan) +
      kpiCard('Requests 24h', fmt(c.requests24h), '+9%', [4, 5, 6, 6, 7, 8, 8, 9], PAL.indigo) +
      kpiCard('Edge p95', c.p95ms + ' ms', '-2%', [3, 3, 2, 2, 2, 2, 1, 1], PAL.violet) +
      '</div>' +
      panel('Traffic share by region', barChart([
        { label: 'Europe', value: 42, display: '42%', color: PAL.indigo },
        { label: 'N. America', value: 31, display: '31%', color: PAL.cyan },
        { label: 'Asia-Pacific', value: 18, display: '18%', color: PAL.violet },
        { label: 'LatAm', value: 6, display: '6%', color: PAL.emerald },
        { label: 'MEA', value: 3, display: '3%', color: PAL.amber }
      ], { height: 190, showValue: true })) +
      '<div style="margin-top:16px">' + panel('Edge rules', kvList([
        ['Static asset caching', badge('active', 'emerald') + ' <span class="dim">immutable, 1y TTL</span>'],
        ['API response caching', badge('selective', 'cyan') + ' <span class="dim">GET /search, 60s, tenant-aware</span>'],
        ['Image resizing at edge', badge('active', 'emerald')],
        ['Bot management', badge('active', 'emerald') + ' <span class="dim">JS challenge + ML scoring</span>'],
        ['Cache purge API', badge('automated', 'cyan') + ' <span class="dim">on deploy events</span>']
      ])) + '</div>';
  },

  security: function (S) {
    const sec = S.security;
    const audit = panel('Audit log (recent)', table([
      { key: 'ts', label: 'Time', render: r => '<span class="dim">' + esc(r.ts) + '</span>' },
      { key: 'actor', label: 'Actor', render: r => '<span class="mono">' + esc(r.actor) + '</span>' },
      { key: 'action', label: 'Action', render: r => '<span class="mono">' + esc(r.action) + '</span>' },
      { key: 'target', label: 'Target', render: r => '<span class="dim mono">' + esc(r.target) + '</span>' },
      { key: 'result', label: 'Result', render: r => badge(r.result, r.result === 'success' ? 'emerald' : 'rose') }
    ], sec.audit));

    const threats = panel('Threat detection', sec.threats.map(t =>
      '<div class="alert-item"><div>' + severityBadge(t.severity) + '</div><div><div class="a-title">' + esc(t.type) + '</div>' +
      '<div class="a-meta">source ' + esc(t.source) + ' · blocked ' + fmt(t.blocked) + ' · ' + esc(t.time) + '</div></div>' +
      '<div style="margin-left:auto">' + statusBadge(t.status) + '</div></div>').join(''));

    return pageHead('Security Center', 'Identity Management, IAM, RBAC, MFA, Secrets Management, шифрування, Audit Logs, Threat Detection та Security Monitoring.') +
      '<div class="grid kpi-row">' +
      kpiCard('MFA coverage', sec.iam.mfaCoverage + '%', '+2.4%', [6, 7, 7, 8, 8, 9, 9, 10], PAL.emerald) +
      kpiCard('IAM users', fmt(sec.iam.users), '+1.8%', [4, 5, 5, 6, 6, 7, 7, 8], PAL.indigo) +
      kpiCard('Blocked threats 24h', '48.2K', '+14%', [3, 4, 5, 5, 6, 7, 8, 8], PAL.rose) +
      kpiCard('Secrets rotated 30d', sec.secrets.rotated30d + ' / ' + sec.secrets.total, '—', null, PAL.cyan) +
      '</div>' +
      '<div class="grid cols-2">' +
      panel('IAM & access', kvList([
        ['Roles / policies', sec.iam.roles + ' / ' + sec.iam.policies],
        ['Organizations with SSO', sec.iam.ssoOrgs],
        ['Service accounts', sec.iam.serviceAccounts],
        ['Encryption at rest', 'AES-256 (provider-managed + CMK)'],
        ['Encryption in transit', 'TLS 1.3'],
        ['Secrets vault', esc(sec.secrets.vault)],
        ['Overdue rotations', badge(sec.secrets.overdue + ' secrets', 'amber')]
      ])) + threats +
      '</div>' +
      '<div style="margin-top:16px">' + audit + '</div>';
  },

  backup: function (S) {
    const jobs = panel('Backup jobs', table([
      { key: 'name', label: 'Job', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'schedule', label: 'Schedule' },
      { key: 'lastRun', label: 'Last run', align: 'right', render: r => '<span class="dim">' + esc(r.lastRun) + '</span>' },
      { key: 'rpo', label: 'RPO', align: 'right' },
      { key: 'rto', label: 'RTO', align: 'right' },
      { key: 'retention', label: 'Retention', align: 'right' },
      { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
    ], S.backup.jobs));

    return pageHead('Backup & Recovery', 'Automated backups, Point-in-Time Recovery, Database Replication, Disaster Recovery та failover-тести.') +
      '<div class="grid kpi-row">' +
      kpiCard('Restore points', fmt(S.backup.restorePoints), '+142', [4, 5, 6, 6, 7, 8, 8, 9], PAL.cyan) +
      kpiCard('Backup success rate', '100%', '—', null, PAL.emerald) +
      kpiCard('Last failover test', '11m RTO', '—', null, PAL.indigo) +
      kpiCard('DR coverage', S.backup.dr.coverage, '+0.02%', [8, 9, 9, 9, 10, 10, 10, 10], PAL.violet) +
      '</div>' + jobs +
      '<div style="margin-top:16px">' + panel('Disaster recovery strategy', kvList([
        ['Strategy', esc(S.backup.dr.strategy)],
        ['Regions', esc(S.backup.dr.regions.join(' · '))],
        ['Last failover test', esc(S.backup.dr.lastFailoverTest) + ' — ' + esc(S.backup.dr.testResult)],
        ['SLA targets', 'FREE best-effort · STARTER 99.5% · PRO 99.9% · BUSINESS 99.95% · ENT 99.99%']
      ])) + '</div>';
  },

  monitoring: function (S) {
    const rules = panel('Alert rules', table([
      { key: 'name', label: 'Rule', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
      { key: 'query', label: 'Condition', render: r => '<span class="dim mono">' + esc(r.query) + '</span>' },
      { key: 'window', label: 'Window', align: 'right' },
      { key: 'severity', label: 'Severity', render: r => severityBadge(r.severity) }
    ], S.monitoring.rules));

    return pageHead('Cloud Monitoring', 'Prometheus, Grafana, OpenTelemetry, Loki, Tempo та Sentry — метрики, трейси, логи та алерти платформи.') +
      '<div class="grid kpi-row">' +
      kpiCard('Firing alerts', '2', '-1', [4, 4, 3, 3, 2, 2, 2, 2], PAL.amber) +
      kpiCard('Scrape targets', '486', '+8', [6, 7, 7, 8, 8, 9, 9, 10], PAL.indigo) +
      kpiCard('Trace spans / min', '18.4M', '+12%', [4, 5, 5, 6, 7, 7, 8, 9], PAL.cyan) +
      kpiCard('SLO compliance (30d)', '99.96%', '+0.01%', [9, 9, 10, 10, 10, 10, 10, 10], PAL.emerald) +
      '</div>' +
      '<div class="grid cols-2">' +
      panel('Utilization — CPU vs RAM (%)', areaChart(S.live.series.cpu, { color: PAL.indigo, height: 180 }) + legend([{ label: 'CPU', color: PAL.indigo }, { label: 'RAM', color: PAL.cyan, value: S.live.ram + '%' }])) +
      panel('Network traffic (Mbps)', areaChart(S.live.series.net, { color: PAL.cyan, height: 180 })) +
      '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' +
      panel('Active alerts', S.monitoring.alerts.map(a =>
        '<div class="alert-item"><div>' + severityBadge(a.severity) + '</div><div><div class="a-title">' + esc(a.title) + '</div>' +
        '<div class="a-meta">' + esc(a.service) + ' · ' + esc(a.time) + '</div></div><div style="margin-left:auto">' + statusBadge(a.state) + '</div></div>').join('')) +
      rules + '</div>';
  },

  logs: function (S) {
    return pageHead('Logs & Events', 'Централізований потік логів усіх сервісів платформи (Loki-сумісне сховище, structured JSON).') +
      panel('Live log stream', '<div class="mono" id="logStream">' + S.logs.map(l =>
        '<div class="log-line"><span class="log-ts">' + new Date(l.ts).toISOString().slice(11, 19) + '</span>' +
        '<span class="log-level ' + l.level + '">' + l.level + '</span>' +
        '<span class="log-svc">' + esc(l.service) + '</span>' +
        '<span class="log-msg">' + esc(l.message) + '</span></div>').join('') + '</div>', { wide: true }) +
      note('Рівні: DEBUG / INFO / WARN / ERROR. Збереження: 365 днів (hot 30d → cold → archive). Пошук по tenant_id, trace_id, service.');
  },

  costs: function (S) {
    const c = S.costs;
    const recs = panel('AI cost optimization recommendations', c.recommendations.map(r =>
      '<div class="alert-item"><div>' + badge(r.confidence, r.confidence === 'high' ? 'emerald' : 'amber') + '</div>' +
      '<div><div class="a-title">' + esc(r.title) + '</div><div class="a-meta">saving ' + esc(r.saving) + '</div></div>' +
      '<div style="margin-left:auto">' + badge(r.status, r.status.includes('auto') ? 'cyan' : 'slate') + '</div></div>').join(''));

    return pageHead('Cost Management & FinOps', 'Витрати інфраструктури, unit economics та AI-оптимізація. Автозастосування — лише для політик auto-apply allowed.') +
      '<div class="grid kpi-row">' +
      kpiCard('Cost this month', money(c.monthTotal), '+7.5%', c.series.slice(-20), PAL.rose) +
      kpiCard('Forecast (month)', money(c.monthForecast), '—', null, PAL.amber) +
      kpiCard('Cost / 1K searches', '$0.42', '-6%', [4, 4, 3, 3, 3, 2, 2, 2], PAL.emerald) +
      kpiCard('Cost / AI task', '$0.018', '-11%', [5, 5, 4, 4, 3, 3, 2, 2], PAL.cyan) +
      '</div>' +
      '<div class="grid cols-2">' +
      panel('Monthly infrastructure cost (30 days)', areaChart(c.series, { color: PAL.rose, height: 190 })) +
      panel('Cost by category', donutChart(c.byCategory, { centerTop: money(c.monthTotal), centerBottom: 'this month' }) + legend(c.byCategory)) +
      '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' +
      panel('Unit economics', table([
        { key: 'label', label: 'Metric' },
        { key: 'value', label: 'Value', align: 'right', render: r => '<span class="mono">' + esc(r.value) + '</span>' },
        { key: 'trend', label: '30d trend', align: 'right', render: r => '<span class="mono" style="color:var(--emerald)">' + esc(r.trend) + '</span>' }
      ], c.unitEconomics)) +
      recs + '</div>' +
      '<div style="margin-top:16px">' + panel('Cost by provider', hbarChart(S.providers.map(p => ({ label: p.name, value: p.monthly, display: money(p.monthly), color: PAL.indigo })))) + '</div>';
  },

  allocation: function (S) {
    return pageHead('Resource Allocation', 'Квоти та споживання ресурсів по tenant-ах: compute, GPU, storage, API-бюджети.') +
      panel('Tenant quotas (top consumers)', table([
        { key: 'tenant', label: 'Tenant' },
        { key: 'plan', label: 'Plan', render: r => badge(r.plan, 'violet') },
        { key: 'cpu', label: 'CPU quota', align: 'right', render: r => '<span class="mono">' + esc(r.cpu) + '</span>' },
        { key: 'gpu', label: 'GPU quota', align: 'right', render: r => '<span class="mono">' + esc(r.gpu) + '</span>' },
        { key: 'storage', label: 'Storage', align: 'right', render: r => '<span class="mono">' + esc(r.storage) + '</span>' },
        { key: 'api', label: 'API budget', align: 'right', render: r => '<span class="mono">' + esc(r.api) + '</span>' },
        { key: 'used', label: 'Usage', render: r => '<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">' + r.used + '%' + meter(r.used, 100, r.used > 80 ? PAL.amber : PAL.indigo) + '</div>' }
      ], S.allocation.quotas)) +
      note('Перевищення квот обробляє billing engine: overage-тарифікація або throttle залежно від політики плану.');
  },

  providers: function (S) {
    return pageHead('Cloud Providers', 'Multi-cloud: AWS, Google Cloud, Azure, Cloudflare, Hetzner, DigitalOcean та інші сумісні провайдери через єдиний ProviderDriver API.') +
      note('Demo mode: адаптери провайдерів симульовані — жодної фіктивної «власної хмари». Control plane керує реальними провайдерами через їхні офіційні SDK; у демо вони замінені на симуляцію з тим самим контрактом.') +
      '<div style="margin-top:16px">' + panel('Connected providers', table([
        { key: 'name', label: 'Provider' },
        { key: 'kind', label: 'Type', render: r => badge(r.kind, r.kind === 'edge' ? 'cyan' : 'slate') },
        { key: 'role', label: 'Platform role', render: r => badge(r.role, 'violet') },
        { key: 'regions', label: 'Regions', render: r => '<span class="dim">' + esc(r.regions.join(', ')) + '</span>' },
        { key: 'resources', label: 'Resources', render: r => r.vms + ' VM · ' + r.k8s + ' K8s · ' + r.databases + ' DB · ' + r.storageTB + ' TB' },
        { key: 'latencyMs', label: 'API latency', align: 'right', render: r => r.latencyMs + ' ms' },
        { key: 'monthly', label: 'Cost / mo', align: 'right', render: r => '<span class="mono">' + money(r.monthly) + '</span>' },
        { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
      ], S.providers)) + '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' +
      panel('Adapter layer', kvList(S.providers.map(p => [p.name, '<span class="mono dim">' + esc(p.adapter) + '</span>']))) +
      panel('Multi-cloud policies', kvList([
        ['Primary provider', 'AWS (eu-west-1)'],
        ['AI / GPU workloads', 'Google Cloud + self-hosted H100'],
        ['Batch & workers', 'Hetzner (cost-optimized)'],
        ['Edge / CDN / WAF', 'Cloudflare'],
        ['Enterprise DR', 'Azure (westeurope)'],
        ['IaC coverage', '100% OpenTofu/Terraform'],
        ['Failover', badge('manual (Phase 2: automatic)', 'amber')],
        ['Compliance regions', '<span class="dim">EU data stays in EU regions</span>']
      ])) + '</div>';
  },

  deployments: function (S) {
    const d = S.deployments;
    return pageHead('Deployment Management', 'CI/CD, середовища та стратегії релізів: GitHub Actions, GitLab CI, Argo CD, blue-green та canary.') +
      panel('Environments', table([
        { key: 'name', label: 'Environment' },
        { key: 'branch', label: 'Branch', render: r => '<span class="mono">' + esc(r.branch) + '</span>' },
        { key: 'version', label: 'Version', render: r => '<span class="mono dim">' + esc(r.version) + '</span>' },
        { key: 'provider', label: 'Runs on', render: r => badge(r.provider, 'slate') },
        { key: 'autoDeploy', label: 'Auto deploy', render: r => r.autoDeploy ? badge('on', 'emerald') : badge('manual gate', 'amber') },
        { key: 'status', label: 'Status', render: r => statusBadge(r.status) }
      ], d.environments)) +
      '<div style="margin-top:16px">' + panel('Pipelines', table([
        { key: 'name', label: 'Pipeline', render: r => '<span class="mono">' + esc(r.name) + '</span>' },
        { key: 'tool', label: 'Tool' },
        { key: 'lastRun', label: 'Last run', align: 'right' },
        { key: 'duration', label: 'Duration', align: 'right' },
        { key: 'strategy', label: 'Strategy', render: r => badge(r.strategy, 'cyan') },
        { key: 'result', label: 'Result', render: r => statusBadge(r.result) }
      ], d.pipelines)) + '</div>' +
      '<div class="grid cols-2" style="margin-top:16px">' +
      panel('Release strategies', kvList([
        ['Blue-Green', '<span class="dim">production API tier</span>'],
        ['Canary', '<span class="dim">AI-моделі: 10% → 50% → 100%</span>'],
        ['Rolling', '<span class="dim">data pipeline, workers</span>'],
        ['Rollback policy', esc(d.rollback.policy)],
        ['Last rollback', esc(d.rollback.lastRollback) + ' (avg ' + esc(d.rollback.avgRollbackTime) + ')']
      ])) +
      panel('Environments compliance', kvList([
        ['Development', badge('ephemeral', 'slate')],
        ['Testing', badge('auto-tests + k6 load', 'cyan')],
        ['Staging', badge('production mirror', 'violet')],
        ['Production', badge('multi-region', 'emerald')],
        ['IaC drift check', badge('every 6h', 'emerald')]
      ])) + '</div>';
  }
};
