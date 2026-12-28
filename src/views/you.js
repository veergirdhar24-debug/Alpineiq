// You: the survey and the preferences page are the same form.
(function (root) {
  const AIQ = root.AIQ;
  const STATES = 'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split(' ');
  const LEVEL_TEXT = { green: 'Green', blue: 'Blue', black: 'Single black', double: 'Double black' };
  const SOFT = [['groomed', 'Groomed runs'], ['moguls', 'Moguls'], ['trees', 'Tree runs']];

  function you(mount, params, ctx) {
    const { el } = AIQ.ui;
    const prefs = ctx.store.load();
    const saved = el('p', { class: 'state', role: 'status' });

    const radios = (name, options, current) => el('div', { class: 'chips', role: 'radiogroup' }, options.map(([value, text]) =>
      el('label', { class: 'chip radio' }, [el('input', { type: 'radio', name, value, checked: value === current }), el('span', { text })])));

    const state = el('select', { class: 'field', id: 'homeState', name: 'homeState' },
      [el('option', { value: '', text: 'Choose a state' })].concat(STATES.map((s) => el('option', { value: s, text: s, selected: s === prefs.homeState }))));
    const town = el('input', { class: 'field', id: 'town', name: 'town', type: 'text', maxlength: '60', value: prefs.town, placeholder: 'Optional' });

    const form = el('form', { class: 'card narrow form', onsubmit: (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const next = Object.assign({}, prefs, {
        surveyDone: true, homeState: f.get('homeState') || '', town: f.get('town') || '', maxLevel: f.get('maxLevel') || prefs.maxLevel,
        confirmedAt: Date.now(), snoozedUntil: null
      });
      for (const [key] of SOFT) next[key] = f.get(key) || 'neutral';
      Object.assign(prefs, ctx.store.normalize(next));
      saved.textContent = ctx.store.save(prefs)
        ? 'Saved on this device. Runs on the Mountain tab are now scored for you.'
        : 'Could not save. This browser is blocking storage, so your answers last only until you close the page.';
    } }, [
      el('h2', { text: 'Where you ski from' }),
      el('label', { for: 'homeState', text: 'Home state' }), state,
      el('label', { for: 'town', text: 'Nearest town' }), town,
      el('h2', { text: 'Your hard limit' }),
      el('p', { class: 'muted', text: 'The hardest run you want to be sent down. Anything above it is never suggested.' }),
      radios('maxLevel', Object.entries(LEVEL_TEXT), prefs.maxLevel),
      el('h2', { text: 'What you like' }),
      el('p', { class: 'muted', text: 'These change the order of suggestions. They never hide a run.' })
    ].concat(SOFT.flatMap(([key, text]) => [
      el('div', { class: 'label', text }),
      radios(key, [['prefer', 'Prefer'], ['neutral', 'No preference'], ['avoid', 'Avoid']], prefs[key])
    ])).concat([
      el('button', { class: 'btn primary', type: 'submit', text: prefs.surveyDone ? 'Save changes' : 'Save and score runs' }),
      saved
    ]));

    mount.append(el('header', { class: 'hero' }, [
      el('h1', { text: prefs.surveyDone ? 'You' : 'How do you ski?' }),
      el('p', { class: 'muted', text: 'Your answers stay in this browser. There are no accounts yet.' })
    ]), form);
    return null;
  }

  AIQ.views = Object.assign(AIQ.views || {}, { you });
})(window);
