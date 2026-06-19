import { Loader2 } from 'lucide-react';
import { useUiStore } from '../store/uiStore';

export default function LoaderOverlay() {
  const loading = useUiStore((state) => state.loading);

  if (!loading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 backdrop-blur-sm px-4">
      <div className="flex max-w-sm flex-col items-center gap-4 rounded-3xl border border-slate-200/70 bg-white/95 p-6 text-center shadow-2xl shadow-slate-900/10 backdrop-blur-md dark:bg-slate-900/95 dark:border-slate-700/80">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-inner shadow-slate-200/80 dark:bg-slate-800 dark:text-slate-100">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">Loading...</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">Please wait while we prepare your experience.</p>
        </div>
      </div>
    </div>
  );
}
