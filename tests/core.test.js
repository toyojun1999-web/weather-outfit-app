import test from 'node:test';
import assert from 'node:assert/strict';
import { getOutfitSuggestion, outfitLevelForTemp } from '../src/utils/outfitLogic.js';
import { findNearestHourlyIndex } from '../src/utils/dateUtils.js';
import {
  normalizeSwpcRows, latestSwpcValue, auroraAssessment, kpToGScaleGuide,
  normalizeNeoFeed, buildEpicImageUrl, normalizeEpicItems,
  buildExoplanetQuery, escapeAdqlString, normalizeExoplanetRows, stripHtmlToText, parseJsonArrayHead,
} from '../src/utils/dataNormalize.js';
import { calcAstroInfo, moonAge, upcomingEclipses } from '../src/utils/astronomyLogic.js';
import { deriveWeather } from '../src/utils/weatherDerive.js';
import { OUTFIT_PHOTOS } from '../src/constants.js';
import { outfitPhotoIndex, getOutfitPhoto, outfitPhotoFallbackChain, msUntilNextOutfitPhotoSlot } from '../src/utils/outfitPhoto.js';

test('outfit level thresholds are preserved and gender-independent', () => {
  assert.equal(outfitLevelForTemp(28), 'hot');
  assert.equal(outfitLevelForTemp(27.9), 'warm');
  assert.equal(outfitLevelForTemp(23), 'warm');
  assert.equal(outfitLevelForTemp(18), 'mild');
  assert.equal(outfitLevelForTemp(12), 'cool');
  assert.equal(outfitLevelForTemp(5), 'cold');
  assert.equal(outfitLevelForTemp(4.9), 'freezing');
  for (const gender of ['male', 'female', 'unisex']) {
    const o = getOutfitSuggestion({ temp: 20, apparentTemp: 20, humidity: 50, weatherCode: 0, gender });
    assert.equal(o.level, 'mild');
  }
});

test('outfit text and photo change by gender x level', () => {
  const male = getOutfitSuggestion({ temp: 30, apparentTemp: 30, humidity: 50, weatherCode: 0, gender: 'male' });
  const female = getOutfitSuggestion({ temp: 30, apparentTemp: 30, humidity: 50, weatherCode: 0, gender: 'female' });
  assert.notDeepEqual(male.base, female.base);
  const at = (h) => new Date(2027, 0, 1, h, 0);
  assert.equal(getOutfitPhoto('male', 'hot', at(0)), OUTFIT_PHOTOS.male.hot[0]);
  assert.equal(getOutfitPhoto('female', 'hot', at(0)), OUTFIT_PHOTOS.female.hot[0]);
  assert.equal(getOutfitPhoto('unknown', 'hot', at(0)), OUTFIT_PHOTOS.unisex.hot[0]);
});

test('umbrella decision uses nearest-hour precipitation probability', () => {
  const dry = getOutfitSuggestion({ temp: 20, apparentTemp: 20, humidity: 50, weatherCode: 1, precipProb: 10 });
  const wet = getOutfitSuggestion({ temp: 20, apparentTemp: 20, humidity: 50, weatherCode: 1, precipProb: 60 });
  assert.equal(dry.needUmbrella, false);
  assert.equal(wet.needUmbrella, true);
});

test('nearest hourly index uses location timezone offset', () => {
  const times = ['2026-12-30T09:00', '2026-12-30T10:00', '2026-12-30T11:00'];
  // JST 10:20 = UTC 01:20
  const nowUtc = Date.UTC(2026, 11, 30, 1, 20);
  assert.equal(findNearestHourlyIndex(times, 9 * 3600, nowUtc), 1);
  // 同じ瞬間でも UTC 地点なら 09:00 が最も近い（範囲外は端）
  assert.equal(findNearestHourlyIndex(times, 0, nowUtc), 0);
});

test('deriveWeather separates nearest and daily-max precipitation', () => {
  const bundle = {
    source: 'live',
    fetchedAt: new Date().toISOString(),
    airQuality: null,
    weather: {
      utc_offset_seconds: 9 * 3600,
      timezone: 'Asia/Tokyo',
      current: { temperature_2m: 10, apparent_temperature: 9, relative_humidity_2m: 50, weather_code: 1, wind_speed_10m: 2, wind_direction_10m: 180, pressure_msl: 1015, is_day: 1 },
      hourly: {
        time: ['2026-12-30T09:00', '2026-12-30T10:00', '2026-12-30T11:00'],
        temperature_2m: [8, 10, 12],
        weather_code: [1, 1, 61],
        precipitation_probability: [5, 15, 80],
        uv_index: [1, 2, 3],
      },
      daily: {
        time: ['2026-12-30'],
        weather_code: [1],
        temperature_2m_max: [14],
        temperature_2m_min: [5],
        precipitation_probability_max: [80],
        uv_index_max: [4],
        sunrise: ['2026-12-30T06:50'],
        sunset: ['2026-12-30T16:40'],
      },
    },
  };
  const derived = deriveWeather(bundle, Date.UTC(2026, 11, 30, 1, 20)); // JST 10:20
  assert.equal(derived.nearestPrecipProb, 15);
  assert.equal(derived.dailyMaxPrecipProb, 80);
  assert.equal(derived.sunrise, '06:50');
});

test('SWPC normalization handles header-row arrays and object arrays', () => {
  const table = [['time_tag', 'density', 'speed'], ['2026-12-30 00:00:00', '5.1', '420'], ['2026-12-30 00:05:00', null, '430']];
  assert.equal(normalizeSwpcRows(table).length, 2);
  assert.equal(latestSwpcValue(table, ['speed']).value, 430);
  assert.equal(latestSwpcValue(table, ['density']).value, 5.1);
  const objects = [{ time_tag: '2026-12-30T00:00:00', Kp: 3.33 }, { time_tag: '2026-12-30T03:00:00', Kp: 5.0 }];
  assert.equal(latestSwpcValue(objects, ['Kp']).value, 5.0);
  assert.equal(latestSwpcValue([], ['Kp']).value, null);
});

test('SWPC latest picks newest active spacecraft row (newest-first feed)', () => {
  const rtsw = [
    { time_tag: '2026-12-30T01:14:00', active: false, source: 'ACE', proton_speed: 634.85, proton_density: 2.09 },
    { time_tag: '2026-12-30T01:14:00', active: true, source: 'SOLAR1', proton_speed: 608.1, proton_density: 2.4 },
    { time_tag: '2026-12-29T01:14:00', active: true, source: 'SOLAR1', proton_speed: 400, proton_density: 5 },
  ];
  assert.equal(latestSwpcValue(rtsw, ['proton_speed']).value, 608.1);
  assert.equal(latestSwpcValue(rtsw, ['proton_density']).value, 2.4);
  const head = parseJsonArrayHead('[{"a":1,"s":"x{y}"},{"a":2},{"a":3');
  assert.deepEqual(head, [{ a: 1, s: 'x{y}' }, { a: 2 }]);
});

test('aurora assessment is multi-factor and non-definitive for Japan', () => {
  const quiet = auroraAssessment({ speed: 700, density: 2, bz: 5, kp: 1 });
  const active = auroraAssessment({ speed: 650, density: 12, bz: -12, kp: 7 });
  assert.ok(active.score > quiet.score);
  assert.match(active.level, /可能性|条件/);
  assert.equal(kpToGScaleGuide(4.9), null);
  assert.match(kpToGScaleGuide(5), /目安/);
});

test('NeoWs normalization sorts by miss distance', () => {
  const feed = {
    near_earth_objects: {
      '2026-12-30': [
        { id: '2', name: 'Far', is_potentially_hazardous_asteroid: false, estimated_diameter: { meters: { estimated_diameter_min: 10, estimated_diameter_max: 20 } }, close_approach_data: [{ close_approach_date: '2026-12-30', epoch_date_close_approach: 1, orbiting_body: 'Earth', miss_distance: { kilometers: '900000', lunar: '2.3' }, relative_velocity: { kilometers_per_second: '10', kilometers_per_hour: '36000' } }] },
        { id: '1', name: 'Near', is_potentially_hazardous_asteroid: true, estimated_diameter: { meters: { estimated_diameter_min: 5, estimated_diameter_max: 9 } }, close_approach_data: [{ close_approach_date: '2026-12-30', epoch_date_close_approach: 2, orbiting_body: 'Earth', miss_distance: { kilometers: '100000', lunar: '0.26' }, relative_velocity: { kilometers_per_second: '20', kilometers_per_hour: '72000' } }] },
      ],
    },
  };
  const items = normalizeNeoFeed(feed);
  assert.equal(items[0].name, 'Near');
  assert.equal(items[0].hazardous, true);
  assert.equal(items[1].missDistanceKm, 900000);
});

test('EPIC URL is built from metadata date and image name', () => {
  const item = { image: 'epic_1b_20261227010436', date: '2026-12-27 00:59:48', caption: 'Earth' };
  assert.equal(
    buildEpicImageUrl(item),
    'https://epic.gsfc.nasa.gov/archive/natural/2026/12/27/png/epic_1b_20261227010436.png',
  );
  const items = normalizeEpicItems([item]);
  assert.equal(items[0].dateUtc, '2026-12-27T00:59:48Z');
});

test('exoplanet ADQL builder escapes search and whitelists sort/page', () => {
  assert.equal(escapeAdqlString("a'b%c_d"), "a''b\\%c\\_d");
  const built = buildExoplanetQuery({ q: "x'; DROP", sort: 'bogus', page: 2, pageSize: 999 });
  assert.equal(built.sort, 'distance');
  assert.equal(built.pageSize, 50);
  assert.equal(built.offset, 50);
  assert.equal(built.fetchLimit, 101);
  assert.match(built.query, /FROM pscomppars/);
  assert.match(built.query, /ORDER BY sy_dist ASC/);
  assert.doesNotMatch(built.query, /OFFSET|TOP/);
  assert.doesNotMatch(built.query, /x'; DROP/);
  const rows = normalizeExoplanetRows([{ pl_name: 'Test b', hostname: 'Test', sy_dist: 10, pl_rade: null }]);
  assert.ok(Math.abs(rows[0].distanceLy - 32.6156) < 0.001);
  assert.equal(rows[0].radiusEarth, null);
});

test('stripHtmlToText removes tags and decodes entities', () => {
  assert.equal(stripHtmlToText('<strong>Explanation:</strong> A &amp; B<br>next'), 'Explanation: A & B\nnext');
});

test('astronomy: moon age, planet altitude range, future eclipses', () => {
  const date = new Date('2026-12-30T12:00:00+09:00');
  const age = moonAge(date);
  assert.ok(age >= 0 && age < 30, `age=${age}`);
  const info = calcAstroInfo(date, 35.68, 139.76);
  assert.ok(info.illumination >= 0 && info.illumination <= 100);
  assert.ok(info.nextNew > date);
  assert.ok(info.nextFull > date);
  for (const p of info.planets) {
    assert.ok(p.alt >= -90 && p.alt <= 90, `${p.name} alt=${p.alt}`);
    assert.ok(p.azDeg >= 0 && p.azDeg < 360);
  }
  const eclipses = upcomingEclipses(date);
  assert.ok(eclipses.length >= 2);
  for (const e of eclipses) assert.ok(e.peak.getTime() >= date.getTime() - 86400000);
  assert.ok(info.showers[0].peakDate >= new Date(date.getTime() - 86400000));
});


test('outfit photos: 3 real photos per gender x level, 54 unique Pexels URLs', () => {
  const all = [];
  for (const gender of ['male', 'female', 'unisex']) {
    for (const level of ['hot', 'warm', 'mild', 'cool', 'cold', 'freezing']) {
      const photos = OUTFIT_PHOTOS[gender][level];
      assert.equal(photos.length, 3, `${gender}/${level}`);
      for (const url of photos) {
        assert.match(url, /^https:\/\/images\.pexels\.com\/photos\/\d+\//);
        all.push(url);
      }
    }
  }
  assert.equal(all.length, 54);
  assert.equal(new Set(all).size, 54);
});

test('outfit photo rotates every 2 hours by local time slot', () => {
  const at = (h, m = 0) => new Date(2027, 0, 1, h, m);
  assert.equal(outfitPhotoIndex(at(0, 0)), 0);
  assert.equal(outfitPhotoIndex(at(0, 59)), 0);
  assert.equal(outfitPhotoIndex(at(1, 59)), 0);
  assert.equal(outfitPhotoIndex(at(2, 0)), 1);
  assert.equal(outfitPhotoIndex(at(3, 59)), 1);
  assert.equal(outfitPhotoIndex(at(4, 0)), 2);
  assert.equal(outfitPhotoIndex(at(5, 59)), 2);
  assert.equal(outfitPhotoIndex(at(6, 0)), 0);
  assert.equal(outfitPhotoIndex(at(23, 59)), 2);
  // 性別/気温帯が変わっても同じスロット
  assert.equal(getOutfitPhoto('male', 'cold', at(2)), OUTFIT_PHOTOS.male.cold[1]);
  assert.equal(getOutfitPhoto('female', 'hot', at(2)), OUTFIT_PHOTOS.female.hot[1]);
  assert.equal(getOutfitPhoto('unisex', 'mild', at(4)), OUTFIT_PHOTOS.unisex.mild[2]);
  // 次の境界までの時間
  assert.equal(msUntilNextOutfitPhotoSlot(at(0, 30)), 90 * 60 * 1000);
  assert.equal(msUntilNextOutfitPhotoSlot(at(23, 0)), 60 * 60 * 1000);
});

test('outfit photo fallback chain: next photos, unisex same slot, then SVG', () => {
  const at2 = new Date(2027, 0, 1, 2, 0); // slot 1
  const chain = outfitPhotoFallbackChain('male', 'hot', at2);
  assert.deepEqual(chain, [
    OUTFIT_PHOTOS.male.hot[1],
    OUTFIT_PHOTOS.male.hot[2],
    OUTFIT_PHOTOS.male.hot[0],
    OUTFIT_PHOTOS.unisex.hot[1],
    '/images/outfits/male-hot.svg',
    '/images/outfits/unisex-hot.svg',
  ]);
  // ユニセックス自身は重複なしでSVGまで
  const uni = outfitPhotoFallbackChain('unisex', 'cold', at2);
  assert.equal(new Set(uni).size, uni.length);
  assert.equal(uni[uni.length - 1], '/images/outfits/unisex-cold.svg');
});
