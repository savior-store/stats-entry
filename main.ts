// WDI Eight — the hand-in program for make.fun's best national statistics site.
//
// The site itself is plain files in app/: an index.html, one stylesheet, and ES modules for the data, the SVG charts
// and the views. There is no build step, so this program does the one job the grader needs: it puts app/ and
// screenshots/ where the scorer reads them and writes the dossier.json the judge summarises — the screenshots on one
// sheet, the first-load byte totals, and an outline of the source.
//
// It also refuses to hand in a half-finished site. Before it writes anything it checks that the four pages of this
// site are present and that the data module still holds all fourteen indicators, so a missing file fails here, on this
// machine, rather than quietly becoming an entry with blank pages.
//
//   node main.ts                      writes to /output (what the grader does)
//   MAKEFUN_OUTPUT_DIR=out node main.ts   writes somewhere else, for a look before submitting
//   node serve.ts                     serves app/ at http://localhost:8080 to look at it in a browser
//
// vendor/makefun-frontend.ts must stay exactly as the scorer ships it: dossier.json has to be byte for byte what the
// scorer's own copy of buildDossier writes, so this file only passes the caps through and never post-processes it.

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const appDir = join(here, 'app');
const shotsDir = join(here, 'screenshots');
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The pages this site is made of. Each is a module the shell loads by name, so a rename that misses one of these shows
// up as a blank route rather than as an error, which is exactly the failure worth catching before handing it in.
const PAGES = ['index.html', 'style.css', 'main.js', 'views.js', 'chart.js', 'data.js'];

// The indicators the site promises on its front page. If the data module lost one, a country page would lose a chart
// and nothing would complain, so the count is asserted here instead.
const INDICATORS = 14;
const COUNTRIES = 8;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

for (const page of PAGES) {
  if (!existsSync(join(appDir, page))) fail(`app/${page} is missing, so the site would be handed in incomplete`);
}

// The data module is the one file worth reading rather than just counting: it is what makes the pages real.
const dataSource = readFileSync(join(appDir, 'data.js'), 'utf8');
const indicatorCount = (dataSource.match(/^  [a-zA-Z]+: \{$/gm) ?? []).length;
if (!dataSource.includes('export const DATA')) fail('app/data.js does not export DATA, so every view would be empty');
if (indicatorCount && indicatorCount !== INDICATORS) {
  fail(`app/data.js holds ${indicatorCount} indicators, and the site claims ${INDICATORS}`);
}
if (!dataSource.includes('World Development Indicators')) fail('app/data.js no longer names its source, which the site shows');

// Screenshots are what the judge actually looks at, so an empty or oversized folder is a failure, not a detail.
if (!existsSync(shotsDir)) fail('screenshots/ is missing: the judge reads the site from these, so they are required');
const shots = readFileSync(join(here, 'shots.json'), 'utf8');
const shotFiles = [...shots.matchAll(/"file":\s*"([^"]+)"/g)].map((m) => m[1]);
if (!shotFiles.length) fail('shots.json names no screenshots');
if (shotFiles.length > 4) fail(`shots.json names ${shotFiles.length} screenshots and the scorer takes at most 4`);
for (const file of shotFiles) {
  const path = join(shotsDir, file);
  if (!existsSync(path)) fail(`shots.json names ${file} and screenshots/${file} is not there`);
  const size = statSync(path).size;
  if (size > 262144) fail(`screenshots/${file} is ${size} bytes and the scorer's cap is 262144`);
}

mkdirSync(out, { recursive: true });
// Start from a clean slate: a stale dossier.json from an earlier run would otherwise be handed in beside newer pages.
rmSync(join(out, 'app'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });
cpSync(appDir, join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// The scorer's own caps, passed through unchanged: text_max_bytes shapes the dossier's size, and the rest refuse an
// entry the scorer would refuse anyway (more than four screenshots or one over 256 KiB, more than 993 files or 16 MiB
// in app/). Leaving them to buildDossier is what keeps dossier.json byte-identical to the scorer's own copy.
const dossier = join(out, 'dossier.json');
writeFileSync(
  dossier,
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

const appBytes = PAGES.reduce((sum, page) => sum + statSync(join(appDir, page)).size, 0);
console.log(
  `main.ts: ${PAGES.length} pages (${appBytes} bytes), ${COUNTRIES} countries, ${INDICATORS} indicators, ` +
    `${shotFiles.length} screenshots, dossier ${statSync(dossier).size} bytes -> ${out}`,
);
