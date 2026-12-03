import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const ALL_HTML_PAGES = [
  'index.html',
  'planner.html',
  'qa-report.html',
  'login.html',
  'admin-login.html',
  'halong.html',
  'hoian.html',
  'sapa.html',
  'phuquoc.html',
  'danang.html',
  'ninhbinh.html',
];

const DESTINATION_SLUGS = ['halong', 'hoian', 'sapa', 'phuquoc', 'danang', 'ninhbinh'];

const FORBIDDEN_CORRUPTED_STRINGS = [
  'Flag_of_France',
  'Flag_of_the_Republic_of_China',
  'Blackpink',
  'White_rhino',
  'Rhino_%28132626781%29',
  'Map_of_the_Long_March',
  'Emperor_Gia_Long',
  '%D0%9E%D1%80%D0%BB%D0%BE%D0%B2',
  '%E8%9C%80%E6%B1%89',
  'B%C3%A0_%C4%90en',
  'Blue_Boat_House',
  'Notre_dame_saigon',
  'Haiphong2020',
  'Côn Đảo Phú Quốc',
  'Trắc Phẳng',
];

test('TC-TRV-08: All 11 HTML pages exist, declare UTF-8 + responsive viewport + PWA manifest + title, and avoid blocking alert()', () => {
  for (const page of ALL_HTML_PAGES) {
    const fullPath = path.join(ROOT, page);
    assert.ok(fs.existsSync(fullPath), `Missing expected HTML page: ${page}`);
    const html = fs.readFileSync(fullPath, 'utf8');

    assert.match(html, /charset=["']?utf-8["']?/i, `${page} missing UTF-8 charset`);
    assert.match(html, /name=["']viewport["']/i, `${page} missing responsive viewport meta`);
    assert.match(html, /rel=["']manifest["']/i, `${page} missing PWA manifest link`);
    assert.match(html, /name=["']theme-color["']/i, `${page} missing theme-color meta`);
    assert.match(html, /<title>\s*[^<]+\s*<\/title>/i, `${page} missing non-empty <title>`);
    if (page !== 'qa-report.html') {
      assert.ok(!/\balert\s*\(/.test(html), `${page} contains blocking alert() call`);
    }
  }
});

test('TC-TRV-09: All local href, src, and inline background-image assets resolve to existing files', () => {
  const attrRegex = /(?:href|src)=["']([^"']+)["']/gi;
  const bgRegex = /url\(['"]?([^'")]+)['"]?\)/gi;

  for (const page of ALL_HTML_PAGES) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    const refs = [];

    let m;
    while ((m = attrRegex.exec(html)) !== null) refs.push(m[1]);
    while ((m = bgRegex.exec(html)) !== null) refs.push(m[1]);

    for (const rawRef of refs) {
      if (
        !rawRef ||
        rawRef.startsWith('#') ||
        rawRef.startsWith('http://') ||
        rawRef.startsWith('https://') ||
        rawRef.startsWith('mailto:') ||
        rawRef.startsWith('tel:') ||
        rawRef.startsWith('data:') ||
        rawRef.includes('${')
      ) {
        continue;
      }
      const cleanRel = rawRef.split('?')[0].split('#')[0];
      if (!cleanRel) continue;
      const resolved = path.join(ROOT, cleanRel);
      assert.ok(fs.existsSync(resolved), `Broken local asset/link "${rawRef}" in ${page}`);
    }
  }
});

test('TC-TRV-10: All 6 destination pages have 6 verified attraction cards, hero fallbacks, and deep-linked Planner CTAs', () => {
  for (const slug of DESTINATION_SLUGS) {
    const page = `${slug}.html`;
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');

    const cardCount = (html.match(/class="suggested-card"/g) || []).length;
    assert.equal(cardCount, 6, `${page} should contain exactly 6 suggested attraction cards`);

    const fallbackCount = (html.match(/onerror="this\.onerror=null;this\.src='assets\/img\//g) || []).length;
    assert.equal(fallbackCount, 6, `${page} should attach local hero image fallback to all 6 cards`);

    assert.ok(
      html.includes(`planner.html?dest=${slug}`),
      `${page} sidebar CTA should deep-link to planner.html?dest=${slug}`
    );
    assert.ok(html.includes('class="detail-breadcrumb"'), `${page} should include breadcrumb navigation`);
    assert.ok(html.includes('class="cross-dest-section"'), `${page} should include cross-destination explorer`);

    for (const badToken of FORBIDDEN_CORRUPTED_STRINGS) {
      assert.ok(!html.includes(badToken), `${page} still contains corrupted token: ${badToken}`);
    }
  }
});

test('TC-TRV-11: Chart.js lifecycle, PWA manifest/SW, themechange broadcast, zero blocking dialogs & NFR image budget (<1.2MB)', () => {
  const plannerJs = fs.readFileSync(path.join(ROOT, 'assets/js/planner.js'), 'utf8');
  const themeJs = fs.readFileSync(path.join(ROOT, 'assets/js/theme.js'), 'utf8');
  assert.ok(plannerJs.includes('progressChart.destroy()'), 'planner.js must guard detached progressChart');
  assert.ok(plannerJs.includes('budgetChart.destroy()'), 'planner.js must guard detached budgetChart');
  assert.ok(plannerJs.includes('progressChart.update()'), 'planner.js should morph progressChart smoothly in-place');
  assert.ok(!plannerJs.includes('data: [2, 5]'), 'planner.js must not hardcode static [2, 5] chart data');
  assert.ok(themeJs.includes("register('sw.js')"), 'theme.js must register sw.js service worker');
  assert.ok(themeJs.includes("'themechange'"), 'theme.js must dispatch themechange event');

  // Recursively verify zero blocking alert()/confirm() across all runtime JS modules (excluding qa-runner test strings)
  const walkJs = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walkJs(full) : /\.(?:js|mjs)$/.test(entry.name) ? [full] : [];
    });
  for (const scriptPath of walkJs(path.join(ROOT, 'assets/js'))) {
    if (path.basename(scriptPath) === 'qa-runner.js') continue;
    const code = fs.readFileSync(scriptPath, 'utf8');
    assert.ok(!/\b(?:alert|confirm)\s*\(/.test(code), `${path.relative(ROOT, scriptPath)} must not use blocking alert() or confirm()`);
  }

  const manifestPath = path.join(ROOT, 'manifest.webmanifest');
  const swPath = path.join(ROOT, 'sw.js');
  const iconPath = path.join(ROOT, 'assets/img/app-icon.svg');
  assert.ok(fs.existsSync(manifestPath), 'Missing PWA manifest.webmanifest');
  assert.ok(fs.existsSync(swPath), 'Missing offline Service Worker sw.js');
  assert.ok(fs.existsSync(iconPath), 'Missing SVG PWA icon assets/img/app-icon.svg');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'manifest must declare icons');
  const swContent = fs.readFileSync(swPath, 'utf8');
  assert.ok(swContent.includes('./planner.html') && swContent.includes('./qa-report.html'), 'sw.js must precache planner & qa-report');

  const imgDir = path.join(ROOT, 'assets/img');
  for (const imgFile of fs.readdirSync(imgDir)) {
    const stat = fs.statSync(path.join(imgDir, imgFile));
    assert.ok(
      stat.size < 1_200_000,
      `Bundled image ${imgFile} (${stat.size} bytes) exceeds 1.2MB NFR performance budget`
    );
  }
});
