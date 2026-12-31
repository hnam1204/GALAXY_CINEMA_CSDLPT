import type { Context } from 'hono';
import type { MemberTier } from './loyaltyPolicy';

export type { MemberTier } from './loyaltyPolicy';
export type UserGender = 'MALE' | 'FEMALE';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  phone: string;
  gender: UserGender | null;
  birthDate: string | null;
  role: string;
  tier: MemberTier;
  stars: number;
  annualSpend: number;
  earnRate: number;
  nextTierSpend: number | null;
  starsExpiresAt: string;
}

export interface AppEnv {
  Bindings: {
    DB: D1Database;
    JWT_SECRET?: string;
    SEPAY_WEBHOOK_SECRET?: string;
    SEPAY_BANK_CODE?: string;
    SEPAY_ACCOUNT_NO?: string;
    SEPAY_ACCOUNT_NAME?: string;
  };
  Variables: {
    user: AuthUser | null;
    sessionHash: string;
    errorCode?: string;
    requestId?: string;
  };
}

export type AppContext = Context<AppEnv>;

export async function queryAll<T>(
  db: D1Database,
  statement: string,
  ...params: unknown[]
): Promise<T[]> {
  const result = await db.prepare(statement).bind(...params).all<T>();
  return result.results;
}

export async function queryFirst<T>(
  db: D1Database,
  statement: string,
  ...params: unknown[]
): Promise<T | null> {
  return db.prepare(statement).bind(...params).first<T>();
}

export function parseJsonArray<T>(value: string | null | undefined, fallback: T[] = []): T[] {
  if (!value) return fallback;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}
