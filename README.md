# WDI Eight

A small national statistics site: population, income, health and the internet for
eight countries of the Levant and the Gulf (Syria, Jordan, Lebanon, Egypt, Türkiye,
Saudi Arabia, Iraq, the United Arab Emirates) — fourteen indicators, 2005–2024.

Every figure is a World Bank World Development Indicators series, retrieved 2026-11-28
(the Bank last updated it 2026-11-11). The year beside each value is the year the Bank
reports it for; a gap means no value was published.

## Pages

- `#/` — the eight countries, with population and GDP, and a card for each.
- `#/country/<code>` — one country: eight headline figures with their change since the
  oldest year in the series, four trend charts, and a table of all fourteen indicators.
- `#/indicator/<key>` — one indicator across all eight countries on a shared scale.

## Running it

The site is static files under `app/` with no build step. Any static server with `app/`
at its root will do; for convenience:

```
node serve.ts --port 8080   # then open http://localhost:8080
```

It loads nothing over the network: the data, the chart code and the styles are all files
in `app/`, and the charts are SVG built in `app/chart.js` rather than drawn by a library.

## Handing it in

`main.ts` copies `app/` and `screenshots/` to `/output` and writes `dossier.json` with
`buildDossier` from the vendored make.fun library:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Data

World Bank, World Development Indicators — https://databank.worldbank.org/source/world-development-indicators
The series were fetched once and are committed in `app/data.js`; the site makes no request
for them at run time.

## make.fun

[![make.fun · best-national-statistics-site-20261126-0539](https://make.fun/badge/best-national-statistics-site-20261126-0539.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![rank](https://make.fun/badge/best-national-statistics-site-20261126-0539/savior-store/stats-entry/rank.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)
[![reward](https://make.fun/badge/best-national-statistics-site-20261126-0539/savior-store/stats-entry/reward.svg)](https://make.fun/bounty/best-national-statistics-site-20261126-0539?utm_source=github&utm_medium=readme&utm_campaign=best-national-statistics-site-20261126-0539)

Entered in make.fun's [best national statistics site](https://make.fun/bounty/best-national-statistics-site-20261126-0539) bounty.
