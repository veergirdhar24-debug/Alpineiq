const test = require('node:test');
const assert = require('node:assert/strict');
const w = require('../src/weather.js');

const sample = {
  elevation: 2103,
  current_units: { snow_depth: 'm' },
  current: { time: '2027-01-04T09:15', temperature_2m: 18.4, apparent_temperature: 9.1, wind_speed_10m: 12, wind_gusts_10m: 25, snow_depth: 1.0, weather_code: 73 },
  daily_units: { snowfall_sum: 'cm' },
  daily: {
    time: ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07'],
    weather_code: [3, 71, 75, 73, 2, 0, 85],
    temperature_2m_max: [30, 25, 20, 22, 28, 31, 27], temperature_2m_min: [10, 8, 5, 6, 12, 15, 11],
    snowfall_sum: [0, 2.54, 5.08, 2.54, 0, 0, 12.7],
    wind_speed_10m_max: [10, 14, 20, 15, 8, 6, 18], wind_gusts_10m_max: [20, 28, 40, 30, 15, 12, 35],
    precipitation_probability_max: [5, 60, 90, 70, 10, 0, 80]
  }
};

test('the request asks for US units at the resort', () => {
  const url = w.buildUrl({ lat: 40.457, lon: -106.805 });
  for (const part of ['latitude=40.4570', 'longitude=-106.8050', 'temperature_unit=fahrenheit', 'wind_speed_unit=mph', 'precipitation_unit=inch', 'past_days=3', 'snowfall_sum', 'timezone=auto']) assert.ok(url.includes(part), part);
});

test('snow is converted to inches from whatever unit arrives', () => {
  assert.equal(w.toInches(2.54, 'cm'), 1);
  assert.equal(w.toInches(3, 'inch'), 3);
  assert.equal(Math.round(w.toInches(1, 'm')), 39);
  assert.equal(w.toInches(1, 'furlongs'), null);
  assert.equal(w.toInches(null, 'cm'), null);
});

test('past and coming snow are separated at today', () => {
  const r = w.parse(sample);
  assert.equal(r.pastDays, 3);
  assert.equal(Math.round(r.pastSnowIn * 10) / 10, 3);
  assert.equal(Math.round(r.nextSnowIn * 10) / 10, 1);
  assert.equal(r.days.length, 4);
  assert.equal(r.days[0].date, '2027-01-04');
  assert.equal(r.days[0].sky, 'Snow');
  assert.equal(r.now.sky, 'Snow');
  assert.equal(Math.round(r.now.snowDepthIn), 39);
  assert.equal(r.elevationFt, 6900);
});

test('missing numbers stay unknown instead of becoming zero', () => {
  const r = w.parse({ current: { time: '2027-01-04T09:00' }, daily: { time: ['2027-01-03', '2027-01-04'], snowfall_sum: [null, 1] }, daily_units: { snowfall_sum: 'inch' } });
  assert.equal(r.now.temp, null);
  assert.equal(r.now.snowDepthIn, null);
  assert.equal(r.pastSnowIn, null);
  assert.equal(r.nextSnowIn, 1);
  assert.equal(r.now.sky, 'Not reported');
  assert.equal(w.parse({}).days.length, 0);
});

test('weather codes and day labels read plainly', () => {
  assert.equal(w.sky(0), 'Clear');
  assert.equal(w.sky(86), 'Snow showers');
  assert.equal(w.sky(999), 'Thunderstorm');
  assert.equal(w.sky(undefined), 'Not reported');
  assert.equal(w.dayLabel('2027-01-04'), 'Mon, Jan 4');
});
