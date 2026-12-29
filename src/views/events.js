// Resort Events: pick a resort, get a way to its own events calendar.
(function (root) {
  const AIQ = root.AIQ;
  const OVERPASS = 'https://overpass-api.de/api/interpreter';

  function events(mount, params) {
    const { el, fill } = AIQ.ui;
    const ctrl = new AbortController();
    let dead = false;
    const resort = AIQ.resorts.find((r) => r.id === params.get('resort')) || null;

    const picker = el('select', { class: 'field', 'aria-label': 'Resort', onchange: (e) => { location.hash = '#/events' + (e.target.value ? '?resort=' + e.target.value : ''); } },
      [el('option', { value: '', text: 'Choose a resort' })].concat(Object.keys(AIQ.states).map((st) =>
        el('optgroup', { label: AIQ.states[st] }, AIQ.resorts.filter((r) => r.state === st)
          .map((r) => el('option', { value: r.id, text: r.name, selected: !!resort && r.id === resort.id }))))));

    const out = el('div');
    mount.append(el('header', { class: 'hero' }, [
      el('h1', { text: 'Resort Events' }),
      el('p', { class: 'muted', text: 'Choose a resort to find what is on there.' })
    ]), el('div', { class: 'card narrow' }, [picker]), out);
    if (!resort) return null;

    const state = AIQ.states[resort.state];
    const site = el('div', {}, [el('p', { class: 'state', text: 'Looking up the resort\'s website.' })]);
    fill(out, [
      el('h2', { text: resort.name + ', ' + state }),
      el('div', { class: 'card narrow' }, [
        el('p', { text: 'SlopeWise does not have an events feed yet, so no events are listed here. Nothing is made up to fill the gap. These take you to the real calendar:' }),
        site,
        el('a', { class: 'btn', href: AIQ.events.searchUrl(resort, state), target: '_blank', rel: 'noopener', text: 'Search for events at ' + resort.name }),
        el('p', { class: 'muted', text: 'Events change often and can be cancelled for weather. Confirm with the resort before you travel.' })
      ]),
      el('div', { class: 'row' }, [
        el('a', { class: 'btn', href: '#/conditions?resort=' + resort.id, text: 'Conditions' }),
        el('a', { class: 'btn', href: '#/plan?resort=' + resort.id, text: 'Plan a day here' })
      ])
    ]);

    fetch(OVERPASS + '?data=' + encodeURIComponent(AIQ.events.buildQuery(resort)), { signal: ctrl.signal })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((json) => {
        if (dead) return;
        const found = AIQ.events.pickWebsite(json.elements, resort);
        fill(site, [found
          ? el('p', {}, [el('a', { class: 'btn primary', href: found.url, target: '_blank', rel: 'noopener', text: 'Open ' + resort.name + '\'s website' }),
            el('span', { class: 'muted', text: '  Look for Events or Things to do.' })])
          : el('p', { class: 'muted', text: 'The map data has no website recorded for this resort, so use the search instead.' })]);
      })
      .catch(() => {
        if (dead) return;
        fill(site, [el('p', { class: 'muted', text: 'The resort\'s website could not be looked up right now, so use the search instead.' })]);
      });

    return () => { dead = true; ctrl.abort(); };
  }

  AIQ.views = Object.assign(AIQ.views || {}, { events });
})(window);
