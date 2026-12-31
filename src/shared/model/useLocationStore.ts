import { create } from 'zustand';
import { httpClient } from '@/shared/api/httpClient';
import { useFeedbackStore } from '@/shared/feedback';
import type { GeoCoords } from '@/shared/lib/geo';

export type LocationStatus = 'idle' | 'locating' | 'granted' | 'denied' | 'unsupported';
export type LocationSource = 'gps' | 'edge' | 'manual' | null;

const PREF_CITY_KEY = 'cv_pref_city';
const PREF_CINEMA_KEY = 'cv_pref_cinema';

function readStorage(key: string): string | null {
  try { return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null; }
  catch { return null; }
}

function writeStorage(key: string, value: string | null) {
  try {
    if (typeof window === 'undefined') return;
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch { /* ignore storage quota/privacy errors */ }
}

interface EdgeGeoResponse {
  source: 'edge' | 'fallback';
  city: string | null;
  region: string | null;
  lat: number | null;
  lng: number | null;
}

interface LocationState {
  status: LocationStatus;
  coords: GeoCoords | null;
  source: LocationSource;
  edgeCity: string | null;
  preferredCity: string | null;
  preferredCinemaId: string | null;
  edgeInitialized: boolean;
  setPreferredCity: (city: string | null) => void;
  setPreferredCinemaId: (cinemaId: string | null) => void;
  initEdgeLocation: () => Promise<void>;
  requestGpsLocation: () => Promise<GeoCoords | null>;
}

export const useLocationStore = create<LocationState>((set, get) => ({
  status: 'idle',
  coords: null,
  source: null,
  edgeCity: null,
  preferredCity: readStorage(PREF_CITY_KEY),
  preferredCinemaId: readStorage(PREF_CINEMA_KEY),
  edgeInitialized: false,
  setPreferredCity: (city) => {
    writeStorage(PREF_CITY_KEY, city);
    set({ preferredCity: city });
  },
  setPreferredCinemaId: (cinemaId) => {
    writeStorage(PREF_CINEMA_KEY, cinemaId);
    set({ preferredCinemaId: cinemaId });
  },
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
  requestGpsLocation: () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      set({ status: 'unsupported' });
      useFeedbackStore.getState().pushToast({
        tone: 'info',
        message: 'Trình duyệt không hỗ trợ định vị GPS. Bạn vẫn có thể chọn khu vực thủ công.',
      });
      return Promise.resolve(null);
    }
    set({ status: 'locating' });
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          set({ status: 'granted', coords, source: 'gps' });
          useFeedbackStore.getState().pushToast({
            tone: 'success',
            message: 'Đã tìm thấy các cụm rạp gần vị trí của bạn',
          });
          resolve(coords);
        },
        () => {
          set({ status: 'denied' });
          useFeedbackStore.getState().pushToast({
            tone: 'info',
            message: 'Trình duyệt chưa cấp quyền vị trí. Bạn vẫn có thể chọn khu vực thủ công.',
          });
          resolve(null);
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
      );
    });
  },
}));
