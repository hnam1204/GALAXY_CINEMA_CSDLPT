import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { AppContext } from './db';

export const SESSION_COOKIE_NAME = 'glx_session';
export const SESSION_MAX_AGE_SECONDS = 604_800;

function isSecureRequest(context: AppContext): boolean {
  try {
    return new URL(context.req.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export function getSessionCookie(context: AppContext): string | null {
  return getCookie(context, SESSION_COOKIE_NAME) ?? null;
}

export function setSessionCookie(context: AppContext, token: string): void {
  setCookie(context, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    path: '/',
    sameSite: 'Lax',
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: isSecureRequest(context),
  });
}

export function clearSessionCookie(context: AppContext): void {
  deleteCookie(context, SESSION_COOKIE_NAME, {
    httpOnly: true,
    path: '/',
    sameSite: 'Lax',
    secure: isSecureRequest(context),
  });
}
