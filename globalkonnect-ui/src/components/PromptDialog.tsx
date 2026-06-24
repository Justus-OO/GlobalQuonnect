import { AnimatePresence, motion } from 'framer-motion';
import { X, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useUiStore } from '../store/uiStore';

export default function PromptDialog() {
  const promptState = useUiStore((state) => state.promptState);
  const hidePrompt = useUiStore((state) => state.hidePrompt);
  const [value, setValue] = useState(promptState.defaultValue ?? '');

  useEffect(() => {
    if (promptState.open) {
      setValue(promptState.defaultValue ?? '');
    }
  }, [promptState.open, promptState.defaultValue]);

  if (!promptState.open) return null;

  const handleCancel = () => {
    hidePrompt();
    promptState.onCancel?.();
  };

  const handleSubmit = () => {
    hidePrompt();
    promptState.onSubmit(value.trim());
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
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-lg rounded-[32px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl shadow-[rgba(15,23,42,0.1)]"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-[var(--color-text)]">{promptState.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">{promptState.message}</p>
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
            <label className="block text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-muted)]">Input</label>
            <input
              type="text"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={promptState.placeholder}
              className="mt-3 w-full rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-4 py-3 text-sm text-[var(--color-text)] outline-none transition focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-alt)] px-4 py-3 text-sm font-semibold text-[var(--color-text)] transition hover:bg-[var(--color-surface)]"
            >
              {promptState.cancelText}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!value.trim()}
              className="inline-flex items-center justify-center rounded-2xl bg-[var(--color-primary)] px-4 py-3 text-sm font-semibold text-[var(--color-surface)] shadow-sm transition hover:bg-[var(--color-primary-strong)] disabled:cursor-not-allowed disabled:bg-[var(--color-border)] disabled:text-[var(--color-muted)]"
            >
              {promptState.confirmText}
              <ArrowRight className="ml-2 h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
