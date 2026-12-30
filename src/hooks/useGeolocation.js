import { useCallback } from 'react';

export function useGeolocation() {
  const getPosition = useCallback(() => new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('このブラウザは位置情報に対応していません'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => reject(new Error('位置情報が許可されませんでした')),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }), []);
  return { getPosition };
}
