import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Loader2, AlertCircle, CheckCircle2, Info, X, 
  ChevronRight, ArrowRight, HelpCircle 
} from 'lucide-react';

// --- LOADING SCREEN ---
interface LoadingScreenProps {
  message?: string;
  submessage?: string;
}

export function LoadingScreen({ message = 'Loading...', submessage }: LoadingScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 min-h-[400px] w-full bg-slate-50/50 rounded-2xl">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="mb-4"
      >
        <Loader2 className="w-10 h-10 text-purple-600" />
      </motion.div>
      <h3 className="text-lg font-bold text-slate-900 tracking-tight">{message}</h3>
      {submessage && <p className="text-sm text-slate-500 mt-1">{submessage}</p>}
    </div>
  );
}

// --- EMPTY STATE ---
interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
  };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="text-center p-12 bg-white border border-slate-200 border-dashed rounded-2xl">
      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-slate-300">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-600 max-w-sm mx-auto mb-6 text-sm">
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className="px-6 py-2 bg-slate-900 text-white rounded-full font-bold hover:bg-slate-800 transition flex items-center gap-2 mx-auto text-sm"
        >
          {action.icon}
          {action.label}
        </button>
      )}
    </div>
  );
}

// --- CONFIRM DIALOG ---
interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
}

export function ConfirmDialog({ 
  isOpen, onClose, onConfirm, title, message, 
  confirmLabel = 'Confirm', cancelLabel = 'Cancel', variant = 'primary' 
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden"
      >
        <div className="p-6">
          <h3 className="text-xl font-black text-slate-900 mb-2">{title}</h3>
          <p className="text-slate-600 text-sm leading-relaxed">{message}</p>
        </div>
        <div className="p-4 bg-slate-50 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-lg transition"
          >
            {cancelLabel}
          </button>
          <button 
            onClick={() => { onConfirm(); onClose(); }}
            className={`px-4 py-2 text-sm font-bold text-white rounded-lg transition shadow-sm ${
              variant === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// --- PROMPT DIALOG ---
interface PromptDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (value: string) => void;
  title: string;
  message: string;
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
}

export function PromptDialog({ 
  isOpen, onClose, onSubmit, title, message, 
  initialValue = '', placeholder = 'Enter value...', confirmLabel = 'Create'
}: PromptDialogProps) {
  const [value, setValue] = useState(initialValue);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden"
      >
        <div className="p-6">
          <h3 className="text-xl font-black text-slate-900 mb-2">{title}</h3>
          <p className="text-slate-600 text-sm mb-4">{message}</p>
          <input
            autoFocus
            type="text"
            className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition font-medium"
            placeholder={placeholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && value.trim()) {
                onSubmit(value);
                onClose();
              }
            }}
          />
        </div>
        <div className="p-4 bg-slate-50 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-lg transition"
          >
            Cancel
          </button>
          <button 
            onClick={() => { if (value.trim()) { onSubmit(value); onClose(); } }}
            className="px-4 py-2 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition shadow-sm"
          >
            {confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
