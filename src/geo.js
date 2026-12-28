// Distance helpers. Points are [longitude, latitude].
(function (root) {
  const EARTH_MILES = 3958.8;
  const RAD = Math.PI / 180;

  function milesBetween(a, b) {
    const dLat = (b[1] - a[1]) * RAD;
    const dLon = (b[0] - a[0]) * RAD;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * RAD) * Math.cos(b[1] * RAD) * Math.sin(dLon / 2) ** 2;
    return 2 * EARTH_MILES * Math.asin(Math.sqrt(h));
  }

  function lineMiles(coords) {
    let total = 0;
    for (let i = 1; i < coords.length; i++) total += milesBetween(coords[i - 1], coords[i]);
    return total;
  }

  function centroid(coords) {
    let lon = 0, lat = 0;
    for (const c of coords) { lon += c[0]; lat += c[1]; }
    return [lon / coords.length, lat / coords.length];
  }

  const api = { milesBetween, lineMiles, centroid };
  root.AIQ = Object.assign(root.AIQ || {}, { geo: api });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
