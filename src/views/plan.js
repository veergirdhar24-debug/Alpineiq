// Plan: builds a ski day from the runs that fit the skier, then optionally
// asks the planning assistant to write it up.
(function (root) {
  const AIQ = root.AIQ;
  const OVERPASS = 'https://overpass-api.de/api/interpreter';
  const LABEL = { green: 'Green', blue: 'Blue', black: 'Black', double: 'Double black' };

  function plan(mount, params, ctx) {
    const { el, fill } = AIQ.ui;
    const prefs = ctx.store.load();
    const ctrl = new AbortController();
    let dead = false, length = 'half';
    let resort = AIQ.resorts.find((r) => r.id === params.get('resort')) || null;

    const head = el('header', { class: 'hero' }, [
      el('h1', { text: 'Plan a ski day' }),
      el('p', { class: 'muted', text: 'Pick a mountain and your dates. SlopeWise orders the runs that fit you and names the lift for each.' })
    ]);

    if (!prefs.surveyDone) {
      mount.append(head, el('div', { class: 'notice' }, [
        el('div', {}, [el('strong', { text: 'First, say how you ski.' }), el('p', { text: 'A plan needs your hard limit and what you like.' })]),
        el('a', { class: 'btn primary', href: '#/you', text: 'Set up' })
      ]));
      return null;
    }

    const picker = el('select', { class: 'field', 'aria-label': 'Resort', onchange: (e) => { resort = AIQ.resorts.find((r) => r.id === e.target.value) || null; } },
      [el('option', { value: '', text: 'Choose a resort' })].concat(Object.keys(AIQ.states).map((st) =>
        el('optgroup', { label: AIQ.states[st] }, AIQ.resorts.filter((r) => r.state === st)
          .map((r) => el('option', { value: r.id, text: r.name, selected: !!resort && r.id === resort.id }))))));

    const lengths = el('div', { class: 'chips' }, Object.keys(AIQ.planner.SHAPES).map((key) => el('button', {
      class: 'chip', type: 'button', 'aria-pressed': String(key === length), text: AIQ.planner.SHAPES[key].label,
      onclick: (e) => { length = key; for (const b of lengths.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); }
    })));

    const startDate = el('input', { class: 'field', type: 'date', id: 'tripStart', 'aria-label': 'First day' });
    const endDate = el('input', { class: 'field', type: 'date', id: 'tripEnd', 'aria-label': 'Last day' });
    const dates = el('div', { class: 'dates' }, [
      el('label', { for: 'tripStart' }, ['First day', startDate]), el('label', { for: 'tripEnd' }, ['Last day', endDate])
    ]);

    const status = el('p', { class: 'state', role: 'status' });
    const out = el('div');

    const runRow = (g) => el('div', { class: 'run static' }, [
      el('span', { class: 'dot ' + g.level }),
      el('span', { class: 'run-main' }, [el('strong', { text: g.name }), el('small', { text: LABEL[g.level] + ' · ' + g.miles.toFixed(1) + ' mi · ' + g.fit.reasons.join(' · ') }),
        el('small', { class: g.lift ? 'lift' : '', text: g.lift ? 'Take ' + (g.lift.name || 'the unnamed ' + g.lift.type) + (g.lift.name ? ' (' + g.lift.type + ')' : '') : 'No lift is mapped ending at the top of this run' })]),
      el('span', { class: 'score', text: g.fit.score + '%' })
    ]);
    const section = (title, list) => (list.length ? el('div', {}, [el('h3', { text: title })].concat(list.map(runRow))) : null);

    // The reason the assistant gave, shown small so a problem can be tracked down.
    const why = (err) => el('p', { class: 'muted detail-line', text: 'Technical detail: ' + String((err && err.message) || err).slice(0, 500) });

    function aiBlock(day, data) {
      const url = AIQ.config.aiUrl;
      if (!url) return el('p', { class: 'muted', text: 'The AI write-up is switched off until the planning assistant is set up. The plan above is complete without it.' });
      const box = el('div', { class: 'ai' });
      const button = el('button', { class: 'btn', type: 'button', text: 'Write this day up for me', onclick: () => {
        button.disabled = true;
        fill(box, [el('p', { class: 'state', text: 'Writing your plan.' })]);
        fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
          body: JSON.stringify(AIQ.planner.toFacts(day, resort, AIQ.states[resort.state], prefs, data.nearest)) })
          .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
          .then(({ ok, j }) => {
            if (dead) return;
            if (!ok || !j.text) throw new Error(j.detail || j.error || 'The assistant sent an empty reply.');
            fill(box, [el('p', { class: 'ai-text', text: j.text }),
              el('p', { class: 'muted', text: 'Written by AI from the list above. If the two disagree, trust the list.' })]);
          })
          .catch((err) => {
            if (dead) return;
            button.disabled = false;
            fill(box, [el('p', { class: 'state', text: 'The AI write-up is unavailable right now. Your plan above is complete without it.' }), why(err)]);
          });
      } });
      return el('div', { class: 'day-ai' }, [button, box]);
    }

    // Describe what you want, and the assistant picks from the hotels on the map.
    function hotelBlock(data) {
      const list = AIQ.planner.hotelShortlist(data.pois);
      const head = el('h3', { text: 'Find a place to stay' });
      if (!list.length) return el('div', {}, [head, el('p', { class: 'muted', text: 'No named hotels are mapped near this base yet.' })]);

      const facts = (h) => [h.type, h.baseMiles.toFixed(1) + ' mi from the base',
        h.busMiles == null ? null : 'stop ' + (h.busMiles < 0.1 ? 'within 0.1 mi' : h.busMiles.toFixed(1) + ' mi away'),
        h.stars ? h.stars + ' stars' : null].concat(h.features).filter(Boolean).join(' · ');
      const card = (h, tag) => el('div', { class: 'run static' }, [
        el('span', { class: 'run-main' }, [el('strong', { text: h.name }), el('small', { text: facts(h) })]),
        tag ? el('span', { class: 'score', text: tag }) : null,
        h.website ? el('a', { class: 'btn', href: h.website, target: '_blank', rel: 'noopener', text: 'Website' }) : null
      ]);
      const caveat = () => el('p', { class: 'muted', text: 'Prices, availability and reviews are not known here. Check the hotel before you book.' });
      const closest = el('div', {}, [el('p', { class: 'muted', text: 'Closest to the base:' })].concat(list.slice(0, 5).map((h) => card(h))).concat([caveat()]));
      if (!AIQ.config.aiUrl) return el('div', {}, [head, closest]);

      const answer = el('div', { class: 'ai' });
      const wish = el('textarea', { class: 'field', rows: '3', maxlength: '300', 'aria-label': 'What you want in a place to stay',
        placeholder: 'For example: walking distance to the lifts, a pool, and near a shuttle stop' });
      const ask = el('button', { class: 'btn primary', type: 'button', text: 'Find my best match', onclick: () => {
        const words = wish.value.trim();
        if (words.length < 3) { fill(answer, [el('p', { class: 'state', text: 'Say what you want first.' })]); return; }
        ask.disabled = true;
        fill(answer, [el('p', { class: 'state', text: 'Looking through ' + list.length + ' places.' })]);
        fetch(AIQ.config.aiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
          body: JSON.stringify(AIQ.planner.hotelFacts(list, resort, AIQ.states[resort.state], words)) })
          .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
          .then(({ ok, j }) => {
            if (dead) return;
            ask.disabled = false;
            if (!ok || !j.text) throw new Error(j.detail || j.error || 'The assistant sent an empty reply.');
            const best = Number.isInteger(j.pick) ? list[j.pick] : null;
            fill(answer, [best ? card(best, 'Best match') : null, el('p', { class: 'ai-text', text: j.text }),
              el('p', { class: 'muted', text: 'Chosen by AI from ' + list.length + ' mapped places, using only distance, type and the details the map records. ' +
                'Prices, availability and reviews are not known here. Check the hotel before you book.' })]);
          })
          .catch((err) => {
            if (dead) return;
            ask.disabled = false;
            fill(answer, [el('p', { class: 'state', text: 'The AI is unavailable right now. The closest places are listed below.' }), why(err)]);
          });
      } });
      return el('div', {}, [head, el('p', { class: 'muted', text: 'Describe what you want and the AI picks the best match from the hotels on the map.' }),
        wish, ask, answer, closest]);
    }

    function build() {
      if (!resort) { status.textContent = 'Choose a resort first.'; return; }
      const when = AIQ.planner.tripDays(startDate.value, endDate.value);
      if (when.error) { status.textContent = when.error; return; }
      out.replaceChildren();
      status.textContent = 'Reading the runs at ' + resort.name + '.';
      fetch(OVERPASS + '?data=' + encodeURIComponent(AIQ.osm.buildQuery([resort.lon, resort.lat])), { signal: ctrl.signal })
        .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((json) => {
          if (dead) return;
          const data = AIQ.osm.parse(json.elements || [], [resort.lon, resort.lat]);
          const days = AIQ.planner.buildTrip(AIQ.osm.groupRuns(data.runs), prefs, length, data.lifts, when.labels);
          if (!days) {
            status.textContent = data.runs.length
              ? 'No mapped run here is within your limit, so there is no plan to suggest.'
              : 'No runs are mapped here yet, so there is no plan to suggest.';
            return;
          }
          status.textContent = '';
          const n = data.nearest;
          const place = (label, p, missing) => el('p', {}, [el('strong', { text: label + ': ' }), p ? (p.name || 'unnamed') + ', ' + p.dist.toFixed(1) + ' mi from the base' : missing]);
          const dayBlock = (day, i) => el('div', { class: days.length > 1 ? 'day' : '' }, [
            days.length > 1 ? el('h2', { class: 'day-title', text: 'Day ' + (i + 1) + ' · ' + day.label }) : null,
            section('Warm up', day.warmup), section('Main part of the day', day.main), section('Last run', day.finish),
            aiBlock(day, data)
          ].concat(i === 0 ? day.notes.map((t) => el('p', { class: 'muted', text: t })) : []));
          const title = resort.name + ' · ' + (days.length > 1 ? days.length + ' days, ' + days[0].label + ' to ' + days[days.length - 1].label : (days[0].label ? days[0].label + ' · ' : '') + days[0].length);
          fill(out, [
            el('h2', { text: title }),
            el('p', { class: 'muted', text: 'A shortlist in order for each day. Repeat the ones you like; it is not a count of how many runs fit in the time.' +
              (days.length > 1 ? ' Each day leads with runs the earlier days did not use.' : '') }),
            days.length > 1 || days[0].label ? el('p', { class: 'muted' }, ['The plan does not change with the forecast yet, and what is open on these dates is not known. ', el('a', { href: '#/conditions?resort=' + resort.id, text: 'See the weather at ' + resort.name }), '.']) : null
          ].concat(days.map(dayBlock)).concat([
            el('h3', { text: 'Getting there' }),
            place('Closest free parking', n.free, 'none marked as free'),
            place('Closest paid parking', n.paid, 'none marked as paid'),
            place('Closest bus or shuttle stop', n.bus, 'none mapped nearby'),
            el('p', { class: 'muted', text: 'The lift shown for a run is the one whose top station is mapped closest to it. Mapping can be wrong or out of date, so check the trail map and signs.' }),
            el('a', { class: 'btn', href: '#/mountain?resort=' + resort.id, text: 'See these on the mountain map' }),
            hotelBlock(data)
          ]));
        })
        .catch(() => {
          if (dead) return;
          status.textContent = 'The live map data could not be loaded, so no plan was built. Nothing has been filled in to replace it. Try again in a moment.';
        });
    }

    mount.append(head, el('div', { class: 'card narrow form' }, [
      el('div', { class: 'label', text: 'Mountain' }), picker,
      el('div', { class: 'label', text: 'When are you going? Leave empty for a single day.' }), dates,
      el('div', { class: 'label', text: 'How long do you ski each day?' }), lengths,
      el('button', { class: 'btn primary', type: 'button', text: 'Build my day', onclick: build }),
      status, out
    ]));
    return () => { dead = true; ctrl.abort(); };
  }

  AIQ.views = Object.assign(AIQ.views || {}, { plan });
})(window);
