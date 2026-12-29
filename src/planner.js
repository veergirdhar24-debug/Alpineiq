// SlopeWise's own day planner. No AI: it orders the runs that fit the skier.
// It only uses runs from the map data and never invents one.
(function (root) {
  const scoring = typeof require === 'function' ? require('./scoring.js') : root.AIQ.scoring;

  // How many runs to list for each length of day. This is a shortlist to repeat
  // favourites from, not a promise of how many runs fit in the time.
  const SHAPES = {
    short: { label: '2 hours', warmup: 1, main: 3, finish: 1 },
    half: { label: 'Half day', warmup: 2, main: 5, finish: 1 },
    full: { label: 'Full day', warmup: 2, main: 8, finish: 2 }
  };

  // Which lift drops you at a run. Lifts are mapped in their direction of travel and
  // runs downhill, so a lift's last point is its top and a run piece's first point is its
  // uphill end. A lift counts when its top is within about 200 metres of one of those points.
  const LIFT_REACH_MILES = 0.12;
  function liftFor(group, lifts) {
    const geo = typeof require === 'function' ? require('./geo.js') : root.AIQ.geo;
    let best = null;
    for (const lift of lifts || []) {
      const top = lift.coords[lift.coords.length - 1];
      for (const start of group.starts || [group.at]) {
        const d = geo.milesBetween(top, start);
        if (d <= LIFT_REACH_MILES && (!best || d < best.miles)) best = { name: lift.name, type: lift.type, miles: d };
      }
    }
    return best;
  }

  // avoid: names used on earlier days of a trip. They are kept as a last resort.
  function buildDay(groups, prefs, length, lifts, avoid) {
    const shape = SHAPES[length] || SHAPES.half;
    const seen = avoid || new Set();
    const rank = (l) => scoring.LEVELS.indexOf(l);
    const fits = groups
      .map((g) => Object.assign({ fit: scoring.scoreRun(g, prefs), lift: liftFor(g, lifts) }, g))
      .filter((g) => g.name && g.fit.eligible === true);
    if (!fits.length) return null;

    // Best score first, then longer runs, then name, so ties are not just alphabetical.
    const byScore = (a, b) => b.fit.score - a.fit.score || b.miles - a.miles || a.name.localeCompare(b.name);
    const top = Math.max(...fits.map((g) => rank(g.level)));
    const used = new Set();
    const take = (list, n) => {
      const open = list.filter((g) => !used.has(g.name));
      const out = open.filter((g) => !seen.has(g.name)).concat(open.filter((g) => seen.has(g.name))).slice(0, n);
      out.forEach((g) => used.add(g.name));
      return out;
    };

    // Warm up on the easiest mapped level, best score first.
    const easier = fits.filter((g) => rank(g.level) < top);
    const lowest = easier.length ? Math.min(...easier.map((g) => rank(g.level))) : -1;
    const warmup = take(easier.filter((g) => rank(g.level) === lowest).sort(byScore), shape.warmup);

    // Keep an easier run back for the end of the day, when legs are tired.
    const finish = take(easier.slice().sort((a, b) => rank(a.level) - rank(b.level) || byScore(a, b)), shape.finish);
    const main = take(fits.slice().sort(byScore), shape.main);

    const notes = [];
    if (!easier.length) notes.push('Every run that fits you here is at the same level, so there is no easier warm-up or last run to suggest.');
    return { length: shape.label, warmup, main, finish, notes, fitCount: fits.length };
  }

  // One plan per day. Later days lead with runs the earlier days did not use.
  function buildTrip(groups, prefs, length, lifts, dayLabels) {
    const labels = dayLabels && dayLabels.length ? dayLabels : [''];
    const seen = new Set();
    const days = [];
    for (const label of labels) {
      const day = buildDay(groups, prefs, length, lifts, seen);
      if (!day) return null;
      const names = [].concat(day.warmup, day.main, day.finish).map((g) => g.name);
      names.forEach((n) => seen.add(n));
      if (seen.size >= day.fitCount) seen.clear();
      days.push(Object.assign({ label }, day));
    }
    return days;
  }

  // Turns two dates from date pickers ("2027-01-04") into day labels.
  // Returns { labels } or { error }. Empty dates mean a single undated day.
  const MAX_DAYS = 10;
  function tripDays(startText, endText) {
    if (!startText && !endText) return { labels: [] };
    const read = (t) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
    const start = read(startText || endText), end = read(endText || startText);
    if (!start || !end) return { error: 'Choose both dates, or clear both for a single day.' };
    const count = Math.round((end - start) / 86400000) + 1;
    if (count < 1) return { error: 'The last day is before the first day.' };
    if (count > MAX_DAYS) return { error: 'Trips are planned up to ' + MAX_DAYS + ' days at a time.' };
    const labels = [];
    for (let i = 0; i < count; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      labels.push(d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }));
    }
    return { labels };
  }

  // The facts sent to the planning assistant. Nothing here is free text from the skier.
  function toFacts(plan, resort, stateName, prefs, nearest) {
    const runs = [];
    const add = (part, list) => list.forEach((g) => runs.push({ name: g.name, level: g.level, part, why: g.fit.reasons.join('; '),
      lift: g.lift ? (g.lift.name || 'an unnamed ' + g.lift.type) : '' }));
    add('warmup', plan.warmup); add('main', plan.main); add('finish', plan.finish);
    const place = (p) => (p ? { name: p.name || '', miles: Math.round(p.dist * 10) / 10 } : null);
    const n = nearest || {};
    return { resort: resort.name, state: stateName, time: (plan.label ? plan.label + ', ' : '') + plan.length, limit: prefs.maxLevel, runs,
      freeParking: place(n.free), paidParking: place(n.paid), bus: place(n.bus) };
  }

  // The 20 named hotels closest to the base, with only what the map data records.
  // There are no prices, reviews or availability in it, so none are sent.
  function hotelShortlist(pois) {
    const geo = typeof require === 'function' ? require('./geo.js') : root.AIQ.geo;
    const stops = pois.filter((p) => p.kind === 'bus');
    return pois.filter((p) => p.kind === 'hotel' && p.name)
      .sort((a, b) => a.dist - b.dist).slice(0, 20)
      .map((h) => {
        const lodging = h.lodging || { type: 'hotel', stars: null, features: [] };
        const toStop = stops.length ? Math.min(...stops.map((s) => geo.milesBetween(h.pt, s.pt))) : null;
        return { name: h.name, website: h.website, pt: h.pt, type: lodging.type, stars: lodging.stars, features: lodging.features,
          baseMiles: Math.round(h.dist * 10) / 10, busMiles: toStop == null ? null : Math.round(toStop * 100) / 100 };
      });
  }

  function hotelFacts(list, resort, stateName, wish) {
    return { mode: 'hotel', resort: resort.name, state: stateName, wish: String(wish || '').slice(0, 300),
      hotels: list.map((h) => ({ name: h.name, type: h.type, stars: h.stars, features: h.features, baseMiles: h.baseMiles, busMiles: h.busMiles, website: !!h.website })) };
  }

  const api = { SHAPES, MAX_DAYS, liftFor, buildDay, buildTrip, tripDays, toFacts, hotelShortlist, hotelFacts };
  root.AIQ = Object.assign(root.AIQ || {}, { planner: api });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
