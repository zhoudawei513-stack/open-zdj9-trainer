import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const projectRoot = path.resolve(import.meta.dirname, '..');
const offlineHtml = path.join(projectRoot, 'exports', 'open-zdj9-trainer-offline.html');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

// 1) Sanitization & domain-accuracy audit across repository source files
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
  ['外', '锁闭'].join(''),
  ['燕', '尾'].join(''),
  ['C 型', '锁钩'].join(''),
  ['C型', '锁钩'].join(''),
  ['DC ', '65 V'].join(''),
  ['Q/KD', 'YBZ'].join(''),
  ['大梨', '园'].join(''),
  ['大板', '桥'].join(''),
  ['石', '咀'].join(''),
  ['环城', '南路'].join(''),
  ['严家', '山'].join(''),
  ['五腊', '村'].join(''),
  ['羊肠', '村'].join(''),
  ['东部', '汽车'].join(''),
  ['霸', '州'].join(''),
  ['冀', '精'].join(''),
  ['16', '88'].join(''),
  ['cg', 'model'].join(''),
  ['徐文', '涛'].join(''),
  ['轨一', '班组'].join(''),
  ['首期', '车间'].join('')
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
await page.waitForTimeout(900);

// V7 Check 1: Default CLOSED lids in Diagnosis Mode + V6 default-OFF pins
const initPinCount = await page.locator('.trn-tp-pin:visible').count();
const initToggleText = await page.textContent('#trn-btn-toggle-pins');
const initDiagLids = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getLidStates());
if (initPinCount !== 0 || !initToggleText.includes('显示词条')) {
  throw new Error(`Expected 0 visible .trn-tp-pin on initial load (got ${initPinCount}) and button '显示词条' (got ${initToggleText})`);
}
if (initDiagLids.cLidOpen || initDiagLids.dLidOpen || initDiagLids.cBoxOpen || initDiagLids.dBoxOpen) {
  throw new Error(`Expected all lids/boxes CLOSED by default, got: ${JSON.stringify(initDiagLids)}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v7_default_closed.png') });

// Turn pins ON for scripted Diagnosis Mode checks
await page.click('#trn-btn-toggle-pins');
await page.waitForTimeout(250);
const shownDiagPins = await page.locator('.trn-tp-pin:visible').count();
if (shownDiagPins === 0) {
  throw new Error('Expected .trn-tp-pin to become visible after clicking #trn-btn-toggle-pins');
}

// A) Normal baseline: first confirm gate blocks measuring inside CLOSED lid!
await page.click('#trn-btn-safety');
await page.click('[data-tool="meter_287c"]');
await page.click('.m287-range-btn[data-range="v_ac"]');
await page.click('.trn-tp-pin[data-point-id="TERM_POWER_X1_X2"]');
await page.waitForTimeout(200);
const gateDiagMsg = await page.textContent('#trn-live-feedback');
if (!gateDiagMsg.includes('未开') && !gateDiagMsg.includes('专用钥匙')) {
  throw new Error(`Expected closed-lid gate block in Diagnosis Mode, got: ${gateDiagMsg}`);
}
// Open C-machine lid using dedicated signal key!
await page.click('[data-tool="key"]');
const cKeyPosDiag = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getMaintPointClientPos('C_LID_LOCK'));
await page.mouse.click(cKeyPosDiag.x, cKeyPosDiag.y);
await page.waitForTimeout(1050);
await page.click('[data-tool="meter_287c"]');
await page.click('.m287-range-btn[data-range="v_ac"]');
await page.click('.trn-tp-pin[data-point-id="TERM_POWER_X1_X2"]');
await page.waitForTimeout(200);
const powerIdleVal = await page.textContent('#m287-val');
if (!powerIdleVal.includes('0.2')) {
  throw new Error(`Expected stationary 380V terminal ~0.2 V AC, got: ${powerIdleVal}`);
}

// Scrub into active throw (cyclePos = 0.45) -> 381.4 V AC!
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.setCycleRatio(0.45));
await page.waitForTimeout(200);
const powerMovingVal = await page.textContent('#m287-val');
if (!powerMovingVal.includes('381.4')) {
  throw new Error(`Expected moving 380V terminal 381.4 V AC, got: ${powerMovingVal}`);
}

// Measure normal indication voltage at reverse (cyclePos = 1.0)
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.setCycleRatio(1.0));
await page.click('.trn-tp-pin[data-point-id="TERM_IND_X1_X3"]');
await page.waitForTimeout(200);
const normalIndAc = await page.textContent('#m287-val');
if (!normalIndAc.includes('52.4')) {
  throw new Error(`Expected normal indication 52.4 V AC, got: ${normalIndAc}`);
}
await page.click('.m287-range-btn[data-range="v_dc"]');
await page.waitForTimeout(150);
const normalIndDc = await page.textContent('#m287-val');
if (!normalIndDc.includes('22.8')) {
  throw new Error(`Expected normal indication 22.8 V DC, got: ${normalIndDc}`);
}

// Trigger WRONG_METER_RANGE red line by selecting Ohm while energized
await page.click('.m287-range-btn[data-range="ohm"]');
await page.waitForTimeout(200);
const meterErrVal = await page.textContent('#m287-val');
if (!meterErrVal.includes('ERR')) {
  throw new Error(`Expected ERR! when measuring Ohm while live, got: ${meterErrVal}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_287c_normal.png') });

// B) Midway jam scenario: verify outcome badge text
await page.selectOption('#trn-scenario-select', 'ZDJ9-F01-JAM');
await page.waitForTimeout(300);
const jamBadge = await page.textContent('#trn-outcome-badge');
if (!jamBadge.includes('有隐患') || !jamBadge.includes('当时搬动到位')) {
  throw new Error(`Expected jam outcome badge with 隐患/到位, got: ${jamBadge}`);
}

// C) T6 scenario: verify Normal gap = 2.0mm vs Reverse fault-position gap = 3.8mm!
await page.selectOption('#trn-scenario-select', 'ZDJ9-T6-NO-TAIL');
await page.waitForTimeout(1000);
await page.click('#trn-btn-safety');
await page.click('[data-struct="openLid"]');
await page.waitForTimeout(300);
await page.click('[data-tool="feeler_gauge"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(200);
const t6NormalGap = await page.textContent('.trn-probe-card');
if (!t6NormalGap.includes('2.0 mm')) {
  throw new Error(`Expected T6 normal-position gap 2.0 mm, got: ${t6NormalGap}`);
}
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.setCycleRatio(1.0));
await page.waitForTimeout(250);
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(250);
const t6RevGap = await page.textContent('.trn-probe-card');
if (!t6RevGap.includes('3.8 mm')) {
  throw new Error(`Expected T6 reverse fault-position gap 3.8 mm, got: ${t6RevGap}`);
}
const t6DirBadge = await page.textContent('#trn-dir-badge');
if (!t6DirBadge.includes('故障位')) {
  throw new Error(`Expected T6 direction badge to mark 故障位, got: ${t6DirBadge}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_t6_dual_gap.png') });

// D) T7 scenario: clean 6.5s curve with intact T6 tail, reverse gap 2.0mm,
//    AC 110.2V / DC 0.0V (open circuit!), power off -> Ohm OL
await page.selectOption('#trn-scenario-select', 'ZDJ9-T7-LOSS-IND');
await page.waitForTimeout(1200);
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.setCycleRatio(1.0));
await page.waitForTimeout(250);

const chartBox = await page.locator('.trn-chart-canvas').boundingBox();
await page.mouse.click(chartBox.x + chartBox.width * 0.90, chartBox.y + chartBox.height * 0.5);
await page.click('#trn-btn-safety');
await page.click('[data-struct="openLid"]');

await page.click('[data-tool="feeler_gauge"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(200);
const t7RevGap = await page.textContent('.trn-probe-card');
if (!t7RevGap.includes('2.0 mm')) {
  throw new Error(`Expected T7 reverse gap 2.0 mm, got: ${t7RevGap}`);
}

await page.click('[data-tool="meter_287c"]');
await page.click('.m287-range-btn[data-range="v_ac"]');
await page.click('.trn-tp-pin[data-point-id="TERM_IND_X1_X3"]');
await page.waitForTimeout(200);
const t7OpenAc = await page.textContent('#m287-val');
if (!t7OpenAc.includes('110.2')) {
  throw new Error(`Expected T7 open-circuit indication 110.2 V AC, got: ${t7OpenAc}`);
}
await page.click('.m287-range-btn[data-range="v_dc"]');
await page.waitForTimeout(150);
const t7OpenDc = await page.textContent('#m287-val');
if (!t7OpenDc.includes('0.0 V DC')) {
  throw new Error(`Expected T7 open-circuit indication 0.0 V DC, got: ${t7OpenDc}`);
}

// Switch cutout OFF -> V8 Check 1a: start power 380V drops to 0.0 V, BUT indication voltage stays LIVE (110.2 V AC)!
await page.click('#trn-btn-power');
await page.click('.m287-range-btn[data-range="v_ac"]');
await page.click('.trn-tp-pin[data-point-id="TERM_IND_X1_X3"]');
await page.waitForTimeout(150);
const t7PowerOffIndAc = await page.textContent('#m287-val');
if (!t7PowerOffIndAc.includes('110.2')) {
  throw new Error(`Expected indication AC 110.2V even with cutout OPEN, got: ${t7PowerOffIndAc}`);
}
await page.click('.trn-tp-pin[data-point-id="TERM_POWER_X1_X2"]');
await page.waitForTimeout(150);
const t7PowerOffStartAc = await page.textContent('#m287-val');
if (!t7PowerOffStartAc.includes('0.0')) {
  throw new Error(`Expected start power 0.0V when cutout OPEN, got: ${t7PowerOffStartAc}`);
}
// Now safely measure Ohm/Cont on SW_IND_CONTACT -> OL
await page.click('.m287-range-btn[data-range="cont"]');
await page.click('.trn-tp-pin[data-point-id="SW_IND_CONTACT"]');
await page.waitForTimeout(200);
const t7Cont = await page.textContent('#m287-val');
if (!t7Cont.includes('OL')) {
  throw new Error(`Expected T7 SW_IND_CONTACT continuity OL, got: ${t7Cont}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_t7_287c_open.png') });

// Submit T7 diagnosis
await page.selectOption('#trn-diag-select', 'T7');
await page.check('input[value="CLEAN_SWITCH_CONTACT"]');
await page.check('input[value="CHECK_IND_CIRCUIT"]');
await page.click('#trn-btn-submit');
await page.waitForTimeout(350);
const evalScore = Number(await page.textContent('.trn-eval-score').then((t) => t.split('/')[0]));
const printHtml = await page.innerHTML('#print-report-root');
const hasCurvePng = printHtml.includes('data:image/png;base64,');
await page.click('#trn-eval-close');
await page.waitForTimeout(200);

// E) Switch to Routine Maintenance Mode via top-bar button
await page.click('#trn-switch-maintenance');
await page.waitForTimeout(1000);
// Hide pins to capture default unobstructed CLOSED-lid Maintenance view & verify bottom job card is NOT blurred!
await page.click('#trn-btn-toggle-pins');
await page.waitForTimeout(300);
const mntInitLids = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getLidStates());
if (mntInitLids.cLidOpen || mntInitLids.dLidOpen || mntInitLids.cBoxOpen || mntInitLids.dBoxOpen) {
  throw new Error(`Expected Maintenance Mode default lids CLOSED, got: ${JSON.stringify(mntInitLids)}`);
}
const mntCleanPins = await page.locator('.trn-tp-pin:visible').count();
const mntInitBlindCard = await page.locator('.mnt-jobcard.is-blind-mode').count();
if (mntCleanPins !== 0 || mntInitBlindCard !== 0) {
  throw new Error(`Expected clean Maintenance view: 0 pins (${mntCleanPins}) & unblurred job card (${mntInitBlindCard})`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v6_default_clean.png') });
// V8 Check 2: Right-docked job card side-by-side with AI Tutor + full-height center 3D viewport!
const curveHidden = !(await page.isVisible('#trn-curve-slot'));
const vpBox = await page.locator('#trn-viewport').boundingBox();
const jobBox = await page.locator('.mnt-jobcard').boundingBox();
const tutorBox = await page.locator('.trn-tutor-panel').boundingBox();
const throwBarVisible = await page.isVisible('#trn-throw-bar');
if (!curveHidden || !throwBarVisible || !vpBox || vpBox.height < 780 || !jobBox || !tutorBox || (jobBox.x + jobBox.width) > (tutorBox.x + 2)) {
  throw new Error(`Right-dock/throw-bar check failed: curveHidden=${curveHidden}, throwBar=${throwBarVisible}, vpH=${vpBox?.height}, job=${JSON.stringify(jobBox)}, tutor=${JSON.stringify(tutorBox)}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v8_right_dock_layout.png') });
// Re-enable pins for sequential scripted workflow checks
await page.click('#trn-btn-toggle-pins');
await page.waitForTimeout(200);
await page.selectOption('#mnt-scenario-select', 'MAINT-HAZ-02');
await page.waitForTimeout(600);

// V7 Check 2: Strict tool & closed-lid gating in Maintenance Mode
await page.click('#mnt-btn-safety');
// V9 Check 1: Free electric switch throw via floating bottom console (D -> F -> D)
await page.click('#vp-btn-throw-reverse');
await page.waitForTimeout(1150);
const throwRevPill = await page.textContent('#trn-pos-pill');
if (!throwRevPill.includes('反位(F)')) {
  throw new Error(`Expected free electric throw to 反位(F), got: ${throwRevPill}`);
}
await page.click('#vp-btn-throw-normal');
await page.waitForTimeout(1150);
const throwNormPill = await page.textContent('#trn-pos-pill');
if (!throwNormPill.includes('定位(D)')) {
  throw new Error(`Expected free electric throw back to 定位(D), got: ${throwNormPill}`);
}
// 2a) Active tool is 'key' -> clicking BOLT_MOUNT_FOOT MUST be blocked!
await page.click('.trn-tp-pin[data-point-id="BOLT_MOUNT_FOOT"]');
await page.waitForTimeout(150);
const gateBoltMsg = await page.textContent('#trn-live-feedback');
if (!gateBoltMsg.includes('小手锤')) {
  throw new Error(`Expected key->bolt block mentioning 小手锤, got: ${gateBoltMsg}`);
}
// 2b) Active tool is 'hammer' -> clicking CABLE_BOX_XB MUST be blocked!
await page.click('[data-mnt-tool="hammer"]');
await page.click('.trn-tp-pin[data-point-id="CABLE_BOX_XB"]');
await page.waitForTimeout(150);
const gateBoxMsg = await page.textContent('#trn-live-feedback');
if (!gateBoxMsg.includes('专用钥匙') && !gateBoxMsg.includes('287C')) {
  throw new Error(`Expected hammer->cableBox block, got: ${gateBoxMsg}`);
}
// 2c) Active tool is 'feeler' while C lid is CLOSED -> clicking BP_GAP_CHECK MUST be blocked!
await page.click('[data-mnt-tool="feeler"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(150);
const gateLidMsg = await page.textContent('#trn-live-feedback');
if (!gateLidMsg.includes('未开') && !gateLidMsg.includes('专用钥匙')) {
  throw new Error(`Expected closed-lid gap block, got: ${gateLidMsg}`);
}
// 2d) Hide pins so real 3D canvas click hits C_LID_LOCK directly, unlock with 3D signal key & capture animation screenshot!
await page.click('#trn-btn-toggle-pins');
await page.waitForTimeout(150);
await page.click('[data-mnt-tool="key"]');
const cKeyPos = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getMaintPointClientPos('C_LID_LOCK'));
await page.mouse.click(cKeyPos.x, cKeyPos.y);
await page.waitForTimeout(380);
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v7_key_unlock.png') });
await page.waitForTimeout(850);
const afterCKey = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getLidStates());
if (!afterCKey.cLidOpen) {
  throw new Error(`Expected C lid OPEN after key unlock, got: ${JSON.stringify(afterCKey)}`);
}
await page.click('#trn-btn-toggle-pins');
await page.waitForTimeout(150);

// E1) Verify Priority Out-of-Order Guard: clicking Level 4 gap (now unlocked!) BEFORE Levels 0/0.5/1 triggers warning
await page.click('[data-mnt-tool="feeler"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(250);
const prioWarn = await page.textContent('#mnt-redline-banner');
if (!prioWarn.includes('优先级')) {
  throw new Error(`Expected priority out-of-order warning, got: ${prioWarn}`);
}

// E2) Reload MAINT-HAZ-02 cleanly for zero-penalty full run
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.loadMaintenanceScenario('MAINT-HAZ-02'));
await page.waitForTimeout(600);

// Step 1: Radio call-and-response & safety confirmation (red beacon on)
await page.click('#mnt-btn-safety');
// Unlock C machine lid & C cable box with dedicated signal key
await page.click('#mnt-btn-machine-lid');
await page.click('#mnt-btn-cable-lid');
await page.waitForTimeout(1050);

// Step 2: V8 Check 1b — Cutout OPEN still measures indication voltage at BOTH Cable Box & Internal Wago!
await page.click('#mnt-btn-power'); // Cut start power OFF
await page.click('[data-mnt-tool="meter_287c"]');
await page.click('.m287-range-btn[data-range="v_ac"]');
await page.click('.trn-tp-pin[data-point-id="CABLE_BOX_XB"]');
await page.waitForTimeout(700);
const cbVac = await page.textContent('#m287-val');
if (!cbVac.includes('51.9')) {
  throw new Error(`Expected MAINT-HAZ-02 HZ-12 cable box 51.9 V AC (even with cutout OPEN), got: ${cbVac}`);
}
// Return camera to C-machine inside view so internal indication terminal pin is visible!
await page.click('[data-mnt-cam="top_inside"]');
await page.waitForTimeout(750);
await page.click('.trn-tp-pin[data-point-id="C_INTERNAL_IND"]');
await page.waitForTimeout(350);
const intVac = await page.textContent('#m287-val');
if (!intVac.includes('51.9')) {
  throw new Error(`Expected MAINT-HAZ-02 C internal indication 51.9 V AC (even with cutout OPEN), got: ${intVac}`);
}
await page.click('#mnt-btn-power'); // Restore start power for later electric tests
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_hz12_cablebox.png') });

// Capture 4-rod internal-locking linkage close-up
await page.click('[data-mnt-cam="linkage"]');
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_4rod_intlink.png') });

// Step 3: Hammer check mount bolt & hanging iron bolt (switch camera to bolts view first!)
await page.click('[data-mnt-cam="bolts"]');
await page.waitForTimeout(700);
await page.click('[data-mnt-tool="hammer"]');
await page.click('.trn-tp-pin[data-point-id="BOLT_MOUNT_FOOT"]');
await page.waitForTimeout(200);
await page.click('.trn-tp-pin[data-point-id="BOLT_HANGING_IRON"]');
await page.waitForTimeout(250);
const looseText = await page.textContent('.trn-probe-card');
if (!looseText.includes('松动')) {
  throw new Error(`Expected loose hanging iron bolt warning, got: ${looseText}`);
}
await page.click('#trn-probe-action'); // Tighten bolt!
await page.waitForTimeout(200);

// Step 4: Feeler gauge check Level 0 stroke & Level 0.5 close-fit length (overview camera)
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(700);
await page.click('[data-mnt-tool="feeler"]');
await page.click('.trn-tp-pin[data-point-id="RAIL_FIT_CHECK"]');
await page.waitForTimeout(250);
const fitTxt = await page.textContent('.trn-probe-card');
if (!fitTxt.includes('161') || !fitTxt.includes('0.12')) {
  throw new Error(`Expected Level 0/0.5 stroke & fit reading (161/0.12), got: ${fitTxt}`);
}

// Step 5: Level 1 TWO-STEP Electric Throw Safety Tests (1st traction C: 2mm lock / 4mm non-lock; 2nd traction D: 6mm non-lock)
await page.click('[data-mnt-tool="gauge_24"]');
await page.click('#mnt-btn-test-2mm');
await page.waitForTimeout(200);
const attn2 = await page.locator('#vp-btn-throw-test.is-attention').count();
if (attn2 !== 1) {
  throw new Error(`Expected #vp-btn-throw-test.is-attention after inserting 2mm hammer, got ${attn2}`);
}
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1150);
const gauge2Txt = await page.textContent('#mnt-gauge-status');
if (!gauge2Txt.includes('启动片落下')) {
  throw new Error(`Expected 2mm lock test to mention 启动片落下, got: ${gauge2Txt}`);
}
await page.click('#mnt-btn-test-4mm');
await page.waitForTimeout(200);
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1200);
const gauge4Txt = await page.textContent('#mnt-gauge-status');
if (!gauge4Txt.includes('4 mm') || !gauge4Txt.includes('未锁闭') || !gauge4Txt.includes('启动片仍在动作板上')) {
  throw new Error(`Expected 4mm non-lock result with 启动片仍在动作板上, got: ${gauge4Txt}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v9_throw_console_4mm.png') });
// V8 Check 3a: Right-click 3D 4mm hammer to remove it via context menu!
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.flyToPreset('hammer_closeup'));
await page.waitForTimeout(800);
const hammerPos = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getContextTargetClientPos('gauge_hammer'));
if (!hammerPos || !hammerPos.inView) {
  throw new Error(`Expected 3D test hammer in view for right-click: ${JSON.stringify(hammerPos)}`);
}
await page.mouse.click(hammerPos.x, hammerPos.y, { button: 'right' });
await page.waitForTimeout(200);
const ctxHammerText = await page.textContent('#trn-ctx-menu');
if (!ctxHammerText.includes('取出 4mm 试验锤')) {
  throw new Error(`Expected right-click menu to remove 4mm hammer, got: ${ctxHammerText}`);
}
await page.click('#trn-ctx-menu .trn-ctx-item.is-danger');
await page.waitForTimeout(200);

// V9 Check 2: 2nd traction point (D machine) 6mm non-lock test via GAUGE_6_POINT + electric throw!
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(650);
await page.click('.trn-tp-pin[data-point-id="GAUGE_6_POINT"]');
await page.waitForTimeout(250);
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1200);
const haz6Txt = await page.textContent('#mnt-gauge-status');
if (!haz6Txt.includes('6 mm') || !haz6Txt.includes('未锁闭')) {
  throw new Error(`Expected D-machine 6mm non-lock test result via GAUGE_6_POINT, got: ${haz6Txt}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v9_d_6mm_throw.png') });
await page.click('#mnt-btn-test-clear');
await page.waitForTimeout(150);

// Step 5b: Level 1.5 FY-15K Force Test via electric throw console (mandatory in all 8-step scenarios!)
await page.click('[data-mnt-tool="force_gauge"]');
await page.waitForTimeout(400);
await page.click('[data-fm-machine="C"]');
await page.click('#mnt-btn-power');
await page.click('#fm-btn-insert');
await page.click('#mnt-btn-power');
await page.click('#vp-btn-throw-reverse'); // forward slip test (D->F)
await page.waitForTimeout(1100);
await page.click('#vp-btn-throw-normal');  // reverse slip test (F->D)
await page.waitForTimeout(1100);
await page.click('#fm-btn-clear');

// Step 6a: Cut off power -> insert hand crank -> bidirectional drive (D->F) -> check rebound (48°) -> RIGHT-CLICK remove!
await page.click('#mnt-btn-power');
await page.click('[data-mnt-tool="crank"]');
await page.click('#mnt-btn-crank-in');
await page.waitForTimeout(700);
await page.click('#hc-btn-to-rev');
await page.waitForTimeout(1650);
const crankTxt = await page.textContent('#mnt-crank-status');
if (!crankTxt.includes('48°')) {
  throw new Error(`Expected 48° tight rebound warning, got: ${crankTxt}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_maint_crank.png') });
// V8 Check 3b: Right-click hand crank HUD/3D crank to open context menu and remove crank!
const hcBox = await page.locator('.trn-hand-crank').boundingBox();
await page.mouse.click(hcBox.x + 80, hcBox.y + 18, { button: 'right' });
await page.waitForTimeout(200);
const ctxCrankText = await page.textContent('#trn-ctx-menu');
if (!ctxCrankText.includes('取出手摇把')) {
  throw new Error(`Expected right-click menu to remove hand crank, got: ${ctxCrankText}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v8_rightclick_menu.png') });
await page.click('#trn-ctx-menu .trn-ctx-item.is-danger');
await page.waitForTimeout(250);

// Step 6b: Now Level 4 gap check is ALLOWED (Levels 0-2 complete!) -> Interactive Gap Gauge!
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(700);
await page.click('[data-mnt-tool="feeler"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(450);
if (!(await page.isVisible('.trn-gap-gauge'))) {
  throw new Error('Expected interactive virtualGapGauge visible on MAINT-HAZ-02 gap check');
}
await page.click('#gg-btn-snap');
await page.click('#gg-btn-confirm');
await page.waitForTimeout(200);
await page.click('#gg-btn-exit');
await page.waitForTimeout(300);

// Step 8: Lubricate external slide plates/rods, lock all lids & boxes, then Site Cleanup!
await page.click('[data-mnt-tool="oiler"]');
await page.click('.trn-tp-pin[data-point-id="LUBE_SLIDE_PLATES"]');
await page.waitForTimeout(200);
await page.click('#mnt-btn-machine-lid'); // close C & D lids
await page.click('#mnt-btn-cable-lid');   // close C & D cable boxes
await page.waitForTimeout(950);
await page.click('#mnt-btn-cleanup');
await page.waitForTimeout(250);

const maintPct = await page.textContent('#mnt-pct');
if (maintPct !== '100%') {
  throw new Error(`Expected 100% maintenance completion, got: ${maintPct}`);
}

await page.click('#mnt-btn-submit');
await page.waitForTimeout(300);
const maintScore = Number(await page.textContent('.trn-eval-score').then((t) => t.split('/')[0]));
await page.click('#trn-eval-close');

// F) Test MAINT-PRIO-03 full priority flow + bidirectional Hand Crank gap sync + 4-step gap adjustment closure
await page.selectOption('#mnt-scenario-select', 'MAINT-PRIO-03');
await page.waitForTimeout(600);
await page.click('#mnt-btn-safety');
await page.click('#mnt-btn-machine-lid');
await page.click('#mnt-btn-cable-lid');
await page.waitForTimeout(1000);
await page.click('[data-mnt-tool="meter_287c"]');
await page.click('.m287-range-btn[data-range="v_ac"]');
await page.click('.trn-tp-pin[data-point-id="CABLE_BOX_XB"]');
await page.waitForTimeout(250);
await page.click('[data-mnt-cam="bolts"]');
await page.waitForTimeout(650);
await page.click('[data-mnt-tool="hammer"]');
await page.click('.trn-tp-pin[data-point-id="BOLT_MOUNT_FOOT"]');
await page.click('.trn-tp-pin[data-point-id="BOLT_HANGING_IRON"]');
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(650);
await page.click('[data-mnt-tool="feeler"]');
await page.click('.trn-tp-pin[data-point-id="RAIL_FIT_CHECK"]');
await page.click('[data-mnt-tool="gauge_24"]');
await page.click('#mnt-btn-test-2mm');
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1150);
await page.click('#mnt-btn-test-4mm');
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1200);
await page.click('#mnt-btn-test-6mm');
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1200);
await page.click('#mnt-btn-test-clear');
// Step 5b: Level 1.5 FY-15K Force Test
await page.click('[data-mnt-tool="force_gauge"]');
await page.waitForTimeout(300);
await page.click('[data-fm-machine="C"]');
await page.click('#mnt-btn-power');
await page.click('#fm-btn-insert');
await page.click('#mnt-btn-power');
await page.click('#fm-btn-fwd');
await page.waitForTimeout(1100);
await page.click('#fm-btn-rev');
await page.waitForTimeout(1100);
await page.click('#fm-btn-clear');
await page.click('#mnt-btn-power');
await page.click('[data-mnt-tool="crank"]');
await page.click('#mnt-btn-crank-in');
await page.waitForTimeout(650);
// V7 Check 3: Bidirectional Hand Crank drives blades + syncs normal/reverse gap live!
await page.click('#hc-btn-to-rev');
await page.waitForTimeout(1650);
const hcRevGap = await page.textContent('#hc-gap-val');
const hcRevPill = await page.textContent('#trn-pos-pill');
if (!hcRevGap.includes('3.4 mm') || !hcRevPill.includes('反位(F)')) {
  throw new Error(`Expected crank at reverse showing 3.4 mm gap & 反位(F), got gap=${hcRevGap}, pill=${hcRevPill}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v7_hand_crank_sync.png') });
// Crank back to Normal (D) -> gap updates back to 2.0 mm!
await page.click('#hc-btn-to-norm');
await page.waitForTimeout(1650);
const hcNormGap = await page.textContent('#hc-gap-val');
const hcNormPill = await page.textContent('#trn-pos-pill');
if (!hcNormGap.includes('2.0 mm') || !hcNormPill.includes('定位(D)')) {
  throw new Error(`Expected crank at normal showing 2.0 mm gap & 定位(D), got gap=${hcNormGap}, pill=${hcNormPill}`);
}
// Scrub slider midway (50% = 360°) -> moving state
await page.locator('#hc-slider').fill('360');
await page.locator('#hc-slider').dispatchEvent('input');
await page.waitForTimeout(150);
const hcMidGap = await page.textContent('#hc-gap-val');
if (!hcMidGap.includes('转换中')) {
  throw new Error(`Expected crank midway showing 转换中, got: ${hcMidGap}`);
}
// Drive back to Reverse (F) -> 3.4 mm out-of-spec persists into Gap Gauge!
await page.click('#hc-btn-to-rev');
await page.waitForTimeout(1650);
await page.click('#hc-btn-remove');
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(650);
await page.click('[data-mnt-tool="feeler"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(450);
// Already at Reverse (F) from hand crank! Gap gauge MUST open directly on 3.4 mm!
await page.click('#gg-btn-snap');
await page.click('#gg-btn-confirm');
await page.waitForTimeout(250);
const prioGapBefore = await page.textContent('#gg-status');
if (!prioGapBefore.includes('3.4 mm')) {
  throw new Error(`Expected MAINT-PRIO-03 reverse gap 3.4 mm in gap gauge, got: ${prioGapBefore}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_maint_priority.png') });
await page.click('#gg-btn-adjust'); // Execute 4-step adjustment + 3-cycle/2-4mm/2-cycle closure!
await page.waitForTimeout(250);
await page.click('#gg-btn-exit');
await page.waitForTimeout(300);
// Step 8: Lubricate external slide plates, close all lids/boxes & site cleanup!
await page.click('[data-mnt-tool="oiler"]');
await page.click('.trn-tp-pin[data-point-id="LUBE_SLIDE_PLATES"]');
await page.click('#mnt-btn-machine-lid');
await page.click('#mnt-btn-cable-lid');
await page.waitForTimeout(950);
await page.click('#mnt-btn-cleanup');
await page.waitForTimeout(200);
const prioPct = await page.textContent('#mnt-pct');
if (prioPct !== '100%') {
  throw new Error(`Expected 100% completion on MAINT-PRIO-03, got: ${prioPct}`);
}
await page.click('#mnt-btn-submit');
await page.waitForTimeout(300);
const prioScore = Number(await page.textContent('.trn-eval-score').then((t) => t.split('/')[0]));
await page.click('#trn-eval-close');

// G) Test MAINT-D-FORCE-04: D-machine 2nd traction + STANDALONE FY-15K Force Meter
await page.selectOption('#mnt-scenario-select', 'MAINT-D-FORCE-04');
await page.waitForTimeout(600);
await page.click('#mnt-btn-safety');

// G1) Verify standalone instrument separation (Force Meter visible, 287C hidden)
await page.click('[data-mnt-tool="force_gauge"]');
await page.waitForTimeout(450);
const fmVisible = await page.isVisible('.trn-force-meter');
const m287Visible = await page.isVisible('.trn-meter-287c');
if (!fmVisible || m287Visible) {
  throw new Error(`Expected standalone FY-15K visible (${fmVisible}) and 287C hidden (${m287Visible})`);
}

// G2) Verify cutout enforcement: inserting 15mm obstacle while LIVE triggers ERR! & red line
await page.click('[data-fm-machine="D"]');
await page.click('#fm-btn-insert');
await page.waitForTimeout(250);
const fmErrVal = await page.textContent('#fm-val');
const fmRedline = await page.textContent('#mnt-redline-banner');
if (!fmErrVal.includes('ERR') || !fmRedline.includes('15mm')) {
  throw new Error(`Expected ERR! and 15mm cutout warning, got val=${fmErrVal}, banner=${fmRedline}`);
}

// V8 Check 4b: Verify OIL_ON_INSULATION red-line penalty when applying oil inside C machine!
await page.click('#mnt-btn-machine-lid');
await page.waitForTimeout(1200);
await page.click('[data-mnt-cam="top_inside"]');
await page.waitForTimeout(750);
await page.click('[data-mnt-tool="oiler"]');
await page.click('.trn-tp-pin[data-point-id="LUBE_FORBIDDEN_ZONE"]');
await page.waitForTimeout(200);
const oilRedline = await page.textContent('#mnt-redline-banner');
if (!oilRedline.includes('禁') && !oilRedline.includes('绝缘')) {
  throw new Error(`Expected OIL_ON_INSULATION red-line warning, got: ${oilRedline}`);
}

// G3) Reload MAINT-D-FORCE-04 cleanly for zero-penalty full run
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.loadMaintenanceScenario('MAINT-D-FORCE-04'));
await page.waitForTimeout(700);
await page.click('#mnt-btn-safety');
await page.click('#mnt-btn-machine-lid');
await page.click('#mnt-btn-cable-lid');
await page.waitForTimeout(1050);
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_turnout_frog_overview.png') });

// Capture C-machine internal close-up proving NO central 28kN trailing protector
await page.click('[data-mnt-cam="top_inside"]');
await page.waitForTimeout(750);
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_c_no_trail.png') });

// Capture frog / crossing (岔心/辙叉) close-up
await page.click('[data-mnt-cam="frog"]');
await page.waitForTimeout(800);
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_frog.png') });

// Return to overview so C-machine HZ-12 box pin is in view
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(750);

// Step 2: C-machine & D-machine HZ-12 Cable box 287C check (52.6 / 52.4 V AC)
await page.click('[data-mnt-tool="meter_287c"]');
await page.click('.m287-range-btn[data-range="v_ac"]');
await page.click('.trn-tp-pin[data-point-id="CABLE_BOX_XB"]');
await page.waitForTimeout(250);
const dCbVac = await page.textContent('#m287-val');
if (!dCbVac.includes('52.6')) {
  throw new Error(`Expected MAINT-D-FORCE-04 C-HZ12 box 52.6 V AC, got: ${dCbVac}`);
}
await page.click('[data-mnt-cam="d_cable_box"]');
await page.waitForTimeout(700);
await page.click('.trn-tp-pin[data-point-id="D_CABLE_BOX_XB"]');
await page.waitForTimeout(250);
const dBoxVac = await page.textContent('#m287-val');
if (!dBoxVac.includes('52.4')) {
  throw new Error(`Expected MAINT-D-FORCE-04 D-HZ12 box 52.4 V AC, got: ${dBoxVac}`);
}

// Step 3: Bolts
await page.click('[data-mnt-cam="bolts"]');
await page.waitForTimeout(650);
await page.click('[data-mnt-tool="hammer"]');
await page.click('.trn-tp-pin[data-point-id="BOLT_MOUNT_FOOT"]');
await page.click('.trn-tp-pin[data-point-id="BOLT_HANGING_IRON"]');

// Step 4: Level 0/0.5 C-machine + D-machine check
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(650);
await page.click('[data-mnt-tool="feeler"]');
await page.click('.trn-tp-pin[data-point-id="RAIL_FIT_CHECK"]');
await page.click('[data-mnt-cam="d_machine"]');
await page.waitForTimeout(700);
await page.click('.trn-tp-pin[data-point-id="D_MACHINE_CHECK"]');
await page.waitForTimeout(200);
const dmCardTxt = await page.textContent('.trn-probe-card');
if (!dmCardTxt.includes('70 mm') || !dmCardTxt.includes('4.0')) {
  throw new Error(`Expected D-machine 70mm / 4.0mm readout, got: ${dmCardTxt}`);
}

// Step 5a: Level 1 2mm, 4mm (C 1st traction) & 6mm (D 2nd traction) via electric throw
await page.click('[data-mnt-tool="gauge_24"]');
await page.click('#mnt-btn-test-2mm');
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1150);
await page.click('#mnt-btn-test-4mm');
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1200);
await page.click('#mnt-btn-test-6mm');
await page.click('#vp-btn-throw-test');
await page.waitForTimeout(1200);
const gauge6Txt = await page.textContent('#mnt-gauge-status');
if (!gauge6Txt.includes('6 mm')) {
  throw new Error(`Expected D-machine 6mm non-lock test result, got: ${gauge6Txt}`);
}
await page.click('#mnt-btn-test-clear');

// Step 5b: Level 1.5 Standalone FY-15K Force Meter on D-machine via electric throw console!
await page.click('[data-mnt-tool="force_gauge"]');
await page.waitForTimeout(550);
await page.click('[data-fm-machine="D"]');
await page.click('#mnt-btn-power'); // Cut OFF power first!
await page.click('#fm-btn-insert'); // Insert 15mm obstacle + load cell
await page.waitForTimeout(250);
await page.click('#mnt-btn-power'); // Restore power for slip test
await page.click('#vp-btn-throw-reverse'); // forward slip test (D->F)
await page.waitForTimeout(1100);
await page.click('#vp-btn-throw-normal');  // reverse slip test (F->D)
await page.waitForTimeout(1100);
const forceOverVal = await page.textContent('#fm-val');
const calVisible = await page.isVisible('#fm-btn-calibrate');
if (!forceOverVal.includes('8.62') || !calVisible) {
  throw new Error(`Expected D-machine over-limit 8.62 kN & calibrate button visible, got val=${forceOverVal}, cal=${calVisible}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_d_machine_force.png') });
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v9_force_throw.png') });

// Calibrate D-machine friction nut -> 7.92 kN passing & clear 15mm obstacle
await page.click('#fm-btn-calibrate');
await page.waitForTimeout(250);
const forceCalVal = await page.textContent('#fm-val');
if (!forceCalVal.includes('7.92')) {
  throw new Error(`Expected calibrated 7.92 kN readout, got: ${forceCalVal}`);
}
await page.click('#fm-btn-clear');

// Step 6: Hand crank rebound & Level 4 gap check
await page.click('[data-mnt-tool="crank"]');
await page.click('#mnt-btn-power');
await page.click('#mnt-btn-crank-in');
await page.waitForTimeout(300);
await page.click('#mnt-btn-crank-spin');
await page.click('#mnt-btn-crank-out');
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(650);
await page.click('[data-mnt-tool="feeler"]');
await page.click('.trn-tp-pin[data-point-id="BP_GAP_CHECK"]');
await page.waitForTimeout(350);
await page.click('#gg-btn-snap');
await page.click('#gg-btn-confirm');
await page.waitForTimeout(200);
await page.click('#gg-btn-exit');
await page.waitForTimeout(300);

// Step 8: Lubricate external slide plates, close all lids/boxes & site cleanup!
await page.click('[data-mnt-tool="oiler"]');
await page.click('.trn-tp-pin[data-point-id="LUBE_SLIDE_PLATES"]');
await page.click('#mnt-btn-machine-lid');
await page.click('#mnt-btn-cable-lid');
await page.waitForTimeout(950);
await page.click('#mnt-btn-cleanup');
await page.waitForTimeout(250);
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v8_8steps_complete.png') });

const forcePct = await page.textContent('#mnt-pct');
if (forcePct !== '100%') {
  throw new Error(`Expected 100% completion on MAINT-D-FORCE-04, got: ${forcePct}`);
}
await page.click('#mnt-btn-submit');
await page.waitForTimeout(300);
const forceScore = Number(await page.textContent('.trn-eval-score').then((t) => t.split('/')[0]));
await page.click('#trn-eval-close');

// H) V6 Feature Verification: Default-OFF pins, decoupled blind-card toggle,
//    real 3D raycast picking of C & D gaps with 0 visible pins, C vs D Gap Gauge macro!
// H1) Hide floating pins (job card stays CLEAR!) & verify decoupled blind-card toggle separately
await page.click('#mnt-btn-hide-hints');
await page.waitForTimeout(250);
const blindPinCount = await page.locator('.trn-tp-pin:visible').count();
const unblurredCard = await page.locator('.mnt-jobcard.is-blind-mode').count();
if (blindPinCount !== 0 || unblurredCard !== 0) {
  throw new Error(`Expected hiding pins (${blindPinCount}) NOT to blur job card (${unblurredCard})`);
}
await page.click('#mnt-btn-blind-card');
await page.waitForTimeout(150);
const hasBlindClass = await page.locator('.mnt-jobcard.is-blind-mode').count();
if (hasBlindClass !== 1) {
  throw new Error(`Expected decoupled #mnt-btn-blind-card to blur job card, got ${hasBlindClass}`);
}
await page.click('#mnt-btn-blind-card');
await page.waitForTimeout(150);

// H2) REAL 3D canvas raycast click on C-machine gap (with 0 visible .trn-tp-pin!) — reopen C & D lids first
await page.click('#mnt-btn-machine-lid');
await page.waitForTimeout(950);
await page.click('[data-mnt-cam="overview"]');
await page.waitForTimeout(850);
await page.click('[data-mnt-tool="feeler"]');
const gapCPos = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getMaintPointClientPos('BP_GAP_CHECK'));
if (!gapCPos || !gapCPos.inView) {
  throw new Error(`C-machine gap hitbox not in view: ${JSON.stringify(gapCPos)}`);
}
await page.mouse.click(gapCPos.x, gapCPos.y);
await page.waitForTimeout(950);
if (!(await page.isVisible('.trn-gap-gauge'))) {
  throw new Error('Expected virtualGapGauge to open after real 3D click on C-machine gap!');
}
const cTitle = await page.textContent('#gg-title');
const cStd = await page.textContent('#gg-std');
const cBadge = await page.textContent('#gg-stage-badge');
if (!cTitle.includes('C机') || !cStd.includes('2±0.5') || !cBadge.includes('无挤脱器')) {
  throw new Error(`Expected C-machine gap gauge (2±0.5 / 无挤脱器), got title=${cTitle}, std=${cStd}, badge=${cBadge}`);
}
// Verify blade pass / fit / block feedback on C (2.0 mm actual)
await page.click('[data-gg-blade="1.0"]');
const cLoose = await page.textContent('#gg-status');
await page.click('[data-gg-blade="3.5"]');
const cBlock = await page.textContent('#gg-status');
await page.click('[data-gg-blade="2.0"]');
const cFit = await page.textContent('#gg-status');
if (!cLoose.includes('轻松插入') || !cBlock.includes('卡滞') || !cFit.includes('恰可插入')) {
  throw new Error(`C blade feedback mismatch: loose=${cLoose} | fit=${cFit} | block=${cBlock}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v6_gap_c_macro.png') });
await page.click('#gg-btn-exit');
await page.waitForTimeout(900);

// H3) REAL 3D canvas raycast click on D-machine gap (with 0 visible .trn-tp-pin!)
const gapDPos = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getMaintPointClientPos('GAP_D_CHECK'));
if (!gapDPos || !gapDPos.inView) {
  throw new Error(`D-machine gap hitbox not in view: ${JSON.stringify(gapDPos)}`);
}
await page.mouse.click(gapDPos.x, gapDPos.y);
await page.waitForTimeout(950);
const dTitle = await page.textContent('#gg-title');
const dStd = await page.textContent('#gg-std');
const dBadge = await page.textContent('#gg-stage-badge');
if (!dTitle.includes('D机') || !dStd.includes('4±1.5') || !dBadge.includes('28kN 挤脱器')) {
  throw new Error(`Expected D-machine gap gauge (4±1.5 / 28kN 挤脱器), got title=${dTitle}, std=${dStd}, badge=${dBadge}`);
}
// Verify blade pass / fit / block feedback on D (4.0 mm actual)
await page.click('[data-gg-blade="2.0"]');
const dLoose = await page.textContent('#gg-status');
await page.click('[data-gg-blade="5.5"]');
const dBlock = await page.textContent('#gg-status');
await page.click('[data-gg-blade="4.0"]');
const dFit = await page.textContent('#gg-status');
if (!dLoose.includes('轻松插入') || !dBlock.includes('卡滞') || !dFit.includes('恰可插入')) {
  throw new Error(`D blade feedback mismatch: loose=${dLoose} | fit=${dFit} | block=${dBlock}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v6_gap_d_macro.png') });
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_gap_gauge_blind.png') });
await page.click('#gg-btn-exit');
await page.waitForTimeout(400);

// Exit blind/hidden pins toggle check back ON briefly
await page.click('#mnt-btn-hide-hints');
await page.waitForTimeout(200);

// H2) Steel Ruler Macro measurement at 1st traction point (C-machine 160 mm)
await page.click('[data-mnt-tool="ruler"]');
await page.waitForTimeout(850);
const srVisible = await page.isVisible('.trn-steel-ruler');
if (!srVisible) {
  throw new Error('Expected interactive steel ruler HUD visible on macro zoom');
}
await page.click('#sr-btn-snap');
await page.click('#sr-btn-confirm');
await page.waitForTimeout(300);
const srStatus = await page.textContent('#sr-status');
if (!srStatus.includes('160 mm') || !srStatus.includes('符合标准')) {
  throw new Error(`Expected steel ruler confirm 160 mm pass, got: ${srStatus}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_steel_ruler_macro.png') });
await page.click('#sr-btn-exit');
await page.waitForTimeout(350);

// H3) Cruciform 2/4/6/10mm spring-shaft test hammer close-up
await page.click('[data-mnt-tool="gauge_24"]');
await page.click('#mnt-btn-test-2mm');
await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.flyToPreset('hammer_closeup'));
await page.waitForTimeout(850);
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_cross_hammer.png') });
await page.click('#mnt-btn-test-clear');

// I) V10 Optional Bilingual (中文 / EN) Switch Check
await page.click('#trn-lang-en');
await page.waitForTimeout(300);
const htmlLangEn = await page.evaluate(() => document.documentElement.lang);
const maintBtnEn = await page.textContent('#trn-switch-maintenance');
const jobCardTitleEn = await page.textContent('.mnt-jobcard .trn-chart-title');
const throwBtnEn = await page.textContent('#vp-btn-throw-test');
const pinToggleEn = await page.textContent('#trn-btn-toggle-pins');
if (htmlLangEn !== 'en' || !maintBtnEn.includes('Maintenance') || !jobCardTitleEn.includes('Standard Job Card') || !throwBtnEn.includes('Throw') || (!pinToggleEn.includes('Pins'))) {
  throw new Error(`EN switch failed: lang=${htmlLangEn}, maint=${maintBtnEn}, job=${jobCardTitleEn}, throw=${throwBtnEn}, pin=${pinToggleEn}`);
}
await page.click('.trn-chip-btn >> nth=0');
await page.waitForTimeout(250);
const tutorReplyEn = await page.textContent('.trn-tutor-messages');
if (!/[A-Za-z]{6,}/.test(tutorReplyEn)) {
  throw new Error(`Expected English tutor reply after EN switch, got: ${tutorReplyEn}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v10_bilingual_en_maint.png') });

// Switch back to Diagnosis Mode while in EN and verify bilingual curve chart & cockpit
await page.click('#trn-switch-diagnosis');
await page.waitForTimeout(500);
const backMode = await page.evaluate(() => window.__OPEN_ZDJ9_TRAINER__.getAppMode());
const chartTitleEn = await page.textContent('.trn-chart-title');
const safetyBtnEn = await page.textContent('#trn-btn-safety');
if (!chartTitleEn.includes('3-Phase Action Current Curve') || !safetyBtnEn.includes('Safety')) {
  throw new Error(`EN Diagnosis Mode mismatch: chart=${chartTitleEn}, safety=${safetyBtnEn}`);
}
await page.screenshot({ path: path.join(projectRoot, 'exports', 'verify_v10_bilingual_en_diag.png') });

// Restore default Simplified Chinese (zh-CN)
await page.click('#trn-lang-zh');
await page.waitForTimeout(250);
const htmlLangZh = await page.evaluate(() => document.documentElement.lang);
const diagBtnZh = await page.textContent('#trn-switch-diagnosis');
if (htmlLangZh !== 'zh-CN' || !diagBtnZh.includes('曲线诊断模式')) {
  throw new Error(`ZH restore failed: lang=${htmlLangZh}, diag=${diagBtnZh}`);
}

await browser.close();

console.log(JSON.stringify({
  sanitizationHits: hits.length,
  errors,
  powerIdleVal,
  powerMovingVal,
  normalIndAc,
  normalIndDc,
  meterErrVal,
  t6DualGapVerified: true,
  t7OpenAc,
  t7OpenDc,
  t7Cont,
  evalScore,
  hasCurvePng,
  cbVac,
  maintPct,
  maintScore,
  prioPct,
  prioScore,
  prioGuardVerified: true,
  forcePct,
  forceScore,
  forceMeterStandalone: true,
  blindModeVerified: true,
  defaultPinsHiddenVerified: true,
  defaultClosedLidVerified: true,
  toolGatingVerified: true,
  handCrankSyncVerified: true,
  indicationPowerOffVerified: true,
  internalIndVerified: true,
  rightClickRemoveVerified: true,
  rightDockLayoutVerified: true,
  lubeAndCleanupVerified: true,
  electricThrowControlVerified: true,
  tractionPoint246Verified: true,
  forceThrowSyncVerified: true,
  gapGaugeCDVerified: true,
  steelRulerVerified: true,
  bilingualSwitchVerified: true,
  backMode
}, null, 2));

if (errors.length > 0 || evalScore < 85 || maintScore < 100 || prioScore < 100 || forceScore < 100 || !hasCurvePng || backMode !== 'diagnosis') {
  process.exit(1);
}
