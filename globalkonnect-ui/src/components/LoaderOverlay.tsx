import { Loader2 } from 'lucide-react';
import { useUiStore } from '../store/uiStore';

export default function LoaderOverlay() {
  const loading = useUiStore((state) => state.loading);

  if (!loading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(15,23,42,0.35)] backdrop-blur-sm px-4">
      <div className="flex max-w-sm flex-col items-center gap-4 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-6 text-center shadow-2xl shadow-[rgba(15,23,42,0.1)] backdrop-blur-md">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-surface-alt)] text-[var(--color-text)] shadow-inner">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <div>
          <p className="text-lg font-semibold text-[var(--color-text)]">Loading...</p>
          <p className="text-sm text-[var(--color-muted)]">Please wait while we prepare your experience.</p>
        </div>
      </div>
    </div>
  );
}
