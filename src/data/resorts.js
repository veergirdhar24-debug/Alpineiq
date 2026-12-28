// Colorado resorts for the first build.
// Coordinates are approximate base-area points used to centre the map and
// measure straight-line distance. They need checking against a source before launch.
// No acreage, vertical or snowfall figures are stored here on purpose.
(function (root) {
  const rows = [
    ['Steamboat', -106.805, 40.457], ['Copper Mountain', -106.151, 39.502], ['Keystone', -105.954, 39.605],
    ['Vail', -106.374, 39.640], ['Breckenridge', -106.067, 39.480], ['Winter Park', -105.763, 39.887],
    ['Eldora', -105.583, 39.937], ['Loveland', -105.898, 39.680], ['Arapahoe Basin', -105.872, 39.642],
    ['Beaver Creek', -106.516, 39.604], ['Snowmass', -106.950, 39.209], ['Aspen Mountain', -106.818, 39.186],
    ['Crested Butte', -106.965, 38.899], ['Telluride', -107.812, 37.937], ['Monarch', -106.332, 38.512],
    ['Purgatory', -107.814, 37.630], ['Wolf Creek', -106.793, 37.472], ['Ski Cooper', -106.301, 39.360],
    ['Powderhorn', -108.150, 39.069], ['Sunlight', -107.339, 39.400], ['Granby Ranch', -105.906, 40.045],
    ['Echo Mountain', -105.519, 39.685], ['Howelsen Hill', -106.840, 40.482]
  ];
  const resorts = rows.map(([name, lon, lat]) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, lon, lat, state: 'CO'
  }));
  root.AIQ = Object.assign(root.AIQ || {}, { resorts });
  if (typeof module !== 'undefined' && module.exports) module.exports = resorts;
})(typeof window !== 'undefined' ? window : globalThis);
