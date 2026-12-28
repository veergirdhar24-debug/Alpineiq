// One scoring engine, several weight profiles.
// Steps: eligibility gate -> features between 0 and 1 -> weights -> score and reasons.
// A feature with no data is dropped and the remaining weights are rescaled,
// so missing data lowers confidence instead of being guessed.
(function (root) {
  const LEVELS = ['green', 'blue', 'black', 'double'];
  const OSM_LEVEL = {
    novice: 'green', easy: 'green', intermediate: 'blue',
    advanced: 'black', expert: 'double', freeride: 'double', extreme: 'double'
  };

  // day_trip was agreed in design. The other two are starting points to tune with real use.
  const PROFILES = {
    day_trip: { snow: 40, drive: 25, terrain: 25, crowds: 10 },
    resort_fit: { terrain: 45, snow: 25, crowds: 15, value: 15 },
    next_run: { difficulty: 50, grooming: 25, moguls: 15, trees: 10 }
  };

  function levelFromOsm(tag) { return OSM_LEVEL[tag] || 'unknown'; }

  function weightedScore(features, weights) {
    let covered = 0, total = 0, sum = 0;
    const parts = [];
    for (const key of Object.keys(weights)) {
      const weight = weights[key];
      total += weight;
      const raw = features[key];
      if (typeof raw !== 'number' || Number.isNaN(raw)) continue;
      const value = Math.min(1, Math.max(0, raw));
      covered += weight;
      sum += weight * value;
      parts.push({ key, value, weight });
    }
    if (!covered) return { score: null, confidence: 0, parts: [] };
    for (const p of parts) p.contribution = Math.round((100 * p.weight * p.value) / covered);
    parts.sort((a, b) => b.contribution - a.contribution);
    return { score: Math.round((100 * sum) / covered), confidence: covered / total, parts };
  }

  // pref is 'prefer', 'neutral' or 'avoid'. has is true, false or null (not mapped).
  function prefFeature(pref, has) {
    if (pref !== 'prefer' && pref !== 'avoid') return null;
    if (has !== true && has !== false) return null;
    return (pref === 'prefer') === has ? 1 : 0;
  }

  function scoreRun(run, prefs) {
    const idx = LEVELS.indexOf(run.level);
    if (idx < 0) return { eligible: null, score: null, confidence: 0, reasons: ['Difficulty is not mapped'] };
    // An unreadable limit is treated as the most cautious one.
    const max = Math.max(0, LEVELS.indexOf(prefs.maxLevel));
    if (idx > max) return { eligible: false, score: null, confidence: 0, reasons: ['Above your limit'] };

    const gap = max - idx;
    const features = {
      difficulty: [1, 0.7, 0.4, 0.25][gap],
      grooming: prefFeature(prefs.groomed, run.groomed),
      moguls: prefFeature(prefs.moguls, run.moguls),
      trees: prefFeature(prefs.trees, run.trees)
    };
    const result = weightedScore(features, PROFILES.next_run);

    const reasons = [gap === 0 ? 'At the top of your range' : 'Easier than your limit'];
    const say = (key, label) => {
      if (features[key] === 1) reasons.push(label + ', as you like');
      if (features[key] === 0) reasons.push(label + ', which you avoid');
    };
    say('grooming', run.groomed ? 'Groomed' : 'Not groomed');
    say('moguls', run.moguls ? 'Moguls' : 'No moguls');
    say('trees', run.trees ? 'Trees' : 'No trees');

    return { eligible: true, score: result.score, confidence: result.confidence, reasons };
  }

  // Share of mapped miles at the skier's top level and the one below it.
  // Returns null when no run has a mapped difficulty.
  function terrainFit(milesByLevel, prefs) {
    const known = LEVELS.reduce((n, l) => n + (milesByLevel[l] || 0), 0);
    if (!known) return null;
    const max = Math.max(0, LEVELS.indexOf(prefs.maxLevel));
    let mine = milesByLevel[LEVELS[max]] || 0;
    if (max > 0) mine += milesByLevel[LEVELS[max - 1]] || 0;
    return mine / known;
  }

  const api = { LEVELS, PROFILES, levelFromOsm, weightedScore, prefFeature, scoreRun, terrainFit };
  root.AIQ = Object.assign(root.AIQ || {}, { scoring: api });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
