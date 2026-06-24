import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Sparkles, Calendar } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationModal({ isOpen, onClose }: ModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Invisible Backdrop - clicking this closes the popover */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={onClose} 
          />
          
          {/* Floating Cute Dropdown Panel */}
          <motion.div 
            initial={{ opacity: 0, y: -10, scale: 0.95 }} 
            animate={{ opacity: 1, y: 0, scale: 1 }} 
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed right-4 sm:right-6 top-20 w-80 bg-[var(--color-surface)] rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.08)] border border-[var(--color-border)] z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-[var(--color-surface-alt)] border-b border-[var(--color-border)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-[var(--color-primary-bg)] p-1.5 rounded-lg text-[var(--color-primary)]">
                  <Bell className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-[var(--color-text)] text-sm">Notifications</h2>
              </div>
              <span className="bg-[var(--color-primary)] text-[var(--color-surface)] text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                2 New
              </span>
            </div>

            {/* List of compact notifications */}
            <div className="p-2 space-y-1">
              
              {/* Item 1 */}
              <div className="p-3 rounded-xl hover:bg-[var(--color-surface-alt)] cursor-pointer transition-colors flex gap-3 items-start group">
                <div className="bg-[var(--color-primary-bg)] text-[var(--color-primary)] p-2 rounded-lg shrink-0 transition-colors">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[var(--color-text)] leading-tight">High-Match Role</p>
                  <p className="text-xs text-[var(--color-muted)] mt-1 line-clamp-2 leading-relaxed">FinTech Global posted a role matching 98% of your tech stack.</p>
                  <p className="text-[10px] font-bold text-[var(--color-muted)] mt-1.5">10 mins ago</p>
                </div>
                <div className="w-2 h-2 bg-[var(--color-primary)] rounded-full shrink-0 mt-1.5"></div>
              </div>

              {/* Item 2 */}
              <div className="p-3 rounded-xl hover:bg-[var(--color-surface-alt)] cursor-pointer transition-colors flex gap-3 items-start group">
                <div className="bg-[var(--color-warning-bg)] text-[var(--color-warning)] p-2 rounded-lg shrink-0 transition-colors">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[var(--color-text)] leading-tight">Interview Tomorrow</p>
                  <p className="text-xs text-[var(--color-muted)] mt-1 line-clamp-2 leading-relaxed">System Design round scheduled for 10:00 AM.</p>
                  <p className="text-[10px] font-bold text-[var(--color-muted)] mt-1.5">2 hours ago</p>
                </div>
                <div className="w-2 h-2 bg-[var(--color-primary)] rounded-full shrink-0 mt-1.5"></div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-3 border-t border-[var(--color-border)] bg-[var(--color-surface-alt)] text-center hover:bg-[var(--color-surface)] cursor-pointer transition-colors">
              <button className="text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-strong)] transition-colors w-full">
                Mark all as read
              </button>
            </div>
            
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}