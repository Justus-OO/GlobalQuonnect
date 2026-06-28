import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Sparkles, Calendar } from 'lucide-react';
import type { NotificationItem } from '../api/notifications.service';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications?: NotificationItem[] | null;
  unreadCount: number;
  isLoading: boolean;
  onMarkAllRead: () => void;
  onSelectNotification: (id: string) => void;
}

const formatTimeAgo = (value: string) => {
  const createdAt = new Date(value);
  if (Number.isNaN(createdAt.getTime())) {
    return 'just now';
  }

  const diffMinutes = Math.max(1, Math.round((Date.now() - createdAt.getTime()) / 60000));
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.round(diffHours / 24);
  return `${diffDays}d ago`;
};

export default function NotificationModal({
  isOpen,
  onClose,
  notifications,
  unreadCount,
  isLoading,
  onMarkAllRead,
  onSelectNotification,
}: ModalProps) {
  const safeNotifications = Array.isArray(notifications) ? notifications : [];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={onClose} />

          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed right-4 sm:right-6 top-20 w-80 bg-[var(--color-surface)] rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.08)] border border-[var(--color-border)] z-50 overflow-hidden"
          >
            <div className="p-4 bg-[var(--color-surface-alt)] border-b border-[var(--color-border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-[var(--color-primary-bg)] p-1.5 rounded-lg text-[var(--color-primary)]">
                  <Bell className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-[var(--color-text)] text-sm">Notifications</h2>
              </div>
              <span className="bg-[var(--color-primary)] text-[var(--color-surface)] text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                {unreadCount > 0 ? `${unreadCount} New` : 'All caught up'}
              </span>
            </div>

            <div className="max-h-[420px] overflow-y-auto p-2 space-y-1">
              {isLoading && (
                <div className="p-3 text-center text-sm text-[var(--color-muted)]">Loading notifications...</div>
              )}

              {!isLoading && safeNotifications.length === 0 && (
                <div className="p-4 text-center text-sm text-[var(--color-muted)]">
                  You have no notifications yet.
                </div>
              )}

              {!isLoading &&
                safeNotifications.map((notification) => (
                  <button
                    key={notification.id}
                    onClick={() => onSelectNotification(notification.id)}
                    className="w-full p-3 rounded-xl hover:bg-[var(--color-surface-alt)] cursor-pointer transition-colors flex gap-3 items-start group text-left"
                  >
                    <div className="bg-[var(--color-primary-bg)] text-[var(--color-primary)] p-2 rounded-lg shrink-0 transition-colors">
                      {notification.type.includes('JOB') ? <Sparkles className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[var(--color-text)] leading-tight">{notification.title}</p>
                      <p className="text-xs text-[var(--color-muted)] mt-1 line-clamp-2 leading-relaxed">{notification.message}</p>
                      {notification.description && (
                        <p className="text-[11px] text-[var(--color-muted)] mt-1 line-clamp-2">{notification.description}</p>
                      )}
                      <p className="text-[10px] font-bold text-[var(--color-muted)] mt-1.5">{formatTimeAgo(notification.createdAt)}</p>
                    </div>
                    {!notification.isRead && <div className="w-2 h-2 bg-[var(--color-primary)] rounded-full shrink-0 mt-1.5" />}
                  </button>
                ))}
            </div>

            <div className="p-3 border-t border-[var(--color-border)] bg-[var(--color-surface-alt)] text-center">
              <button
                onClick={onMarkAllRead}
                className="text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-strong)] transition-colors w-full disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={unreadCount === 0 || isLoading}
              >
                {unreadCount > 0 ? 'Mark all as read' : 'No unread notifications'}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}