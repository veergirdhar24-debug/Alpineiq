// Plan: not built yet. This page says so plainly.
(function (root) {
  const AIQ = root.AIQ;
  function plan(mount) {
    const { el } = AIQ.ui;
    mount.append(el('header', { class: 'hero' }, [
      el('h1', { text: 'Plan' }),
      el('p', { class: 'muted', text: 'Trip planning comes in a later build.' })
    ]), el('div', { class: 'card narrow' }, [
      el('h2', { text: 'What will be here' }),
      el('p', { text: 'A day-by-day trip, how to get from where you sleep to the lifts, and parking rules.' }),
      el('h2', { text: 'What will not' }),
      el('p', { text: 'Hotel prices and availability, until a booking provider is connected. AlpineIQ links to the hotel instead of showing a number it cannot stand behind.' }),
      el('a', { class: 'btn primary', href: '#/mountain', text: 'See parking and stops on the Mountain tab' })
    ]));
    return null;
  }
  AIQ.views = Object.assign(AIQ.views || {}, { plan });
})(window);
