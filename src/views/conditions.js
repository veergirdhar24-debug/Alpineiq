// Conditions: pick a resort, see its base-area weather now and for the week.
(function (root) {
  const AIQ = root.AIQ;

  function conditions(mount, params) {
    const { el, fill } = AIQ.ui;
    const ctrl = new AbortController();
    let dead = false;
    const resort = AIQ.resorts.find((r) => r.id === params.get('resort')) || null;

    const picker = el('select', { class: 'field', 'aria-label': 'Resort', onchange: (e) => { location.hash = '#/conditions' + (e.target.value ? '?resort=' + e.target.value : ''); } },
      [el('option', { value: '', text: 'Choose a resort' })].concat(Object.keys(AIQ.states).map((st) =>
        el('optgroup', { label: AIQ.states[st] }, AIQ.resorts.filter((r) => r.state === st)
          .map((r) => el('option', { value: r.id, text: r.name, selected: !!resort && r.id === resort.id }))))));

    const out = el('div');
    mount.append(el('header', { class: 'hero' }, [
      el('h1', { text: 'Live Conditions' }),
      el('p', { class: 'muted', text: 'Choose a resort to see its weather now, recent snowfall and the week ahead.' })
    ]), el('div', { class: 'card narrow' }, [picker]), out);
    if (!resort) return null;

    const deg = (v) => (v == null ? 'Not known' : Math.round(v) + '°F');
    const mph = (v) => (v == null ? 'not known' : Math.round(v) + ' mph');
    const inches = (v) => (v == null ? 'Not known' : (v < 0.05 ? '0' : v.toFixed(1)) + ' in');
    const stat = (label, value, sub) => el('div', { class: 'stat' }, [el('small', { text: label }), el('strong', { text: value }), sub ? el('span', { text: sub }) : null]);
    const credit = () => el('p', { class: 'muted' }, ['Weather data by ', el('a', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener', text: 'Open-Meteo.com' }), ' (CC BY 4.0).']);

    function load() {
      fill(out, [el('p', { class: 'state', text: 'Loading the weather at ' + resort.name + '.' })]);
      fetch(AIQ.weather.buildUrl(resort), { signal: ctrl.signal })
        .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((json) => {
          if (dead) return;
          const w = AIQ.weather.parse(json);
          fill(out, [
            el('h2', { text: resort.name + ', ' + AIQ.states[resort.state] }),
            el('p', { class: 'muted', text: 'Base area' + (w.elevationFt ? ', about ' + w.elevationFt.toLocaleString('en-US') + ' ft' : '') + (w.time ? '. Updated ' + w.time.replace('T', ' ') + ' local time.' : '.') }),
            el('div', { class: 'stats' }, [
              stat('Now', deg(w.now.temp), w.now.sky + (w.now.feels == null ? '' : ' · feels like ' + deg(w.now.feels))),
              stat('Wind', mph(w.now.wind), 'gusts ' + mph(w.now.gusts)),
              stat('Snow in the last ' + (w.pastDays || AIQ.weather.PAST_DAYS) + ' days', inches(w.pastSnowIn)),
              stat('Snow in the next 3 days', inches(w.nextSnowIn), 'forecast'),
              stat('Snow on the ground', inches(w.now.snowDepthIn), 'model estimate')
            ]),
            el('h3', { text: 'The week ahead' }),
            el('div', { class: 'week' }, w.days.map((d, i) => el('div', { class: 'wday' }, [
              el('strong', { text: i === 0 ? 'Today' : AIQ.weather.dayLabel(d.date) }),
              el('span', { text: d.sky }),
              el('span', { text: deg(d.high) + ' / ' + deg(d.low) }),
              el('span', { class: d.snowIn >= 1 ? 'snow' : '', text: 'Snow ' + inches(d.snowIn) }),
              el('span', { class: 'muted', text: 'Wind ' + mph(d.wind) })
            ]))),
            el('div', { class: 'row' }, [
              el('a', { class: 'btn primary', href: '#/plan?resort=' + resort.id, text: 'Plan a day here' }),
              el('a', { class: 'btn', href: '#/mountain?resort=' + resort.id, text: 'Open the mountain map' })
            ]),
            el('p', { class: 'muted', text: 'This is forecast-model weather for the base area, not the resort\'s own snow report. Higher up it is usually colder, windier and snowier. Which lifts and runs are open is not connected yet, so check the resort before you go.' }),
            credit()
          ]);
        })
        .catch(() => {
          if (dead) return;
          fill(out, [el('p', { class: 'state' }, ['The weather could not be loaded right now, so nothing is shown in its place. ',
            el('button', { class: 'btn', text: 'Try again', onclick: load })])]);
        });
    }
    load();
    return () => { dead = true; ctrl.abort(); };
  }

  AIQ.views = Object.assign(AIQ.views || {}, { conditions });
})(window);
