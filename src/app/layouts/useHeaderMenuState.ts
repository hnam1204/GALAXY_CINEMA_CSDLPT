import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

export type HeaderMenuId = 'movies' | 'cinemaCorner' | 'events' | 'cinemas';

export function useHeaderMenuState(headerRef: RefObject<HTMLElement | null>) {
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;
  const [openMenu, setOpenMenu] = useState<HeaderMenuId | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const openedAtRouteRef = useRef('');

  const clearTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openMenuNow = useCallback(
    (menu: HeaderMenuId) => {
      clearTimer();
      openedAtRouteRef.current = routeKey;
      setOpenMenu(menu);
    },
    [clearTimer, routeKey],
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
    openedAtRouteRef.current = '';
    setOpenMenu(null);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [clearTimer]);

  useEffect(() => {
    if (openedAtRouteRef.current && openedAtRouteRef.current !== routeKey) {
      clearTimer();
      setOpenMenu(null);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [routeKey, clearTimer]);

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
