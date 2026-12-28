// Starts the page and swaps tabs when the address changes.
(function (root) {
  const AIQ = root.AIQ;
  const ctx = { store: AIQ.store };
  const main = document.getElementById('main');
  let cleanup = null;

  function route() {
    const [name, query] = location.hash.replace(/^#\/?/, '').split('?');
    return { name: AIQ.views[name] ? name : 'home', params: new URLSearchParams(query || '') };
  }

  function render() {
    if (cleanup) cleanup();
    cleanup = null;
    main.replaceChildren();
    const { name, params } = route();
    for (const a of document.querySelectorAll('[data-tab]')) {
      if (a.dataset.tab === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    try {
      cleanup = AIQ.views[name](main, params, ctx) || null;
    } catch (err) {
      main.append(AIQ.ui.el('p', { class: 'state', text: 'This page hit an error and could not be shown: ' + err.message }));
    }
    root.scrollTo(0, 0);
  }

  for (const a of document.querySelectorAll('[data-icon]')) a.prepend(AIQ.ui.icon(a.dataset.icon, a.classList.contains('brand') ? 26 : 18));

  root.addEventListener('hashchange', render);
  render();
})(window);
