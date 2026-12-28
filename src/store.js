// The skier's answers, kept in this browser only. There are no accounts yet.
(function (root) {
  const KEY = 'alpineiq.prefs.v1';
  const DAY = 24 * 60 * 60 * 1000;
  const LEVELS = ['green', 'blue', 'black', 'double'];
  const CHOICES = ['prefer', 'neutral', 'avoid'];
  const DEFAULTS = {
    surveyDone: false, homeState: '', town: '', maxLevel: 'blue',
    groomed: 'neutral', moguls: 'neutral', trees: 'neutral',
    confirmedAt: null, snoozedUntil: null
  };

  function normalize(raw) {
    const p = Object.assign({}, DEFAULTS);
    const r = raw && typeof raw === 'object' ? raw : {};
    p.surveyDone = r.surveyDone === true;
    if (typeof r.homeState === 'string') p.homeState = r.homeState.slice(0, 2).toUpperCase();
    if (typeof r.town === 'string') p.town = r.town.slice(0, 60);
    if (LEVELS.includes(r.maxLevel)) p.maxLevel = r.maxLevel;
    for (const k of ['groomed', 'moguls', 'trees']) if (CHOICES.includes(r[k])) p[k] = r[k];
    for (const k of ['confirmedAt', 'snoozedUntil']) if (typeof r[k] === 'number') p[k] = r[k];
    return p;
  }

  function storage() {
    try { return root.localStorage || null; } catch (e) { return null; }
  }

  function load(store) {
    const s = store || storage();
    try { return normalize(JSON.parse(s.getItem(KEY))); } catch (e) { return normalize(null); }
  }

  // Returns false when the browser would not keep the answers.
  function save(prefs, store) {
    const s = store || storage();
    try { s.setItem(KEY, JSON.stringify(normalize(prefs))); return true; } catch (e) { return false; }
  }

  // After 90 days, ask the skier to confirm their answers instead of repeating the survey.
  function needsConfirm(prefs, now) {
    if (!prefs.surveyDone || !prefs.confirmedAt) return false;
    if (prefs.snoozedUntil && now < prefs.snoozedUntil) return false;
    return now - prefs.confirmedAt >= 90 * DAY;
  }

  const api = { KEY, DAY, DEFAULTS, LEVELS, CHOICES, normalize, load, save, needsConfirm };
  root.AIQ = Object.assign(root.AIQ || {}, { store: api });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
