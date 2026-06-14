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
            className="fixed right-4 sm:right-6 top-20 w-80 bg-white rounded-2xl shadow-[0_10px_40px_rgb(0,0,0,0.08)] border border-slate-100 z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-blue-100 p-1.5 rounded-lg text-blue-600">
                  <Bell className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-slate-900 text-sm">Notifications</h2>
              </div>
              <span className="bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                2 New
              </span>
            </div>

            {/* List of compact notifications */}
            <div className="p-2 space-y-1">
              
              {/* Item 1 */}
              <div className="p-3 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors flex gap-3 items-start group">
                <div className="bg-indigo-50 text-indigo-600 p-2 rounded-lg shrink-0 group-hover:bg-indigo-100 transition-colors">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 leading-tight">High-Match Role</p>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">FinTech Global posted a role matching 98% of your tech stack.</p>
                  <p className="text-[10px] font-bold text-slate-400 mt-1.5">10 mins ago</p>
                </div>
                <div className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-1.5"></div>
              </div>

              {/* Item 2 */}
              <div className="p-3 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors flex gap-3 items-start group">
                <div className="bg-amber-50 text-amber-600 p-2 rounded-lg shrink-0 group-hover:bg-amber-100 transition-colors">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 leading-tight">Interview Tomorrow</p>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">System Design round scheduled for 10:00 AM.</p>
                  <p className="text-[10px] font-bold text-slate-400 mt-1.5">2 hours ago</p>
                </div>
                <div className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-1.5"></div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-100 bg-slate-50/50 text-center hover:bg-slate-50 cursor-pointer transition-colors">
              <button className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors w-full">
                Mark all as read
              </button>
            </div>
            
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}