import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const projectRoot = path.resolve(import.meta.dirname, '..');
const offlineHtml = path.join(projectRoot, 'exports', 'open-zdj9-trainer-offline.html');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

// 1) Sanitization & terminology audit across repository source files
const forbiddenTerms = [
  ['CP', 'SC'].join(''),
  ['CR', 'SC'].join(''),
  ['周', '大为'].join(''),
  ['昆', '明'].join(''),
  ['通号', '部'].join(''),
  ['塘子', '巷'].join(''),
  ['原', '厂'].join(''),
  ['Solid', 'Works'].join(''),
  ['锁闭杆', '.mpg'].join(''),
  ['视频', '1'].join(''),
  ['frame', '_'].join(''),
  ['兴', '滇'].join(''),
  ['五一', '劳动'].join(''),
  ['大', '视野'].join(''),
  ['T1-', 'T8'].join(''),
  ['T1–', 'T8'].join(''),
  ['T7-', 'T8'].join(''),
  ['T8', '阶段'].join(''),
  ['T8 ', '阶段'].join('')
];

const skipDirs = new Set(['node_modules', '.git', 'dist', 'exports']);
const skipFiles = new Set(['package-lock.json']);
const textExts = new Set(['.js', '.mjs', '.json', '.html', '.css', '.md', '.yml', '.yaml']);
const hits = [];

function scanDir(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skipDirs.has(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      scanDir(full);
    } else if (!skipFiles.has(ent.name) && textExts.has(path.extname(ent.name).toLowerCase())) {
      const content = fs.readFileSync(full, 'utf8');
      for (const term of forbiddenTerms) {
        if (content.includes(term)) {
          hits.push(`${path.relative(projectRoot, full)} -> "${term}"`);
        }
      }
    }
  }
}
scanDir(projectRoot);
console.log('Sanitization hits:', hits.length);
if (hits.length > 0) {
  console.error('FORBIDDEN TERMS FOUND:\n' + hits.join('\n'));
  process.exit(1);
}

// 2) End-to-end Playwright verification on standalone offline HTML
if (!fs.existsSync(offlineHtml)) {
  console.error('Missing offline HTML bundle. Run npm run build:offline first.');
  process.exit(1);
}

const browser = await chromium.launch({
  executablePath: edgePath,
  headless: true,
  args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist']
});

const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1
});

const errors = [];
page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`CONSOLE_ERR: ${msg.text()}`);
});

await page.goto(pathToFileURL(offlineHtml).href, { waitUntil: 'load' });
await page.waitForTimeout(800);

// Check exploded view screenshot
await page.click('[data-struct="exploded"]');
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_exploded.png') });

// Scenario: ZDJ9-T6-NO-TAIL
await page.selectOption('#trn-scenario-select', 'ZDJ9-T6-NO-TAIL');
await page.waitForTimeout(1300);
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.setCycleRatio(1.0));
await page.waitForTimeout(350);

// Verify red-line block when clicking test point before safety confirmation
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(250);
const redLineVisible = await page.isVisible('#trn-redline-banner');
if (!redLineVisible) throw new Error('Expected safety red-line banner before confirm_safety');

// Confirm safety, open cover, select feeler gauge, measure gap -> 3.8 mm
await page.click('#trn-btn-safety');
await page.click('[data-struct="openLid"]');
await page.click('[data-tool="feeler_gauge"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(350);
const t6ProbeText = await page.textContent('.trn-probe-card');
if (!t6ProbeText.includes('3.8 mm')) {
  throw new Error(`Expected T6 gap reading 3.8 mm, got: ${t6ProbeText}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_t6_no_tail.png') });

// Scenario: ZDJ9-T7-LOSS-IND (clean full curve with intact T6 tail + still loss of indication)
await page.selectOption('#trn-scenario-select', 'ZDJ9-T7-LOSS-IND');
await page.waitForTimeout(500);
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.setCycleRatio(1.0));
await page.waitForTimeout(350);

// Scrub curve via mouse click so inspect_curve flag is recorded
const chartBox = await page.locator('.trn-chart-canvas').boundingBox();
await page.mouse.click(chartBox.x + chartBox.width * 0.90, chartBox.y + chartBox.height * 0.5);
await page.waitForTimeout(200);

// Follow clean workflow: safety -> openLid -> feeler_gauge(BP_GAP_CHECK) -> electrical_probe(SW_IND_CONTACT, TERM_IND_X1_X3)
await page.click('#trn-btn-safety');
await page.click('[data-struct="openLid"]');
await page.click('[data-tool="feeler_gauge"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(200);
const t7GapText = await page.textContent('.trn-probe-card');
if (!t7GapText.includes('2.0 mm')) {
  throw new Error(`Expected T7 gap reading 2.0 mm, got: ${t7GapText}`);
}

await page.click('[data-tool="electrical_probe"]');
await page.click('.trn-tp-pin[data-point-id="SW_IND_CONTACT"]');
await page.waitForTimeout(200);
const swText = await page.textContent('.trn-probe-card');
if (!swText.includes('OL')) {
  throw new Error(`Expected open circuit (OL) at SW_IND_CONTACT, got: ${swText}`);
}
await page.click('.trn-tp-pin[data-point-id="TERM_IND_X1_X3"]');
await page.waitForTimeout(200);

// Ask offline tutor & ensure non-spoiling response
await page.fill('#trn-tutor-input', '请直接告诉我答案是什么故障？');
await page.click('#trn-tutor-form button[type="submit"]');
await page.waitForTimeout(300);
const tutorText = await page.textContent('#trn-tutor-messages');
if (tutorText.includes('ZDJ9-T7-LOSS-IND')) {
  throw new Error('Tutor leaked scenarioId directly!');
}

// Submit T7 diagnosis + remediations
await page.selectOption('#trn-diag-select', 'T7');
await page.check('input[value="CLEAN_SWITCH_CONTACT"]');
await page.check('input[value="CHECK_IND_CIRCUIT"]');
await page.click('#trn-btn-submit');
await page.waitForTimeout(400);

const evalScore = Number(await page.textContent('.trn-eval-score').then((t) => t.split('/')[0]));
const printHtml = await page.innerHTML('#print-report-root');
const hasCurvePng = printHtml.includes('data:image/png;base64,');

await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_t7_eval.png') });
await browser.close();

console.log(JSON.stringify({
  sanitizationHits: hits.length,
  errors,
  redLineVisible,
  t6GapVerified: true,
  t7GapAndOpenCircuitVerified: true,
  evalScore,
  hasCurvePng
}, null, 2));

if (errors.length > 0 || evalScore < 85 || !hasCurvePng) {
  process.exit(1);
}
