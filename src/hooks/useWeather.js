import { useCallback, useEffect, useRef, useState } from 'react';
import { CITIES } from '../constants.js';
import { fetchWeatherBundle, readWeatherCache } from '../services/weatherService.js';
import { useGeolocation } from './useGeolocation.js';

export function useWeather() {
  const [selectedCity, setSelectedCity] = useState('geo');
  const [bundle, setBundle] = useState(null);
  const [coords, setCoords] = useState({ lat: 35.68, lon: 139.76 });
  const [cityLabel, setCityLabel] = useState('取得中…');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  const generationRef = useRef(0);
  const abortRef = useRef(null);
  const { getPosition } = useGeolocation();

  const load = useCallback(async (lat, lon, label, generation) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setCoords({ lat, lon });
    try {
      const data = await fetchWeatherBundle(lat, lon, { signal: ctrl.signal });
      if (generation !== generationRef.current) return; // 古いリクエスト結果は捨てる
      setBundle(data);
      setCityLabel(label);
      setErrorMsg('');
      setNoticeMsg(data.airQualityError || '');
    } catch (err) {
      if (generation !== generationRef.current || err?.name === 'AbortError') return;
      const cached = readWeatherCache(lat, lon);
      if (cached) {
        setBundle(cached);
        setCityLabel(label);
        setErrorMsg('');
        setNoticeMsg('最新データの取得に失敗したため、キャッシュを表示しています。');
      } else {
        setBundle(null);
        setCityLabel(label);
        setErrorMsg('天気データを取得できませんでした。通信状態を確認して再試行してください。');
        setNoticeMsg('');
      }
    } finally {
      if (generation === generationRef.current) setLoading(false);
    }
  }, []);

  const loadForCity = useCallback(async (cityId) => {
    const generation = ++generationRef.current;
    setErrorMsg('');
    if (cityId === 'geo') {
      setLoading(true);
      setCityLabel('現在地を取得中…');
      try {
        const pos = await getPosition();
        if (generation !== generationRef.current) return; // GPS遅延応答の競合防止
        await load(pos.lat, pos.lon, '現在地', generation);
      } catch (err) {
        if (generation !== generationRef.current) return;
        setNoticeMsg(`${err.message}のため、東京を表示しています。`);
        await load(35.68, 139.76, '東京', generation);
      }
    } else {
      const target = CITIES.find((c) => c.id === cityId);
      if (target) await load(target.lat, target.lon, target.name, generation);
    }
  }, [getPosition, load]);

  useEffect(() => {
    loadForCity(selectedCity);
  }, [selectedCity, loadForCity]);

  const refresh = useCallback(() => {
    loadForCity(selectedCity);
  }, [loadForCity, selectedCity]);

  return {
    selectedCity, setSelectedCity,
    bundle, coords, cityLabel, loading, errorMsg, noticeMsg, refresh,
  };
}
