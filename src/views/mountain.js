// Mountain: one resort's runs, lifts, parking, shuttle stops and hotels,
// drawn from live OpenStreetMap data and filtered to the skier.
(function (root) {
  const AIQ = root.AIQ;
  const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
  const OVERPASS = 'https://overpass-api.de/api/interpreter';
  const LABEL = { green: 'Green', blue: 'Blue', black: 'Black', double: 'Double black', unknown: 'Not mapped' };
  const POI_LABEL = { free: 'Free parking', paid: 'Paid parking', unknown: 'Parking, fee not recorded', bus: 'Bus or shuttle stop', hotel: 'Hotel' };

  function mountain(mount, params, ctx) {
    const { el } = AIQ.ui;
    const prefs = ctx.store.load();
    const resort = AIQ.resorts.find((r) => r.id === params.get('resort'));

    const picker = el('select', { class: 'field', 'aria-label': 'Resort', onchange: (e) => { location.hash = '#/mountain' + (e.target.value ? '?resort=' + e.target.value : ''); } },
      [el('option', { value: '', text: 'Choose a resort' })].concat(Object.keys(AIQ.states).map((st) =>
        el('optgroup', { label: AIQ.states[st] }, AIQ.resorts.filter((r) => r.state === st)
          .map((r) => el('option', { value: r.id, text: r.name, selected: !!resort && r.id === resort.id }))))));

    if (!resort) {
      mount.append(el('header', { class: 'hero' }, [
        el('h1', { text: 'Mountain' }),
        el('p', { class: 'muted', text: 'Choose a resort to see its runs and lifts.' })
      ]), el('div', { class: 'card narrow' }, [picker]));
      return null;
    }

    const active = { green: true, blue: true, black: true, double: true };
    let fitsMe = false, map = null, mapReady = false, data = null, dead = false;
    const ctrl = new AbortController();

    const status = el('p', { class: 'state', role: 'status' });
    const summary = el('div');
    const list = el('div', { class: 'runs' });
    const getting = el('div');
    const mapBox = el('div', { class: 'map tall' });

    const chip = (text, isOn, toggle) => {
      const b = el('button', { class: 'chip', 'aria-pressed': String(isOn()), text, onclick: () => { toggle(); b.setAttribute('aria-pressed', String(isOn())); applyFilter(); renderList(); } });
      return b;
    };
    const filters = el('div', { class: 'chips' },
      AIQ.scoring.LEVELS.map((l) => chip(LABEL[l], () => active[l], () => { active[l] = !active[l]; }))
        .concat(prefs.surveyDone ? [chip('Fits me', () => fitsMe, () => { fitsMe = !fitsMe; })] : []));

    function applyFilter() {
      if (!mapReady) return;
      const shown = Object.keys(active).filter((k) => active[k]).concat('unknown');
      let f = ['in', ['get', 'level'], ['literal', shown]];
      if (fitsMe) f = ['all', f, ['==', ['get', 'eligible'], true]];
      for (const id of ['runs-casing', 'runs-line', 'runs-names']) map.setFilter(id, f);
    }

    function renderList() {
      if (!data) return;
      const rows = AIQ.osm.groupRuns(data.runs)
        .map((g) => Object.assign({ fit: AIQ.scoring.scoreRun(g, prefs) }, g))
        .filter((g) => (g.level === 'unknown' || active[g.level]) && (!fitsMe || g.fit.eligible === true))
        .sort((a, b) => (b.fit.score == null ? -1 : b.fit.score) - (a.fit.score == null ? -1 : a.fit.score) || a.name.localeCompare(b.name));
      list.replaceChildren(...rows.slice(0, 80).map((g) => el('button', {
        class: 'run', onclick: () => { if (map) map.flyTo({ center: g.at, zoom: 15 }); }
      }, [
        el('span', { class: 'dot ' + g.level }),
        el('span', { class: 'run-main' }, [
          el('strong', { text: g.name }),
          el('small', { text: LABEL[g.level] + ' · ' + g.miles.toFixed(1) + ' mi' + (prefs.surveyDone ? ' · ' + g.fit.reasons.join(' · ') : '') })
        ]),
        prefs.surveyDone && g.fit.score != null ? el('span', { class: 'score', text: g.fit.score + '%' }) : null
      ])));
      if (!rows.length) list.append(el('p', { class: 'state', text: 'No named runs match these filters.' }));
      if (rows.length > 80) list.append(el('p', { class: 'muted', text: 'Showing the first 80 of ' + rows.length + '.' }));
    }

    const count = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

    function renderSummary() {
      const m = data.stats.milesByLevel;
      const bits = AIQ.scoring.LEVELS.concat('unknown').filter((l) => m[l] > 0).map((l) => LABEL[l] + ' ' + m[l].toFixed(1) + ' mi');
      const fit = AIQ.scoring.terrainFit(m, prefs);
      AIQ.ui.fill(summary, [
        el('p', { text: count(data.stats.runCount, 'named run') + ' and ' + count(data.stats.liftCount, 'lift') + ' mapped.' }),
        el('p', { class: 'muted', text: bits.join(' · ') }),
        prefs.surveyDone && fit != null
          ? el('p', { text: Math.round(fit * 100) + '% of mapped miles are at your top two levels.' })
          : null
      ]);
    }

    function renderGetting() {
      const n = data.nearest;
      const line = (label, p, missing) => el('p', {}, [el('strong', { text: label + ': ' }), p ? (p.name || POI_LABEL[p.kind]) + ', ' + p.dist.toFixed(1) + ' mi' : missing]);
      const hotels = data.pois.filter((p) => p.kind === 'hotel');
      AIQ.ui.fill(getting, [
        el('h3', { text: 'Getting there' }),
        line('Closest free parking', n.free, 'none marked as free'),
        line('Closest paid parking', n.paid, 'none marked as paid'),
        !n.free && !n.paid ? line('Closest lot, fee not recorded', n.unknown, 'no lots mapped') : null,
        line('Closest bus or shuttle stop', n.bus, 'none mapped nearby'),
        el('p', {}, [el('strong', { text: 'Hotels on the map: ' }), hotels.length + ' (' + hotels.filter((h) => h.website).length + ' with a website)']),
        el('p', { class: 'muted', text: 'Distances are straight lines from the base area. The map data records whether a lot charges, not how much. Check the resort for prices.' })
      ]);
    }

    function draw() {
      if (!mapReady || !data) return;
      const line = (coords, properties) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords }, properties });
      map.getSource('runs').setData({ type: 'FeatureCollection', features: data.runs.map((r) => line(r.coords, { name: r.name, level: r.level, eligible: AIQ.scoring.scoreRun(r, prefs).eligible })) });
      map.getSource('lifts').setData({ type: 'FeatureCollection', features: data.lifts.map((l) => line(l.coords, { name: l.name, type: l.type })) });
      map.getSource('poi').setData({ type: 'FeatureCollection', features: data.pois.map((p) => ({
        type: 'Feature', geometry: { type: 'Point', coordinates: p.pt },
        properties: { kind: p.kind, nearest: p.nearest, name: p.name, website: p.website, title: (p.name ? p.name + ' · ' : '') + POI_LABEL[p.kind],
          label: p.nearest ? POI_LABEL[p.kind].split(',')[0] + ' · ' + p.dist.toFixed(1) + ' mi' : '' }
      })) });
      applyFilter();
    }

    function load() {
      status.textContent = 'Loading runs, lifts, parking, stops and hotels.';
      fetch(OVERPASS + '?data=' + encodeURIComponent(AIQ.osm.buildQuery([resort.lon, resort.lat])), { signal: ctrl.signal })
        .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((json) => {
          if (dead) return;
          data = AIQ.osm.parse(json.elements || [], [resort.lon, resort.lat]);
          status.textContent = data.runs.length ? '' : 'No runs are mapped here yet, so none are shown.';
          renderSummary(); renderList(); renderGetting(); draw();
        })
        .catch(() => {
          if (dead) return;
          status.replaceChildren('The live map data could not be loaded, so runs and lifts are not shown. Nothing has been filled in to replace them. ',
            el('button', { class: 'btn', text: 'Try again', onclick: load }));
        });
    }

    mount.append(el('div', { class: 'split wide' }, [
      el('aside', { class: 'card panel' }, [
        picker,
        el('h1', { class: 'h2', text: resort.name }),
        el('p', { class: 'muted' }, [AIQ.states[resort.state] + ' · ', el('a', { href: '#/conditions?resort=' + resort.id, text: 'Conditions' }), ' · ', el('a', { href: '#/plan?resort=' + resort.id, text: 'Plan a day' })]),
        prefs.surveyDone ? null : el('p', { class: 'muted' }, ['Runs are not scored until you ', el('a', { href: '#/you', text: 'say how you ski' }), '.']),
        filters, status, summary, list, getting,
        el('p', { class: 'muted', text: 'F free parking · P paid parking · ? fee not recorded · bus icon shuttle or bus stop · H hotel. Click a hotel to open its website.' })
      ]),
      el('div', { class: 'card mapcard' }, [mapBox])
    ]));

    if (!root.maplibregl) {
      mapBox.append(el('p', { class: 'state', text: 'The map library did not load. Check your connection and reload the page.' }));
    } else {
      map = new root.maplibregl.Map({ container: mapBox, style: STYLE, center: [resort.lon, resort.lat], zoom: 13, pitch: 60, bearing: 20, maxPitch: 80 });
      map.addControl(new root.maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
      map.on('load', () => {
        const dem = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 15 };
        map.addSource('dem', dem);
        map.addSource('dem-shade', dem);
        map.setTerrain({ source: 'dem', exaggeration: 1.3 });
        map.addLayer({ id: 'shade', type: 'hillshade', source: 'dem-shade', paint: { 'hillshade-exaggeration': 0.45 } });
        AIQ.ui.addMapIcons(map);
        const empty = { type: 'FeatureCollection', features: [] };
        for (const id of ['runs', 'lifts', 'poi']) map.addSource(id, { type: 'geojson', data: empty });
        map.addLayer({ id: 'runs-casing', type: 'line', source: 'runs', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 6 } });
        map.addLayer({ id: 'runs-line', type: 'line', source: 'runs', layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-width': 3, 'line-color': ['match', ['get', 'level'], 'green', '#2E9B4E', 'blue', '#1F6FCC', 'black', '#111111', 'double', '#111111', '#7A7A7A'] } });
        map.addLayer({ id: 'lifts-line', type: 'line', source: 'lifts', paint: { 'line-color': '#C8442F', 'line-width': 2.5, 'line-dasharray': [3, 2] } });
        const text = (id, source, colour) => map.addLayer({ id, type: 'symbol', source, minzoom: 13,
          layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11 },
          paint: { 'text-color': colour, 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.5 } });
        text('runs-names', 'runs', '#12324D');
        text('lifts-names', 'lifts', '#8A2A1A');
        map.addLayer({ id: 'poi-icons', type: 'symbol', source: 'poi', layout: {
          'icon-image': ['match', ['get', 'kind'], 'free', 'icon-free', 'paid', 'icon-paid', 'bus', 'icon-bus', 'hotel', 'icon-hotel', 'icon-unknown'],
          'icon-size': ['case', ['get', 'nearest'], 1.05, 0.72], 'icon-allow-overlap': true,
          'text-field': ['get', 'label'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-optional': true },
          paint: { 'text-color': '#12324D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.6 } });

        const popup = new root.maplibregl.Popup({ closeButton: false });
        const say = (lngLat, node) => popup.setLngLat(lngLat).setDOMContent(node).addTo(map);
        map.on('click', 'runs-line', (e) => { const p = e.features[0].properties; say(e.lngLat, el('div', { text: (p.name || 'Unnamed run') + ' · ' + LABEL[p.level] })); });
        map.on('click', 'lifts-line', (e) => { const p = e.features[0].properties; say(e.lngLat, el('div', { text: (p.name || 'Unnamed lift') + ' · ' + p.type })); });
        map.on('click', 'poi-icons', (e) => {
          const p = e.features[0].properties;
          if (p.kind !== 'hotel') return say(e.lngLat, el('div', { text: p.title }));
          if (p.website) return root.open(p.website, '_blank', 'noopener');
          return say(e.lngLat, el('div', {}, [p.title + ' has no website in the map data. ',
            el('a', { href: 'https://www.google.com/search?q=' + encodeURIComponent((p.name || 'hotel') + ' ' + resort.name + ' ' + AIQ.states[resort.state]), target: '_blank', rel: 'noopener', text: 'Search for it' })]));
        });
        for (const id of ['runs-line', 'lifts-line', 'poi-icons']) {
          map.on('mouseenter', id, () => { map.getCanvas().style.cursor = 'pointer'; });
          map.on('mouseleave', id, () => { map.getCanvas().style.cursor = ''; });
        }
        mapReady = true;
        draw();
      });
    }

    load();
    return () => { dead = true; ctrl.abort(); if (map) map.remove(); };
  }

  AIQ.views = Object.assign(AIQ.views || {}, { mountain });
})(window);
