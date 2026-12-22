/**
 * Centralized optional bilingual (zh-CN / EN) module for Open ZDJ9 3D Trainer.
 * Default language is strictly 'zh'. Users can switch between 中文 and EN anytime
 * via the topbar toggle or ?lang=en query parameter.
 */

const STORAGE_KEY = 'open_zdj9_lang';

const readInitialLang = () => {
  try {
    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search).get('lang');
      if (qs === 'en' || qs === 'zh') return qs;
      const saved = window.localStorage?.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'zh') return saved;
    }
  } catch {
    // Ignore storage access errors in restricted offline/sandbox contexts
  }
  return 'zh';
};

let currentLang = readInitialLang();

export const getLang = () => currentLang;
export const isEn = () => currentLang === 'en';
export const t = (zh, en) => (currentLang === 'en' ? en : zh);

export const setLang = (lang) => {
  currentLang = lang === 'en' ? 'en' : 'zh';
  try {
    if (typeof window !== 'undefined') {
      window.localStorage?.setItem(STORAGE_KEY, currentLang);
    }
  } catch {
    // Silent fallback
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';
  }
  return currentLang;
};

export const DIAG_OPTIONS_EN = {
  NORMAL: 'Normal Baseline (No Fault)',
  T3_JAM: 'T3–T5 Mid-Throw Jam (Latent Hazard / Slide-Plate Debris)',
  T6: 'T6 Missing Tail (Gap Off-Center / Check Pillar Blocked)',
  T7: 'T7 Normal Curve, Loss of Indication (Open Circuit / Contact)',
  T8: 'T8 Other Fault Category'
};

export const REM_OPTIONS_EN = {
  RECORD_BASELINE: 'Archive 6.5s baseline current curve and normal/reverse gaps',
  CLEAR_SLIDE_PLATE: 'Lock out track, remove slide-plate debris, and relubricate',
  RETEST_SWITCH: 'Re-throw and verify 6.5s T1–T6 curve & dual gaps',
  ADJUST_IND_GAP: 'Adjust reverse gap to 2±0.5 mm and verify 4 mm non-lock',
  CLEAN_SWITCH_CONTACT: 'Power off, clean & adjust auto-switch contact tension',
  CHECK_IND_CIRCUIT: 'Use 287C meter to trace open/loose indication circuit points'
};

export const SCENARIO_EN = {
  'ZDJ9-F00-NORMAL': {
    title: 'Normal Baseline Throw (N → R · 6.5s)',
    description: 'Establishes the healthy 6.5s ZDJ9 current curve (complete T1–T6 with T6 slow-release tail), 5-wire indication voltage (AC ~52V / DC ~23V), and 2.0 mm dual gaps.',
    directionBadge: 'Normal (D) → Reverse (F)',
    outcomeBadge: 'Normal Lock · Indication Active'
  },
  'ZDJ9-F01-JAM': {
    title: 'Slide-Plate Debris Jam (T3–T5 Spike)',
    description: 'Foreign object on the slide plate causes a localized T3–T5 current spike. The switch still completes and locks this throw, but poses a latent jam risk.',
    directionBadge: 'Normal (D) → Reverse (F)',
    outcomeBadge: 'Latent Hazard · Threw In Place'
  },
  'ZDJ9-T6-NO-TAIL': {
    title: 'T6 Missing Slow-Release Tail (Reverse Gap 3.8mm)',
    description: 'Normal gap is 2.0 mm, but reverse gap drifted to 3.8 mm. Motor completes T1–T5, yet the check pillar cannot drop in T6 — missing tail & loss of indication.',
    directionBadge: 'Normal (D) → Fault [Reverse F]',
    outcomeBadge: 'No T6 Tail · Loss of Indication'
  },
  'ZDJ9-T7-LOSS-IND': {
    title: 'T7 Normal Curve with Loss of Indication (Open Circuit)',
    description: '6.5s curve shows a healthy T6 tail and dual gaps measure 2.0 mm, yet indication is lost. Open-circuit reading: ~110 V AC / 0 V DC and OL continuity.',
    directionBadge: 'Normal (D) → Reverse (F)',
    outcomeBadge: 'T6 Tail OK · Open-Circuit Loss'
  }
};

export const MAINT_SCENARIO_EN = {
  'MAINT-STD-01': {
    title: 'Standard Bi-Weekly Inspection (P60-9 Internal Lock · Healthy)',
    description: 'Full routine workflow: radio confirmation & beacon → HZ-12 box/internal voltage → bolts → L0/0.5 stroke & fit → L1 1st-2/4mm & 2nd-6mm electric throw → L1.5 force → L2 crank & L4 gap → lube & closeout.'
  },
  'MAINT-HAZ-02': {
    title: 'Hazard Patrol (Loose Hanging-Iron Bolt + Tight Rebound)',
    description: 'Hidden defect drill: tap test reveals loose steel-sleeper hanging-iron bolt (tighten to close), and hand crank shows heavy 48° rebound indicating tight close-fit.'
  },
  'MAINT-PRIO-03': {
    title: 'Priority-Guarded Adjustment (Reverse Gap 3.4mm · No Skipping)',
    description: 'Reverse gap drifted to 3.4 mm. Complete L0 stroke, L0.5 close-fit, L1 1st-2/4mm & 2nd-6mm throw, L1.5 force, and L2 crank before adjusting L4 gap with 4-step closure.'
  },
  'MAINT-D-FORCE-04': {
    title: 'Dual-Machine Force Calibration (D-Machine 8.74kN + 6mm Cut)',
    description: 'Combined C+D traction drill using standalone FY-15K force meter: power-off 15 mm obstacle → powered slip test → calibrate D-machine friction nut from 8.74 kN into 7.6–8.2 kN.'
  }
};

export const PART_EN = {
  housing: {
    shortName: 'Housing & Terminals',
    standard: 'Side perpendicularity ≤10 mm; lock nuts & cotter pins intact; clean terminal block with clear wire labels.',
    curveLink: 'Misaligned mounting plate drags rods and raises T3–T5 current with friction spikes.'
  },
  lid: {
    shortName: 'Stamped Aluminum Lid',
    standard: 'Perimeter rubber gasket intact with no cracks; padlock tight and dry; hinge pins secure at 100° open.',
    curveLink: 'Moisture ingress oxidizes contacts or lowers insulation, risking T7 open-circuit indication loss.'
  },
  motor: {
    shortName: '3-Phase AC Motor',
    standard: 'AC 380V appears only during the 6.5s throw; single-wire resistance ≤54 Ω; balanced rotation.',
    curveLink: 'Produces T1 startup peak; a lost phase yields two high flat phases and one zero line.'
  },
  reducer: {
    shortName: '2-Stage Gearbox',
    standard: 'Smooth meshing with no chipped teeth; bearings/seals dry; clean low-temp grease.',
    curveLink: 'Gear wear lengthens T3–T5 throw duration beyond the 6.5s baseline without spiking peak current.'
  },
  clutch: {
    shortName: 'Friction Clutch',
    standard: 'Dry 7-disc 12-spring pack calibrated to rated window; yellow lock tab engaged; NO oil allowed.',
    curveLink: 'Slips continuously on stalled jam, holding flat friction current until timeout cutout.'
  },
  ballscrew: {
    shortName: 'Ball Screw & Sleeve',
    standard: 'Thin uniform grease film with zero debris; thrust cap bolts tight; smooth sleeve travel.',
    curveLink: 'Sets T2 unlock & T3–T5 stability; poor lubrication raises throw current uniformly by 18–25%.'
  },
  actionplate: {
    shortName: 'Action Plate (Snap Cam)',
    standard: 'Dual blue snap plates slide freely under spring force; 45° cam faces free of deep wear.',
    curveLink: 'Sticking snap plates distort the T6 contact switching tail and cause arcing.'
  },
  throwrod: {
    shortName: 'Throw Rod & Lock Bar',
    standard: 'Lock block engages notch crisply; pin-hole play ≤1 mm; never weld-extend rods.',
    curveLink: 'T2 overcomes static friction; mid-throw slide-plate debris causes localized T3–T5 spikes.'
  },
  switchgroup: {
    shortName: 'Auto Switch & Protector',
    standard: 'C-machine: rigid bridge (no trailing protector). D-machine: 28±2 kN trailing protector with paint marks aligned.',
    curveLink: 'Generates the signature T6 slow-release tail. Missing tail = T6 gap issue; normal tail + lost ind = T7 open circuit.'
  },
  indrod: {
    shortName: 'Dual Indication Rods',
    standard: 'C-machine dual gaps 2±0.5 mm; D-machine 4±1.5 mm; pin play ≤0.5 mm; 4 mm test must NOT lock.',
    curveLink: 'Off-center fault-side gap blocks the check pillar during T6, erasing the slow-release tail.'
  },
  safetyswitch: {
    shortName: 'Safety Cutout Switch',
    standard: 'Open cutout before inserting hand crank or testing Ω/continuity/diode; cuts 3-phase 380V start power only.',
    curveLink: 'Open/faulty cutout gives zero current (flat T1–T6) on throw command.'
  },
  intlink: {
    shortName: '4-Rod Internal Linkage',
    standard: 'Tight front rod, first gauge rod, close-fit adjuster rod, and indication rod; insulated joints clean.',
    curveLink: 'Loose or tight rods alter throw resistance, lock rebound, and dual indication gaps.'
  }
};

export const STEP_EN = {
  safety: 'Radio Safety & Beacon',
  cable_box: 'Open Lid & Ind. Voltage',
  bolts: 'Joints & Bolt Tap Check',
  stroke_fit: 'L0/0.5 Stroke & Close-Fit',
  gauge_24: 'L1 1st 2/4 & 2nd 6mm',
  force_test: 'L1.5 Friction Force Test',
  crank_gap: 'L2 Crank & L4 Ind. Gap',
  lube_clean: 'Lube, Cleanup & Lockout'
};

export const PRIO_EN = {
  'L-1': { badge: 'Track', label: 'Frame/Stop/Gaps' },
  L0: { badge: 'L0', label: 'Stroke' },
  'L0.5': { badge: 'L0.5', label: 'Close-Fit' },
  L1: { badge: 'L1', label: '2/4/6mm Test' },
  'L1.5': { badge: 'L1.5', label: 'Force (kN)' },
  L2: { badge: 'L2', label: 'Rebound' },
  L3: { badge: 'L3', label: 'Visual Fit' },
  L4: { badge: 'L4', label: 'Ind. Gap' }
};

export const POINT_LABEL_EN = {
  C_LID_LOCK: 'C-Machine Lid Lock [Key]',
  D_LID_LOCK: 'D-Machine Lid Lock [Key]',
  CABLE_BOX_XB: 'C-Machine HZ-12 Box',
  D_CABLE_BOX_XB: 'D-Machine HZ-12 Box',
  C_INTERNAL_IND: 'C Internal Ind. Term [287C]',
  D_INTERNAL_IND: 'D Internal Ind. Term [287C]',
  LUBE_SLIDE_PLATES: 'Slide Plate / Rod Lube Point',
  LUBE_FORBIDDEN_ZONE: 'No-Oil Zone (Insulation/Clutch)',
  BOLT_MOUNT_FOOT: 'Machine Mount Bolts',
  BOLT_HANGING_IRON: 'Hanging-Iron Bolts',
  RAIL_FIT_CHECK: 'Stroke & Close-Fit [L0/0.5]',
  STROKE_C_POINT: '1st Stroke [Ruler 160mm]',
  STROKE_D_POINT: '2nd Stroke [Ruler 70mm]',
  BP_GAP_CHECK: 'C Ind. Gap [2±0.5mm]',
  GAP_D_CHECK: 'D Ind. Gap [4±1.5mm]',
  GAUGE_24_POINT: '1st 2mm Lock / 4mm Unl. [C]',
  GAUGE_6_POINT: '2nd 6mm Non-Lock [D]',
  HAND_CRANK_PORT: 'Hand Crank Port [L2]',
  D_MACHINE_CHECK: 'D-Machine [28kN Protector]',
  FORCE_TEST_POINT: 'Force Test Point [FY-15K]',
  TERM_POWER_X1_X2: '3-Phase Start (X1–X3/X4)',
  TERM_IND_X1_X3: 'Reverse Ind. (X1–X3)',
  SW_IND_CONTACT: 'Switch Ind. Contacts',
  SLIDE_PLATE_MID: 'Slide Plate & Adjuster Rod'
};

export const STAGE_LABEL_EN = {
  T1: 'T1 Start',
  T2: 'T2 Unlock',
  'T3-T5': 'T3–T5 Throw',
  T6: 'T6 Tail'
};

export const translatePointLabel = (id, zhFallback = '') => (
  isEn() && POINT_LABEL_EN[id] ? POINT_LABEL_EN[id] : zhFallback
);

export const translateGrade = (gradeZh = '') => {
  if (!isEn()) return gradeZh;
  const s = String(gradeZh);
  if (s.includes('优秀')) return 'Excellent (Pass)';
  if (s.includes('良好')) return 'Good (Pass)';
  if (s.includes('合格')) return 'Pass';
  if (s.includes('不及格') || s.includes('未通过')) return 'Fail (Retry)';
  return gradeZh;
};
