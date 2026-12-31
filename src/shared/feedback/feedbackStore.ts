import { create } from 'zustand';

export type FeedbackTone = 'danger' | 'warning' | 'info' | 'success';

export interface ToastItem {
  id: string;
  tone: FeedbackTone;
  message: string;
}

export interface DialogInputConfig {
  label: string;
  placeholder?: string;
  minLength: number;
  initialValue?: string;
}

export interface FeedbackDialogConfig {
  dedupeKey?: string;
  priority?: 0 | 1 | 2;
  tone: FeedbackTone;
  title: string;
  message: string;
  dismissible?: boolean;
  confirmLabel?: string;
  cancelLabel?: string;
  secondaryLabel?: string;
  inputConfig?: DialogInputConfig;
  onConfirm?: (inputValue?: string) => void | Promise<void>;
  onSecondary?: () => void | Promise<void>;
  onCancel?: () => void;
}

interface FeedbackState {
  toasts: ToastItem[];
  dialog: FeedbackDialogConfig | null;
  pushToast: (input: { tone: FeedbackTone; message: string; durationMs?: number }) => void;
  dismissToast: (id: string) => void;
  openDialog: (config: FeedbackDialogConfig) => void;
  closeDialog: () => void;
}

const toastTimers = new Map<string, number>();

export const useFeedbackStore = create<FeedbackState>((set, get) => ({
  toasts: [],
  dialog: null,
  pushToast: ({ tone, message, durationMs = 3000 }) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => {
      const next = [...state.toasts, { id, tone, message }];
      if (next.length > 3) {
        const dropped = next.shift();
        if (dropped) {
          const oldTimer = toastTimers.get(dropped.id);
          if (oldTimer) window.clearTimeout(oldTimer);
          toastTimers.delete(dropped.id);
        }
      }
      return { toasts: next };
    });
    const timer = window.setTimeout(() => {
      toastTimers.delete(id);
      get().dismissToast(id);
    }, durationMs);
    toastTimers.set(id, timer);
  },
  dismissToast: (id) => {
    const timer = toastTimers.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.delete(id);
    }
    set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) }));
  },
  openDialog: (config) => {
    const current = get().dialog;
    if (current) {
      if (config.dedupeKey && current.dedupeKey === config.dedupeKey) return;
      const nextPriority = config.priority ?? 1;
      const currentPriority = current.priority ?? 1;
      if (nextPriority > currentPriority) return;
    }
    set({ dialog: { dismissible: true, priority: 1, ...config } });
  },
  closeDialog: () => set({ dialog: null }),
}));
