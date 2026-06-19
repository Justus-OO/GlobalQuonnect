import { AnimatePresence, motion } from 'framer-motion';
import { X, AlertTriangle } from 'lucide-react';
import { useUiStore } from '../store/uiStore';

export default function ConfirmDialog() {
  const confirmState = useUiStore((state) => state.confirmState);
  const hideConfirm = useUiStore((state) => state.hideConfirm);

  if (!confirmState.open) return null;

  const handleCancel = () => {
    hideConfirm();
    confirmState.onCancel?.();
  };

  const handleConfirm = () => {
    hideConfirm();
    confirmState.onConfirm?.();
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 px-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.97 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-md rounded-[32px] border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-amber-100 text-amber-700">
                <AlertTriangle className="h-6 w-6" />
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-slate-300 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{confirmState.title}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{confirmState.message}</p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {confirmState.cancelText}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="rounded-2xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-rose-500/20 transition hover:bg-rose-700"
            >
              {confirmState.confirmText}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
