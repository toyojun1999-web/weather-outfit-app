import { CITIES } from '../constants.js';
import Navigation from './Navigation.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { formatJst } from '../utils/dateUtils.js';

export default function Header({
  page, setPage, selectedCity, setSelectedCity, cityLabel, coords,
  bundle, loading, refresh, theme, toggleTheme,
}) {
  const fetchedAt = bundle?.fetchedAt;
  const isCache = bundle?.source === 'cache';
  return (
    <header className="header">
      <div>
        <h1 className="header-title">📍 {cityLabel}</h1>
        <div className="muted">
          {coords ? `緯度 ${coords.lat.toFixed(2)} / 経度 ${coords.lon.toFixed(2)}` : ''}
          {fetchedAt ? ` ・ データ取得: ${formatJst(fetchedAt)}（${isCache ? 'キャッシュ' : '最新'}）` : ''}
          {loading ? ' ・ 更新中…' : ''}
        </div>
      </div>
      <div className="header-controls">
        <Navigation page={page} setPage={setPage} />
        <label className="muted" htmlFor="city-select">地点</label>
        <select
          id="city-select"
          className="select"
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
        >
          {CITIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button type="button" className="icon-btn" onClick={refresh} aria-label="天気データを更新" title="更新">
          🔄
        </button>
        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
      </div>
    </header>
  );
}
