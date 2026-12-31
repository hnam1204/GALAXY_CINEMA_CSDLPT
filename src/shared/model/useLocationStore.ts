import { create } from 'zustand';
import { httpClient } from '@/shared/api/httpClient';
import { useFeedbackStore } from '@/shared/feedback';
import type { GeoCoords } from '@/shared/lib/geo';

export type LocationStatus = 'idle' | 'locating' | 'granted' | 'denied' | 'unsupported';
export type LocationSource = 'gps' | 'edge' | 'manual' | null;

const PREF_CITY_KEY = 'cv_pref_city';
const PREF_CINEMA_KEY = 'cv_pref_cinema';
const GEO_PROMPTED_KEY = 'cv_geo_prompted';

function readStorage(store: 'local' | 'session', key: string): string | null {
  try {
    if (typeof window === 'undefined') return null;
    return (store === 'local' ? window.localStorage : window.sessionStorage).getItem(key);
  } catch { return null; }
}

function writeStorage(store: 'local' | 'session', key: string, value: string | null) {
  try {
    if (typeof window === 'undefined') return;
    const target = store === 'local' ? window.localStorage : window.sessionStorage;
    if (value) target.setItem(key, value); else target.removeItem(key);
  } catch { /* ignore storage errors */ }
}

interface EdgeGeoResponse {
  source: 'edge' | 'fallback'; city: string | null; region: string | null; lat: number | null; lng: number | null;
}

interface LocationState {
  status: LocationStatus; coords: GeoCoords | null; source: LocationSource;
  edgeCity: string | null; preferredCity: string | null; preferredCinemaId: string | null;
  edgeInitialized: boolean;
  setPreferredCity: (city: string | null) => void;
  setPreferredCinemaId: (cinemaId: string | null) => void;
  initEdgeLocation: () => Promise<void>;
  requestGpsLocation: (options?: { silent?: boolean }) => Promise<GeoCoords | null>;
  triggerMovieDetailAutoLocation: () => Promise<void>;
}

export const useLocationStore = create<LocationState>((set, get) => ({
  status: 'idle', coords: null, source: null, edgeCity: null, edgeInitialized: false,
  preferredCity: readStorage('local', PREF_CITY_KEY),
  preferredCinemaId: readStorage('local', PREF_CINEMA_KEY),
  setPreferredCity: (city) => { writeStorage('local', PREF_CITY_KEY, city); set({ preferredCity: city }); },
  setPreferredCinemaId: (id) => { writeStorage('local', PREF_CINEMA_KEY, id); set({ preferredCinemaId: id }); },
  initEdgeLocation: async () => {
    const state = get();
    if (state.edgeInitialized || state.source === 'gps') return;
    set({ edgeInitialized: true });
    try {
      const data = await httpClient<EdgeGeoResponse>('/api/geo');
      if (get().source === 'gps') return;
      if (data.lat !== null && data.lng !== null) {
        set({ coords: { lat: data.lat, lng: data.lng }, source: 'edge', edgeCity: data.city || data.region });
      }
    } catch { /* silent fallback */ }
  },
  requestGpsLocation: (options) => {
    const silent = Boolean(options?.silent);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      set({ status: 'unsupported' });
      void get().initEdgeLocation();
      if (!silent) {
        useFeedbackStore.getState().pushToast({
          tone: 'info', message: 'Trình duyệt không hỗ trợ định vị GPS. Bạn vẫn có thể chọn khu vực thủ công.',
        });
      }
      return Promise.resolve(null);
    }
    set({ status: 'locating' });
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          set({ status: 'granted', coords, source: 'gps' });
          if (!silent) {
            useFeedbackStore.getState().pushToast({ tone: 'success', message: 'Đã sắp xếp rạp gần vị trí của bạn' });
          }
          resolve(coords);
        },
        () => {
          set({ status: 'denied' });
          void get().initEdgeLocation();
          if (!silent) {
            useFeedbackStore.getState().pushToast({
              tone: 'info', message: 'Chưa có quyền vị trí. Bạn vẫn có thể chọn khu vực hoặc cụm rạp thủ công.',
            });
          }
          resolve(null);
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
      );
    });
  },
  triggerMovieDetailAutoLocation: async () => {
    if (get().source === 'gps' && get().coords) return;
    let permState: PermissionState | null = null;
    try {
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        const res = await navigator.permissions.query({ name: 'geolocation' });
        permState = res.state;
      }
    } catch { permState = null; }
    if (permState === 'granted') { await get().requestGpsLocation({ silent: true }); return; }
    if (permState === 'denied') { set({ status: 'denied' }); await get().initEdgeLocation(); return; }
    if (readStorage('session', GEO_PROMPTED_KEY) === '1') { await get().initEdgeLocation(); return; }
    writeStorage('session', GEO_PROMPTED_KEY, '1');
    await get().requestGpsLocation({ silent: true });
  },
}));
