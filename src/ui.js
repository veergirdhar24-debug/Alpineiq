// Small page helpers. Text always goes in as text, never as HTML,
// because run and hotel names come from public map data.
(function (root) {
  function el(tag, attrs, kids) {
    const node = document.createElement(tag);
    const a = attrs || {};
    for (const key of Object.keys(a)) {
      const value = a[key];
      if (value == null || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else if (key.slice(0, 2) === 'on') node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const kid of [].concat(kids || [])) if (kid != null) node.append(kid);
    return node;
  }

  // Replaces a node's contents, skipping empty entries.
  function fill(node, kids) {
    node.replaceChildren(...kids.filter((k) => k != null));
  }

  // Round map badge with a letter or a small drawing on it.
  function badge(draw, colour) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.beginPath(); x.arc(32, 32, 27, 0, Math.PI * 2);
    x.fillStyle = colour; x.fill();
    x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke();
    x.fillStyle = '#fff';
    draw(x, colour);
    return x.getImageData(0, 0, 64, 64);
  }
  const letter = (ch) => (x) => {
    x.font = 'bold 34px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ch, 32, 34);
  };
  const bus = (x, colour) => {
    x.fillRect(17, 17, 30, 25);
    x.fillStyle = colour; x.fillRect(20, 21, 24, 9);
    x.fillStyle = '#fff'; x.fillRect(31, 21, 2, 9);
    x.beginPath(); x.arc(24, 44, 4.5, 0, Math.PI * 2); x.arc(40, 44, 4.5, 0, Math.PI * 2); x.fill();
  };

  function addMapIcons(map) {
    const add = (name, draw, colour) => map.addImage(name, badge(draw, colour), { pixelRatio: 2 });
    add('icon-free', letter('F'), '#2E9B4E');
    add('icon-paid', letter('P'), '#B8860B');
    add('icon-unknown', letter('?'), '#6E7781');
    add('icon-hotel', letter('H'), '#1F6FCC');
    add('icon-bus', bus, '#7A5AE0');
  }

  const api = { el, fill, addMapIcons };
  root.AIQ = Object.assign(root.AIQ || {}, { ui: api });
})(window);
