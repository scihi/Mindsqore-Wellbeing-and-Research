import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  BrainCircuit, 
  Hourglass, 
  Play, 
  CheckCircle2, 
  Eye, 
  RotateCcw,
  ClipboardList,
  UserCheck,
  Award,
  AlertCircle,
  HelpCircle,
  Clock,
  Layers,
  Sparkles,
  Users,
  ArrowLeft
} from 'lucide-react';
import { TestBattery, BatterySession, User } from '../../types';

interface BatteryHubViewProps {
  batteries: TestBattery[];
  sessions: BatterySession[];
  currentUser: User | null;
  onStartBattery: (batteryId: string) => void;
  onViewResults: (session: BatterySession) => void;
  onResumeBattery: (session: BatterySession) => void;
  onNavigateToAuth: () => void;
  onBack: () => void;
}

export function BatteryHubView({
  batteries,
  sessions,
  currentUser,
  onStartBattery,
  onViewResults,
  onResumeBattery,
  onNavigateToAuth,
  onBack
}: BatteryHubViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const publishedBatteries = batteries.filter(b => b.active && !b.isArchived);
  
  const categories = [
    { id: 'all', name: 'All Assessments' },
    { id: 'Cognitive Abilities', name: 'Cognitive Abilities' },
    { id: 'Intelligence-Related Skills', name: 'Intelligence-Related Skills' },
    { id: 'Creativity', name: 'Creativity' },
    { id: 'Social Understanding', name: 'Social Understanding' }
  ];

  const filteredBatteries = selectedCategory === 'all' 
    ? publishedBatteries 
    : publishedBatteries.filter(b => b.category === selectedCategory);

  const getBatterySessionStatus = (batteryId: string) => {
    const userSessions = sessions.filter(s => s.batteryId === batteryId);
    if (userSessions.length === 0) return { status: 'not_started', label: 'Not Started', color: 'bg-slate-100 text-slate-500 border-slate-200' };
    
    // Sort by most recent
    const latest = [...userSessions].sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())[0];
    
    if (latest.status === 'in_progress') {
      return { status: 'in_progress', session: latest, label: 'In Progress', color: 'bg-amber-100 text-amber-700 border-amber-200 animate-pulse' };
    }
    if (latest.status === 'awaiting_human_scoring') {
      return { status: 'awaiting_human_scoring', session: latest, label: 'Awaiting Scoring', color: 'bg-indigo-100 text-indigo-700 border-indigo-200' };
    }
    if (latest.status === 'results_pending_review') {
      return { status: 'results_pending_review', session: latest, label: 'Pending Review', color: 'bg-sky-100 text-sky-700 border-sky-200' };
    }
    return { status: 'completed', session: latest, label: 'Results Available', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
  };

  return (
    <div className="space-y-10" id="battery-hub-container">
      {/* Back Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer select-none"
        >
          <ArrowLeft className="w-4 h-4 text-slate-500" />
          <span>Back to Evaluation Hub</span>
        </button>
      </div>

      {/* HEADER HERO */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 md:p-12 text-white shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(99,102,241,0.15),transparent_45%)]" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-400/20 text-indigo-300 text-xs font-bold uppercase tracking-wider">
            <BrainCircuit className="w-3.5 h-3.5" />
            MindSqore Assessment Battery System
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight">
            Integrated Cognitive & Ability Batteries
          </h1>
          <p className="text-slate-300 text-base md:text-lg leading-relaxed">
            Multi-dimensional assessment blocks evaluating fluid reasoning, immediate attention spans, working memory capacity, situational social reasoning, and divergent creative thinking.
          </p>
        </div>
      </div>

      {/* FILTER TABS */}
      <div className="flex border-b border-slate-200 overflow-x-auto scrollbar-none pb-1 gap-2">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-all whitespace-nowrap cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                : 'bg-white text-slate-500 hover:text-slate-800 border-slate-200 hover:border-slate-300'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* BATTERIES LIST */}
      {filteredBatteries.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200/60 rounded-3xl p-12 text-center text-slate-500">
          <HelpCircle className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="font-bold text-slate-700 mb-1">No Published Batteries Found</h3>
          <p className="text-sm">Check back soon for administrator-released test batteries in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filteredBatteries.map(battery => {
            const { status, session, label, color } = getBatterySessionStatus(battery.id);
            const isCognitive = battery.category.toLowerCase().includes('cognit') || battery.category.toLowerCase().includes('intell');

            return (
              <motion.div
                key={battery.id}
                whileHover={{ y: -4 }}
                className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between transition-all relative overflow-hidden"
                id={`battery-card-${battery.id}`}
              >
                {/* Visual Category Accent */}
                <div className={`absolute top-0 left-0 right-0 h-1.5 ${
                  battery.category === 'Creativity' ? 'bg-amber-500' :
                  battery.category === 'Social Understanding' ? 'bg-sky-500' :
                  'bg-indigo-500'
                }`} />

                <div className="space-y-4">
                  {/* Category and Abbreviation row */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-400 tracking-wider uppercase block">
                      {battery.category}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-600 uppercase border border-slate-200">
                      {battery.abbreviation} v{battery.version}
                    </span>
                  </div>

                  {/* Title and description */}
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-slate-800 tracking-tight leading-snug">
                      {battery.title}
                    </h3>
                    <p className="text-slate-500 text-sm line-clamp-2">
                      {battery.description}
                    </p>
                  </div>

                  {/* Metadata pills */}
                  <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                    <span className="flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {battery.estTime}
                    </span>
                    <span className="flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg">
                      <Layers className="w-3.5 h-3.5 text-slate-400" />
                      {battery.components.length} Subtest(s)
                    </span>
                    {battery.ageRange && (
                      <span className="flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        Ages {battery.ageRange}
                      </span>
                    )}
                  </div>

                  {/* Warning for Cognitive standard scaling */}
                  {isCognitive && (
                    <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-3 flex gap-2 text-xs text-indigo-800">
                      <AlertCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <span>This screener displays performance indices only when certified normative lookup databases exist. No automatic IQ calculations.</span>
                    </div>
                  )}
                </div>

                {/* BOTTOM ACTION BAR */}
                <div className="border-t border-slate-100 mt-6 pt-4 flex items-center justify-between">
                  {/* Status Indicator */}
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${color}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {label}
                  </span>

                  {/* Dynamic Buttons depending on status */}
                  <div>
                    {status === 'not_started' && (
                      <button
                        onClick={() => onStartBattery(battery.id)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-4 py-2 rounded-xl transition flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Start Battery</span>
                      </button>
                    )}

                    {status === 'in_progress' && session && (
                      <button
                        onClick={() => onResumeBattery(session)}
                        className="bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm px-4 py-2 rounded-xl transition flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Resume</span>
                      </button>
                    )}

                    {(status === 'completed' || status === 'results_pending_review' || status === 'awaiting_human_scoring') && session && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => onViewResults(session)}
                          className="bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm px-4 py-2 rounded-xl transition flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View Results</span>
                        </button>
                        <button
                          onClick={() => onStartBattery(battery.id)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-sm p-2 rounded-xl border border-slate-200 transition cursor-pointer"
                          title="Retake assessment"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
