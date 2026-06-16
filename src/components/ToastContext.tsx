import React, { createContext, useContext, useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  text: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (text: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (text: string, type: ToastType = 'info') => {
    // Prevent emojis in toast messages as strictly required in Guidelines
    const cleanText = text.replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD00-\uDFFF]/g, '');
    const id = Math.random().toString(36).substring(7);
    setToasts((prev) => [...prev, { id, text: cleanText, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 left-0 right-0 z-50 flex flex-col items-center gap-2 pointer-events-none px-4">
        <AnimatePresence>
          {toasts.map((toast, index) => (
            <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} index={index} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onClose, index }: { key?: string; toast: ToastMessage; onClose: () => void; index: number }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 4500);
    return () => clearTimeout(timer);
  }, [onClose]);

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />;
      case 'error':
        return <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />;
      default:
        return <Info className="w-5 h-5 text-cyan-400 shrink-0" />;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -45, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, y: -20, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      drag="y"
      dragConstraints={{ top: -50, bottom: 50 }}
      onDragEnd={(_, info) => {
        if (info.offset.y < -15) {
          onClose();
        }
      }}
      className="pointer-events-auto flex items-center gap-3 w-full max-w-sm px-4 py-3 rounded-2xl glass-card border border-white/10 shadow-2xl backdrop-blur-xl cursor-grab active:cursor-grabbing text-white"
      style={{
        zIndex: 100 - index,
      }}
    >
      {getIcon()}
      <p className="text-sm font-medium leading-normal flex-1 font-sans">{toast.text}</p>
      <button 
        onClick={onClose} 
        className="p-1 rounded-full hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer"
        aria-label="Dismiss Notification"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
