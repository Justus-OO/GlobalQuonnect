import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useUiStore } from '../store/uiStore';

const iconMap = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  error: AlertTriangle,
};

export default function ToastStack() {
  const notifications = useUiStore((state) => state.notifications);
  const removeNotification = useUiStore((state) => state.removeNotification);
  const toneStyles: Record<string, { background: string; border: string; accent: string }> = {
    success: {
      background: 'var(--color-success-bg)',
      border: 'var(--color-success)',
      accent: 'var(--color-success)',
    },
    info: {
      background: 'var(--color-info-bg)',
      border: 'var(--color-info)',
      accent: 'var(--color-info)',
    },
    warning: {
      background: 'var(--color-warning-bg)',
      border: 'var(--color-warning)',
      accent: 'var(--color-warning)',
    },
    error: {
      background: 'var(--color-danger-bg)',
      border: 'var(--color-danger)',
      accent: 'var(--color-danger)',
    },
  };

  return (
    // Changed top-4 to top-20 and z-50 to z-[9999]
    <div className="fixed right-4 top-20 z-[9999] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3 sm:w-auto">
      <AnimatePresence>
        {notifications.map((note) => {
          const Icon = iconMap[note.type] ?? Info;
          const tone = toneStyles[note.type] ?? toneStyles.info;

          return (
            <motion.div
              key={note.id}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="group relative overflow-hidden rounded-3xl border px-4 py-3 shadow-xl shadow-[rgba(15,23,42,0.05)]"
              style={{ backgroundColor: tone.background, borderColor: tone.border, color: 'var(--color-text)' }}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--color-surface)] shadow-sm shadow-[rgba(15,23,42,0.05)]" style={{ color: tone.accent }}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  {note.title ? <p className="text-sm font-semibold text-[var(--color-text)]">{note.title}</p> : null}
                  <p className="mt-1 text-sm leading-5 text-[var(--color-muted)]">{note.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeNotification(note.id)}
                  className="rounded-full p-1 opacity-70 transition hover:opacity-100"
                  aria-label="Dismiss notification"
                  style={{ color: 'var(--color-text)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}