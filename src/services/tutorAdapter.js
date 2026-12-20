import { askRuleTutor } from './ruleTutorEngine.js';

/**
 * AI tutor adapter layer supporting both:
 * 1) remote HTTP endpoint (Ollama / RAG / OpenAI-compatible proxy) with 4s timeout
 * 2) guaranteed zero-config offline Socratic rule fallback.
 */
export function createTutorAdapter(initialConfig = {}) {
  let apiUrl = initialConfig.tutorApiUrl || (typeof globalThis !== 'undefined' && globalThis.__TRAINER_CONFIG__?.tutorApiUrl) || '';

  const setApiUrl = (url) => {
    apiUrl = String(url || '').trim();
  };

  const getApiUrl = () => apiUrl;

  const ask = async ({ scenario, flags, trace, mode = 'teach', appMode = 'diagnosis', maintSteps = null, userQuestion = '' }) => {
    if (apiUrl && typeof fetch === 'function') {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            mode,
            appMode,
            question: userQuestion,
            scenarioSummary: {
              scenarioId: scenario?.scenarioId,
              title: scenario?.title,
              curveStages: ['T1', 'T2', 'T3-T5', 'T6'],
              featureHighlights: scenario?.curveData?.featureHighlights || []
            },
            traineeFlags: flags,
            recentTrace: (trace || []).slice(-10)
          })
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          const reply = data.reply || data.message || data.choices?.[0]?.message?.content;
          if (reply) {
            return { modeUsed: 'remote', reply: String(reply) };
          }
        }
      } catch {
        clearTimeout(timer);
        // Silent graceful fallback to offline rule engine
      }
    }

    const reply = askRuleTutor({ scenario, flags, userQuestion, mode, appMode, maintSteps });
    return { modeUsed: 'offline', reply };
  };

  return {
    setApiUrl,
    getApiUrl,
    ask
  };
}
