import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, Route, HeartHandshake, Users, ChevronRight, Lock, BookOpen } from 'lucide-react';
import { Questionnaire, SessionResult, User } from '../../types';
import { normsDb } from '../admin/norms/normsDatabase';
import { ClientReferenceDisclosure } from '../client/ClientReferenceDisclosure';
import { FindingsVisualization } from './FindingsVisualization';
import { GeminiChatbox } from '../../components/chat/GeminiChatbox';

interface ResultsDashboardProps {
  session: SessionResult | null;
  questionnaire: Questionnaire | undefined;
  onClose: () => void;
  currentUser: User | null;
  onNavigateToAuth: () => void;
}

export function ResultsDashboard({ session, questionnaire, onClose, currentUser, onNavigateToAuth }: ResultsDashboardProps) {
  if (!session) return null;
  const { score, matchedBand, subscaleScores } = session.results;

  const [isDisclosureOpen, setIsDisclosureOpen] = useState(false);

  const isLocked = !currentUser && questionnaire?.accessPolicy === 'account_required_results';

  const activeNorm = useMemo(() => {
    if (!questionnaire) return null;
    const defs = normsDb.getDefinitions();
    return defs.find(d => d.targetId === questionnaire.id && d.active && d.isPublished) || null;
  }, [questionnaire]);

  const activeCrowd = useMemo(() => {
    if (!questionnaire) return null;
    const versions = normsDb.getCrowdVersions();
    return versions.find(v => v.targetId === questionnaire.id && v.status === 'Published Crowd Reference') || null;
  }, [questionnaire]);

  const subscalesArray = useMemo(() => {
    if (!subscaleScores || isLocked) return [];
    return Object.keys(subscaleScores).map(key => ({
      id: key,
      ...subscaleScores[key]
    }));
  }, [subscaleScores, isLocked]);

  const maxPossibleScore = useMemo(() => {
    if (!questionnaire) return 30;
    return questionnaire.questions.reduce((sum, q) => {
      const optScores = (q.options || []).map(o => Number(o.score || 0));
      return sum + (optScores.length > 0 ? Math.max(...optScores) : 0);
    }, 0);
  }, [questionnaire]);

  const summaryMessage = useMemo(() => {
    if (matchedBand?.message && matchedBand.message.trim().length > 0 && !matchedBand.message.includes('not completely configured')) {
      return matchedBand.message;
    }
    const title = questionnaire?.title || 'Screening Assessment';
    const pct = maxPossibleScore > 0 ? Math.round((score / maxPossibleScore) * 100) : 0;
    const bandLabel = matchedBand?.label || 'Baseline Assessment';

    if (pct <= 25) {
      return `Your completion of ${title} indicates a baseline/minimal score range (${score} out of ${maxPossibleScore}, ~${pct}%). Results suggest minimal symptom endorsement or low trait intensity across the evaluated domain (${bandLabel}).`;
    } else if (pct <= 50) {
      return `Your completion of ${title} places your results in a mild-to-moderate range (${score} out of ${maxPossibleScore}, ~${pct}%). Responses indicate selective endorsement across specific indicators (${bandLabel}), suggesting moderate baseline trait expression.`;
    } else if (pct <= 75) {
      return `Your completion of ${title} indicates a moderate-to-elevated score (${score} out of ${maxPossibleScore}, ~${pct}%). Scores in this range (${bandLabel}) reflect noticeable endorsement across primary sub-dimensions and may benefit from focused self-reflection or clinical consultation.`;
    } else {
      return `Your completion of ${title} places your results in a high score tier (${score} out of ${maxPossibleScore}, ~${pct}%). Scores in this range (${bandLabel}) represent high endorsement across multiple evaluated indicators.`;
    }
  }, [matchedBand, questionnaire, score, maxPossibleScore]);

  const getSeverityClasses = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case 'minimal':
      case 'low':
        return {
          bg: 'bg-emerald-50/50 border-emerald-200/40 backdrop-blur-md',
          text: 'text-emerald-800',
          circle: 'text-emerald-500',
          pill: 'bg-emerald-100/60 text-emerald-800 border-emerald-200/30'
        };
      case 'mild':
      case 'normal':
        return {
          bg: 'bg-teal-50/50 border-teal-200/40 backdrop-blur-md',
          text: 'text-teal-800',
          circle: 'text-teal-500',
          pill: 'bg-teal-100/60 text-teal-800 border-teal-200/30'
        };
      case 'moderate':
        return {
          bg: 'bg-amber-50/50 border-amber-200/40 backdrop-blur-md',
          text: 'text-amber-800',
          circle: 'text-amber-500',
          pill: 'bg-amber-100/60 text-amber-800 border-amber-200/30'
        };
      case 'severe':
      case 'high':
        return {
          bg: 'bg-rose-50/50 border-rose-200/40 backdrop-blur-md',
          text: 'text-rose-800',
          circle: 'text-rose-500',
          pill: 'bg-rose-100/60 text-rose-800 border-rose-200/30'
        };
      default:
        return {
          bg: 'bg-slate-50/50 border-slate-200/40 backdrop-blur-md',
          text: 'text-slate-800',
          circle: 'text-slate-500',
          pill: 'bg-slate-100/60 text-slate-800 border-slate-200/30'
        };
    }
  };

  const classes = getSeverityClasses(matchedBand?.severity || 'neutral');
  const dashoffset = maxPossibleScore > 0 ? 377 - (377 * Math.min(score, maxPossibleScore)) / maxPossibleScore : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-4xl mx-auto px-4 py-12"
    >
      {/* HEADER */}
      <div className="text-center mb-10">
        <span className="inline-block px-3.5 py-1 bg-sky-100/80 border border-sky-200/30 backdrop-blur-sm text-sky-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
          Screening Results
        </span>
        <h2 className="text-3xl font-extrabold text-slate-900 leading-tight mb-2">
          {questionnaire?.title || 'Screening Scale'}
        </h2>
        <p className="text-slate-500 text-sm font-medium">
          Evaluation completed on {new Date(session.completedAt).toLocaleString()}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
        {/* LEFT COLUMN: GAUGE CARD */}
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 font-mono">Aggregate Value</h3>
            
            {/* SVG Visual Score Gauge */}
            <div className="relative w-36 h-36 mx-auto mb-6 flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                <circle cx="72" cy="72" r="60" stroke="rgba(255,255,255,0.4)" strokeWidth="12" fill="transparent" />
                <motion.circle 
                  cx="72" 
                  cy="72" 
                  r="60" 
                  stroke="currentColor" 
                  strokeWidth="12" 
                  fill="transparent" 
                  className={classes.circle} 
                  strokeDasharray="377" 
                  initial={{ strokeDashoffset: 377 }}
                  animate={{ strokeDashoffset: dashoffset }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              </svg>
              <div className="relative z-10 flex flex-col items-center">
                <span className="text-4xl font-extrabold text-slate-900">{score}</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  of {maxPossibleScore} Max
                </span>
              </div>
            </div>

            <span className={`inline-block px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border ${classes.pill}`}>
              {isLocked ? 'Score Compiled' : (matchedBand?.label || 'Evaluation Complete')}
            </span>

            {!isLocked && (activeNorm || activeCrowd) && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setIsDisclosureOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100/40 px-3.5 py-1.5 rounded-xl cursor-pointer shadow-sm"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>About This Reference</span>
                </button>
              </div>
            )}
          </div>
          <div className="border-t border-slate-200/60 w-full pt-4 mt-6 text-[10px] text-slate-400 font-bold tracking-wider font-mono">
            Versioned Algorithm {session.version}.0
          </div>
        </div>

        {isDisclosureOpen && questionnaire && (
          <ClientReferenceDisclosure
            isOpen={isDisclosureOpen}
            onClose={() => setIsDisclosureOpen(false)}
            normDefinition={activeNorm || undefined}
            crowdVersion={activeCrowd || undefined}
            targetName={questionnaire.title}
          />
        )}

        {/* RIGHT COLUMN: CORE INTERPRETATION OR LOCK SCREEN */}
        <div className="md:col-span-2 flex flex-col gap-6">
          {isLocked ? (
            <div className="bg-gradient-to-br from-indigo-50/80 to-sky-50/80 backdrop-blur-xl border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-center h-full text-center relative overflow-hidden">
              <div className="w-12 h-12 bg-indigo-100 rounded-2xl mx-auto flex items-center justify-center mb-4 text-indigo-600">
                <Lock className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-lg text-slate-900 mb-2">Detailed Report Gated</h4>
              <p className="text-slate-600 text-xs leading-relaxed mb-6">
                This screening utilizes a dynamic interpretation engine. To protect client confidentiality and enable chronic score trend charting, a private MindSqore Profile is required to unlock your detailed psychiatric interpretation and subscale dimensions.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
                <button
                  onClick={onNavigateToAuth}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-3 rounded-xl transition cursor-pointer shadow-md shadow-indigo-100"
                >
                  Create Account & Unlock Report
                </button>
                <button
                  onClick={onClose}
                  className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs px-5 py-3 rounded-xl transition cursor-pointer"
                >
                  Exit Screening
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className={`border p-6 rounded-3xl flex gap-4 ${classes.bg}`}>
                <ShieldAlert className={`w-8 h-8 shrink-0 mt-0.5 ${classes.text}`} />
                <div className="w-full">
                  <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                    <h4 className="font-bold text-lg">Clinical Insight Category Summary</h4>
                    {matchedBand?.label && (
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${classes.pill}`}>
                        {matchedBand.label}
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed mb-4 text-slate-700">{summaryMessage}</p>
                  <p className="text-xs text-slate-400 italic">
                    Self-evaluation profiles do not replace clinical intake procedures of authorized hospitals, providers, or clinicians.
                  </p>
                </div>
              </div>

              {/* NEXT STEP ACTION CHANNELS */}
              <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm">
                <h4 className="font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
                  <Route className="w-5 h-5 text-sky-600" />
                  <span>Recommended Action Protocols</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 border border-white/40 hover:border-sky-200/50 rounded-2xl bg-white/35 backdrop-blur-sm flex items-start gap-3 transition-colors">
                    <HeartHandshake className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-xs text-slate-800 font-bold block mb-1">Peer & Social Coping</strong>
                      <p className="text-slate-500 text-[11px] leading-relaxed">Engage with safe circles, open forums, and community channels.</p>
                    </div>
                  </div>
                  <div className="p-4 border border-white/40 hover:border-sky-200/50 rounded-2xl bg-white/35 backdrop-blur-sm flex items-start gap-3 transition-colors">
                    <Users className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-xs text-slate-800 font-bold block mb-1">Professional Directory</strong>
                      <p className="text-slate-500 text-[11px] leading-relaxed">Map and explore certified local therapist databases or care advisors.</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* SUBSCALES (IF APPLICABLE AND NOT LOCKED) */}
      {!isLocked && subscalesArray.length > 0 && (
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm mb-8">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6">Subscale / Dimension Analytics</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {subscalesArray.map(sub => {
              const subPct = sub.maxScore > 0 ? Math.round((sub.score / sub.maxScore) * 100) : 0;
              const subDesc = questionnaire?.subscales?.find(s => s.id === sub.id)?.description || '';
              return (
                <div key={sub.id} className="p-4 border border-white/40 rounded-2xl bg-white/35 backdrop-blur-sm">
                  <div className="flex justify-between items-center mb-1">
                    <strong className="text-xs text-slate-800 font-bold">{sub.name}</strong>
                    <span className="text-xs font-semibold text-slate-500">{sub.score} / {sub.maxScore}</span>
                  </div>
                  {subDesc && <p className="text-[10px] text-slate-400 leading-normal mb-3">{subDesc}</p>}
                  <div className="h-2 w-full bg-slate-200/60 rounded-full overflow-hidden">
                    <motion.div 
                      className="h-full bg-teal-500 rounded-full" 
                      initial={{ width: 0 }}
                      animate={{ width: `${subPct}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COHORT RESEARCH FINDINGS */}
      {!isLocked && questionnaire && (
        <FindingsVisualization session={session} questionnaire={questionnaire} />
      )}

      {/* GEMINI CHATBOX */}
      {!isLocked && (
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl shadow-sm mb-8 flex flex-col overflow-hidden">
           <div className="p-4 px-6 border-b border-slate-100 bg-white/80">
             <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Personalized AI Interpretation</h3>
             <p className="text-xs text-slate-500 mt-1">
               {currentUser 
                 ? "Run a token-optimized AI evaluation of your score profile and clinical subscales." 
                 : "Exclusively available for logged-in MindSqore account holders."}
             </p>
           </div>
           
           {currentUser ? (
             <div className="min-h-[320px]">
               <GeminiChatbox mode="participant" contextId={session.id} contextData={session} />
             </div>
           ) : (
             <div className="p-8 sm:p-10 text-center flex flex-col items-center justify-center bg-slate-50/60">
               <div className="w-12 h-12 rounded-2xl bg-purple-100 border border-purple-200/80 flex items-center justify-center mb-4 text-purple-700 shadow-sm">
                 <Lock className="w-6 h-6" />
               </div>
               <h4 className="font-bold text-slate-900 text-base mb-1.5">Sign In to Access Personalized AI Interpretation</h4>
               <p className="text-slate-600 text-xs sm:text-sm max-w-md mb-6 leading-relaxed">
                 Personalized AI score interpretation is available for signed-in MindSqore users. Sign in with Google or create an account to run your AI clinical test report.
               </p>
               <button
                 onClick={onNavigateToAuth}
                 className="inline-flex items-center gap-2 px-6 py-3 bg-purple-700 hover:bg-purple-800 text-white font-medium text-xs sm:text-sm rounded-xl transition-all shadow-md hover:shadow-lg cursor-pointer"
               >
                 <span>Sign In / Sign Up with Google</span>
                 <ChevronRight className="w-4 h-4" />
               </button>
             </div>
           )}
        </div>
      )}

      {/* ACTION BUTTON */}
      <div className="flex justify-center">
        <button 
          onClick={onClose}
          className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm px-8 py-3.5 rounded-xl transition shadow-lg shadow-slate-200/30 cursor-pointer flex items-center gap-2"
        >
          <span>Return to Assessment Hub</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
