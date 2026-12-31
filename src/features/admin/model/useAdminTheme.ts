import { useState } from 'react';

const STORAGE_KEY = 'cv_admin_theme';
export type AdminTheme = 'light' | 'dark';

function readStoredTheme(): AdminTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function useAdminTheme() {
  const [theme, setTheme] = useState<AdminTheme>(readStoredTheme);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: AdminTheme = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return { theme, isDark: theme === 'dark', toggleTheme };
}
