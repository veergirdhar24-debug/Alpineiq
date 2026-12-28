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

  // Simple line icons, drawn on a 24 by 24 grid.
  const ICONS = {
    home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
    calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
    mountain: 'M2 20l7-12 4 6 2-3 7 9z',
    user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
    search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5',
    lift: 'M3 5l18-2M12 4v4M6 8h12a2 2 0 012 2v7a2 2 0 01-2 2H6a2 2 0 01-2-2v-7a2 2 0 012-2zM4 13h16M12 8v5',
    runs: 'M12 3v18M12 5h7l2 2-2 2h-7M12 11H5l-2 2 2 2h7',
    bed: 'M3 18V6M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5M7 11.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3',
    snow: 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2',
    map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
    link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
    chevron: 'M9 6l6 6-6 6'
  };
  function icon(name, size) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    const attrs = { viewBox: '0 0 24 24', width: size || 20, height: size || 20, fill: 'none', stroke: 'currentColor',
      'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'icon' };
    for (const k of Object.keys(attrs)) svg.setAttribute(k, attrs[k]);
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', ICONS[name] || '');
    svg.append(path);
    return svg;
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

  const api = { el, fill, icon, addMapIcons };
  root.AIQ = Object.assign(root.AIQ || {}, { ui: api });
})(window);
