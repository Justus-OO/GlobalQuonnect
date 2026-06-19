import { useEffect } from 'react';
import { useUiStore } from '../store/uiStore';
import ConfirmDialog from './ConfirmDialog';
import LoaderOverlay from './LoaderOverlay';
import PromptDialog from './PromptDialog';
import ToastStack from './ToastStack';

export default function UIOverlay() {
  const setTheme = useUiStore((state) => state.setTheme);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const storedTheme = window.localStorage.getItem('theme') as 'light' | 'dark' | null;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = storedTheme || (prefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
  }, [setTheme]);

  return (
    <>
      <ToastStack />
      <LoaderOverlay />
      <ConfirmDialog />
      <PromptDialog />
    </>
  );
}
