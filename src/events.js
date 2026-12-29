// Resort events. There is no open feed of ski-resort events, so SlopeWise does not
// list any. It finds the resort's own website from the map data and links to it.
(function (root) {
  const osm = typeof require === 'function' ? require('./osm.js') : root.AIQ.osm;

  // Ski areas within about 5 miles that have a website recorded.
  function buildQuery(resort) {
    const around = '(around:8000,' + resort.lat.toFixed(4) + ',' + resort.lon.toFixed(4) + ')';
    return '[out:json][timeout:25];(nwr["landuse"="winter_sports"]["name"]' + around + ';nwr["site"="piste"]["name"]' + around + ';);out tags;';
  }

  const words = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
    .filter((w) => w.length > 2 && !['ski', 'area', 'resort', 'mountain', 'the', 'and', 'mt'].includes(w));

  // Returns the website of the mapped ski area whose name matches the resort.
  // If no name matches, it returns nothing instead of risking a link to the wrong place.
  function pickWebsite(elements, resort) {
    const want = words(resort.name);
    let best = null;
    for (const el of elements || []) {
      const tags = el.tags || {};
      const url = osm.safeUrl(tags.website || tags['contact:website'] || tags.url);
      if (!url) continue;
      const have = words(tags.name);
      const shared = want.filter((w) => have.includes(w)).length;
      const score = want.length ? shared / want.length : 0;
      if (score > 0 && (!best || score > best.score)) best = { url, name: tags.name, score };
    }
    return best ? { url: best.url, name: best.name } : null;
  }

  function searchUrl(resort, stateName) {
    return 'https://www.google.com/search?q=' + encodeURIComponent(resort.name + ' ' + stateName + ' ski resort events calendar');
  }

  const api = { buildQuery, pickWebsite, searchUrl };
  root.AIQ = Object.assign(root.AIQ || {}, { events: api });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
