// Routes, and the one place the page is put together. The site is four views over one dataset, so the routes are
// short and every link is a hash: the page never asks the network for anything.
//
//   #/                        the eight countries at a glance
//   #/country/<code>          one country, every indicator
//   #/indicator/<key>         one indicator across all eight
//
// window.__shotReady is false while a view renders and true once it is on screen, so a screenshot script knows when
// the page has settled.

import { CODES, country, home, indicator, missing, nameOf } from './views.js';
import { DATA } from './data.js';

const app = document.getElementById('app');
const nav = document.getElementById('nav');

const INDICATOR_KEYS = ['population', 'gdpPerHead', 'life', 'urban', 'internet', 'unemployment', 'infant', 'inflation'];

function navHtml() {
  return `<a href="#/" class="nav-home">Overview</a>
<span class="nav-sep"></span>
${CODES.map((c) => `<a href="#/country/${c}">${nameOf(c).split(' ')[0]}</a>`).join('')}
<span class="nav-sep"></span>
${INDICATOR_KEYS.map((k) => `<a href="#/indicator/${k}">${DATA.indicators[k].label.split(',')[0].split('(')[0].trim()}</a>`).join('')}`;
}

function render() {
  window.__shotReady = false;
  const hash = location.hash.replace(/^#/, '');
  const parts = hash.split('/').filter(Boolean);

  let html;
  let title;
  if (!parts.length) {
    html = home();
    title = 'Eight countries, one dataset';
  } else if (parts[0] === 'country' && parts[1]) {
    html = country(parts[1].toUpperCase());
    title = DATA.countries[parts[1].toUpperCase()]?.name ?? 'Not found';
  } else if (parts[0] === 'indicator' && parts[1]) {
    html = indicator(parts[1]);
    title = DATA.indicators[parts[1]]?.label ?? 'Not found';
  } else {
    html = missing();
    title = 'Not found';
  }

  document.title = `${title} | WDI Eight`;
  app.innerHTML = html;
  nav.innerHTML = navHtml();

  // Mark the current country or indicator in the bar.
  for (const a of nav.querySelectorAll('a')) {
    a.classList.toggle('on', a.getAttribute('href') === `#${hash}`);
  }

  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
