import { useMemo } from 'react';
import { motion } from 'motion/react';
import { BrainCircuit, Clock, ListChecks, ArrowRight, ArrowDown, FlaskConical, FolderSearch, Sparkles, Activity, Layers } from 'lucide-react';
import { Category, Questionnaire, CompositeAssessment } from '../../types';
import { AssessmentCard } from '../../components/common/AssessmentCard';

interface HubViewProps {
  categories: Category[];
  questionnaires: Questionnaire[];
  onSelect: (id: string) => void;
  composites: CompositeAssessment[];
  onSelectComposite: (id: string) => void;
  onNavigateToBatteryHub: () => void;
  onNavigateToResearchPortal?: () => void;
  onNavigateToAssessmentLibrary?: () => void;
}

export function HubView({ 
  categories, 
  questionnaires, 
  onSelect, 
  composites, 
  onSelectComposite, 
  onNavigateToBatteryHub,
  onNavigateToResearchPortal,
  onNavigateToAssessmentLibrary
}: HubViewProps) {
  // First four active/published questionnaires as Featured Assessments
  const featuredQuestionnaires = useMemo(() => {
    return questionnaires.filter(q => q.active).slice(0, 4);
  }, [questionnaires]);

  const totalActiveQuestionnaires = useMemo(() => {
    return questionnaires.filter(q => q.active).length;
  }, [questionnaires]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
    >
      {/* HOMEPAGE HERO SECTION */}
      <div className="bg-gradient-to-br from-indigo-950/80 via-slate-900/85 to-teal-950/80 rounded-3xl p-8 sm:p-12 text-white mb-10 shadow-xl border border-white/10 backdrop-blur-2xl relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-sky-400/10 blur-[80px] rounded-full pointer-events-none"></div>
        <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-500/20 text-sky-300 border border-sky-400/20 inline-block mb-4 backdrop-blur-sm font-sans">
            Evidence-Based • Research-Driven • Privacy-Focused
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-5 font-sans leading-tight bg-gradient-to-r from-white via-slate-100 to-sky-200 bg-clip-text text-transparent">
            One Platform for Psychological Well-Being and Scientific Research
          </h1>
          <p className="text-base sm:text-lg text-slate-300 mb-8 leading-relaxed font-sans max-w-2xl">
            MindSqore helps individuals understand their mental well-being through validated psychological assessments, while enabling researchers to design studies, collect participant data, and analyze results—all within a secure, integrated platform.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
            <button
              onClick={() => {
                document.getElementById('assessments-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-6 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white shadow-lg shadow-sky-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer group font-sans"
              aria-label="Explore Assessments"
            >
              <span>Explore Assessments</span>
              <ArrowDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
            </button>

            <button
              onClick={() => {
                if (onNavigateToResearchPortal) {
                  onNavigateToResearchPortal();
                }
              }}
              className="px-6 py-3.5 rounded-xl font-bold text-sm bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-sm transition-all flex items-center justify-center gap-2 cursor-pointer group font-sans"
              aria-label="Research Portal"
            >
              <FlaskConical className="w-4 h-4 text-sky-300" />
              <span>Research Portal</span>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* ALL-IN-ONE PERSONALITY ASSESSMENTS (COMPOSITES) */}
      <div id="assessments-section" className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-indigo-600" />
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 font-sans">
            All-in-One Personality Profiles
          </h2>
          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-indigo-100 text-indigo-700 border border-indigo-200">
            Multi-Scale Suite
          </span>
        </div>
        <p className="text-sm text-slate-500 mb-6 max-w-3xl -mt-2 font-sans">
          Experience a unified evaluation. These long-form profiles combine multiple independent psychological scales into a continuous, seamless questionnaire experience with unified multidimensional scoring diagnostics.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {composites.filter(c => c.active).map(comp => {
            // Count total questions across all component questionnaires
            const totalItems = comp.components.reduce((sum, cComp) => {
              const qObj = questionnaires.find(q => q.id === cComp.scaleId);
              return sum + (qObj?.questions.length || 0);
            }, 0);

            return (
              <motion.div
                key={comp.id}
                whileHover={{ y: -4 }}
                className="bg-gradient-to-br from-white/90 via-white/80 to-indigo-50/20 backdrop-blur-xl border border-indigo-100 rounded-3xl p-6 shadow-md hover:shadow-lg transition flex flex-col justify-between relative overflow-hidden group"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[40px] rounded-full pointer-events-none"></div>
                
                <div>
                  <div className="flex justify-between items-start gap-4 mb-3">
                    <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-md font-sans">
                      <Activity className="w-3 h-3 text-indigo-500" />
                      Composite Profile
                    </span>
                    <span className="text-xs font-semibold text-slate-400 font-sans">
                      v{comp.version}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 mb-2 leading-tight group-hover:text-indigo-600 transition font-sans">
                    {comp.title}
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed mb-4 font-sans">
                    {comp.description}
                  </p>

                  <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100 mb-5 text-xs text-slate-600">
                    <strong className="text-slate-700 block mb-1 uppercase tracking-wider text-[9px] font-sans">Intended Purpose</strong>
                    <span className="font-sans">{comp.purpose}</span>
                  </div>
                </div>

                <div>
                  <div className="border-t border-indigo-100/50 pt-4 flex items-center justify-between text-xs text-slate-500 font-medium mb-5 font-sans">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {comp.estTime}
                    </span>
                    <span className="flex items-center gap-1">
                      <ListChecks className="w-4 h-4 text-slate-400" />
                      ~{totalItems} items ({comp.components.length} scales)
                    </span>
                  </div>

                  <button
                    onClick={() => onSelectComposite(comp.id)}
                    className="w-full bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white py-3 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer font-sans"
                  >
                    <span>Start Assessment</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform text-white" />
                  </button>
                </div>
              </motion.div>
            );
          })}
          {composites.filter(c => c.active).length === 0 && (
            <div className="col-span-full py-10 text-center border border-dashed border-slate-200 bg-white/40 rounded-3xl backdrop-blur-sm">
              <FolderSearch className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-500 font-sans">No published All-in-One Personality profiles available at this time.</p>
            </div>
          )}
        </div>
      </div>

      {/* ADVANCED ASSESSMENT BATTERIES SECTION */}
      <div className="mb-12">
        <div className="flex items-center gap-2 mb-4">
          <BrainCircuit className="w-5 h-5 text-indigo-600" />
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 font-sans">
            Cognitive & Ability Test Batteries
          </h2>
          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-indigo-100 text-indigo-700 border border-indigo-200">
            Advanced Battery Engine
          </span>
        </div>
        <p className="text-sm text-slate-500 mb-6 max-w-3xl -mt-2 font-sans">
          Discover multidimensional screening blocks designed to measure cognitive reasoning speeds, working memory recall capacity, situational social intelligence, and divergent creative output.
        </p>

        <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-slate-850 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 blur-[60px] rounded-full pointer-events-none" />
          <div className="space-y-3 max-w-2xl">
            <span className="text-[10px] uppercase font-extrabold tracking-widest text-indigo-400 bg-indigo-950/80 border border-indigo-800/40 px-3 py-1 rounded-full">
              Standardized Screening Battery
            </span>
            <h3 className="text-2xl font-black tracking-tight leading-snug">
              Access Multi-Construct Assessment Blocks
            </h3>
            <p className="text-slate-300 text-sm leading-relaxed">
              Synthesize your cognitive thresholds under timed intervals. Our advanced testing engine implements break periods, special pacing accommodations, and custom scoring interpretations mapped to standard normative lookup databases.
            </p>
          </div>
          <button
            onClick={onNavigateToBatteryHub}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-6 py-3.5 rounded-xl transition-all shadow-lg shadow-indigo-950 shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <span>Explore Test Batteries</span>
            <ArrowRight className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* FEATURED ASSESSMENTS SECTION */}
      <div className="mb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Layers className="w-5 h-5 text-sky-600" />
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900 font-sans">
                Featured Assessments
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-sky-100 text-sky-700 border border-sky-200 font-sans">
                Curated
              </span>
            </div>
            <p className="text-sm text-slate-500 max-w-2xl font-sans">
              Explore our core validated psychological screeners. Browse the complete library of clinical and behavioral scales in the Assessment Explorer.
            </p>
          </div>

          {onNavigateToAssessmentLibrary && (
            <button
              onClick={onNavigateToAssessmentLibrary}
              className="inline-flex items-center gap-2 text-xs font-bold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100/80 border border-sky-200/60 px-4 py-2.5 rounded-xl transition font-sans cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <span>Explore All ({totalActiveQuestionnaires})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 4 FEATURED CARDS GRID */}
        {featuredQuestionnaires.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredQuestionnaires.map((q, idx) => {
              const cat = categories.find(c => c.id === q.categoryId);
              return (
                <AssessmentCard
                  key={q.id}
                  questionnaire={q}
                  categoryName={cat?.name || 'Psychological Scale'}
                  onSelect={onSelect}
                  badgeText={idx === 0 ? 'Featured' : idx === 1 ? 'Popular' : undefined}
                />
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center border border-dashed border-slate-200 bg-white/40 rounded-3xl backdrop-blur-sm">
            <FolderSearch className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-sans">No published assessments available at this time.</p>
          </div>
        )}

        {/* LARGE ACTION BUTTON FOR VIEW ALL ASSESSMENTS */}
        {onNavigateToAssessmentLibrary && (
          <div className="mt-8 text-center">
            <button
              onClick={onNavigateToAssessmentLibrary}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 hover:from-slate-800 hover:to-indigo-900 text-white font-extrabold text-base px-8 py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all cursor-pointer font-sans border border-white/10 group"
              aria-label="View All Assessments in Assessment Library"
            >
              <span>View All Assessments</span>
              <ArrowRight className="w-5 h-5 text-sky-400 group-hover:translate-x-1.5 transition-transform" />
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
