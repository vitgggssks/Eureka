'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 4173);
const HOST = '0.0.0.0';
const PUBLIC = path.join(__dirname, '..', '..');

function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function walk(seed, n, base, amp, min, max) {
  const r = rng(seed);
  const out = [];
  let v = base;
  for (let i = 0; i < n; i++) {
    v += (r() - 0.5) * amp;
    if (v < min) v = min + (min - v) * 0.4;
    if (v > max) v = max - (v - max) * 0.4;
    out.push(Math.round(v * 10) / 10);
  }
  return out;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

const r0 = rng(20261203);

const providers = [
  { id: 'aws', name: 'Amazon Web Services', kind: 'public', status: 'operational', role: 'primary', regions: ['us-east-1', 'eu-west-1', 'ap-southeast-1'], vms: 24, k8s: 2, databases: 7, storageTB: 182, share: 38, monthly: 11420, latencyMs: 21, adapter: 'aws-sdk v3', iac: 'OpenTofu' },
  { id: 'gcp', name: 'Google Cloud', kind: 'public', status: 'operational', role: 'ai-workloads', regions: ['europe-west4', 'us-central1'], vms: 12, k8s: 1, databases: 3, storageTB: 74, share: 21, monthly: 6380, latencyMs: 24, adapter: 'google-cloud-sdk', iac: 'OpenTofu' },
  { id: 'azure', name: 'Microsoft Azure', kind: 'public', status: 'operational', role: 'enterprise-dr', regions: ['westeurope', 'eastus'], vms: 9, k8s: 1, databases: 2, storageTB: 46, share: 15, monthly: 4210, latencyMs: 29, adapter: 'azure-sdk', iac: 'OpenTofu' },
  { id: 'cloudflare', name: 'Cloudflare', kind: 'edge', status: 'operational', role: 'cdn-waf-dns', regions: ['global-edge'], vms: 0, k8s: 0, databases: 1, storageTB: 12, share: 12, monthly: 2140, latencyMs: 9, adapter: 'cloudflare-api', iac: 'Terraform' },
  { id: 'hetzner', name: 'Hetzner Cloud', kind: 'public', status: 'operational', role: 'batch-workers', regions: ['fsn1', 'nbg1'], vms: 16, k8s: 1, databases: 1, storageTB: 38, share: 9, monthly: 1760, latencyMs: 18, adapter: 'hetzner-cloud', iac: 'OpenTofu' },
  { id: 'digitalocean', name: 'DigitalOcean', kind: 'public', status: 'degraded', role: 'dev-staging', regions: ['ams3', 'fra1'], vms: 6, k8s: 0, databases: 1, storageTB: 9, share: 5, monthly: 690, latencyMs: 26, adapter: 'godo', iac: 'OpenTofu' }
];

const instanceSpecs = [
  ['gda-api-01', 'c7g.2xlarge', 'aws', 'us-east-1', 8, 16, 'running', 'api-gateway'],
  ['gda-api-02', 'c7g.2xlarge', 'aws', 'us-east-1', 8, 16, 'running', 'api-gateway'],
  ['gda-search-01', 'm7g.4xlarge', 'aws', 'eu-west-1', 16, 64, 'running', 'search-engine'],
  ['gda-index-01', 'm7g.4xlarge', 'aws', 'eu-west-1', 16, 64, 'running', 'search-engine'],
  ['gda-embed-01', 'n2d-standard-32', 'gcp', 'europe-west4', 32, 128, 'running', 'ai-embeddings'],
  ['gda-rag-01', 'n2d-standard-16', 'gcp', 'europe-west4', 16, 64, 'running', 'rag-pipeline'],
  ['gda-worker-01', 'cax41', 'hetzner', 'fsn1', 16, 32, 'running', 'data-workers'],
  ['gda-worker-02', 'cax41', 'hetzner', 'fsn1', 16, 32, 'running', 'data-workers'],
  ['gda-worker-03', 'cax31', 'hetzner', 'nbg1', 8, 16, 'running', 'data-workers'],
  ['gda-etl-01', 'Standard_D8s_v5', 'azure', 'westeurope', 8, 32, 'running', 'data-warehouse'],
  ['gda-staging-01', 's-4vcpu-8gb', 'digitalocean', 'ams3', 4, 8, 'stopped', 'staging'],
  ['gda-ocr-01', 'cax41', 'hetzner', 'fsn1', 16, 32, 'running', 'ocr-workers']
];

const compute = {
  instances: instanceSpecs.map((s, i) => ({
    id: 'vm-' + String(i + 1).padStart(3, '0'),
    name: s[0], type: s[1], provider: s[2], region: s[3], vcpu: s[4], ramGB: s[5],
    status: s[6], role: s[7], cpu: Math.round(18 + r0() * 62), uptimeDays: Math.round(12 + r0() * 180),
    monthlyCost: Math.round(40 + s[4] * 14 + s[5] * 1.6)
  })),
  scalingGroups: [
    { name: 'api-servers', provider: 'aws', min: 2, max: 12, current: 4, targetCpu: 65, policy: 'cpu > 65% for 3m', status: 'healthy' },
    { name: 'search-workers', provider: 'aws', min: 2, max: 20, current: 6, targetCpu: 70, policy: 'queue depth > 5k', status: 'healthy' },
    { name: 'crawler-fleet', provider: 'hetzner', min: 4, max: 60, current: 18, targetCpu: 75, policy: 'queue depth > 12k + budget gate', status: 'scaling' },
    { name: 'ai-batch', provider: 'gcp', min: 0, max: 10, current: 3, targetCpu: 80, policy: 'gpu queue > 25', status: 'healthy' }
  ],
  loadBalancers: [
    { name: 'gda-edge-lb', provider: 'cloudflare', type: 'global-anycast', rps: 14200, health: 'healthy', targets: 8, p95: 118 },
    { name: 'gda-api-lb', provider: 'aws', type: 'application', rps: 5400, health: 'healthy', targets: 6, p95: 96 },
    { name: 'gda-internal-lb', provider: 'gcp', type: 'internal', rps: 2100, health: 'healthy', targets: 4, p95: 41 }
  ],
  functions: [
    { name: 'webhook-dispatcher', runtime: 'nodejs20', invocations24h: 412000, p95: 38, errors: 0.02, provider: 'aws' },
    { name: 'pdf-extract', runtime: 'python3.12', invocations24h: 88400, p95: 210, errors: 0.11, provider: 'aws' },
    { name: 'image-ocr-lite', runtime: 'python3.12', invocations24h: 61200, p95: 340, errors: 0.07, provider: 'gcp' },
    { name: 'billing-meter', runtime: 'go1.22', invocations24h: 1240000, p95: 12, errors: 0.01, provider: 'aws' },
    { name: 'embed-batch', runtime: 'python3.12', invocations24h: 34800, p95: 520, errors: 0.04, provider: 'gcp' }
  ]
};

const gpu = {
  nodes: [
    { name: 'gpu-a100-01', provider: 'gcp', model: 'NVIDIA A100 80GB', gpus: 4, vramGB: 320, util: 71, temp: 64, jobs: 3, status: 'running', hourly: 11.2 },
    { name: 'gpu-a100-02', provider: 'gcp', model: 'NVIDIA A100 80GB', gpus: 4, vramGB: 320, util: 58, temp: 61, jobs: 2, status: 'running', hourly: 11.2 },
    { name: 'gpu-h100-01', provider: 'aws', model: 'NVIDIA H100 80GB', gpus: 8, vramGB: 640, util: 84, temp: 72, jobs: 5, status: 'running', hourly: 27.4 },
    { name: 'gpu-l40s-01', provider: 'hetzner', model: 'NVIDIA L40S 48GB', gpus: 2, vramGB: 96, util: 39, temp: 55, jobs: 1, status: 'running', hourly: 3.1 }
  ],
  jobs: [
    { id: 'job-8841', model: 'llama-3.1-70b', type: 'inference', progress: 78, eta: '12m', gpu: 'gpu-h100-01', priority: 'high' },
    { id: 'job-8842', model: 'gda-embed-v2', type: 'embedding-batch', progress: 44, eta: '31m', gpu: 'gpu-a100-01', priority: 'normal' },
    { id: 'job-8843', model: 'gda-ranker-v4', type: 'fine-tune', progress: 21, eta: '2h 14m', gpu: 'gpu-a100-02', priority: 'normal' },
    { id: 'job-8844', model: 'whisper-large-v3', type: 'transcription', progress: 92, eta: '4m', gpu: 'gpu-l40s-01', priority: 'low' }
  ]
};

const storage = {
  buckets: [
    { name: 'gda-raw-data', provider: 'aws', type: 'object', usedTB: 82.4, quotaTB: 200, objects: 184000000, class: 'standard', monthly: 1920 },
    { name: 'gda-documents', provider: 'aws', type: 'document', usedTB: 34.1, quotaTB: 80, objects: 42600000, class: 'standard', monthly: 880 },
    { name: 'gda-media', provider: 'gcp', type: 'video-image', usedTB: 51.8, quotaTB: 120, objects: 9100000, class: 'nearline', monthly: 640 },
    { name: 'gda-backups', provider: 'azure', type: 'backup', usedTB: 27.6, quotaTB: 60, objects: 320000, class: 'cool', monthly: 310 },
    { name: 'gda-archive', provider: 'hetzner', type: 'archive', usedTB: 44.2, quotaTB: 200, objects: 62000000, class: 'cold', monthly: 120 },
    { name: 'gda-vector-store', provider: 'aws', type: 'vector', usedTB: 8.9, quotaTB: 20, objects: 2400000000, class: 'standard', monthly: 460 }
  ],
  volumes: [
    { name: 'pg-primary-vol', provider: 'aws', type: 'block-ssd', usedTB: 3.2, quotaTB: 6, iops: 12000, status: 'healthy' },
    { name: 'opensearch-vol-1', provider: 'aws', type: 'block-nvme', usedTB: 6.8, quotaTB: 10, iops: 26000, status: 'healthy' },
    { name: 'redis-vol', provider: 'gcp', type: 'block-ssd', usedTB: 0.4, quotaTB: 1, iops: 8000, status: 'healthy' }
  ]
};

const databases = {
  clusters: [
    { name: 'gda-postgres-primary', engine: 'PostgreSQL 16', provider: 'aws', role: 'primary', sizeGB: 3240, connections: 412, qps: 9400, p95ms: 4.2, replication: 'sync 2 replicas', status: 'healthy' },
    { name: 'gda-postgres-analytics', engine: 'PostgreSQL 16', provider: 'aws', role: 'replica', sizeGB: 2980, connections: 96, qps: 3100, p95ms: 8.6, replication: 'async', status: 'healthy' },
    { name: 'gda-tenant-eu-core', engine: 'PostgreSQL 16', provider: 'azure', role: 'tenant-dedicated', sizeGB: 410, connections: 88, qps: 1240, p95ms: 3.1, replication: 'sync', status: 'healthy' },
    { name: 'gda-redis-cluster', engine: 'Redis 7.2', provider: 'gcp', role: 'cache-queue', sizeGB: 96, connections: 1840, qps: 62000, p95ms: 0.6, replication: 'cluster 6 nodes', status: 'healthy' },
    { name: 'gda-opensearch', engine: 'OpenSearch 2.13', provider: 'aws', role: 'search-index', sizeGB: 6800, connections: 240, qps: 18400, p95ms: 12.4, replication: '3 AZ', status: 'healthy' },
    { name: 'gda-vector-db', engine: 'pgvector + Qdrant', provider: 'aws', role: 'embeddings', sizeGB: 890, connections: 320, qps: 14200, p95ms: 6.8, replication: 'sharded 8', status: 'healthy' },
    { name: 'gda-timeseries', engine: 'TimescaleDB', provider: 'hetzner', role: 'metrics', sizeGB: 620, connections: 64, qps: 8800, p95ms: 2.9, replication: 'streaming', status: 'healthy' },
    { name: 'gda-warehouse', engine: 'Snowflake-compatible', provider: 'gcp', role: 'data-warehouse', sizeGB: 14200, connections: 42, qps: 320, p95ms: 210, replication: 'multi-region', status: 'healthy' }
  ]
};

const network = {
  cdn: { poPs: 218, hitRatio: 94.2, bandwidthTbps: 3.8, requests24h: 842000000, p95ms: 22, provider: 'cloudflare' },
  dns: [
    { zone: 'globaldiscovery.ai', provider: 'cloudflare', records: 84, dnssec: true, queries24h: 42000000 },
    { zone: 'api.globaldiscovery.ai', provider: 'cloudflare', records: 22, dnssec: true, queries24h: 18000000 },
    { zone: 'gda.cloud', provider: 'route53', records: 46, dnssec: true, queries24h: 6200000 }
  ],
  gateway: { routes: 148, rps: 19600, p95ms: 74, errorRate: 0.06, rateLimited24h: 12840, keys: 2410 },
  waf: { rulesets: 6, blocked24h: 48200, challenged24h: 12400, mode: 'simulate+block', owasp: true },
  ddos: { events7d: 3, mitigated: 3, peakGbps: 42.4, autoMitigation: true },
  vpn: [
    { name: 'aws-gcp-backbone', type: 'IPsec', status: 'up', throughput: '2.4 Gbps', peers: 2 },
    { name: 'azure-hq-link', type: 'ExpressRoute', status: 'up', throughput: '1.0 Gbps', peers: 1 },
    { name: 'admin-wireguard', type: 'WireGuard', status: 'up', throughput: '320 Mbps', peers: 14 }
  ]
};

const kubernetes = {
  clusters: [
    { name: 'gda-prod-eu', provider: 'aws', version: '1.30', nodes: 18, pods: 412, cpu: 62, ram: 58, status: 'healthy', ingress: 'nginx + cloudflare' },
    { name: 'gda-prod-us', provider: 'aws', version: '1.30', nodes: 12, pods: 268, cpu: 54, ram: 61, status: 'healthy', ingress: 'nginx + cloudflare' },
    { name: 'gda-ai-gpu', provider: 'gcp', version: '1.29', nodes: 6, pods: 42, cpu: 48, ram: 66, status: 'healthy', ingress: 'gke' },
    { name: 'gda-workers', provider: 'hetzner', version: '1.30', nodes: 10, pods: 186, cpu: 71, ram: 52, status: 'healthy', ingress: 'traefik' },
    { name: 'gda-staging', provider: 'digitalocean', version: '1.29', nodes: 3, pods: 48, cpu: 22, ram: 34, status: 'maintenance', ingress: 'nginx' }
  ],
  namespaces: [
    { name: 'gateway', pods: 34, deployments: 8, cpu: 28, ram: 22 },
    { name: 'search', pods: 52, deployments: 11, cpu: 46, ram: 51 },
    { name: 'ai-runtime', pods: 28, deployments: 7, cpu: 62, ram: 71 },
    { name: 'data-pipeline', pods: 96, deployments: 18, cpu: 58, ram: 44 },
    { name: 'billing', pods: 18, deployments: 5, cpu: 12, ram: 14 },
    { name: 'observability', pods: 24, deployments: 9, cpu: 18, ram: 26 }
  ]
};

const registry = {
  images: [
    { repo: 'gda/api-gateway', tag: 'v4.12.2', sizeMB: 184, pulls24h: 12400, scanned: true, signed: true, pushed: '2h ago' },
    { repo: 'gda/search-worker', tag: 'v2.8.0', sizeMB: 262, pulls24h: 8100, scanned: true, signed: true, pushed: '1d ago' },
    { repo: 'gda/ai-router', tag: 'v1.14.3', sizeMB: 340, pulls24h: 6400, scanned: true, signed: true, pushed: '6h ago' },
    { repo: 'gda/crawler', tag: 'v3.2.1', sizeMB: 298, pulls24h: 21200, scanned: true, signed: true, pushed: '3d ago' },
    { repo: 'gda/billing-engine', tag: 'v1.9.0', sizeMB: 122, pulls24h: 2200, scanned: true, signed: true, pushed: '5d ago' }
  ]
};

const apiMgmt = {
  products: [
    { name: 'Discovery Search API', version: 'v1', calls24h: 4820000, p95: 112, errorRate: 0.04, planAccess: 'STARTER+' },
    { name: 'Deep Discovery API', version: 'v1', calls24h: 486000, p95: 840, errorRate: 0.09, planAccess: 'PROFESSIONAL+' },
    { name: 'AI Gateway API', version: 'v2', calls24h: 1240000, p95: 320, errorRate: 0.06, planAccess: 'PROFESSIONAL+' },
    { name: 'Entity & Contact API', version: 'v1', calls24h: 218000, p95: 96, errorRate: 0.02, planAccess: 'BUSINESS+' },
    { name: 'Analytics API', version: 'v1', calls24h: 96000, p95: 210, errorRate: 0.03, planAccess: 'BUSINESS+' }
  ],
  rateLimits: [
    { tier: 'FREE', rpm: 10, rpd: 500, burst: 20 },
    { tier: 'STARTER', rpm: 60, rpd: 10000, burst: 120 },
    { tier: 'PROFESSIONAL', rpm: 300, rpd: 120000, burst: 600 },
    { tier: 'BUSINESS', rpm: 1200, rpd: 800000, burst: 2400 },
    { tier: 'ENTERPRISE', rpm: 'custom', rpd: 'custom', burst: 'custom' }
  ]
};

const security = {
  iam: { users: 18420, orgs: 2140, roles: 18, policies: 46, mfaCoverage: 87.4, ssoOrgs: 62, serviceAccounts: 84 },
  audit: [
    { ts: '2 min ago', actor: 'admin@globaldiscovery.ai', action: 'policy.update', target: 'rbac/tenant-admin', ip: '10.24.8.2', result: 'success' },
    { ts: '11 min ago', actor: 'svc-deployer', action: 'secret.rotate', target: 'prod/stripe-key', ip: '10.24.3.11', result: 'success' },
    { ts: '26 min ago', actor: 'ops@globaldiscovery.ai', action: 'mfa.disable', target: 'user-8841', ip: '10.24.8.7', result: 'denied' },
    { ts: '48 min ago', actor: 'tenant:quantum-labs', action: 'api-key.create', target: 'key-prod-02', ip: '203.0.113.24', result: 'success' },
    { ts: '1h ago', actor: 'svc-scanner', action: 'vuln.scan', target: 'registry/gda/api-gateway', ip: '10.24.5.4', result: 'success' }
  ],
  threats: [
    { severity: 'medium', type: 'credential-stuffing', source: 'AS14061', blocked: 2840, status: 'mitigated', time: '3h ago' },
    { severity: 'low', type: 'sql-injection-probe', source: 'AS4134', blocked: 184, status: 'mitigated', time: '8h ago' },
    { severity: 'high', type: 'api-abuse-burst', source: 'AS9009', blocked: 12400, status: 'mitigated', time: '1d ago' }
  ],
  secrets: { total: 284, rotated30d: 96, overdue: 4, vault: 'AWS Secrets Manager + SOPS' }
};

const backup = {
  jobs: [
    { name: 'postgres-pitr', schedule: 'continuous', lastRun: '2 min ago', rpo: '5 min', rto: '15 min', retention: '35 days', status: 'ok' },
    { name: 'opensearch-snapshot', schedule: 'every 6h', lastRun: '3h ago', rpo: '6 h', rto: '2 h', retention: '30 days', status: 'ok' },
    { name: 'object-storage-replica', schedule: 'continuous', lastRun: 'live', rpo: '~0', rto: '1 h', retention: '90 days', status: 'ok' },
    { name: 'tenant-dedicated-dbs', schedule: 'every 1h', lastRun: '22 min ago', rpo: '1 h', rto: '30 min', retention: '60 days', status: 'ok' },
    { name: 'full-platform-backup', schedule: 'daily 02:00 UTC', lastRun: '11h ago', rpo: '24 h', rto: '6 h', retention: '1 year', status: 'ok' }
  ],
  dr: { strategy: 'multi-region active-passive', regions: ['eu-west-1 (primary)', 'us-east-1 (failover)', 'westeurope (archive)'], lastFailoverTest: '12 days ago', testResult: 'RTO 11m / RPO 3m', coverage: '99.97%' },
  restorePoints: 1428
};

const monitoring = {
  alerts: [
    { severity: 'warning', title: 'GPU queue depth above threshold', service: 'ai-runtime', time: '6 min ago', state: 'firing', value: '27 jobs' },
    { severity: 'info', title: 'Autoscaling: crawler-fleet 12 -> 18 nodes', service: 'data-pipeline', time: '18 min ago', state: 'resolved', value: '+6 nodes' },
    { severity: 'warning', title: 'DigitalOcean adapter latency elevated', service: 'cloud-control', time: '42 min ago', state: 'firing', value: 'p95 214ms' },
    { severity: 'critical', title: 'DDoS burst mitigated at edge', service: 'network', time: '1d ago', state: 'resolved', value: '42.4 Gbps peak' }
  ],
  rules: [
    { name: 'api-p95-high', query: 'histogram_quantile(0.95, api_latency) > 250ms', window: '5m', severity: 'critical' },
    { name: 'queue-lag-high', query: 'kafka_consumer_lag > 50000', window: '10m', severity: 'warning' },
    { name: 'gpu-util-low', query: 'gpu_util < 20% for 2h', window: '2h', severity: 'cost' },
    { name: 'error-rate-high', query: 'http_5xx_rate > 1%', window: '5m', severity: 'critical' }
  ],
  stack: ['Prometheus', 'Grafana', 'OpenTelemetry', 'Loki', 'Tempo', 'Sentry']
};

const logLevels = ['INFO', 'INFO', 'INFO', 'WARN', 'ERROR', 'DEBUG'];
const logServices = ['api-gateway', 'ai-router', 'search-index', 'crawler-fleet', 'billing-engine', 'tenant-manager', 'edge-waf', 'data-pipeline'];
const logMessages = [
  'request completed status=200 route=/v1/search',
  'llm route selected model=llama-3.1-70b reason=cost+latency',
  'document indexed doc_id=8f2a.. shards=3',
  'crawler batch committed pages=1240 dedup=18%',
  'usage metered tenant=quantum-labs units=420',
  'autoscale decision group=crawler-fleet delta=+2',
  'rate limit applied key=gda_live_8x.. tier=PROFESSIONAL',
  'embedding batch persisted vectors=18400',
  'waf rule matched id=100942 action=block',
  'backup checkpoint written wal=0/4F2A9C',
  'webhook delivered endpoint=hooks.customer.io status=200',
  'token budget check tenant=helios-ventures remaining=18%'
];
const logs = [];
{
  const rl = rng(77);
  for (let i = 0; i < 60; i++) {
    logs.push({
      ts: new Date(Date.now() - i * 47000).toISOString(),
      level: logLevels[Math.floor(rl() * logLevels.length)],
      service: logServices[Math.floor(rl() * logServices.length)],
      message: logMessages[Math.floor(rl() * logMessages.length)]
    });
  }
}

const costs = {
  monthTotal: 31840,
  monthForecast: 34210,
  lastMonth: 29620,
  byProvider: providers.map(p => ({ label: p.name, value: p.monthly, color: p.id })),
  byCategory: [
    { label: 'Compute', value: 11240, color: '#6366f1' },
    { label: 'GPU / AI', value: 8420, color: '#a78bfa' },
    { label: 'Storage', value: 4330, color: '#22d3ee' },
    { label: 'Database', value: 3980, color: '#34d399' },
    { label: 'Network / CDN', value: 2460, color: '#fbbf24' },
    { label: 'Observability', value: 1410, color: '#fb7185' }
  ],
  series: walk(101, 30, 28600, 1400, 24000, 36000),
  unitEconomics: [
    { label: 'Cost per 1K searches', value: '$0.42', trend: '-6%' },
    { label: 'Cost per AI task', value: '$0.018', trend: '-11%' },
    { label: 'Cost per API request', value: '$0.00021', trend: '-3%' },
    { label: 'Cost per indexed document', value: '$0.00034', trend: '-8%' },
    { label: 'Cost per 1M pages processed', value: '$6.20', trend: '-14%' },
    { label: 'Avg cost per tenant / month', value: '$14.88', trend: '-5%' }
  ],
  recommendations: [
    { title: 'Shift batch embeddings to spot A100 pool', saving: '$1,240/mo', confidence: 'high', status: 'auto-apply allowed' },
    { title: 'Downsize staging nodes off-hours', saving: '$420/mo', confidence: 'high', status: 'auto-applied' },
    { title: 'Move cold objects to archive tier', saving: '$310/mo', confidence: 'medium', status: 'pending approval' },
    { title: 'Reserve 1yr compute savings plan (30% usage)', saving: '$2,180/mo', confidence: 'medium', status: 'pending approval' }
  ]
};

const allocation = {
  quotas: [
    { tenant: 'NovaCore Industries', plan: 'ENTERPRISE', cpu: '640 vCPU', gpu: '8 GPUs', storage: '42 TB', api: 'unlimited', used: 68 },
    { tenant: 'Quantum Labs', plan: 'BUSINESS', cpu: '180 vCPU', gpu: '2 GPUs', storage: '8 TB', api: '800K/day', used: 74 },
    { tenant: 'Skyline University', plan: 'ENTERPRISE', cpu: '320 vCPU', gpu: '4 GPUs', storage: '18 TB', api: 'unlimited', used: 52 },
    { tenant: 'Helios Ventures', plan: 'PROFESSIONAL', cpu: '48 vCPU', gpu: '—', storage: '2 TB', api: '120K/day', used: 41 },
    { tenant: 'Atlas Analytics', plan: 'BUSINESS', cpu: '120 vCPU', gpu: '1 GPU', storage: '6 TB', api: '800K/day', used: 88 }
  ]
};

const deployments = {
  environments: [
    { name: 'Development', branch: 'develop', version: 'v4.13.0-dev.24', status: 'healthy', autoDeploy: true, provider: 'digitalocean' },
    { name: 'Testing', branch: 'release/*', version: 'v4.12.3-rc.2', status: 'healthy', autoDeploy: true, provider: 'digitalocean' },
    { name: 'Staging', branch: 'main', version: 'v4.12.2', status: 'healthy', autoDeploy: true, provider: 'aws' },
    { name: 'Production', branch: 'main', version: 'v4.12.2', status: 'healthy', autoDeploy: false, provider: 'aws + gcp' }
  ],
  pipelines: [
    { name: 'platform-monorepo', tool: 'GitHub Actions', lastRun: '14 min ago', duration: '8m 42s', result: 'success', strategy: 'blue-green' },
    { name: 'ai-model-deploy', tool: 'Argo CD', lastRun: '2h ago', duration: '12m 05s', result: 'success', strategy: 'canary 10% -> 100%' },
    { name: 'infra-tofu-plan', tool: 'GitHub Actions', lastRun: '42 min ago', duration: '3m 18s', result: 'success', strategy: 'plan + apply' },
    { name: 'data-pipeline', tool: 'GitLab CI', lastRun: '1h ago', duration: '6m 51s', result: 'failed', strategy: 'rolling', note: 'flaky test retried' }
  ],
  rollback: { policy: 'automatic on SLO breach', lastRollback: '6 days ago', avgRollbackTime: '2m 40s' }
};

const plans = [
  {
    id: 'free', name: 'FREE', price: 0, annual: 0,
    features: ['Limited search', 'Basic AI features', 'Limited results', 'Personal dashboard'],
    limits: { searches: '50/mo', aiTasks: '20/mo', apiCalls: '—', seats: 1, storage: '100 MB', support: 'Community' },
    sla: '—'
  },
  {
    id: 'starter', name: 'STARTER', price: 49, annual: 490,
    features: ['Extended search', 'More AI queries', 'Saved results', 'Basic analytics'],
    limits: { searches: '5,000/mo', aiTasks: '500/mo', apiCalls: '10K/mo', seats: 3, storage: '5 GB', support: 'Email' },
    sla: '99.5%'
  },
  {
    id: 'professional', name: 'PROFESSIONAL', price: 249, annual: 2490,
    features: ['Deep Discovery', 'AI analytics', 'Continuous monitoring', 'Contact module', 'CRM', 'Data export'],
    limits: { searches: '50,000/mo', aiTasks: '10,000/mo', apiCalls: '120K/mo', seats: 10, storage: '100 GB', support: 'Priority' },
    sla: '99.9%'
  },
  {
    id: 'business', name: 'BUSINESS', price: 999, annual: 9990,
    features: ['Team workspace', 'Access management', 'Advanced analytics', 'API access', 'Automations', 'Integrations'],
    limits: { searches: '250,000/mo', aiTasks: '60,000/mo', apiCalls: '800K/mo', seats: 50, storage: '1 TB', support: '24/7 chat' },
    sla: '99.95%'
  },
  {
    id: 'enterprise', name: 'ENTERPRISE', price: 'custom', annual: 'custom',
    features: ['Custom quotas', 'Private workspaces', 'Dedicated infrastructure', 'SSO', 'Audit logs', 'SLA', 'White label', 'Private API', 'Dedicated cloud environment'],
    limits: { searches: 'custom', aiTasks: 'custom', apiCalls: 'custom', seats: 'unlimited', storage: 'custom', support: 'Dedicated TAM' },
    sla: '99.99%'
  }
];

const tenants = [
  { id: 't-1001', name: 'Helios Ventures', type: 'Venture Capital Fund', plan: 'PROFESSIONAL', seats: 8, mrr: 249, searches: 38400, aiTasks: 7200, apiCalls: 84000, storageGB: 42, status: 'active', region: 'eu-west-1', isolation: 'shared-schema', domain: 'helios.gda.cloud', since: '2025-03-11' },
  { id: 't-1002', name: 'NovaCore Industries', type: 'Corporation', plan: 'ENTERPRISE', seats: 340, mrr: 8400, searches: 684000, aiTasks: 128000, apiCalls: 2400000, storageGB: 8420, status: 'active', region: 'us-east-1', isolation: 'dedicated-database', domain: 'discovery.novacore.com', since: '2024-09-02' },
  { id: 't-1003', name: 'Quantum Labs', type: 'Research Institution', plan: 'BUSINESS', seats: 46, mrr: 999, searches: 214000, aiTasks: 46000, apiCalls: 640000, storageGB: 1240, status: 'active', region: 'eu-west-1', isolation: 'schema-per-tenant', domain: 'quantum.gda.cloud', since: '2025-01-19' },
  { id: 't-1004', name: 'Skyline University', type: 'University', plan: 'ENTERPRISE', seats: 1240, mrr: 6200, searches: 920000, aiTasks: 86000, apiCalls: 1800000, storageGB: 12400, status: 'active', region: 'europe-west4', isolation: 'dedicated-database', domain: 'research.skyline.edu', since: '2024-11-27' },
  { id: 't-1005', name: 'Orbit Startup Studio', type: 'Startup', plan: 'STARTER', seats: 3, mrr: 49, searches: 4100, aiTasks: 380, apiCalls: 8400, storageGB: 3, status: 'active', region: 'eu-west-1', isolation: 'shared-schema', domain: 'orbit.gda.cloud', since: '2025-08-14' },
  { id: 't-1006', name: 'Meridian Capital', type: 'Investor', plan: 'ENTERPRISE', seats: 24, mrr: 3800, searches: 92000, aiTasks: 21000, apiCalls: 420000, storageGB: 620, status: 'active', region: 'us-east-1', isolation: 'dedicated-database', domain: 'insights.meridian.fund', since: '2025-02-06' },
  { id: 't-1007', name: 'Atlas Analytics', type: 'Company', plan: 'BUSINESS', seats: 28, mrr: 999, searches: 186000, aiTasks: 32000, apiCalls: 720000, storageGB: 410, status: 'active', region: 'eu-west-1', isolation: 'schema-per-tenant', domain: 'atlas.gda.cloud', since: '2025-05-21' },
  { id: 't-1008', name: 'Ministry of Digital Economy', type: 'Government Organization', plan: 'ENTERPRISE', seats: 86, mrr: 5400, searches: 242000, aiTasks: 41000, apiCalls: 980000, storageGB: 3200, status: 'active', region: 'eu-central', isolation: 'dedicated-database + private network', domain: 'digital.gov-example.org', since: '2024-12-03' },
  { id: 't-1009', name: 'BrightPath AI', type: 'Startup', plan: 'PROFESSIONAL', seats: 6, mrr: 249, searches: 22400, aiTasks: 9800, apiCalls: 110000, storageGB: 28, status: 'trial', region: 'us-east-1', isolation: 'shared-schema', domain: 'brightpath.gda.cloud', since: '2025-11-02' },
  { id: 't-1010', name: 'Elena Marchetti', type: 'Individual', plan: 'FREE', seats: 1, mrr: 0, searches: 38, aiTasks: 12, apiCalls: 0, storageGB: 0.08, status: 'active', region: 'eu-west-1', isolation: 'shared-schema', domain: '—', since: '2025-10-18' }
];

const billing = {
  plans,
  revenue: { mrr: 148200, arr: 1778400, arpu: 69.2, nrr: 118, churn: 1.8, newMrr: 12400, expansionMrr: 6800 },
  distribution: [
    { label: 'FREE', value: 1240, color: '#94a3b8' },
    { label: 'STARTER', value: 620, color: '#22d3ee' },
    { label: 'PROFESSIONAL', value: 284, color: '#6366f1' },
    { label: 'BUSINESS', value: 96, color: '#a78bfa' },
    { label: 'ENTERPRISE', value: 34, color: '#34d399' }
  ],
  credits: [
    { name: 'AI Credits', unit: 'per 1K tokens', pool: '2.4B tokens', consumed: '61%', rollover: true },
    { name: 'API Credits', unit: 'per 10K calls', pool: '480M calls', consumed: '44%', rollover: true },
    { name: 'Search Credits', unit: 'per 1K searches', pool: '1.8B searches', consumed: '52%', rollover: true },
    { name: 'Storage Credits', unit: 'per TB-month', pool: '240 TB', consumed: '68%', rollover: false }
  ],
  meteringPipeline: ['event ingestion (Kafka) -> usage aggregation (Flink) -> rating engine -> invoice (Stripe) -> revenue recognition'],
  gateways: [
    { name: 'Stripe', coverage: 'global', methods: 'card, SEPA, ACH, iDEAL', status: 'connected' },
    { name: 'LiqPay', coverage: 'UA', methods: 'card, Apple Pay', status: 'connected' },
    { name: 'Wire transfer', coverage: 'enterprise', methods: 'SWIFT/IBAN', status: 'manual' }
  ],
  invoices: [
    { id: 'INV-2026-11841', tenant: 'NovaCore Industries', amount: 8400, status: 'paid', date: '2026-12-01' },
    { id: 'INV-2026-11840', tenant: 'Skyline University', amount: 6200, status: 'paid', date: '2026-12-01' },
    { id: 'INV-2026-11839', tenant: 'Ministry of Digital Economy', amount: 5400, status: 'pending', date: '2026-12-01' },
    { id: 'INV-2026-11838', tenant: 'Meridian Capital', amount: 3800, status: 'paid', date: '2026-12-01' },
    { id: 'INV-2026-11837', tenant: 'Quantum Labs', amount: 999, status: 'paid', date: '2026-12-01' }
  ]
};

const ai = {
  models: [
    { name: 'gda-llama-3.1-70b', provider: 'self-hosted (H100)', modality: 'chat/reasoning', p50ms: 420, costIn: 0.28, costOut: 0.42, tpm: 420000, success: 99.8, share: 38, status: 'healthy' },
    { name: 'gpt-4o', provider: 'OpenAI API', modality: 'multimodal', p50ms: 610, costIn: 2.5, costOut: 10.0, tpm: 180000, success: 99.6, share: 22, status: 'healthy' },
    { name: 'claude-sonnet', provider: 'Anthropic API', modality: 'long-context', p50ms: 540, costIn: 3.0, costOut: 15.0, tpm: 120000, success: 99.7, share: 16, status: 'healthy' },
    { name: 'gda-embed-v2', provider: 'self-hosted (L40S)', modality: 'embeddings', p50ms: 18, costIn: 0.01, costOut: 0, tpm: 2400000, success: 99.9, share: 18, status: 'healthy' },
    { name: 'gda-ranker-v4', provider: 'self-hosted (CPU+GPU)', modality: 'reranking', p50ms: 24, costIn: 0.02, costOut: 0, tpm: 820000, success: 99.9, share: 6, status: 'healthy' }
  ],
  routing: {
    policy: 'weighted multi-objective: quality 40% / cost 35% / latency 25%',
    fallbacks: 'automatic, 3 tiers',
    cacheHitRatio: 31.4,
    burstMode: 'enabled (queue-aware)',
    budgetGuard: 'per-tenant token budget + hard caps'
  },
  usage: {
    tokens24h: 2140000000, cost24h: 412.8, savedByRouting: 1240, tasks24h: 842000,
    seriesTokens: walk(301, 30, 1900, 260, 1300, 2500).map(v => Math.round(v)),
    queue: [
      { name: 'ai-inference-high', depth: 8, rate: '240/s', workers: 12, sla: '< 2s' },
      { name: 'ai-inference-batch', depth: 1240, rate: '84/s', workers: 24, sla: '< 5m' },
      { name: 'embedding-jobs', depth: 4200, rate: '320/s', workers: 18, sla: '< 2m' },
      { name: 'fine-tune-jobs', depth: 3, rate: '0.2/s', workers: 2, sla: 'best-effort' }
    ]
  },
  rag: { vectorStore: 'Qdrant + pgvector', documents: 2400000000, collections: 42, recall: 0.94, p95ms: 180, pipeline: 'ingest -> chunk -> embed -> index -> retrieve -> rerank' }
};

const dataFleet = {
  workers: [
    { name: 'data-collection', count: 42, queue: 18400, throughput: '24K/min', lag: '3s', autoscale: 'queue+cpu', status: 'healthy' },
    { name: 'web-crawling', count: 64, queue: 42800, throughput: '18K pages/min', lag: '12s', autoscale: 'queue+budget', status: 'scaling' },
    { name: 'search-api', count: 28, queue: 2400, throughput: '12K req/min', lag: '1s', autoscale: 'rps', status: 'healthy' },
    { name: 'news-processing', count: 18, queue: 6200, throughput: '8K art/min', lag: '8s', autoscale: 'queue', status: 'healthy' },
    { name: 'document-processing', count: 24, queue: 12400, throughput: '4K docs/min', lag: '22s', autoscale: 'queue', status: 'healthy' },
    { name: 'ocr', count: 12, queue: 3400, throughput: '1.2K pages/min', lag: '34s', autoscale: 'gpu-queue', status: 'healthy' },
    { name: 'translation', count: 10, queue: 1800, throughput: '6K seg/min', lag: '5s', autoscale: 'queue', status: 'healthy' },
    { name: 'ai-classification', count: 16, queue: 9400, throughput: '14K items/min', lag: '18s', autoscale: 'queue', status: 'healthy' },
    { name: 'entity-extraction', count: 14, queue: 7200, throughput: '11K items/min', lag: '15s', autoscale: 'queue', status: 'healthy' },
    { name: 'deduplication', count: 8, queue: 2400, throughput: '22K items/min', lag: '4s', autoscale: 'queue', status: 'healthy' },
    { name: 'embedding', count: 18, queue: 14200, throughput: '48K vec/min', lag: '9s', autoscale: 'gpu-queue', status: 'healthy' },
    { name: 'indexing', count: 12, queue: 5200, throughput: '32K docs/min', lag: '6s', autoscale: 'queue', status: 'healthy' }
  ],
  bus: { technology: 'Redpanda (Kafka API)', topics: 84, partitions: 1240, retention: '7 days', throughput: '1.2 GB/s' },
  orchestration: 'Kubernetes HPA + KEDA, budget-aware scaling policy',
  storageTarget: 'S3-compatible object storage -> OpenSearch + vector DB + warehouse'
};

const developer = {
  keys: [
    { name: 'production-web', prefix: 'gda_live_8x4k…', tenant: 'NovaCore Industries', scopes: ['search:read', 'ai:call'], calls24h: 842000, status: 'active', created: '2025-04-02' },
    { name: 'analytics-etl', prefix: 'gda_live_2m9p…', tenant: 'Quantum Labs', scopes: ['analytics:read'], calls24h: 64000, status: 'active', created: '2025-06-18' },
    { name: 'staging-tests', prefix: 'gda_test_7q1z…', tenant: 'internal', scopes: ['search:read', 'ai:call', 'billing:read'], calls24h: 4200, status: 'active', created: '2026-01-11' },
    { name: 'legacy-import', prefix: 'gda_live_5b3t…', tenant: 'Atlas Analytics', scopes: ['search:read'], calls24h: 0, status: 'revoked', created: '2024-11-30' }
  ],
  sdks: [
    { lang: 'JavaScript', pkg: '@globaldiscovery/sdk', version: '2.4.1', installs: '18.2K/mo' },
    { lang: 'TypeScript', pkg: '@globaldiscovery/sdk', version: '2.4.1', installs: '24.6K/mo' },
    { lang: 'Python', pkg: 'globaldiscovery', version: '2.3.0', installs: '31.4K/mo' },
    { lang: 'Java', pkg: 'ai.gda:client', version: '1.9.2', installs: '6.8K/mo' },
    { lang: 'PHP', pkg: 'gda/globaldiscovery', version: '1.4.0', installs: '3.2K/mo' },
    { lang: 'Go', pkg: 'github.com/gda/sdk-go', version: '1.6.1', installs: '9.1K/mo' }
  ],
  webhooks: [
    { event: 'search.completed', endpoints: 84, deliveries24h: 124000, success: 99.8 },
    { event: 'ai.task.finished', endpoints: 62, deliveries24h: 88000, success: 99.9 },
    { event: 'tenant.usage.threshold', endpoints: 48, deliveries24h: 2400, success: 100 },
    { event: 'billing.invoice.paid', endpoints: 32, deliveries24h: 320, success: 100 }
  ],
  graphql: { enabled: true, queries24h: 184000, p95: 84, depthLimit: 8 },
  sandbox: { enabled: true, url: 'sandbox.api.gda.cloud', keys: 240, rateLimit: '60 rpm' },
  docs: ['REST reference', 'GraphQL schema', 'Webhooks guide', 'SDK guides (6 languages)', 'Quickstart', 'Postman collection', 'OpenAPI 3.1 spec']
};

const admin = {
  services: [
    { name: 'API Gateway', status: 'operational', uptime: '99.98%', p95: 74 },
    { name: 'Search Engine', status: 'operational', uptime: '99.96%', p95: 112 },
    { name: 'AI Gateway', status: 'operational', uptime: '99.94%', p95: 320 },
    { name: 'Billing Engine', status: 'operational', uptime: '99.99%', p95: 42 },
    { name: 'Data Pipeline', status: 'operational', uptime: '99.91%', p95: 210 },
    { name: 'Tenant Manager', status: 'operational', uptime: '99.99%', p95: 28 },
    { name: 'Cloud Control Adapters', status: 'degraded', uptime: '99.62%', p95: 214 }
  ],
  featureFlags: [
    { key: 'ai.agents.runtime', state: 'on', rollout: '100%', segment: 'PROFESSIONAL+' },
    { key: 'search.deep-discovery-v2', state: 'on', rollout: '40%', segment: 'beta tenants' },
    { key: 'billing.usage-based-v2', state: 'on', rollout: '100%', segment: 'all' },
    { key: 'graphql.public', state: 'on', rollout: '100%', segment: 'BUSINESS+' },
    { key: 'multi-cloud.failover-auto', state: 'off', rollout: '0%', segment: 'internal testing' },
    { key: 'white-label.branding', state: 'on', rollout: '100%', segment: 'ENTERPRISE' }
  ],
  settings: {
    platformName: 'EUREKA · Global Discovery AI', version: '4.12.2',
    defaultRegion: 'eu-west-1', dataRetentionDays: 365,
    registration: 'open + enterprise onboarding',
    compliance: ['GDPR', 'SOC 2 Type II (in progress)', 'ISO 27001 (roadmap)'],
    slaTargets: { free: 'best effort', starter: '99.5%', professional: '99.9%', business: '99.95%', enterprise: '99.99%' }
  }
};

const state = {
  meta: {
    platform: 'EUREKA',
    engine: 'GLOBAL DISCOVERY AI ENGINE',
    tagline: 'Cloud Infrastructure · SaaS Platform · Enterprise Management',
    version: '4.12.2',
    generatedAt: new Date().toISOString(),
    mode: 'demo — provider adapters simulated; production binds official cloud SDKs',
    environments: ['Development', 'Testing', 'Staging', 'Production']
  },
  providers, compute, gpu, storage, databases, network, kubernetes, registry,
  apiMgmt, security, backup, monitoring, logs, costs, allocation, deployments,
  tenants, billing, ai, dataFleet, developer, admin
};

const live = {
  cpu: 54, ram: 58, gpu: 63, netIn: 820, netOut: 460, rps: 19600, p95: 118,
  queue: 118240, containers: 412, workers: 286, dbQps: 9400, aiTpm: 184000,
  costRate: 41.2, cacheHit: 94.2,
  series: {
    cpu: walk(11, 60, 52, 6, 30, 82),
    ram: walk(12, 60, 57, 4, 40, 78),
    gpu: walk(13, 60, 61, 9, 30, 92),
    rps: walk(14, 60, 19000, 1600, 12000, 26000),
    net: walk(15, 60, 780, 120, 420, 1300),
    ai: walk(16, 60, 178000, 22000, 120000, 240000),
    latency: walk(17, 60, 116, 16, 80, 190)
  }
};

function tick() {
  const drift = (v, amp, min, max) => clamp(Math.round((v + (Math.random() - 0.5) * amp) * 10) / 10, min, max);
  live.cpu = drift(live.cpu, 3, 28, 86);
  live.ram = drift(live.ram, 2, 42, 80);
  live.gpu = drift(live.gpu, 5, 32, 94);
  live.netIn = drift(live.netIn, 60, 380, 1400);
  live.netOut = drift(live.netOut, 40, 220, 900);
  live.rps = drift(live.rps, 900, 11000, 28000);
  live.p95 = drift(live.p95, 12, 78, 210);
  live.queue = drift(live.queue, 4200, 8000, 190000);
  live.dbQps = drift(live.dbQps, 600, 5200, 15000);
  live.aiTpm = drift(live.aiTpm, 12000, 110000, 260000);
  live.costRate = drift(live.costRate, 1.4, 32, 52);
  live.cacheHit = drift(live.cacheHit, 0.4, 91, 97);
  for (const k of Object.keys(live.series)) {
    const arr = live.series[k];
    arr.push(live[{ cpu: 'cpu', ram: 'ram', gpu: 'gpu', rps: 'rps', net: 'netIn', ai: 'aiTpm', latency: 'p95' }[k]]);
    if (arr.length > 60) arr.shift();
  }
}
setInterval(tick, 2500);

state.live = live;

const sseClients = new Set();
setInterval(() => {
  const payload = JSON.stringify({ ...live, at: new Date().toISOString() });
  for (const res of sseClients) {
    res.write('event: live\ndata: ' + payload + '\n\n');
  }
}, 3000);

const apiKeys = new Set(['gda_live_demo_0000', 'gda_test_demo_0000']);

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type,x-api-key',
    'access-control-allow-methods': 'GET,POST,OPTIONS'
  });
  res.end(body);
}

function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  const allowed = rel === '/index.html' || rel === '/favicon.ico' || rel.startsWith('/css/') || rel.startsWith('/js/');
  if (!allowed) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  fs.readFile(file, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const types = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.json': 'application/json',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.woff2': 'font/woff2'
    };
    res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(buf);
  });
}

function handleApi(req, res, pathname, query) {
  if (pathname === '/api/state') return json(res, 200, state);
  if (pathname === '/api/live') return json(res, 200, live);
  if (pathname === '/api/events') {
    if (process.env.VERCEL) {
      return json(res, 200, { note: 'live streaming disabled in serverless mode — poll /api/live', live });
    }
    res.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      connection: 'keep-alive',
      'access-control-allow-origin': '*'
    });
    res.write('event: live\ndata: ' + JSON.stringify(live) + '\n\n');
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  if (pathname.startsWith('/api/v1/')) {
    const key = req.headers['x-api-key'];
    if (!apiKeys.has(key)) return json(res, 401, { error: 'unauthorized', hint: 'pass x-api-key header (demo key: gda_live_demo_0000)' });

    if (pathname === '/api/v1/status') {
      return json(res, 200, { status: 'operational', services: admin.services, version: state.meta.version });
    }
    if (pathname === '/api/v1/search') {
      const q = query.get('q') || '';
      return json(res, 200, {
        query: q,
        took: 84,
        total: 14820,
        creditsCharged: 1,
        results: [
          { title: 'Global battery materials market overview', source: 'industry-report', score: 0.94, url: 'https://example.org/report/1' },
          { title: 'NovaCore Industries — annual filing', source: 'filings', score: 0.91, url: 'https://example.org/filing/2' },
          { title: 'Solid-state electrolyte patents 2025-2026', source: 'patents', score: 0.88, url: 'https://example.org/patent/3' }
        ]
      });
    }
    if (pathname === '/api/v1/ai/models') {
      return json(res, 200, { models: ai.models, routing: ai.routing });
    }
    if (pathname === '/api/v1/tenants') {
      return json(res, 200, { tenants: tenants.map(t => ({ id: t.id, name: t.name, plan: t.plan, status: t.status })) });
    }
    return json(res, 404, { error: 'unknown endpoint', docs: '/#/developer' });
  }

  return json(res, 404, { error: 'not found' });
}

module.exports = { handleApi, serveStatic, state, live };
