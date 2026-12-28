// Settings you change by hand.
(function (root) {
  root.AIQ = Object.assign(root.AIQ || {}, {
    config: {
      // Address of the planning assistant (see worker/README.md). Leave empty to switch the AI write-up off.
      // This is an address, not a key. It is safe to have in the page.
      aiUrl: 'https://alpineiq-planner.veergirdhar24.workers.dev/'
    }
  });
})(window);
