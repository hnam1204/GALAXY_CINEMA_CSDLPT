import { create } from 'zustand';
import type { AuthModalTab } from './auth.types';

interface AuthUiState {
  isAuthModalOpen: boolean;
  authModalTab: AuthModalTab;
  openAuthModal: (tab?: AuthModalTab) => void;
  closeAuthModal: () => void;
  setAuthModalTab: (tab: AuthModalTab) => void;
}

export const useAuthStore = create<AuthUiState>((set) => ({
  isAuthModalOpen: false,
  authModalTab: 'login',
  openAuthModal: (tab = 'login') => set({ isAuthModalOpen: true, authModalTab: tab }),
  closeAuthModal: () => set({ isAuthModalOpen: false }),
  setAuthModalTab: (authModalTab) => set({ authModalTab }),
}));
