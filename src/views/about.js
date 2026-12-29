// About and data sources. Reached from the footer.
(function (root) {
  const AIQ = root.AIQ;
  function about(mount) {
    const { el } = AIQ.ui;
    mount.append(el('header', { class: 'hero' }, [
      el('h1', { text: 'About SlopeWise' }),
      el('p', { class: 'muted', text: 'Ski resort maps and run suggestions, built around how you ski.' })
    ]), el('div', { class: 'card narrow' }, [
      el('h2', { text: 'What it does today' }),
      el('p', { text: 'Shows ' + AIQ.resorts.length + ' resorts in ' + Object.keys(AIQ.states).length + ' states, and each one\'s runs, lifts, parking, bus and shuttle stops and hotels. Runs are scored against your own limit and preferences.' }),
      el('h2', { id: 'data', text: 'Data sources' }),
      el('p', { text: 'Runs, lifts, parking, stops and hotels: OpenStreetMap contributors, under the Open Database License, read through the Overpass API.' }),
      el('p', { text: 'Weather: Open-Meteo.com forecast models, under CC BY 4.0. It is model weather for the base area, not a resort snow report.' }),
      el('p', { text: 'Base map: OpenFreeMap, using the OpenMapTiles schema. Elevation: Mapzen terrain tiles. Map engine: MapLibre GL JS.' }),
      el('p', { text: 'Resort locations are approximate and are still being checked.' }),
      el('h2', { text: 'What it does not have yet' }),
      el('p', { text: 'Live lift and trail status, resort snow reports, a list of resort events (the Events page links to each resort instead), hotel prices and resort match scores. These are left out until a real source is connected, so nothing shown here is a guess.' }),
      el('h2', { text: 'Safety' }),
      el('p', { text: 'Maps and scores are planning aids and can be wrong or out of date. Follow resort signs, closures and ski patrol.' })
    ]));
    return null;
  }
  AIQ.views = Object.assign(AIQ.views || {}, { about });
})(window);
