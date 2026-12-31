import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsFetching } from '@tanstack/react-query';

export function RouteProgressBar() {
  const { pathname, search } = useLocation();
  const isFetching = useIsFetching();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const firstRenderRef = useRef(true);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    setVisible(true);
    setProgress(25);
    const midTimer = window.setTimeout(() => setProgress(82), 60);
    const doneTimer = window.setTimeout(() => {
      setProgress(100);
      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 220);
    }, 280);
    return () => {
      window.clearTimeout(midTimer);
      window.clearTimeout(doneTimer);
    };
  }, [pathname, search]);

  useEffect(() => {
    if (isFetching > 0) {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      setVisible(true);
      setProgress((prev) => (prev < 85 ? 85 : prev));
      return;
    }
    if (!visible) return;
    setProgress(100);
    hideTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
  }, [isFetching, visible]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed left-0 right-0 top-0 z-[95] h-[3px] transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-[#F58020] to-[#FB9440] transition-transform duration-200 ease-out"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
}
