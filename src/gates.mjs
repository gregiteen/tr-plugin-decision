/**
 * Gate evaluator for decision outcomes
 * Evaluates whether confidence meets or exceeds configured thresholds.
 */
export function applyGates(decision, gates = {}, options = {}) {
  if (!decision || typeof decision !== 'object') {
    return { ok: false, act: false, evaluations: {} };
  }

  const defaultGate = typeof gates['*'] === 'number' ? gates['*'] : 0.7;
  const answers = decision.answers || {};
  const requiredKeys = Array.isArray(options?.requiredKeys) ? options.requiredKeys : [];
  const keys = new Set([
    ...Object.keys(answers),
    ...requiredKeys.filter(key => typeof key === 'string'),
  ]);
  const evaluations = {};
  let allPass = keys.size > 0;

  for (const key of keys) {
    const answered = Object.prototype.hasOwnProperty.call(answers, key);
    const answer = answered ? answers[key] : null;
    const threshold = typeof gates[key] === 'number' ? gates[key] : defaultGate;
    const reportedConfidence = answered ? decision.confidence(key) : null;
    const confidence = typeof reportedConfidence === 'number'
      && Number.isFinite(reportedConfidence)
      && reportedConfidence >= 0
      && reportedConfidence <= 1
      ? reportedConfidence
      : null;
    const passes = answered && confidence !== null && confidence >= threshold;

    evaluations[key] = {
      value: answered
        ? (typeof answer === 'object' && answer !== null ? (answer.value ?? answer.label ?? null) : answer)
        : null,
      confidence,
      threshold,
      act: passes,
    };

    if (!passes) {
      allPass = false;
    }
  }

  return {
    ok: true,
    act: allPass,
    evaluations,
  };
}
