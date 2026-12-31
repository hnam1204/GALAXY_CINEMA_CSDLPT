import { create } from 'zustand';
import type { AuthModalTab, PendingAuthAction } from './auth.types';

interface OpenAuthOptions {
  pendingAction?: PendingAuthAction;
  notice?: string;
}

interface AuthUiState {
  sessionVersion: number;
  isAuthModalOpen: boolean;
  authModalTab: AuthModalTab;
  pendingAction: PendingAuthAction;
  authModalNotice: string;
  openAuthModal: (tab?: AuthModalTab, options?: OpenAuthOptions) => void;
  closeAuthModal: (preservePending?: boolean) => void;
  setAuthModalTab: (tab: AuthModalTab) => void;
  clearPendingAction: () => void;
}

export const useAuthStore = create<AuthUiState>((set) => ({
  sessionVersion: 0,
  isAuthModalOpen: false,
  authModalTab: 'login',
  pendingAction: null,
  authModalNotice: '',
  openAuthModal: (tab = 'login', options) =>
    set({
      isAuthModalOpen: true,
      authModalTab: tab,
      pendingAction: options?.pendingAction ?? null,
      authModalNotice: options?.notice ?? '',
    }),
  closeAuthModal: (preservePending = false) =>
    set((state) => ({
      isAuthModalOpen: false,
      authModalNotice: '',
      pendingAction: preservePending ? state.pendingAction : null,
    })),
  setAuthModalTab: (authModalTab) => set({ authModalTab }),
  clearPendingAction: () => set({ pendingAction: null }),
}));
