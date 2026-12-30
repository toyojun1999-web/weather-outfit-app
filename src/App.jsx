import { useMemo, useState } from 'react';
import Header from './components/Header.jsx';
import SpaceWeatherCard from './components/SpaceWeatherCard.jsx';
import WeatherSection from './components/WeatherSection.jsx';
import OutfitSection from './components/OutfitSection.jsx';
import AstronomySection from './components/AstronomySection.jsx';
import ApodSection from './components/ApodSection.jsx';
import { useWeather } from './hooks/useWeather.js';
import { useTheme } from './hooks/useTheme.js';
import { deriveWeather } from './utils/weatherDerive.js';
import { getOutfitSuggestion } from './utils/outfitLogic.js';

export default function App() {
  const [page, setPage] = useState('weather');
  const [gender, setGenderState] = useState(() => {
    try { return localStorage.getItem('outfit_gender') || 'unisex'; } catch { return 'unisex'; }
  });
  const { theme, toggleTheme } = useTheme();
  const weatherState = useWeather();
  const { bundle, coords, cityLabel, loading, errorMsg, noticeMsg } = weatherState;

  const setGender = (g) => {
    setGenderState(g);
    try { localStorage.setItem('outfit_gender', g); } catch { /* ignore */ }
  };

  const derived = useMemo(() => deriveWeather(bundle), [bundle]);
  const outfit = useMemo(() => {
    if (!derived) return null;
    const current = derived.weather.current;
    return getOutfitSuggestion({
      temp: current.temperature_2m,
      apparentTemp: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      weatherCode: current.weather_code,
      precipProb: derived.nearestPrecipProb ?? 0,
      windSpeed: current.wind_speed_10m,
      uvIndex: derived.currentUv,
      aqi: derived.aqiValue,
      pollenTotal: derived.pollen.total,
      gender,
    });
  }, [derived, gender]);

  return (
    <div className="app-shell">
      <Header
        page={page}
        setPage={setPage}
        selectedCity={weatherState.selectedCity}
        setSelectedCity={weatherState.setSelectedCity}
        cityLabel={cityLabel}
        coords={coords}
        bundle={bundle}
        loading={loading}
        refresh={weatherState.refresh}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      {noticeMsg && <div className="notice notice-warn">ℹ️ {noticeMsg}</div>}
      {errorMsg && (
        <div className="notice notice-error">
          ⚠️ {errorMsg}
          <button type="button" className="btn" style={{ marginLeft: 10 }} onClick={weatherState.refresh}>
            再試行
          </button>
        </div>
      )}

      {loading && !bundle && (
        <div className="card loading-box animate-pulse-soft">気象・天体データを読み込み中…</div>
      )}

      {!bundle && !loading && page !== 'apod' && (
        <div className="card">
          <h2>天気データを表示できません</h2>
          <p className="muted">取得に失敗し、利用できるキャッシュもありませんでした。デモデータは表示しません。再試行するか、地点を変更してください。</p>
        </div>
      )}

      {bundle && page === 'weather' && (
        <WeatherSection derived={derived} cityLabel={cityLabel} bundle={bundle} />
      )}
      {bundle && page === 'outfit' && (
        <OutfitSection outfit={outfit} gender={gender} setGender={setGender} />
      )}
      {page === 'astro' && (
        <AstronomySection coords={coords} derived={derived} />
      )}
      {page === 'apod' && (
        <>
          <SpaceWeatherCard />
          <ApodSection />
        </>
      )}

      <footer className="footer">
        <div>Data by Open-Meteo / NOAA SWPC / NASA APOD・NeoWs・EPIC・Image Library / NASA Exoplanet Archive</div>
        <div>惑星高度・方位と日食・月食は astronomy-engine による計算値です。流星群の極大日・ZHRは目安です。</div>
      </footer>
    </div>
  );
}
