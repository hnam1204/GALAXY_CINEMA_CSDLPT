import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

export type HeaderMenuId = 'movies' | 'cinemaCorner' | 'events' | 'cinemas';

export function useHeaderMenuState(headerRef: RefObject<HTMLElement | null>) {
  const location = useLocation();
  const [openMenu, setOpenMenu] = useState<HeaderMenuId | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openMenuNow = useCallback(
    (menu: HeaderMenuId) => {
      clearTimer();
      setOpenMenu(menu);
    },
    [clearTimer],
  );

  const scheduleClose = useCallback(() => {
    clearTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null);
      closeTimerRef.current = null;
    }, 180);
  }, [clearTimer]);

  const closeMenuAndBlur = useCallback(() => {
    clearTimer();
    setOpenMenu(null);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [clearTimer]);

  useEffect(() => {
    closeMenuAndBlur();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, location.search, closeMenuAndBlur]);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        closeMenuAndBlur();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMenuAndBlur();
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu, headerRef, closeMenuAndBlur]);

  useEffect(() => () => clearTimer(), [clearTimer]);

  return { openMenu, openMenuNow, scheduleClose, closeMenuAndBlur };
}
