// 外部APIの形式差を吸収する正規化層。ブラウザ/サーバー共通で使えるようDOMに依存しない。

export function toNumber(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const ENTITY_MAP = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#039': "'" };

export function stripHtmlToText(input) {
  if (!input) return '';
  let text = String(input)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');
  text = text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, ent) => {
    if (ENTITY_MAP[ent]) return ENTITY_MAP[ent];
    if (ent.startsWith('#x') || ent.startsWith('#X')) {
      const code = parseInt(ent.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    if (ent.startsWith('#')) {
      const code = parseInt(ent.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return m;
  });
  return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

// ---- NOAA SWPC ----
// products/*.json は「先頭行がヘッダーの2次元配列」または「オブジェクト配列」の両形式があり得る。
export function normalizeSwpcRows(json) {
  if (!Array.isArray(json) || json.length === 0) return [];
  if (Array.isArray(json[0])) {
    const header = json[0].map((h) => String(h).trim());
    return json.slice(1).map((row) => {
      const obj = {};
      header.forEach((h, i) => { obj[h] = row[i]; });
      return obj;
    });
  }
  return json.filter((r) => r && typeof r === 'object');
}

function pick(row, keys) {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && row[k] !== '') return row[k];
  }
  // キーの大文字小文字ゆれ吸収
  const lower = {};
  Object.keys(row).forEach((k) => { lower[k.toLowerCase()] = row[k]; });
  for (const k of keys) {
    const v = lower[k.toLowerCase()];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return null;
}

export function parseSwpcTime(v) {
  if (!v) return null;
  const s = String(v).trim().replace(' ', 'T');
  const withZ = /Z$|[+-]\d{2}:?\d{2}$/.test(s) ? s : `${s}Z`;
  const t = Date.parse(withZ.length === 17 ? `${withZ.slice(0, 16)}:00Z` : withZ);
  return Number.isFinite(t) ? new Date(t) : null;
}

// 指定フィールドに有効値を持つ最新行を返す。
// RTSW系は「新しい順・複数衛星が混在」するため、末尾ではなく時刻最大の行を選ぶ。
// active フラグがある場合は active な衛星の行を優先する。
export function latestSwpcValue(json, fieldKeys) {
  const rows = normalizeSwpcRows(json);
  let best = null;
  let bestActive = null;
  for (const row of rows) {
    const value = toNumber(pick(row, fieldKeys));
    if (value === null) continue;
    const time = parseSwpcTime(pick(row, ['time_tag', 'time', 'timestamp', 'Time']));
    const entry = { value, time, row };
    const t = time ? time.getTime() : -Infinity;
    if (!best || t >= (best.time ? best.time.getTime() : -Infinity)) best = entry;
    if (row.active === true && (!bestActive || t >= (bestActive.time ? bestActive.time.getTime() : -Infinity))) {
      bestActive = entry;
    }
  }
  return bestActive || best || { value: null, time: null, row: null };
}

// Range取得したJSON配列の先頭部分から、完全なオブジェクトだけを取り出す。
export function parseJsonArrayHead(text) {
  const objects = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        try { objects.push(JSON.parse(text.slice(start, i + 1))); } catch { /* 不完全なものは捨てる */ }
        start = -1;
      }
    }
  }
  return objects;
}

export function geomagneticLabel(kp) {
  if (kp === null || kp === undefined) return '取得不能';
  if (kp >= 8) return '非常に活発（磁気嵐）';
  if (kp >= 6) return '活発（磁気嵐）';
  if (kp >= 5) return 'やや活発（弱い磁気嵐）';
  if (kp >= 4) return 'やや活発';
  if (kp >= 2) return '穏やか〜やや活発';
  return '静穏';
}

// KpからNOAA Gスケールへの換算は「目安」としてのみ使う（公式Gは別プロダクト）。
export function kpToGScaleGuide(kp) {
  if (kp === null || kp === undefined || kp < 5) return null;
  if (kp >= 9) return 'G5相当の目安';
  if (kp >= 8) return 'G4相当の目安';
  if (kp >= 7) return 'G3相当の目安';
  if (kp >= 6) return 'G2相当の目安';
  return 'G1相当の目安';
}

// オーロラ関係状況: 速度だけで判断せず Bz南向き・密度・Kp を総合し、条件表現で返す。
export function auroraAssessment({ speed, density, bz, kp }) {
  const factors = [];
  let score = 0;
  if (bz !== null && bz !== undefined) {
    if (bz <= -10) { score += 3; factors.push('Bzが強く南向き'); }
    else if (bz <= -5) { score += 2; factors.push('Bzが南向き'); }
    else if (bz < 0) { score += 1; factors.push('Bzがやや南向き'); }
    else factors.push('Bzは北向きで、地磁気へのエネルギー流入は弱め');
  }
  if (speed !== null && speed !== undefined) {
    if (speed >= 600) { score += 2; factors.push('太陽風速度が高い'); }
    else if (speed >= 450) { score += 1; factors.push('太陽風速度がやや高い'); }
  }
  if (density !== null && density !== undefined && density >= 10) {
    score += 1; factors.push('太陽風密度が高め');
  }
  if (kp !== null && kp !== undefined) {
    if (kp >= 6) { score += 3; factors.push('Kpが高く地磁気活動が活発'); }
    else if (kp >= 5) { score += 2; factors.push('Kpが磁気嵐水準'); }
    else if (kp >= 4) { score += 1; factors.push('Kpがやや高め'); }
  }
  let level;
  if (score >= 7) level = '高緯度ではオーロラ活動が活発になりやすい条件です。日本では、条件がさらに強まれば北海道など北の空で低空の発光が見える可能性もありますが、見えるとは限りません。';
  else if (score >= 4) level = '高緯度でオーロラが見えやすくなる条件が一部そろっています。日本での観測可能性は通常低く、暗い北の空と強い活動の継続が条件になります。';
  else if (score >= 2) level = 'オーロラ活動はやや高まる可能性がありますが、日本で見える条件には通常届きません。';
  else level = '現在の条件ではオーロラ活動は弱めで、日本での観測可能性は低い状態です。';
  return { score, factors, level };
}

// ---- NASA NeoWs ----
export function normalizeNeoFeed(json) {
  const groups = json?.near_earth_objects || {};
  const items = [];
  Object.values(groups).forEach((list) => {
    (list || []).forEach((neo) => {
      const approaches = (neo.close_approach_data || [])
        .filter((a) => !a.orbiting_body || a.orbiting_body === 'Earth');
      const approach = approaches[0] || neo.close_approach_data?.[0];
      if (!approach) return;
      const missKm = toNumber(approach.miss_distance?.kilometers);
      const missLunar = toNumber(approach.miss_distance?.lunar);
      const velKps = toNumber(approach.relative_velocity?.kilometers_per_second);
      const velKph = toNumber(approach.relative_velocity?.kilometers_per_hour);
      const diaMinM = toNumber(neo.estimated_diameter?.meters?.estimated_diameter_min);
      const diaMaxM = toNumber(neo.estimated_diameter?.meters?.estimated_diameter_max);
      const epoch = toNumber(approach.epoch_date_close_approach);
      items.push({
        id: String(neo.id ?? neo.neo_reference_id ?? ''),
        name: neo.name || '名称不明',
        nasaJplUrl: neo.nasa_jpl_url || null,
        hazardous: Boolean(neo.is_potentially_hazardous_asteroid),
        closeApproachDate: approach.close_approach_date_full || approach.close_approach_date || null,
        closeApproachEpoch: epoch,
        missDistanceKm: missKm,
        missDistanceLunar: missLunar,
        velocityKps: velKps,
        velocityKph: velKph,
        diameterMinM: diaMinM,
        diameterMaxM: diaMaxM,
      });
    });
  });
  items.sort((a, b) => (a.missDistanceKm ?? Infinity) - (b.missDistanceKm ?? Infinity));
  return items;
}

// ---- NASA EPIC ----
export function buildEpicImageUrl(item, type = 'png') {
  if (!item?.image || !item?.date) return null;
  const datePart = String(item.date).slice(0, 10);
  const [y, m, d] = datePart.split('-');
  if (!y || !m || !d) return null;
  return `https://epic.gsfc.nasa.gov/archive/natural/${y}/${m}/${d}/${type}/${item.image}.${type}`;
}

export function normalizeEpicItems(json) {
  if (!Array.isArray(json)) return [];
  return json
    .filter((it) => it && it.image && it.date)
    .map((it) => ({
      identifier: it.identifier || it.image,
      image: it.image,
      caption: it.caption || '',
      dateUtc: `${String(it.date).replace(' ', 'T')}Z`,
      centroid: it.centroid_coordinates || it.coords?.centroid_coordinates || null,
      imageUrl: buildEpicImageUrl(it, 'png'),
      thumbUrl: buildEpicImageUrl(it, 'jpg'),
    }))
    .sort((a, b) => new Date(a.dateUtc) - new Date(b.dateUtc));
}

// ---- Exoplanet Archive ----
export const EXOPLANET_SORTS = {
  distance: { column: 'sy_dist', direction: 'ASC', label: '距離順（近い順）' },
  period: { column: 'pl_orbper', direction: 'ASC', label: '公転周期順（短い順）' },
  year: { column: 'disc_year', direction: 'DESC', label: '発見年順（新しい順）' },
};

export function escapeAdqlString(s) {
  return String(s).replace(/'/g, "''").replace(/[%_\\]/g, (c) => `\\${c}`);
}

export function buildExoplanetQuery({ q = '', sort = 'distance', page = 1, pageSize = 20 } = {}) {
  const sortDef = EXOPLANET_SORTS[sort] || EXOPLANET_SORTS.distance;
  // TAP実クエリ確認結果:
  // - OFFSET構文はエラー（ORA-00933）
  // - TOP + ORDER BY は並び替え前に件数制限が掛かり順序が崩れる
  // - ORDER BY + MAXREC パラメータは正しく並び替えて制限できる
  // そのため MAXREC=page*pageSize+1 件を取得し、サーバー側でページ分を切り出す。
  const safeSize = Math.max(1, Math.min(50, Math.floor(Number(pageSize) || 20)));
  const safePage = Math.max(1, Math.min(25, Math.floor(Number(page) || 1)));
  const offset = (safePage - 1) * safeSize;
  const fetchLimit = offset + safeSize + 1;
  const columns = 'pl_name, hostname, sy_dist, pl_rade, pl_bmasse, pl_orbper, discoverymethod, disc_year';
  let where = `${sortDef.column} IS NOT NULL`;
  const term = String(q || '').trim().slice(0, 80);
  if (term) {
    const esc = escapeAdqlString(term);
    where += ` AND (LOWER(pl_name) LIKE LOWER('%${esc}%') OR LOWER(hostname) LIKE LOWER('%${esc}%'))`;
  }
  const query = `SELECT ${columns} FROM pscomppars WHERE ${where} ORDER BY ${sortDef.column} ${sortDef.direction}, pl_name ASC`;
  return {
    query, page: safePage, pageSize: safeSize, offset, fetchLimit,
    sort: EXOPLANET_SORTS[sort] ? sort : 'distance',
  };
}

export function normalizeExoplanetRows(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => {
    const distPc = toNumber(r.sy_dist);
    return {
      name: r.pl_name || 'データなし',
      host: r.hostname || 'データなし',
      distancePc: distPc,
      distanceLy: distPc !== null ? distPc * 3.26156 : null,
      radiusEarth: toNumber(r.pl_rade),
      massEarth: toNumber(r.pl_bmasse),
      periodDays: toNumber(r.pl_orbper),
      discoveryMethod: r.discoverymethod || null,
      discoveryYear: toNumber(r.disc_year),
    };
  });
}
