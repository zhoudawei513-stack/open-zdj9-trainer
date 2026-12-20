import { validateScenario } from '../schema/scenarioSchema.js';
import normalScenario from './ZDJ9-F00-NORMAL.json';
import jamScenario from './ZDJ9-F01-JAM.json';
import t6NoTailScenario from './ZDJ9-T6-NO-TAIL.json';
import t7LossIndScenario from './ZDJ9-T7-LOSS-IND.json';

/**
 * Static ES Module scenario registry (zero fetch CORS; works cleanly inside
 * GitHub Pages and standalone file:// offline HTML bundles).
 */
export const SCENARIOS = [
  normalScenario,
  jamScenario,
  t6NoTailScenario,
  t7LossIndScenario
].map((s) => validateScenario(s));

export function getScenarioById(id) {
  return SCENARIOS.find((s) => s.scenarioId === id) || SCENARIOS[0];
}
