// Home: every resort on one US map, grouped into numbered circles when zoomed out.
(function (root) {
  const AIQ = root.AIQ;
  const LIBERTY = 'https://tiles.openfreemap.org/styles/liberty';
  const DARK = 'https://tiles.openfreemap.org/styles/dark';

  function home(mount, params, ctx) {
    const { el } = AIQ.ui;
    const prefs = ctx.store.load();
    const stateCount = Object.keys(AIQ.states).length;
    let map = null, dead = false, scope = 'all';
    document.body.classList.add('has-photo');

    const banner = el('div');
    if (!prefs.surveyDone) {
      banner.append(el('div', { class: 'notice' }, [
        el('div', {}, [el('strong', { text: 'Tell SlopeWise how you ski.' }), el('p', { text: 'Seven quick answers turn on "fits me" for every run. Until then nothing is scored.' })]),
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

    const inScope = () => (scope === 'all' ? AIQ.resorts : AIQ.resorts.filter((r) => r.state === scope));
    const collection = () => ({ type: 'FeatureCollection', features: inScope().map((r) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, properties: { id: r.id, name: r.name } })) });
    function boundsOf(list) {
      const lons = list.map((r) => r.lon), lats = list.map((r) => r.lat);
      return [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]];
    }

    const { icon } = AIQ.ui;
    let selected = null;
    const pickHead = (text) => el('h2', { class: 'card-title' }, [icon('lift', 26), text]);
    const detail = el('div', { class: 'card detail' }, [
      pickHead('Pick a Resort'),
      el('p', { class: 'soft', text: 'Search, click a dot, or click a numbered circle to zoom in on that group.' })
    ]);
    const mountainLink = () => '#/mountain' + (selected ? '?resort=' + selected.id : '');

    function select(r) {
      if (scope !== 'all' && r.state !== scope) setScope('all', false);
      selected = r;
      for (const t of tiles.querySelectorAll('a')) t.setAttribute('href', mountainLink());
      for (const a of links.querySelectorAll('[data-follow]')) a.setAttribute('href', '#/' + a.getAttribute('data-follow') + '?resort=' + r.id);
      detail.replaceChildren(
        pickHead(r.name),
        el('p', { class: 'muted', text: AIQ.states[r.state] }),
        el('p', { text: 'Resort match scores are not shown yet. They need terrain and snow data that has not been connected, and SlopeWise does not guess.' }),
        el('div', { class: 'row' }, [
          el('a', { class: 'btn primary', href: '#/mountain?resort=' + r.id, text: 'Open the mountain map' }),
          el('a', { class: 'btn', href: '#/plan?resort=' + r.id, text: 'Plan a day here' }),
          el('a', { class: 'btn', href: '#/conditions?resort=' + r.id, text: 'Conditions' })
        ])
      );
      if (map) map.flyTo({ center: [r.lon, r.lat], zoom: 10.5 });
    }

    // Four shortcuts under the search box. Lifts, Runs and Hotels live on each mountain map.
    const tile = (name, title, sub, attrs) => el(attrs.href ? 'a' : 'button', Object.assign({ class: 'tile' }, attrs), [
      icon(name, 34), el('span', {}, [el('strong', { text: title }), el('small', { text: sub })])
    ]);
    const tiles = el('div', { class: 'tiles' }, [
      tile('mountain', 'Resorts', AIQ.resorts.length + ' total', { 'aria-pressed': 'true', onclick: () => { setScope('all', true); mapBox.scrollIntoView({ behavior: 'smooth', block: 'center' }); } }),
      tile('lift', 'Lifts', 'On each mountain map', { href: '#/mountain' }),
      tile('runs', 'Runs', 'By difficulty', { href: '#/mountain' }),
      tile('bed', 'Hotels', 'Stay near the mountain', { href: '#/mountain' })
    ]);

    const quick = (name, title, attrs, note) => el(attrs.href ? 'a' : 'div', Object.assign({ class: 'quick' + (attrs.href ? '' : ' off') }, attrs), [
      icon(name, 24), el('strong', { text: title }), note ? el('small', { text: note }) : icon('chevron', 18)
    ]);
    const links = el('div', { class: 'card' }, [
      el('h2', { class: 'card-title' }, [icon('link', 26), 'Quick Links']),
      quick('map', 'Trail Maps', { href: '#/mountain' }),
      quick('snow', 'Live Conditions', { href: '#/conditions', 'data-follow': 'conditions' }),
      quick('calendar', 'Resort Events', { href: '#/events', 'data-follow': 'events' })
    ]);

    function setScope(key, fit) {
      scope = key;
      for (const b of tabs.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.getAttribute('data-scope') === key));
      if (!map || !map.getSource('resorts')) return;
      map.getSource('resorts').setData(collection());
      if (fit) map.fitBounds(boundsOf(inScope()), { padding: 60, maxZoom: 9 });
    }

    // Scope tabs: everything, or the skier's home state when it is one of the ten.
    const scopes = [['all', 'All ' + stateCount + ' states', AIQ.resorts.length]];
    if (AIQ.states[prefs.homeState]) scopes.push([prefs.homeState, AIQ.states[prefs.homeState], AIQ.resorts.filter((r) => r.state === prefs.homeState).length]);
    const tabs = el('div', { class: 'chips scope' }, scopes.map(([key, label, n]) => el('button', {
      class: 'chip', 'aria-pressed': String(key === scope), text: label + ' · ' + n,
      'data-scope': key, onclick: () => setScope(key, true)
    })));
    if (prefs.surveyDone && prefs.homeState && !AIQ.states[prefs.homeState]) {
      tabs.append(el('span', { class: 'muted', text: 'Your home state is not one of the first ten yet.' }));
    }

    const results = el('div', { class: 'results', hidden: true });
    const search = el('input', {
      class: 'field', type: 'search', placeholder: 'Search resorts...', 'aria-label': 'Search resorts',
      oninput: () => {
        const q = search.value.trim().toLowerCase();
        const hits = q ? AIQ.resorts.filter((r) => r.name.toLowerCase().includes(q)).slice(0, 8) : [];
        results.hidden = !q;
        results.replaceChildren(...(hits.length
          ? hits.map((r) => el('button', { class: 'result', onclick: () => { search.value = r.name; results.hidden = true; select(r); } },
            [r.name, el('small', { class: 'muted', text: '  ' + AIQ.states[r.state] })]))
          : [el('div', { class: 'result muted', text: 'No resort by that name in the first ten states.' })]));
      }
    });

    const mapBox = el('div', { class: 'map' });
    mount.append(
      el('header', { class: 'hero big' }, [
        el('h1', {}, ['Your Next ', el('span', { class: 'accent', text: 'Mountain' }), ' Awaits.']),
        el('p', { class: 'soft', text: AIQ.resorts.length + ' resorts across ' + stateCount + ' states. Open one to see its runs, lifts, parking, shuttle stops and hotels.' }),
        el('div', { class: 'searchbar' }, [icon('search', 20), search, results])
      ]),
      banner,
      tiles,
      el('div', { class: 'split home' }, [
        el('div', { class: 'card mapcard' }, [tabs, mapBox]),
        el('div', { class: 'side' }, [detail, links])
      ])
    );

    const leave = () => { dead = true; document.body.classList.remove('has-photo'); if (map) map.remove(); };

    if (!root.maplibregl) {
      mapBox.append(el('p', { class: 'state', text: 'The map library did not load. Check your connection and reload the page.' }));
      return leave;
    }

    // Use the dark base map when it is available, otherwise the standard one.
    fetch(DARK).then((r) => (r.ok ? DARK : LIBERTY)).catch(() => LIBERTY).then((style) => {
      if (dead) return;
      map = new root.maplibregl.Map({ container: mapBox, style, bounds: boundsOf(AIQ.resorts), fitBoundsOptions: { padding: 50 } });
      map.addControl(new root.maplibregl.NavigationControl(), 'top-right');
      map.on('load', () => {
        map.addSource('resorts', { type: 'geojson', data: collection(), cluster: true, clusterRadius: 46, clusterMaxZoom: 8 });
        map.addLayer({ id: 'groups', type: 'circle', source: 'resorts', filter: ['has', 'point_count'],
          paint: { 'circle-color': '#13243A', 'circle-stroke-color': '#6FC3F7', 'circle-stroke-width': 3,
            'circle-radius': ['step', ['get', 'point_count'], 16, 5, 20, 12, 25] } });
        map.addLayer({ id: 'group-counts', type: 'symbol', source: 'resorts', filter: ['has', 'point_count'],
          layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-allow-overlap': true },
          paint: { 'text-color': '#FFFFFF' } });
        map.addLayer({ id: 'resort-dots', type: 'circle', source: 'resorts', filter: ['!', ['has', 'point_count']],
          paint: { 'circle-radius': 7, 'circle-color': '#6FC3F7', 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2 } });
        map.addLayer({ id: 'resort-names', type: 'symbol', source: 'resorts', filter: ['!', ['has', 'point_count']],
          layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-offset': [0, 1.1], 'text-anchor': 'top' },
          paint: { 'text-color': '#FFFFFF', 'text-halo-color': '#0A1522', 'text-halo-width': 1.6 } });

        map.on('click', 'groups', (e) => {
          const f = e.features[0];
          Promise.resolve(map.getSource('resorts').getClusterExpansionZoom(f.properties.cluster_id))
            .then((zoom) => map.easeTo({ center: f.geometry.coordinates, zoom }))
            .catch(() => map.easeTo({ center: f.geometry.coordinates, zoom: map.getZoom() + 2 }));
        });
        map.on('click', 'resort-dots', (e) => {
          const r = AIQ.resorts.find((x) => x.id === e.features[0].properties.id);
          if (r) select(r);
        });
        for (const id of ['groups', 'resort-dots']) {
          map.on('mouseenter', id, () => { map.getCanvas().style.cursor = 'pointer'; });
          map.on('mouseleave', id, () => { map.getCanvas().style.cursor = ''; });
        }
      });
    });

    return leave;
  }

  AIQ.views = Object.assign(AIQ.views || {}, { home });
})(window);
