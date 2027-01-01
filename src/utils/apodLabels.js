// APOD画像内ラベル（OCR結果）から天体名らしい行を抽出し、日本語名へ変換する純粋関数群。
// OCRは誤読を含むため、既知天体・用語辞書で訳せたものだけを「確定」とし、
// 番号だけ・部分一致のものは「読み取り候補」として分ける（推測で確定扱いしない）。

// 既知天体名 → [日本語名, 既知のカタログ番号（あれば）]
const KNOWN_OBJECTS = {
  'witch head nebula': ['魔女の頭星雲', 'IC 2118'],
  "barnard's loop": ['バーナードループ', 'Sh2-276'],
  'barnards loop': ['バーナードループ', 'Sh2-276'],
  'dolphin head nebula': ['イルカの頭星雲', 'Sh2-308'],
  'integrated flux nebula': ['統合フラックス星雲', 'IFN'],
  'rosette nebula': ['バラ星雲', 'Sh2-275'],
  'seagull nebula': ['カモメ星雲', 'IC 2177'],
  'angelfish nebula': ['エンゼルフィッシュ星雲', 'Sh2-264'],
  'christmas tree cluster': ['クリスマスツリー星団', 'NGC 2264'],
  'flaming star nebula': ['勾玉星雲', 'IC 405'],
  'carina nebula': ['カリーナ星雲', 'NGC 3372'],
  'california nebula': ['カリフォルニア星雲', 'NGC 1499'],
  'gum nebula': ['ガム星雲', null],
  'eridanus loop': ['エリダヌスループ', 'Sh2-245'],
  'southern cross': ['南十字星', null],
  'pleiades': ['プレアデス星団', 'M45'],
  'sirius': ['シリウス', null],
  'canopus': ['カノープス', null],
  'lmc': ['大マゼラン雲', 'LMC'],
  'smc': ['小マゼラン雲', 'SMC'],
  'large magellanic cloud': ['大マゼラン雲', 'LMC'],
  'small magellanic cloud': ['小マゼラン雲', 'SMC'],
  'supernova remnant in the gum nebula': ['ガム星雲内の超新星残骸', null],
  'supernova remnant': ['超新星残骸', null],
  'orion nebula': ['オリオン大星雲', 'M42'],
  'horsehead nebula': ['馬頭星雲', null],
  'flame nebula': ['燃える木星雲', 'NGC 2024'],
  'crab nebula': ['かに星雲', 'M1'],
  'eagle nebula': ['わし星雲', 'M16'],
  'lagoon nebula': ['干潟星雲', 'M8'],
  'trifid nebula': ['三裂星雲', 'M20'],
  'omega nebula': ['オメガ星雲', 'M17'],
  'veil nebula': ['網状星雲', null],
  'ring nebula': ['環状星雲', 'M57'],
  'dumbbell nebula': ['亜鈴状星雲', 'M27'],
  'helix nebula': ['らせん星雲', 'NGC 7293'],
  'owl nebula': ['ふくろう星雲', 'M97'],
  "cat's eye nebula": ['キャッツアイ星雲', 'NGC 6543'],
  'bubble nebula': ['シャボン玉星雲', 'NGC 7635'],
  'crescent nebula': ['三日月星雲', 'NGC 6888'],
  'north america nebula': ['北アメリカ星雲', 'NGC 7000'],
  'pelican nebula': ['ペリカン星雲', 'IC 5070'],
  'heart nebula': ['ハート星雲', 'IC 1805'],
  'soul nebula': ['ソウル星雲', 'IC 1848'],
  'jellyfish nebula': ['クラゲ星雲', 'IC 443'],
  'monkey head nebula': ['モンキー星雲', 'NGC 2174'],
  'cone nebula': ['コーン星雲', 'NGC 2264'],
  'tarantula nebula': ['タランチュラ星雲', 'NGC 2070'],
  'andromeda galaxy': ['アンドロメダ銀河', 'M31'],
  'triangulum galaxy': ['さんかく座銀河', 'M33'],
  'whirlpool galaxy': ['子持ち銀河', 'M51'],
  'sombrero galaxy': ['ソンブレロ銀河', 'M104'],
  'pinwheel galaxy': ['回転花火銀河', 'M101'],
  'milky way': ['天の川', null],
  'eta carinae': ['イータ・カリーナ', null],
  'alpha centauri': ['アルファ・ケンタウリ', null],
  'betelgeuse': ['ベテルギウス', null],
  'rigel': ['リゲル', null],
  'vega': ['ベガ', null],
  'altair': ['アルタイル', null],
  'deneb': ['デネブ', null],
  'antares': ['アンタレス', null],
  'aldebaran': ['アルデバラン', null],
  'arcturus': ['アークトゥルス', null],
  'capella': ['カペラ', null],
  'procyon': ['プロキオン', null],
  'polaris': ['北極星', null],
  'double cluster': ['二重星団', null],
  'beehive cluster': ['プレセペ星団', 'M44'],
  'wild duck cluster': ['野鴨星団', 'M11'],
  'globular cluster': ['球状星団', null],
  'open cluster': ['散開星団', null],
  'dark nebula': ['暗黒星雲', null],
  'emission nebula': ['輝線星雲', null],
  'reflection nebula': ['反射星雲', null],
  'planetary nebula': ['惑星状星雲', null],
  'molecular cloud': ['分子雲', null],
  'star cluster': ['星団', null],
  'galaxy cluster': ['銀河団', null],
  'spiral galaxy': ['渦巻銀河', null],
  'elliptical galaxy': ['楕円銀河', null],
  'irregular galaxy': ['不規則銀河', null],
  'dwarf galaxy': ['矮小銀河', null],
  'zodiacal light': ['黄道光', null],
  'gegenschein': ['対日照', null],
  'airglow': ['大気光', null],
};

// カタログ番号だけが読めた場合の既知対応
const KNOWN_CATALOGS = {
  'M1': 'かに星雲', 'M8': '干潟星雲', 'M11': '野鴨星団', 'M13': 'ヘルクレス座球状星団',
  'M16': 'わし星雲', 'M17': 'オメガ星雲', 'M20': '三裂星雲', 'M27': '亜鈴状星雲',
  'M31': 'アンドロメダ銀河', 'M33': 'さんかく座銀河', 'M42': 'オリオン大星雲',
  'M44': 'プレセペ星団', 'M45': 'プレアデス星団', 'M51': '子持ち銀河',
  'M57': '環状星雲', 'M97': 'ふくろう星雲', 'M101': '回転花火銀河', 'M104': 'ソンブレロ銀河',
  'IC 405': '勾玉星雲', 'IC 434': '馬頭星雲の背景の輝線星雲', 'IC 2118': '魔女の頭星雲',
  'IC 2177': 'カモメ星雲', 'NGC 1499': 'カリフォルニア星雲', 'NGC 2264': 'クリスマスツリー星団',
  'NGC 3372': 'カリーナ星雲', 'NGC 7000': '北アメリカ星雲',
  'Sh2-245': 'エリダヌスループ', 'Sh2-264': 'エンゼルフィッシュ星雲',
  'Sh2-275': 'バラ星雲', 'Sh2-276': 'バーナードループ', 'Sh2-308': 'イルカの頭星雲',
};

// 用語辞書（合成訳用）
const TERM_DICT = {
  nebula: '星雲', nebulae: '星雲', cluster: '星団', loop: 'ループ', remnant: '残骸',
  cross: '十字', galaxy: '銀河', galaxies: '銀河', cloud: '雲', star: '星', stars: '星々',
  head: '頭', witch: '魔女', dolphin: 'イルカ', seagull: 'カモメ', rosette: 'バラ',
  southern: '南', northern: '北', integrated: '統合', flux: 'フラックス',
  supernova: '超新星', tree: 'ツリー', christmas: 'クリスマス', flaming: '炎の',
  angelfish: 'エンゼルフィッシュ', gum: 'ガム', carina: 'カリーナ',
  california: 'カリフォルニア', eridanus: 'エリダヌス', pleiades: 'プレアデス',
  magellanic: 'マゼラン', large: '大', small: '小', dark: '暗黒', bright: '明るい',
  emission: '輝線', reflection: '反射', planetary: '惑星状', molecular: '分子',
  globular: '球状', open: '散開', spiral: '渦巻', elliptical: '楕円', irregular: '不規則',
  dwarf: '矮小', comet: '彗星', aurora: 'オーロラ', moon: '月', sun: '太陽',
  eclipse: '食', meteor: '流星', shower: '群', milky: '天の川の', way: '川',
  orion: 'オリオン', horsehead: '馬頭', flame: '炎', crab: 'かに', eagle: 'わし',
  lagoon: '干潟', ring: '環状', owl: 'ふくろう', bubble: 'シャボン玉', crescent: '三日月',
  heart: 'ハート', soul: 'ソウル', jellyfish: 'クラゲ', cone: 'コーン',
  tarantula: 'タランチュラ', andromeda: 'アンドロメダ', triangulum: 'さんかく座',
  of: 'の', in: '内の', the: '', and: 'と',
};

const ASTRO_TERMS = new Set([
  'nebula', 'nebulae', 'cluster', 'loop', 'remnant', 'galaxy', 'galaxies', 'cloud',
  'cross', 'supernova', 'comet', 'aurora', 'eclipse', 'meteor', 'constellation',
]);

const CATALOG_RE = /\b(IC|NGC|Sh2|UGC|PGC|Arp|vdB|LDN|LBN|M)\s*-?\s*(\d{1,5})\b/i;

export function normalizeCatalog(raw) {
  const m = String(raw || '').match(CATALOG_RE);
  if (!m) return null;
  const prefix = m[1].toLowerCase() === 'sh2' ? 'Sh2' : m[1].toUpperCase();
  if (prefix === 'Sh2') return `Sh2-${m[2]}`;
  if (prefix === 'M') return `M${m[2]}`;
  return `${prefix} ${m[2]}`;
}

// OCR誤読の典型パターンを直す
export function fixOcrLine(line) {
  let s = String(line || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[|\\/_~^=+<>[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  s = s
    .replace(/\bSupernuva\b/gi, 'Supernova')
    .replace(/\bJree\b/gi, 'Tree')
    .replace(/\bNebuia\b/gi, 'Nebula')
    .replace(/\bNebulaa\b/gi, 'Nebula')
    .replace(/\bGum\.?\s*Nebula\b/gi, 'Gum Nebula')
    .replace(/\bGumNebula\b/gi, 'Gum Nebula')
    .replace(/\bNeb\s*$/i, 'Nebula')
    .replace(/\bNebu\s*$/i, 'Nebula')
    .replace(/\b(?:1C|JC|IC\.|lC)\s*-?\s*(\d{3,5})\b/gi, 'IC $1')
    .replace(/\b(?:Nee|Nec|NGC\.|N6C)\s*-?\s*(\d{3,5})\b/gi, 'NGC $1')
    .replace(/\b(?:5h2|Sh2|sh\?|5h)\s*-?\s*(\d{3})\b/gi, 'Sh2-$1')
    .replace(/\bNGC-(\d)/gi, 'NGC $1')
    .replace(/\(O[iIl]{1,3}\)/g, '(OIII)')
    .replace(/^[^A-Za-z(]+/, '')
    .replace(/[^A-Za-z0-9)']+$/, '')
    .trim();
  return s;
}

function titleCaseName(name) {
  if (/^(lmc|smc|ifn)$/i.test(name.trim())) return name.trim().toUpperCase();
  return name.toLowerCase()
    .replace(/(^|[\s-])[a-z]/g, (m) => m.toUpperCase())
    .replace(/\b(In|The|Of|And)\b/g, (w) => w.toLowerCase());
}

// 英語ラベル1件を日本語化する。戻り値 { japanese, status: 'known'|'terms'|'partial'|'untranslated', catalog }
export function translateLabel(english) {
  const raw = fixOcrLine(english);
  const catalog = normalizeCatalog(raw);
  const namePart = raw
    .replace(CATALOG_RE, ' ')
    .replace(/\((?:IFN|LMC|SMC|OIII)\)?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const key = namePart.toLowerCase().replace(/[’]/g, "'");
  const abbrev = raw.match(/\((IFN|LMC|SMC)\)/i)?.[1]?.toUpperCase() || null;

  if (KNOWN_OBJECTS[key]) {
    const [japanese, knownCatalog] = KNOWN_OBJECTS[key];
    return {
      japanese,
      status: 'known',
      catalog: catalog || knownCatalog || abbrev,
      name: titleCaseName(namePart),
    };
  }
  if (!namePart && catalog && KNOWN_CATALOGS[catalog]) {
    return { japanese: KNOWN_CATALOGS[catalog], status: 'known', catalog, name: catalog };
  }
  // 用語辞書で全単語訳せるか
  const words = key.split(/[\s-]+/).filter(Boolean);
  if (words.length > 0 && words.every((w) => w in TERM_DICT)) {
    const japanese = words.map((w) => TERM_DICT[w]).join('');
    if (japanese) {
      return { japanese, status: 'terms', catalog: catalog || abbrev, name: titleCaseName(namePart) };
    }
  }
  // 部分訳：訳せる語だけ置き換え、残りは英語のまま
  if (words.some((w) => ASTRO_TERMS.has(w))) {
    const japanese = words
      .map((w) => (w in TERM_DICT && TERM_DICT[w] ? TERM_DICT[w] : titleCaseName(w)))
      .join(' ');
    return { japanese, status: 'partial', catalog: catalog || abbrev, name: titleCaseName(namePart) };
  }
  return { japanese: '', status: 'untranslated', catalog: catalog || abbrev, name: titleCaseName(namePart) };
}

function isCatalogOnly(line) {
  const rest = line.replace(CATALOG_RE, ' ').replace(/[^A-Za-z]/g, '').trim();
  return rest.length === 0 && CATALOG_RE.test(line);
}

function looksLikeLabel(line) {
  const key = line.toLowerCase().replace(/[’]/g, "'");
  if (KNOWN_OBJECTS[key]) return true;
  const words = key.split(/[\s-]+/).filter(Boolean);
  if (words.some((w) => ASTRO_TERMS.has(w))) return true;
  if (/^(lmc|smc|ifn)$/i.test(line.trim())) return true;
  return false;
}

// 複数パスのOCRテキストからラベル一覧を作る。
// 戻り値: [{ english, japanese, catalog, status }] status: 'known'|'terms'|'partial'|'candidate'|'untranslated'
export function extractLabels(ocrTexts) {
  const found = new Map(); // key -> label（先勝ち、ただし番号付きを優先）
  const catalogsSeen = new Set();
  const order = [];
  let seq = 0;

  const addLabel = (englishRaw) => {
    const t = translateLabel(englishRaw);
    if (!t.name && !t.catalog) return;
    const key = `${t.name.toLowerCase()}|${t.catalog || ''}`;
    const nameKey = t.name.toLowerCase();
    // 同名で番号なしが既にあれば番号付きへ差し替え
    for (const [k, v] of found) {
      if (v.name.toLowerCase() === nameKey && !v.catalog && t.catalog) {
        found.delete(k);
        break;
      }
      if (v.name.toLowerCase() === nameKey && v.catalog && !t.catalog) return;
    }
    if (found.has(key)) return;
    const english = t.catalog && t.name !== t.catalog && !t.name.toUpperCase().includes(t.catalog.toUpperCase())
      ? `${t.name} ${t.catalog}`
      : t.name;
    const label = {
      english,
      name: t.name,
      japanese: t.japanese,
      catalog: t.catalog,
      status: t.status,
      seq: seq++,
    };
    found.set(key, label);
    order.push(label);
  };

  for (const text of ocrTexts || []) {
    const lines = String(text || '')
      .split(/\r?\n/)
      .map(fixOcrLine)
      .filter((l) => l.length >= 2 && /[A-Za-z]/.test(l));

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      // 「Seagull」+「Nebula」のような分割行を結合
      const next = lines[i + 1] || '';
      if (
        !looksLikeLabel(line)
        && /^(nebula|cluster|galaxy|cloud|loop)$/i.test(next)
        && /^[A-Za-z][A-Za-z' ]{2,30}$/.test(line)
      ) {
        line = `${line} ${next}`;
        i++;
      }
      // 「Supernova Remnant」+「in the Gum Nebula」+「(OIII)」を結合
      if (/^supernova remnant$/i.test(line)) {
        for (let j = i + 1; j <= Math.min(i + 3, lines.length - 1); j++) {
          if (/^in the .+ nebula$/i.test(lines[j])) {
            line = `${line} ${lines[j]}`;
            i = j;
            break;
          }
          if (!isCatalogOnly(lines[j]) && !CATALOG_RE.test(lines[j]) && lines[j].length > 4) break;
        }
        if (/^\(OIII\)$/i.test(lines[i + 1] || '')) i++;
      }
      // 「in the ... Nebula」単独行は前段の超新星残骸へ吸収し、単独では出さない
      if (/^in the .+ nebula$/i.test(line)) continue;
      // Nebula / Cross 等の一般語だけの行はラベルではない
      if (/^(nebula|cluster|galaxy|cloud|loop|cross|remnant)$/i.test(line)) continue;
      if (isCatalogOnly(line)) {
        const cat = normalizeCatalog(line);
        if (cat) catalogsSeen.add(cat);
        continue;
      }
      // 名前+番号が同じ行、または天体ラベルらしい行
      if (looksLikeLabel(line) || (CATALOG_RE.test(line) && /[A-Za-z]{3,}/.test(line.replace(CATALOG_RE, '')))) {
        addLabel(line);
      }
    }
  }

  // 番号だけ読めたもの：既知天体の番号として消費済みでなければ候補として残す
  const consumed = new Set([...found.values()].map((l) => l.catalog).filter(Boolean));
  for (const cat of catalogsSeen) {
    if (consumed.has(cat)) continue;
    if (KNOWN_CATALOGS[cat]) {
      // 名前が既に一覧にある場合は重複させない
      const ja = KNOWN_CATALOGS[cat];
      if ([...found.values()].some((l) => l.japanese === ja)) continue;
      order.push({
        english: cat, name: cat, japanese: ja, catalog: cat, status: 'known', seq: seq++,
      });
    } else {
      order.push({
        english: cat, name: cat, japanese: '', catalog: cat, status: 'candidate', seq: seq++,
      });
    }
  }

  // 既知ラベルの誤読断片（Califor Nebula 等）や短い未知語だけの部分訳は落とす
  const knownNames = order.filter((l) => l.status === 'known').map((l) => l.name.toLowerCase());
  const cleaned = order.filter((l) => {
    // 「Supernova Remnant」と「Supernova Remnant in the Gum Nebula」の重複は長い方を残す
    if (knownNames.some((kn) => kn !== l.name.toLowerCase() && kn.startsWith(`${l.name.toLowerCase()} in `))) return false;
    if (l.status !== 'partial' && l.status !== 'untranslated') return true;
    const words = l.name.toLowerCase().split(/[\s-]+/).filter(Boolean);
    const unknown = words.filter((w) => !(w in TERM_DICT));
    if (unknown.length > 0 && unknown.every((w) => w.length <= 3)) return false;
    if (knownNames.some((kn) => words.some((w) => w.length >= 4 && kn.startsWith(w.slice(0, 6))))) return false;
    return true;
  });

  const rank = { known: 0, terms: 0, partial: 1, untranslated: 1, candidate: 2 };
  return cleaned
    .sort((a, b) => (rank[a.status] - rank[b.status]) || (a.seq - b.seq))
    .map(({ seq: _seq, name: _name, ...rest }) => rest);
}
