// Resorts for the first ten states.
// Coordinates are approximate base-area points used to centre the map and
// measure straight-line distance. They need checking against a source before launch.
// No acreage, vertical or snowfall figures are stored here on purpose.
(function (root) {
  const states = {
    CO: 'Colorado', UT: 'Utah', CA: 'California', WY: 'Wyoming', MT: 'Montana',
    ID: 'Idaho', WA: 'Washington', OR: 'Oregon', NM: 'New Mexico', VT: 'Vermont'
  };
  const rows = {
    CO: [
      ['Steamboat', -106.805, 40.457], ['Copper Mountain', -106.151, 39.502], ['Keystone', -105.954, 39.605],
      ['Vail', -106.374, 39.640], ['Breckenridge', -106.067, 39.480], ['Winter Park', -105.763, 39.887],
      ['Eldora', -105.583, 39.937], ['Loveland', -105.898, 39.680], ['Arapahoe Basin', -105.872, 39.642],
      ['Beaver Creek', -106.516, 39.604], ['Snowmass', -106.950, 39.209], ['Aspen Mountain', -106.818, 39.186],
      ['Crested Butte', -106.965, 38.899], ['Telluride', -107.812, 37.937], ['Monarch', -106.332, 38.512],
      ['Purgatory', -107.814, 37.630], ['Wolf Creek', -106.793, 37.472], ['Ski Cooper', -106.301, 39.360],
      ['Powderhorn', -108.150, 39.069], ['Sunlight', -107.339, 39.400], ['Granby Ranch', -105.906, 40.045],
      ['Echo Mountain', -105.519, 39.685], ['Howelsen Hill', -106.840, 40.482]
    ],
    UT: [
      ['Alta', -111.638, 40.588], ['Snowbird', -111.657, 40.581], ['Brighton', -111.583, 40.598],
      ['Solitude', -111.592, 40.620], ['Park City Mountain', -111.508, 40.651], ['Deer Valley', -111.478, 40.637],
      ['Snowbasin', -111.857, 41.216], ['Powder Mountain', -111.781, 41.379], ['Sundance', -111.589, 40.393],
      ['Brian Head', -112.850, 37.702], ['Beaver Mountain', -111.544, 41.968], ['Eagle Point', -112.384, 38.320],
      ['Nordic Valley', -111.864, 41.310]
    ],
    CA: [
      ['Palisades Tahoe', -120.235, 39.197], ['Heavenly', -119.940, 38.935], ['Northstar', -120.121, 39.274],
      ['Kirkwood', -120.065, 38.685], ['Mammoth Mountain', -119.037, 37.651], ['Sugar Bowl', -120.334, 39.304],
      ['Sierra-at-Tahoe', -120.080, 38.800], ['Snow Summit', -116.890, 34.236], ['Bear Mountain', -116.860, 34.228],
      ['Mt. Shasta Ski Park', -122.203, 41.320], ['June Mountain', -119.090, 37.767], ['Boreal', -120.350, 39.336],
      ['Homewood', -120.160, 39.085], ['Snow Valley', -117.036, 34.225], ['Mountain High', -117.690, 34.376],
      ['Dodge Ridge', -119.956, 38.190], ['Bear Valley', -120.041, 38.492], ['China Peak', -119.157, 37.236]
    ],
    WY: [
      ['Jackson Hole', -110.828, 43.588], ['Grand Targhee', -110.958, 43.787], ['Snow King', -110.757, 43.472],
      ['Snowy Range', -106.178, 41.345]
    ],
    MT: [
      ['Big Sky', -111.401, 45.286], ['Whitefish', -114.354, 48.481], ['Bridger Bowl', -110.898, 45.817],
      ['Red Lodge Mountain', -109.337, 45.186], ['Discovery', -113.238, 46.249], ['Montana Snowbowl', -113.997, 47.014],
      ['Lost Trail', -113.966, 45.693], ['Showdown', -110.698, 46.838], ['Great Divide', -112.313, 46.752]
    ],
    ID: [
      ['Sun Valley', -114.352, 43.672], ['Schweitzer', -116.622, 48.368], ['Bogus Basin', -116.103, 43.765],
      ['Brundage', -116.155, 45.004], ['Tamarack', -116.123, 44.671], ['Silver Mountain', -116.120, 47.490],
      ['Lookout Pass', -115.699, 47.456], ['Pebble Creek', -112.110, 42.780], ['Pomerelle', -113.610, 42.320]
    ],
    WA: [
      ['Crystal Mountain', -121.474, 46.935], ['Stevens Pass', -121.089, 47.745], ['Summit at Snoqualmie', -121.416, 47.421],
      ['Mt. Baker', -121.667, 48.857], ['White Pass', -121.391, 46.637], ['Mission Ridge', -120.399, 47.292],
      ['49 Degrees North', -117.563, 48.301], ['Mt. Spokane', -117.097, 47.921]
    ],
    OR: [
      ['Mt. Bachelor', -121.664, 44.003], ['Mt. Hood Meadows', -121.665, 45.331], ['Timberline', -121.711, 45.331],
      ['Mt. Hood Skibowl', -121.772, 45.302], ['Mt. Ashland', -122.705, 42.086], ['Hoodoo', -121.870, 44.408],
      ['Anthony Lakes', -118.238, 44.963], ['Willamette Pass', -122.036, 43.600]
    ],
    NM: [
      ['Taos Ski Valley', -105.454, 36.596], ['Ski Santa Fe', -105.803, 35.796], ['Angel Fire', -105.285, 36.393],
      ['Red River', -105.406, 36.707], ['Ski Apache', -105.782, 33.397], ['Sipapu', -105.548, 36.153],
      ['Pajarito', -106.391, 35.895], ['Sandia Peak', -106.414, 35.207]
    ],
    VT: [
      ['Stowe', -72.781, 44.530], ['Killington', -72.803, 43.626], ['Sugarbush', -72.903, 44.136],
      ['Jay Peak', -72.504, 44.938], ['Okemo', -72.717, 43.402], ['Stratton', -72.908, 43.113],
      ['Mount Snow', -72.920, 42.960], ["Smugglers' Notch", -72.790, 44.588], ['Mad River Glen', -72.917, 44.202],
      ['Bolton Valley', -72.850, 44.421], ['Burke Mountain', -71.905, 44.588], ['Pico', -72.843, 43.662],
      ['Bromley', -72.938, 43.228], ['Magic Mountain', -72.772, 43.202]
    ]
  };
  const resorts = [];
  for (const state of Object.keys(rows)) {
    for (const [name, lon, lat] of rows[state]) {
      resorts.push({ id: name.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, lon, lat, state });
    }
  }
  root.AIQ = Object.assign(root.AIQ || {}, { resorts, states });
  if (typeof module !== 'undefined' && module.exports) module.exports = { resorts, states };
})(typeof window !== 'undefined' ? window : globalThis);
