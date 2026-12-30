export type MemberTier = 'Star' | 'G-Star' | 'X-Star';
export type UserGender = 'MALE' | 'FEMALE';
export type PendingAuthAction = 'HOLD_AND_CONTINUE' | null;

export interface MemberUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: UserGender | null;
  birthDate: string | null;
  role: string;
  stars: number;
  tier: MemberTier;
  annualSpend: number;
  earnRate: number;
  nextTierSpend: number | null;
  starsExpiresAt: string;
}
