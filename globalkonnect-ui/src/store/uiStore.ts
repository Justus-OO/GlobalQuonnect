import { create } from 'zustand';

type ThemeMode = 'light' | 'dark';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface NotificationItem {
  id: string;
  title?: string;
  message: string;
  type: NotificationType;
}

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
  onCancel: () => void;
}

interface PromptState {
  open: boolean;
  title: string;
  message: string;
  placeholder?: string;
  defaultValue?: string;
  confirmText: string;
  cancelText: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}

interface UiStoreState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  loading: boolean;
  loadingTimeout: number | null;
  setLoading: (loading: boolean) => void;
  notifications: NotificationItem[];
  pushNotification: (notification: Omit<NotificationItem, 'id'>) => void;
  removeNotification: (id: string) => void;
  confirmState: ConfirmState;
  showConfirm: (payload: Omit<ConfirmState, 'open'>) => void;
  hideConfirm: () => void;
  promptState: PromptState;
  showPrompt: (payload: Omit<PromptState, 'open'>) => void;
  hidePrompt: () => void;
}

const createUniqueId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const emptyConfirmState: ConfirmState = {
  open: false,
  title: '',
  message: '',
  confirmText: 'Confirm',
  cancelText: 'Cancel',
  onConfirm: () => {},
  onCancel: () => {},
};

const emptyPromptState: PromptState = {
  open: false,
  title: '',
  message: '',
  placeholder: '',
  defaultValue: '',
  confirmText: 'Submit',
  cancelText: 'Cancel',
  onSubmit: () => {},
  onCancel: () => {},
};

export const useUiStore = create<UiStoreState>((set, get) => ({
  theme: 'light',
  setTheme: (theme) => {
    set({ theme });
    if (typeof window !== 'undefined') {
      document.documentElement.dataset.theme = theme;
      document.documentElement.classList.toggle('dark', theme === 'dark');
      window.localStorage.setItem('theme', theme);
    }
  },
  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(nextTheme);
  },
  loading: false,
  loadingTimeout: null,
  setLoading: (loading) => {
    const existingTimeout = get().loadingTimeout;
    if (existingTimeout !== null) {
      window.clearTimeout(existingTimeout);
    }

    if (!loading) {
      set({ loading: false, loadingTimeout: null });
      return;
    }

    const nextTimeout = window.setTimeout(() => {
      set({ loading: true, loadingTimeout: null });
    }, 80);

    set({ loadingTimeout: nextTimeout });
  },
  notifications: [],
  pushNotification: (notification) => {
    const id = createUniqueId();
    set((state) => ({
      notifications: [...state.notifications, { id, ...notification }],
    }));
    window.setTimeout(() => get().removeNotification(id), 4500);
  },
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((item) => item.id !== id),
    })),
  confirmState: emptyConfirmState,
  showConfirm: (payload) =>
    set({
      confirmState: {
        ...emptyConfirmState,
        ...payload,
        open: true,
      },
    }),
  hideConfirm: () =>
    set({
      confirmState: {
        ...emptyConfirmState,
      },
    }),
  promptState: emptyPromptState,
  showPrompt: (payload) =>
    set({
      promptState: {
        ...emptyPromptState,
        ...payload,
        open: true,
      },
    }),
  hidePrompt: () =>
    set({
      promptState: {
        ...emptyPromptState,
      },
    }),
}));
