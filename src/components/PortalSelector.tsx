import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PortalContext, User } from '../types';
import { ShieldAlert, BookOpen, UserCircle, ChevronDown, Check } from 'lucide-react';

interface PortalSelectorProps {
  currentUser: User | null;
  activeContext: PortalContext | null;
  onSelectContext: (context: PortalContext) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function PortalSelector({
  currentUser,
  activeContext,
  onSelectContext,
  isOpen,
  setIsOpen
}: PortalSelectorProps) {
  if (!currentUser || !currentUser.portals || currentUser.portals.length <= 1) {
    return null; // Don't show switcher if they only have 1 (or 0) contexts
  }

  const contexts = [
    { id: 'client', label: 'Client Portal', icon: UserCircle, color: 'text-sky-600', bg: 'bg-sky-50' },
    { id: 'research', label: 'Research Workspace', icon: BookOpen, color: 'text-purple-600', bg: 'bg-purple-50' },
    { id: 'control', label: 'Admin Control', icon: ShieldAlert, color: 'text-rose-600', bg: 'bg-rose-50' }
  ].filter(c => currentUser.portals?.includes(c.id as PortalContext));

  const active = contexts.find(c => c.id === activeContext) || contexts[0];
  if (!active) return null;

  const Icon = active.icon;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition ${active.color}`}
      >
        <Icon className="w-4 h-4" />
        <span className="text-sm font-semibold">{active.label}</span>
        <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden z-50"
          >
            <div className="p-2 border-b border-slate-50 bg-slate-50">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 py-1">Switch Context</p>
            </div>
            <div className="p-1">
              {contexts.map((ctx) => {
                const CtxIcon = ctx.icon;
                const isSelected = activeContext === ctx.id;
                return (
                  <button
                    key={ctx.id}
                    onClick={() => {
                      onSelectContext(ctx.id as PortalContext);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                      isSelected ? ctx.bg + ' ' + ctx.color : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <CtxIcon className={`w-4 h-4 ${isSelected ? ctx.color : 'text-slate-400'}`} />
                      <span className={`text-sm ${isSelected ? 'font-semibold' : 'font-medium'}`}>
                        {ctx.label}
                      </span>
                    </div>
                    {isSelected && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
