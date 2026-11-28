// Draws an SVG line chart from series of [year, value] points. No library: the marks are built here, so the file
// says exactly what a chart is made of and the page needs no network for it.
//
// A series is { name, points, colour, dash? }. Years on x, values on y, both padded to round numbers so the labels
// are readable. Small multiples share one y scale, which is why scaleOf is exported.

const MONTH = 0;

const fmt = (v, unit) => {
  if (unit === 'USD') {
    if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(1)}bn`;
    if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)}m`;
    if (Math.abs(v) >= 1e3) return `${Math.round(v / 1e3)}k`;
    return String(Math.round(v));
  }
  if (Math.abs(v) >= 100) return String(Math.round(v));
  if (Math.abs(v) >= 10) return v.toFixed(1);
  return v.toFixed(1);
};

// A tick step that is 1, 2, 2.5 or 5 times a power of ten, so four or five ticks cover the range.
function niceStep(range, want) {
  const rough = range / want;
  const mag = 10 ** Math.floor(Math.log10(rough));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * mag >= rough) return m * mag;
  return 10 * mag;
}

// The y range for one or more series, widened to whole ticks and never collapsed to a line.
export function scaleOf(allPoints, unit) {
  const values = allPoints.map((p) => p[1]);
  if (!values.length) return { lo: 0, hi: 1, step: 1, ticks: [0, 1] };
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (hi === lo) {
    const pad = Math.abs(hi) * 0.1 || 1;
    lo -= pad;
    hi += pad;
  }
  const step = niceStep(hi - lo, 4);
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 1000; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return { lo, hi, step, ticks };
}

export function line(series, opts = {}) {
  const width = opts.width ?? 680;
  const height = opts.height ?? 300;
  const padL = 54;
  const padR = 12;
  const padT = 12;
  const padB = 30;
  const unit = opts.unit ?? '';
  const all = series.flatMap((s) => s.points);
  const { lo, hi, ticks } = opts.scale ?? scaleOf(all, unit);
  const years = all.map((p) => p[0]);
  const y0 = Math.min(...years);
  const y1 = Math.max(...years);
  const span = Math.max(1, y1 - y0);

  const x = (year) => padL + ((year - y0) / span) * (width - padL - padR);
  const y = (v) => padT + (1 - (v - lo) / (hi - lo || 1)) * (height - padT - padB);

  const grid = ticks
    .map(
      (t) =>
        `<line x1="${padL}" y1="${y(t).toFixed(1)}" x2="${width - padR}" y2="${y(t).toFixed(1)}" class="grid"/>` +
        `<text x="${padL - 8}" y="${(y(t) + 4).toFixed(1)}" class="axis" text-anchor="end">${fmt(t, unit)}</text>`,
    )
    .join('');

  // One label every few years, always including the last, so they never collide.
  const every = span > 12 ? 5 : span > 6 ? 2 : 1;
  const xLabels = [];
  for (let yr = y0; yr <= y1; yr++) {
    if ((y1 - yr) % every === 0) xLabels.push(`<text x="${x(yr).toFixed(1)}" y="${height - 8}" class="axis" text-anchor="middle">${yr}</text>`);
  }

  const paths = series
    .filter((s) => s.points.length > 1)
    .map((s) => {
      const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join(' ');
      const label = opts.tips ? `<title>${s.name}</title>` : '';
      return `<path d="${d}" fill="none" stroke="${s.colour}" stroke-width="2" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}>${label}</path>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" class="chart" role="img" preserveAspectRatio="xMidYMid meet">
${grid}${paths}${xLabels.join('')}</svg>`;
}

// A column chart for values that are not a time series: one bar per country, tallest first.
export function bars(items, opts = {}) {
  const width = 680;
  const unit = opts.unit ?? '';
  const height = Math.max(120, items.length * 34 + 16);
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 1);
  const labelW = 120;
  const valueW = 66;
  const barW = width - labelW - valueW - 12;
  const rows = items
    .map((item, i) => {
      const w = (Math.abs(item.value) / max) * barW;
      const yy = i * 34 + 8;
      return `<text x="0" y="${yy + 16}" class="axis">${item.name}</text>
<rect x="${labelW}" y="${yy + 4}" width="${Math.max(1, w).toFixed(1)}" height="18" rx="3" fill="${item.colour ?? '#2f6f6b'}"/>
<text x="${labelW + Math.max(1, w) + 8}" y="${yy + 18}" class="axis">${fmt(item.value, unit)}</text>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" class="chart" role="img">${rows}</svg>`;
}

export { fmt };
export const MONTHS = MONTH;
