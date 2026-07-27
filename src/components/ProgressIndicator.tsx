import { motion } from 'motion/react';

interface ProgressIndicatorProps {
  current: number;
  total: number;
  label?: string;
}

export function ProgressIndicator({ current, total, label }: ProgressIndicatorProps) {
  const pct = Math.round((current / total) * 100);

  return (
    <div className="w-full">
      <div className="flex justify-between items-center text-xs text-slate-500 font-bold mb-2">
        <span>{label || `Question ${current} of ${total}`}</span>
        <span>{pct}% Completed</span>
      </div>
      <div className="h-2 w-full bg-slate-150 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-sky-600 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}
