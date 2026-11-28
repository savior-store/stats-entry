// The pages, as HTML strings. Every value that comes from the data passes through esc() before it lands in the page.

import { DATA } from './data.js';
import { bars, fmt, line, scaleOf } from './chart.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CODES = Object.keys(DATA.countries);
const COLOURS = ['#2f6f6b', '#b4552d', '#3b5f8f', '#8a6a1f', '#6b4b8a', '#1f7a4d', '#a3372f', '#3d6b74'];

const colourOf = (code) => COLOURS[CODES.indexOf(code) % COLOURS.length];
const nameOf = (code) => DATA.countries[code].name;

// The last year that has a value, and that value: what a country page leads with.
function latest(code, key) {
  const s = DATA.indicators[key].series[code];
  if (!s || !s.length) return null;
  const [year, value] = s[s.length - 1];
  return { year, value };
}

// The change from the oldest value to the newest, as a percentage of the oldest.
function change(code, key) {
  const s = DATA.indicators[key].series[code];
  if (!s || s.length < 2) return null;
  const [y0, v0] = s[0];
  const [y1, v1] = s[s.length - 1];
  if (!v0) return null;
  return { from: y0, to: y1, first: v0, last: v1, pct: ((v1 - v0) / Math.abs(v0)) * 100 };
}

function series(code, key) {
  const s = DATA.indicators[key].series[code];
  return s ? { name: nameOf(code), points: s, colour: colourOf(code) } : null;
}

// The overview: the headline figure for each country and the region's shape.
export function home() {
  const pop = CODES.map((c) => {
    const v = latest(c, 'population');
    return { name: nameOf(c), value: v ? v.value : 0 };
  }).sort((a, b) => b.value - a.value);

  const gdp = CODES.map((c) => ({ name: nameOf(c), value: latest(c, 'gdp')?.value ?? 0 })).sort((a, b) => b.value - a.value);

  const cards = CODES.map((c) => {
    const p = latest(c, 'population');
    const g = latest(c, 'gdpPerHead');
    const l = latest(c, 'life');
    return `<li class="card">
  <a href="#/country/${c}">
    <h3>${esc(nameOf(c))}</h3>
    <dl>
      <dt>People</dt><dd>${p ? `${fmt(p.value, 'USD')} <span class="yr">${p.year}</span>` : '—'}</dd>
      <dt>GDP per person</dt><dd>${g ? `$${fmt(g.value, 'USD')} <span class="yr">${g.year}</span>` : '—'}</dd>
      <dt>Life expectancy</dt><dd>${l ? `${fmt(l.value, '%')} <span class="yr">${l.year}</span>` : '—'}</dd>
    </dl>
  </a>
</li>`;
  }).join('');

  return `<h1>Eight countries, one dataset</h1>
<p class="lede">Population, income, health and the internet for Syria, Jordan, Lebanon, Egypt, Türkiye, Saudi Arabia, Iraq and the United Arab Emirates — ${Object.keys(DATA.indicators).length} indicators, each figure from the World Bank's World Development Indicators, last updated ${esc(DATA.updated)}.</p>

<section>
  <h2>Population, latest year</h2>
  ${bars(pop, { unit: 'USD' })}
</section>

<section>
  <h2>Economy, latest year</h2>
  ${bars(gdp, { unit: 'USD' })}
</section>

<section>
  <h2>Jump to a country</h2>
  <ul class="cards">${cards}</ul>
</section>`;
}

// One country: its headline numbers, the trends worth seeing, and every indicator it has.
export function country(code) {
  if (!DATA.countries[code]) return `<h1>No such country</h1><p><a href="#/">Back to the overview</a>.</p>`;
  const name = nameOf(code);

  const headline = [
    ['population', 'People', 'USD'],
    ['gdpPerHead', 'GDP per person', 'USD'],
    ['life', 'Life expectancy', '%'],
    ['urban', 'Living in cities', '%'],
    ['internet', 'Using the internet', '%'],
    ['unemployment', 'Unemployed', '%'],
    ['infant', 'Infant deaths per 1,000', 'USD'],
    ['inflation', 'Prices rising a year', '%'],
  ]
    .map(([key, label, unit]) => {
      const v = latest(code, key);
      const c = change(code, key);
      const arrow = c ? (c.pct >= 0 ? '▲' : '▼') : '';
      const tone = c ? (c.pct >= 0 ? 'up' : 'down') : '';
      return `<div class="stat">
  <span class="k">${esc(label)}</span>
  <span class="v">${v ? fmt(v.value, unit) : '—'}</span>
  <span class="d ${tone}">${c ? `${arrow} ${Math.abs(c.pct).toFixed(0)}% since ${c.from}` : 'one year only'}</span>
  <span class="yr">${v ? v.year : ''}</span>
</div>`;
    })
    .join('');

  const trend = (key, heading, note) => {
    const s = series(code, key);
    if (!s || s.points.length < 2) return '';
    return `<section class="panel">
  <h2>${esc(heading)}</h2>
  <p class="note">${esc(note)}</p>
  ${line([s], { unit: DATA.indicators[key].unit })}
</section>`;
  };

  const all = Object.entries(DATA.indicators)
    .map(([key, ind]) => {
      const v = latest(code, key);
      if (!v) return '';
      return `<tr><th scope="row">${esc(ind.label)}</th><td>${fmt(v.value, ind.unit)}</td><td class="yr">${v.year}</td></tr>`;
    })
    .join('');

  return `<p class="crumb"><a href="#/">&larr; All eight countries</a></p>
<h1>${esc(name)}</h1>
<p class="lede">Every World Bank figure for ${esc(name)}, with the year it belongs to. The arrows compare the newest value with the oldest in the same series.</p>

<section class="stats">${headline}</section>

${trend('population', 'Population', 'People resident, each year.')}
${trend('gdpPerHead', 'GDP per person', 'Current US dollars, not adjusted for prices, so exchange rates and inflation move it.')}
${trend('life', 'Life expectancy', 'Years a newborn would live at current death rates.')}
${trend('internet', 'People using the internet', 'Share of the population that used the internet in the last three months.')}

<section class="panel">
  <h2>All indicators</h2>
  <table class="table">
    <thead><tr><th scope="col">Indicator</th><th scope="col">Newest value</th><th scope="col">Year</th></tr></thead>
    <tbody>${all}</tbody>
  </table>
</section>`;
}

// One indicator across the eight countries, on one shared scale so the lines can be read against each other.
export function indicator(key) {
  const ind = DATA.indicators[key];
  if (!ind) return `<h1>No such indicator</h1><p><a href="#/">Back to the overview</a>.</p>`;
  const all = CODES.map((c) => series(c, key)).filter((s) => s && s.points.length > 1);
  const scale = scaleOf(all.flatMap((s) => s.points), ind.unit);

  const legend = all
    .map((s) => `<li><span class="swatch" style="background:${s.colour}"></span>${esc(s.name)}</li>`)
    .join('');

  const table = CODES.map((c) => {
    const v = latest(c, key);
    return `<tr><th scope="row">${esc(nameOf(c))}</th><td>${v ? fmt(v.value, ind.unit) : '—'}</td><td class="yr">${v ? v.year : ''}</td></tr>`;
  }).join('');

  return `<p class="crumb"><a href="#/">&larr; All eight countries</a></p>
<h1>${esc(ind.label)}</h1>
<p class="lede">Measured in ${esc(ind.unit === 'USD' ? 'current US dollars' : ind.unit === '%' ? 'per cent' : ind.unit)}. Source: World Bank World Development Indicators, updated ${esc(DATA.updated)}.</p>

<section class="panel">
  ${line(all, { unit: ind.unit, scale, tips: true })}
  <ul class="legend">${legend}</ul>
</section>

<section class="panel">
  <h2>Newest value</h2>
  <table class="table">
    <thead><tr><th scope="col">Country</th><th scope="col">Value</th><th scope="col">Year</th></tr></thead>
    <tbody>${table}</tbody>
  </table>
</section>`;
}

export function missing() {
  return `<h1>Page not found</h1><p>There is nothing at this address. <a href="#/">The overview</a> lists everything.</p>`;
}

export { CODES, nameOf };
