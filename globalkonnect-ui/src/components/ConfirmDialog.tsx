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
        className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(15,23,42,0.35)] px-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.97 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-md rounded-[32px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl shadow-[rgba(15,23,42,0.1)]"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-3xl bg-[var(--color-warning-bg)] text-[var(--color-warning)]">
                <AlertTriangle className="h-6 w-6" />
              </div>
            </div>
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-full border border-[var(--color-border)] p-2 text-[var(--color-muted)] transition hover:border-[var(--color-primary)] hover:text-[var(--color-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6">
            <h2 className="text-xl font-semibold text-[var(--color-text)]">{confirmState.title}</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">{confirmState.message}</p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-4 py-3 text-sm font-semibold text-[var(--color-text)] transition hover:bg-[var(--color-surface)]"
            >
              {confirmState.cancelText}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="rounded-2xl bg-[var(--color-danger)] px-4 py-3 text-sm font-semibold text-[var(--color-surface)] shadow-sm transition hover:bg-[var(--color-danger)]"
            >
              {confirmState.confirmText}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
