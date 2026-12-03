function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function fmt(n) {
  if (typeof n === 'string') return n;
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return String(Math.round(n * 10) / 10);
}

function money(n) {
  return '$' + fmt(n);
}

function badge(text, color) {
  return '<span class="badge b-' + (color || 'slate') + '">' + esc(text) + '</span>';
}

function statusBadge(s) {
  const map = {
    operational: 'emerald', healthy: 'emerald', running: 'emerald', active: 'emerald', ok: 'emerald', success: 'emerald', paid: 'emerald', up: 'emerald',
    scaling: 'cyan', connected: 'cyan', trial: 'cyan', pending: 'amber', maintenance: 'amber', warning: 'amber', firing: 'amber', degraded: 'amber',
    stopped: 'slate', revoked: 'rose', failed: 'rose', critical: 'rose', error: 'rose', off: 'slate'
  };
  return badge(s, map[s] || 'slate');
}

function severityBadge(s) {
  const map = { critical: 'rose', high: 'rose', medium: 'amber', warning: 'amber', low: 'cyan', info: 'slate', cost: 'violet' };
  return badge(s, map[s] || 'slate');
}

function meter(value, max, color) {
  const pct = Math.min(100, Math.round((value / (max || 100)) * 100));
  return '<div class="meter"><div class="meter-fill" style="width:' + pct + '%;background:' + (color || '#6366f1') + '"></div></div>';
}

function panel(title, body, opts) {
  opts = opts || {};
  return '<section class="panel' + (opts.wide ? ' wide' : '') + '">' +
    '<div class="panel-head"><h3>' + esc(title) + '</h3>' + (opts.right || '') + '</div>' +
    '<div class="panel-body">' + body + '</div></section>';
}

function kpiCard(label, value, delta, series, color) {
  const up = String(delta).trim().startsWith('+');
  return '<div class="kpi">' +
    '<div class="kpi-label">' + esc(label) + '</div>' +
    '<div class="kpi-row"><div class="kpi-value" data-live-label="' + esc(label) + '">' + value + '</div>' +
    (delta ? '<div class="kpi-delta ' + (up ? 'up' : 'down') + '">' + esc(delta) + '</div>' : '') + '</div>' +
    (series ? sparkline(series, color) : '') +
    '</div>';
}

function table(cols, rows) {
  let html = '<div class="table-wrap"><table><thead><tr>';
  cols.forEach(c => { html += '<th' + (c.align === 'right' ? ' class="ta-r"' : '') + '>' + esc(c.label) + '</th>'; });
  html += '</tr></thead><tbody>';
  rows.forEach(function (row) {
    html += '<tr>';
    cols.forEach(function (c) {
      const v = typeof c.render === 'function' ? c.render(row) : esc(row[c.key] != null ? row[c.key] : '—');
      html += '<td' + (c.align === 'right' ? ' class="ta-r"' : '') + '>' + v + '</td>';
    });
    html += '</tr>';
  });
  html += '</tbody></table></div>';
  return html;
}

function legend(items) {
  return '<div class="legend">' + items.map(i =>
    '<span class="legend-item"><span class="legend-dot" style="background:' + i.color + '"></span>' + esc(i.label) + (i.value != null ? ' <b>' + esc(i.value) + '</b>' : '') + '</span>'
  ).join('') + '</div>';
}

function note(text) {
  return '<div class="note">' + esc(text) + '</div>';
}

function kvList(pairs) {
  return '<div class="kv">' + pairs.map(p =>
    '<div class="kv-row"><span>' + esc(p[0]) + '</span><b>' + p[1] + '</b></div>'
  ).join('') + '</div>';
}

function pageHead(title, sub, right) {
  return '<div class="page-head"><div><h2>' + esc(title) + '</h2><p>' + esc(sub) + '</p></div>' + (right || '') + '</div>';
}

const PAL = {
  indigo: '#6366f1', violet: '#a78bfa', cyan: '#22d3ee', emerald: '#34d399',
  amber: '#fbbf24', rose: '#fb7185', sky: '#38bdf8', orange: '#fb923c', slate: '#94a3b8'
};
