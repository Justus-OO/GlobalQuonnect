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

  return (
    <div className="fixed right-4 top-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3 sm:w-auto">
      <AnimatePresence>
        {notifications.map((note) => {
          const Icon = iconMap[note.type] ?? Info;
          const tone = {
            success: 'bg-emerald-50 border-emerald-100 text-emerald-900',
            info: 'bg-sky-50 border-sky-100 text-sky-900',
            warning: 'bg-amber-50 border-amber-100 text-amber-900',
            error: 'bg-rose-50 border-rose-100 text-rose-900',
          }[note.type];

          return (
            <motion.div
              key={note.id}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={`group relative overflow-hidden rounded-3xl border px-4 py-3 shadow-xl shadow-slate-900/5 ${tone}`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-2xl bg-white/80 text-current shadow-sm shadow-slate-900/5">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  {note.title ? <p className="text-sm font-semibold">{note.title}</p> : null}
                  <p className="mt-1 text-sm leading-5 text-current">{note.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeNotification(note.id)}
                  className="rounded-full p-1 text-current opacity-70 transition hover:opacity-100"
                  aria-label="Dismiss notification"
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
