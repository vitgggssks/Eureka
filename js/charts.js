function svgWrap(w, h, inner, cls) {
  return '<svg class="' + (cls || 'chart') + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' + inner + '</svg>';
}

function chartColor(c) {
  return c || '#6366f1';
}

function areaChart(series, opts) {
  opts = opts || {};
  const w = opts.width || 640, h = opts.height || 180;
  const pad = 6;
  const min = opts.min != null ? opts.min : Math.min.apply(null, series);
  const max = opts.max != null ? opts.max : Math.max.apply(null, series);
  const span = (max - min) || 1;
  const color = chartColor(opts.color);
  const step = (w - pad * 2) / Math.max(1, series.length - 1);
  const pts = series.map((v, i) => [pad + i * step, h - pad - ((v - min) / span) * (h - pad * 2)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ' L' + (w - pad) + ' ' + (h - pad) + ' L' + pad + ' ' + (h - pad) + ' Z';
  const gid = 'g' + Math.random().toString(36).slice(2, 8);
  let grid = '';
  for (let i = 1; i < 4; i++) {
    const y = (h / 4) * i;
    grid += '<line x1="0" y1="' + y + '" x2="' + w + '" y2="' + y + '" class="grid-line"/>';
  }
  const last = pts[pts.length - 1];
  const inner = grid +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="' + color + '" stop-opacity="0.35"/>' +
    '<stop offset="100%" stop-color="' + color + '" stop-opacity="0.02"/>' +
    '</linearGradient></defs>' +
    '<path d="' + area + '" fill="url(#' + gid + ')"/>' +
    '<path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round"/>' +
    '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.5" fill="' + color + '"/>';
  return svgWrap(w, h, inner);
}

function sparkline(series, color) {
  const w = 120, h = 34;
  const min = Math.min.apply(null, series), max = Math.max.apply(null, series);
  const span = (max - min) || 1;
  const pts = series.map((v, i) => [i * (w / (series.length - 1)), h - 3 - ((v - min) / span) * (h - 8)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return svgWrap(w, h, '<path d="' + line + '" fill="none" stroke="' + chartColor(color) + '" stroke-width="1.8"/>', 'spark');
}

function donutChart(segments, opts) {
  opts = opts || {};
  const size = opts.size || 180, r = size / 2 - 14, cx = size / 2, cy = size / 2;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let angle = -Math.PI / 2;
  let inner = '';
  segments.forEach(function (seg) {
    const frac = seg.value / total;
    const a2 = angle + frac * Math.PI * 2;
    const large = frac > 0.5 ? 1 : 0;
    const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
    const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    inner += '<path d="M' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2) + '" fill="none" stroke="' + seg.color + '" stroke-width="' + (opts.thickness || 16) + '" stroke-linecap="butt"/>';
    angle = a2;
  });
  if (opts.centerTop) {
    inner += '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" class="donut-top">' + opts.centerTop + '</text>';
  }
  if (opts.centerBottom) {
    inner += '<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle" class="donut-sub">' + opts.centerBottom + '</text>';
  }
  return svgWrap(size, size, inner, 'chart donut');
}

function barChart(items, opts) {
  opts = opts || {};
  const w = opts.width || 640, h = opts.height || 180;
  const max = Math.max.apply(null, items.map(i => i.value)) || 1;
  const gap = 12;
  const bw = (w - gap * (items.length - 1)) / items.length;
  let inner = '';
  items.forEach(function (it, i) {
    const bh = Math.max(3, (it.value / max) * (h - 30));
    const x = i * (bw + gap);
    const y = h - 24 - bh;
    inner += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="4" fill="' + (it.color || '#6366f1') + '"/>';
    inner += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle" class="bar-label">' + (it.shortLabel || it.label) + '</text>';
    if (opts.showValue) {
      inner += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" class="bar-value">' + (it.display || it.value) + '</text>';
    }
  });
  return svgWrap(w, h, inner);
}

function hbarChart(items, opts) {
  opts = opts || {};
  const rowH = 30, w = 640;
  const h = items.length * rowH + 10;
  const max = Math.max.apply(null, items.map(i => i.value)) || 1;
  let inner = '';
  items.forEach(function (it, i) {
    const y = i * rowH + 6;
    const bw = Math.max(3, (it.value / max) * (w - 160));
    inner += '<text x="0" y="' + (y + 14) + '" class="hbar-label">' + it.label + '</text>';
    inner += '<rect x="150" y="' + y + '" width="' + bw.toFixed(1) + '" height="16" rx="4" fill="' + (it.color || '#6366f1') + '"/>';
    inner += '<text x="' + (150 + bw + 8).toFixed(1) + '" y="' + (y + 13) + '" class="hbar-value">' + (it.display || it.value) + '</text>';
  });
  return svgWrap(w, h, inner, 'chart hbar');
}
