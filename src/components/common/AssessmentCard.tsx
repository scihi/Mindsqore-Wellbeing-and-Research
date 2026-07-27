import { motion } from 'motion/react';
import { Clock, ListChecks, ArrowRight, Sparkles } from 'lucide-react';
import { Questionnaire } from '../../types';

interface AssessmentCardProps {
  questionnaire: Questionnaire;
  categoryName?: string;
  onSelect: (id: string) => void;
  badgeText?: string;
}

export function AssessmentCard({
  questionnaire: q,
  categoryName = 'Psychological Scale',
  onSelect,
  badgeText
}: AssessmentCardProps) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="bg-white/80 backdrop-blur-xl border border-slate-200/80 hover:border-sky-300 rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between h-full relative group"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center text-[10px] uppercase tracking-wider font-extrabold text-sky-700 bg-sky-50 border border-sky-100 px-2.5 py-1 rounded-md font-sans">
            {categoryName}
          </span>
          {badgeText ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-md font-sans">
              <Sparkles className="w-3 h-3 text-amber-500" />
              {badgeText}
            </span>
          ) : (
            <span className="text-xs font-semibold text-slate-400 font-sans">
              v{q.version}
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold text-slate-900 leading-snug group-hover:text-sky-600 transition font-sans mb-2">
          {q.title}
        </h3>

        <p className="text-sm text-slate-600 leading-relaxed font-sans mb-6 line-clamp-3">
          {q.description}
        </p>
      </div>

      <div>
        <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-500 font-medium mb-5 font-sans">
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-slate-400" />
            {q.estTime}
          </span>
          <span className="flex items-center gap-1.5">
            <ListChecks className="w-4 h-4 text-slate-400" />
            {q.questions.length} items
          </span>
          {badgeText && (
            <span className="text-slate-400 text-[11px]">
              v{q.version}
            </span>
          )}
        </div>

        <button 
          onClick={() => onSelect(q.id)}
          className="w-full bg-slate-900 group-hover:bg-sky-600 text-white py-3 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer font-sans"
          aria-label={`Start ${q.title} assessment`}
        >
          <span>Start Assessment</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </motion.div>
  );
}
