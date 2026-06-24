import { Moon, Sun } from 'lucide-react';
import { useUiStore } from '../store/uiStore';

export default function ThemeToggle() {
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-alt)] text-[var(--color-text)] shadow-sm transition hover:border-[var(--color-primary)] hover:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2 focus:ring-offset-[var(--body-bg)]"
      style={{ minWidth: 42, minHeight: 42 }}
    >
      {theme === 'dark' ? (
        <Sun className="h-5 w-5 text-[var(--color-warning)]" />
      ) : (
        <Moon className="h-5 w-5 text-[var(--color-muted)]" />
      )}
    </button>
  );
}
