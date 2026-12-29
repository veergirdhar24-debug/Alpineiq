// Reads OpenStreetMap data (through the Overpass API) for one resort.
// Everything here is taken from the map data as it is. Nothing is filled in:
// a missing fee, difficulty or website stays missing.
(function (root) {
  const geo = typeof require === 'function' ? require('./geo.js') : root.AIQ.geo;
  const scoring = typeof require === 'function' ? require('./scoring.js') : root.AIQ.scoring;

  const NOT_LIFTS = ['station', 'pylon', 'goods', 'zip_line'];
  const GROOMED = ['classic', 'classic+skating', 'skating'];

  function buildQuery(center, half) {
    const h = half || 0.06;
    const bbox = [center[1] - h, center[0] - h * 1.3, center[1] + h, center[0] + h * 1.3]
      .map((n) => n.toFixed(4)).join(',');
    return '[out:json][timeout:25];(' +
      'way["piste:type"="downhill"](' + bbox + ');' +
      'way["aerialway"](' + bbox + ');' +
      'nw["amenity"="parking"](' + bbox + ');' +
      'node["highway"="bus_stop"](' + bbox + ');' +
      'nw["tourism"~"^(hotel|motel|hostel|guest_house)$"](' + bbox + ');' +
      ');out geom;';
  }

  // Keeps a website only when it is an ordinary http or https link.
  function safeUrl(value) {
    let text = String(value || '').trim();
    if (!text) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = 'https://' + text;
    try {
      const url = new URL(text);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
      return url.hostname.includes('.') ? url.href : '';
    } catch (e) { return ''; }
  }

  function coordsOf(el) {
    return (el.geometry || []).map((p) => [p.lon, p.lat]);
  }

  function pointOf(el) {
    if (el.type === 'node') return [el.lon, el.lat];
    const coords = coordsOf(el);
    return coords.length ? geo.centroid(coords) : null;
  }

  function yesNo(value) {
    if (value === 'yes') return true;
    if (value === 'no') return false;
    return null;
  }

  // Hotel details the map data sometimes records. Only a plain "yes" style value counts.
  const HOTEL_TAGS = [
    ['swimming_pool', 'pool'], ['sauna', 'sauna'], ['hot_tub', 'hot tub'], ['breakfast', 'breakfast'],
    ['restaurant', 'restaurant'], ['bar', 'bar'], ['parking', 'parking'], ['air_conditioning', 'air conditioning']
  ];
  function hotelFeatures(tags) {
    const out = [];
    for (const [tag, label] of HOTEL_TAGS) if (tags[tag] && tags[tag] !== 'no') out.push(label);
    if (tags.internet_access && tags.internet_access !== 'no') out.push('wifi');
    if (tags.wheelchair === 'yes') out.push('wheelchair access');
    if (tags.dog === 'yes' || tags.pets === 'yes' || tags.pets_allowed === 'yes') out.push('pets allowed');
    return out;
  }
  function hotelStars(tags) {
    const n = parseFloat(tags.stars);
    return n >= 1 && n <= 5 ? n : null;
  }

  function parse(elements, base) {
    const runs = [], lifts = [], pois = [];
    for (const el of elements) {
      const tags = el.tags || {};
      if (tags['piste:type'] === 'downhill' && el.type === 'way') {
        const coords = coordsOf(el);
        if (coords.length < 2) continue;
        const grooming = tags['piste:grooming'];
        runs.push({
          id: el.id, name: tags.name || tags['piste:name'] || '',
          level: scoring.levelFromOsm(tags['piste:difficulty']),
          groomed: grooming ? GROOMED.includes(grooming) : null,
          moguls: grooming ? grooming === 'mogul' : null,
          trees: yesNo(tags.gladed),
          coords, miles: geo.lineMiles(coords)
        });
      } else if (tags.aerialway && el.type === 'way') {
        if (NOT_LIFTS.includes(tags.aerialway)) continue;
        const coords = coordsOf(el);
        if (coords.length < 2) continue;
        lifts.push({ id: el.id, name: tags.name || '', type: tags.aerialway.replace(/_/g, ' '), coords });
      } else if (tags.amenity === 'parking' || tags.highway === 'bus_stop' || tags.tourism) {
        if (tags.access === 'private' || tags.access === 'no') continue;
        const pt = pointOf(el);
        if (!pt) continue;
        let kind = 'bus';
        if (tags.tourism) kind = 'hotel';
        else if (tags.amenity === 'parking') kind = tags.fee === 'no' ? 'free' : (tags.fee ? 'paid' : 'unknown');
        pois.push({
          id: el.id, kind, name: tags.name || '', pt,
          website: kind === 'hotel' ? safeUrl(tags.website || tags['contact:website'] || tags.url) : '',
          dist: geo.milesBetween(base, pt), nearest: false,
          lodging: kind === 'hotel' ? { type: String(tags.tourism).replace(/_/g, ' '), stars: hotelStars(tags), features: hotelFeatures(tags) } : null
        });
      }
    }

    const nearest = {};
    for (const p of pois) {
      if (p.kind === 'hotel') continue;
      if (!nearest[p.kind] || p.dist < nearest[p.kind].dist) nearest[p.kind] = p;
    }
    for (const kind of Object.keys(nearest)) nearest[kind].nearest = true;

    const milesByLevel = { green: 0, blue: 0, black: 0, double: 0, unknown: 0 };
    for (const r of runs) milesByLevel[r.level] += r.miles;

    return { runs, lifts, pois, nearest, stats: { milesByLevel, runCount: groupRuns(runs).length, liftCount: lifts.length } };
  }

  // The map data stores one run as several pieces. This joins pieces that share a name.
  // The joined run takes its hardest piece as its difficulty. Unnamed pieces are left out.
  function groupRuns(runs) {
    const order = scoring.LEVELS;
    const byName = new Map();
    const merge = (a, b) => (a === true || b === true ? true : (a === false && b === false ? false : null));
    for (const r of runs) {
      if (!r.name) continue;
      const g = byName.get(r.name);
      if (!g) {
        byName.set(r.name, { name: r.name, level: r.level, groomed: r.groomed, moguls: r.moguls, trees: r.trees, miles: r.miles, at: r.coords[0], starts: [r.coords[0]] });
        continue;
      }
      g.miles += r.miles;
      g.starts.push(r.coords[0]);
      if (g.level === 'unknown' || (r.level !== 'unknown' && order.indexOf(r.level) > order.indexOf(g.level))) g.level = r.level;
      g.groomed = merge(g.groomed, r.groomed);
      g.moguls = merge(g.moguls, r.moguls);
      g.trees = merge(g.trees, r.trees);
    }
    return Array.from(byName.values());
  }

  const api = { buildQuery, safeUrl, parse, groupRuns };
  root.AIQ = Object.assign(root.AIQ || {}, { osm: api });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
