// Explore: every Colorado resort on one map, with search.
(function (root) {
  const AIQ = root.AIQ;
  const LIBERTY = 'https://tiles.openfreemap.org/styles/liberty';
  const DARK = 'https://tiles.openfreemap.org/styles/dark';

  function explore(mount, params, ctx) {
    const { el } = AIQ.ui;
    const prefs = ctx.store.load();
    let map = null, dead = false;

    const banner = el('div');
    if (!prefs.surveyDone) {
      banner.append(el('div', { class: 'notice' }, [
        el('div', {}, [el('strong', { text: 'Tell AlpineIQ how you ski.' }), el('p', { text: 'Seven quick answers turn on "fits me" for every run. Until then nothing is scored.' })]),
        el('a', { class: 'btn primary', href: '#/you', text: 'Set up' })
      ]));
    } else if (ctx.store.needsConfirm(prefs, Date.now())) {
      const card = el('div', { class: 'notice' }, [
        el('div', {}, [el('strong', { text: 'Still true?' }), el('p', { text: 'It has been a while. Your limit is ' + prefs.maxLevel + ' runs' + (prefs.homeState ? ' and you ski from ' + prefs.homeState : '') + '.' })]),
        el('div', { class: 'row' }, [
          el('button', { class: 'btn primary', text: 'Yes, all still true', onclick: () => { prefs.confirmedAt = Date.now(); ctx.store.save(prefs); card.remove(); } }),
          el('a', { class: 'btn', href: '#/you', text: 'Change something' }),
          el('button', { class: 'btn ghost', text: 'Not now', onclick: () => { prefs.snoozedUntil = Date.now() + 7 * ctx.store.DAY; ctx.store.save(prefs); card.remove(); } })
        ])
      ]);
      banner.append(card);
    }

    const detail = el('div', { class: 'card detail' }, [
      el('h2', { text: 'Pick a resort' }),
      el('p', { class: 'muted', text: 'Search above or click a dot on the map.' })
    ]);

    function select(r) {
      detail.replaceChildren(
        el('h2', { text: r.name }),
        el('p', { class: 'muted', text: 'Colorado' }),
        el('p', { text: 'Resort match scores are not shown yet. They need terrain and snow data that has not been connected, and AlpineIQ does not guess.' }),
        el('a', { class: 'btn primary', href: '#/mountain?resort=' + r.id, text: 'Open the mountain map' })
      );
      if (map) map.flyTo({ center: [r.lon, r.lat], zoom: 10.5 });
    }

    const results = el('div', { class: 'results', hidden: true });
    const search = el('input', {
      class: 'field', type: 'search', placeholder: 'Search Colorado resorts', 'aria-label': 'Search Colorado resorts',
      oninput: () => {
        const q = search.value.trim().toLowerCase();
        const hits = q ? AIQ.resorts.filter((r) => r.name.toLowerCase().includes(q)).slice(0, 8) : [];
        results.hidden = !q;
        results.replaceChildren(...(hits.length
          ? hits.map((r) => el('button', { class: 'result', text: r.name, onclick: () => { search.value = r.name; results.hidden = true; select(r); } }))
          : [el('div', { class: 'result muted', text: 'No Colorado resort by that name.' })]));
      }
    });

    const mapBox = el('div', { class: 'map' });
    mount.append(
      el('header', { class: 'hero' }, [
        el('h1', { text: 'Every Colorado mountain, on one map.' }),
        el('p', { class: 'muted', text: AIQ.resorts.length + ' resorts. Open one to see its runs, lifts, parking, shuttle stops and hotels.' })
      ]),
      banner,
      el('div', { class: 'searchbar' }, [search, results]),
      el('div', { class: 'split' }, [el('div', { class: 'card mapcard' }, [mapBox]), detail])
    );

    if (!root.maplibregl) {
      mapBox.append(el('p', { class: 'state', text: 'The map library did not load. Check your connection and reload the page.' }));
      return null;
    }

    // Use the dark base map when it is available, otherwise the standard one.
    fetch(DARK).then((r) => (r.ok ? DARK : LIBERTY)).catch(() => LIBERTY).then((style) => {
      if (dead) return;
      map = new root.maplibregl.Map({ container: mapBox, style, center: [-106.4, 39.0], zoom: 6.2 });
      map.addControl(new root.maplibregl.NavigationControl(), 'top-right');
      map.on('load', () => {
        map.addSource('resorts', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: AIQ.resorts.map((r) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: { id: r.id, name: r.name } })) }
        });
        map.addLayer({ id: 'resort-dots', type: 'circle', source: 'resorts',
          paint: { 'circle-radius': 7, 'circle-color': '#6FC3F7', 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2 } });
        map.addLayer({ id: 'resort-names', type: 'symbol', source: 'resorts',
          layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top' },
          paint: { 'text-color': '#FFFFFF', 'text-halo-color': '#0A1522', 'text-halo-width': 1.6 } });
        map.on('click', 'resort-dots', (e) => {
          const r = AIQ.resorts.find((x) => x.id === e.features[0].properties.id);
          if (r) select(r);
        });
        map.on('mouseenter', 'resort-dots', () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', 'resort-dots', () => { map.getCanvas().style.cursor = ''; });
      });
    });

    return () => { dead = true; if (map) map.remove(); };
  }

  AIQ.views = Object.assign(AIQ.views || {}, { explore });
})(window);
