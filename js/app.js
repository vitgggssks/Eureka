const NAV = [
  {
    title: 'Platform', items: [
      { id: 'overview', label: 'Global Overview', color: PAL.indigo },
      { id: 'infrastructure', label: 'Infrastructure Overview', color: PAL.cyan }
    ]
  },
  {
    title: 'Cloud Infrastructure', items: [
      { id: 'compute', label: 'Compute Resources', color: PAL.indigo },
      { id: 'gpu', label: 'GPU Resources', color: PAL.violet },
      { id: 'storage', label: 'Storage Management', color: PAL.cyan },
      { id: 'databases', label: 'Database Management', color: PAL.emerald },
      { id: 'network', label: 'Network Management', color: PAL.sky },
      { id: 'kubernetes', label: 'Kubernetes', color: PAL.indigo },
      { id: 'registry', label: 'Container Registry', color: PAL.slate },
      { id: 'cdn', label: 'CDN Management', color: PAL.orange }
    ]
  },
  {
    title: 'API & Delivery', items: [
      { id: 'apiManagement', label: 'API Management', color: PAL.indigo },
      { id: 'deployments', label: 'Deployments', color: PAL.emerald }
    ]
  },
  {
    title: 'Security & Reliability', items: [
      { id: 'security', label: 'Security Center', color: PAL.rose },
      { id: 'backup', label: 'Backup & Recovery', color: PAL.cyan },
      { id: 'monitoring', label: 'Cloud Monitoring', color: PAL.amber },
      { id: 'logs', label: 'Logs & Events', color: PAL.slate }
    ]
  },
  {
    title: 'FinOps', items: [
      { id: 'costs', label: 'Cost Management', color: PAL.rose },
      { id: 'allocation', label: 'Resource Allocation', color: PAL.amber },
      { id: 'providers', label: 'Cloud Providers', color: PAL.violet }
    ]
  },
  {
    title: 'SaaS', items: [
      { id: 'tenants', label: 'Tenants & Workspaces', color: PAL.indigo },
      { id: 'billing', label: 'Subscriptions & Billing', color: PAL.emerald }
    ]
  },
  {
    title: 'AI & Data', items: [
      { id: 'ai', label: 'AI Computing Layer', color: PAL.violet },
      { id: 'data', label: 'Global Data Processing', color: PAL.cyan }
    ]
  },
  {
    title: 'Developers', items: [
      { id: 'developer', label: 'Developer Platform', color: PAL.indigo }
    ]
  },
  {
    title: 'Administration', items: [
      { id: 'admin', label: 'Control Center', color: PAL.amber }
    ]
  }
];

const VIEW_TITLES = {};
NAV.forEach(g => g.items.forEach(i => { VIEW_TITLES[i.id] = i.label; }));

const ALL_VIEWS = Object.assign({}, VIEWS_CONSOLE, VIEWS_PLATFORM);

let STATE = null;

function currentRoute() {
  const h = location.hash.replace(/^#\/?/, '');
  return ALL_VIEWS[h] ? h : 'overview';
}

function buildNav(filter) {
  const nav = document.getElementById('nav');
  const f = (filter || '').toLowerCase();
  let html = '';
  NAV.forEach(function (g) {
    const items = g.items.filter(i => !f || i.label.toLowerCase().indexOf(f) !== -1 || g.title.toLowerCase().indexOf(f) !== -1);
    if (!items.length) return;
    html += '<div class="nav-group"><div class="nav-group-title">' + esc(g.title) + '</div>';
    items.forEach(function (i) {
      html += '<div class="nav-item' + (i.id === currentRoute() ? ' active' : '') + '" data-route="' + i.id + '">' +
        '<span class="nav-dot" style="background:' + i.color + '"></span>' + esc(i.label) + '</div>';
    });
    html += '</div>';
  });
  nav.innerHTML = html;
  nav.querySelectorAll('.nav-item').forEach(function (el) {
    el.addEventListener('click', function () {
      location.hash = '#/' + el.getAttribute('data-route');
    });
  });
}

function render() {
  const route = currentRoute();
  buildNav(document.getElementById('navSearch').value);
  document.getElementById('crumbs').innerHTML = 'EUREKA <span class="dim">/</span> <b>' + esc(VIEW_TITLES[route] || route) + '</b>';
  const fn = ALL_VIEWS[route];
  const view = document.getElementById('view');
  if (fn && STATE) {
    view.innerHTML = fn(STATE);
    view.scrollTop = 0;
    applyLive(STATE.live || {});
  }
}

function applyLive(live) {
  const map = {
    rps: fmt(live.rps), cpu: live.cpu, gpu: live.gpu, queue: fmt(live.queue),
    containers: live.containers, workers: live.workers, aiTpm: fmt(live.aiTpm),
    costRate: live.costRate, dbQps: fmt(live.dbQps)
  };
  Object.keys(map).forEach(function (k) {
    document.querySelectorAll('[data-live="' + k + '"]').forEach(function (el) {
      el.textContent = map[k];
    });
  });
}

function toast(msg, kind) {
  const wrap = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(function () {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.4s';
    setTimeout(() => el.remove(), 450);
  }, 5200);
}

function pollLive() {
  fetch('/api/live').then(r => r.json()).then(function (live) {
    if (STATE) STATE.live = Object.assign(STATE.live || {}, live);
    applyLive(live);
  }).catch(function () { });
}

function connectLive(attempt) {
  attempt = attempt || 0;
  if (attempt > 3) return;
  const es = new EventSource('/api/events');
  es.addEventListener('live', function (ev) {
    try {
      const live = JSON.parse(ev.data);
      if (STATE) STATE.live = Object.assign(STATE.live || {}, live);
      applyLive(live);
    } catch (e) { }
  });
  es.onerror = function () {
    es.close();
    setTimeout(function () { connectLive(attempt + 1); }, 5000);
  };
}

function boot() {
  fetch('/api/state').then(r => r.json()).then(function (s) {
    STATE = s;
    STATE.live = STATE.live || {};
    render();
    connectLive();
    setInterval(pollLive, 5000);
    setTimeout(() => toast('Cloud Control Center connected — live telemetry streaming'), 700);
    setTimeout(() => toast('Alert: GPU queue depth above threshold (27 jobs)', 'warn'), 4200);
  }).catch(function () {
    document.getElementById('view').innerHTML = '<div class="note">Failed to load platform state from /api/state.</div>';
  });

  window.addEventListener('hashchange', render);
  document.getElementById('navSearch').addEventListener('input', function (e) {
    buildNav(e.target.value);
  });
  document.getElementById('globalSearch').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      const q = e.target.value.toLowerCase();
      for (let gi = 0; gi < NAV.length; gi++) {
        for (let ii = 0; ii < NAV[gi].items.length; ii++) {
          if (NAV[gi].items[ii].label.toLowerCase().indexOf(q) !== -1) {
            location.hash = '#/' + NAV[gi].items[ii].id;
            return;
          }
        }
      }
      toast('No console section matches "' + e.target.value + '"', 'warn');
    }
  });
}

boot();
