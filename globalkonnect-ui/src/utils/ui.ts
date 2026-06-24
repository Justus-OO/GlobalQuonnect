import { useUiStore } from '../store/uiStore';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface NotificationPayload {
  message: string;
  title?: string;
  type?: NotificationType;
}

export interface ConfirmPayload {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

export interface PromptPayload {
  title: string;
  message: string;
  placeholder?: string;
  defaultValue?: string;
  confirmText?: string;
  cancelText?: string;
  onSubmit: (value: string) => void;
  onCancel?: () => void;
}

export const notify = ({ title, message, type = 'info' }: NotificationPayload) => {
  useUiStore.getState().pushNotification({ title, message, type });
};

export const useTheme = () => {
  return {
    background: 'var(--body-bg)',
  };
};

export const setLoading = (value: boolean) => {
  useUiStore.getState().setLoading(value);
};

export const confirmDialog = ({
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel = () => {},
}: ConfirmPayload) => {
  useUiStore.getState().showConfirm({
    title,
    message,
    confirmText,
    cancelText,
    onConfirm,
    onCancel,
  });
};

export const promptDialog = ({
  title,
  message,
  placeholder,
  defaultValue,
  confirmText = 'Submit',
  cancelText = 'Cancel',
  onSubmit,
  onCancel = () => {},
}: PromptPayload) => {
  useUiStore.getState().showPrompt({
    title,
    message,
    placeholder,
    defaultValue,
    confirmText,
    cancelText,
    onSubmit,
    onCancel,
  });
};
