import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Activity, ShieldAlert, CheckCircle2, ChevronRight, BookOpen, Layers, Terminal, AlertTriangle, ArrowLeft, Lock } from 'lucide-react';
import { CompositeAssessment, CompositeAssessmentSession, Questionnaire, User } from '../../types';

interface UnifiedPersonalityResultViewProps {
  session: CompositeAssessmentSession | null;
  composite: CompositeAssessment | undefined;
  questionnaires: Questionnaire[];
  onClose: () => void;
  currentUser: User | null;
  onNavigateToAuth: () => void;
}

export function UnifiedPersonalityResultView({ session, composite, questionnaires, onClose, currentUser, onNavigateToAuth }: UnifiedPersonalityResultViewProps) {
  const [showTrace, setShowTrace] = useState(false);

  if (!session || !composite) return null;

  const isLocked = !currentUser && composite.accessPolicy === 'account_required_results';

  const { compositeScore, matchedBand, componentResults, domainResults, calculationTrace, validationResult } = session.results;

  // Render score circle gauge offset
  const dashoffset = 377 - (377 * Math.min(compositeScore, 100)) / 100;

  // Styling helpers
  const getScoreColor = (score: number) => {
    if (score < 40) return 'text-teal-600';
    if (score < 75) return 'text-indigo-600';
    return 'text-emerald-600';
  };

  const getScoreBg = (score: number) => {
    if (score < 40) return 'bg-teal-50 border-teal-100 text-teal-800';
    if (score < 75) return 'bg-indigo-50 border-indigo-100 text-indigo-800';
    return 'bg-emerald-50 border-emerald-100 text-emerald-800';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-4xl mx-auto px-4 py-12 font-sans"
    >
      {/* HEADER SUMMARY */}
      <div className="text-center mb-10">
        <span className="inline-flex items-center gap-1 px-3.5 py-1 bg-indigo-100/80 border border-indigo-200/30 backdrop-blur-sm text-indigo-800 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          Unified Personality Profile Results
        </span>
        <h2 className="text-3xl font-extrabold text-slate-900 leading-tight mb-2 font-sans">
          {composite.title}
        </h2>
        <p className="text-slate-500 text-sm font-medium font-sans">
          Evaluation Completed • Snapshot Version {composite.version}.0
        </p>
      </div>

      {/* CORE ASSESSMENT SCORE GAUGE & INSIGHT CARD */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
        {/* SCORE CIRCLE PANEL */}
        <div className="bg-white/65 backdrop-blur-2xl border border-indigo-50 rounded-3xl p-6 shadow-md flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 font-mono">Composite Aggregation</h3>
            
            <div className="relative w-36 h-36 mx-auto mb-6 flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                <circle cx="72" cy="72" r="60" stroke="#f1f5f9" strokeWidth="12" fill="transparent" />
                <motion.circle 
                  cx="72" 
                  cy="72" 
                  r="60" 
                  stroke="currentColor" 
                  strokeWidth="12" 
                  fill="transparent" 
                  className={getScoreColor(compositeScore)} 
                  strokeDasharray="377" 
                  initial={{ strokeDashoffset: 377 }}
                  animate={{ strokeDashoffset: dashoffset }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              </svg>
              <div className="relative z-10 flex flex-col items-center">
                <span className="text-4xl font-extrabold text-slate-900 leading-none">{compositeScore}</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  Normalized Metric
                </span>
              </div>
            </div>

            <span className={`inline-block px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border ${getScoreBg(compositeScore)}`}>
              {matchedBand.label}
            </span>
          </div>

          <div className="border-t border-slate-100 w-full pt-4 mt-6 text-[10px] text-slate-400 font-bold tracking-wider font-mono">
            Immutable snapshot reference
          </div>
        </div>

        {/* PROFILE INSIGHTS SUMMARY (STRENGTHS & CHALLENGES) OR LOCK SCREEN */}
        {isLocked ? (
          <div className="md:col-span-2 bg-gradient-to-br from-indigo-50/80 to-sky-50/80 backdrop-blur-xl border border-indigo-100 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-center h-full text-center relative overflow-hidden">
            <div className="w-12 h-12 bg-indigo-100 rounded-2xl mx-auto flex items-center justify-center mb-4 text-indigo-600">
              <Lock className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-lg text-slate-900 mb-2">Detailed Report Gated</h4>
            <p className="text-slate-600 text-xs leading-relaxed mb-6">
              This composite assessment uses dynamic profile aggregation engines. To safeguard clinical details and let you track scores over time, a private Client Account is required to view detailed multi-scale traits, strengths, challenges, and recommended actions.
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
          <div className="md:col-span-2 bg-white/65 backdrop-blur-2xl border border-indigo-50 rounded-3xl p-6 sm:p-8 shadow-md flex flex-col justify-between">
            <div>
              <span className="text-[10px] uppercase font-extrabold tracking-widest text-indigo-700 bg-indigo-50 border border-indigo-100/60 px-2.5 py-1 rounded-md inline-block mb-3">
                Matched Personality Range
              </span>
              <h4 className="text-xl font-bold text-slate-800 mb-2">{matchedBand.label}</h4>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">{matchedBand.message}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4">
                  <strong className="text-xs text-emerald-800 font-bold block uppercase tracking-wider mb-1">Key Tendencies</strong>
                  <p className="text-xs text-emerald-700 leading-relaxed">{matchedBand.strengths}</p>
                </div>
                <div className="bg-amber-50/50 border border-amber-100 rounded-2xl p-4">
                  <strong className="text-xs text-amber-800 font-bold block uppercase tracking-wider mb-1">Potential Challenges</strong>
                  <p className="text-xs text-amber-700 leading-relaxed">{matchedBand.challenges}</p>
                </div>
              </div>
            </div>

            {matchedBand.nextSteps && (
              <div className="border-t border-slate-100 pt-4 mt-6 text-xs text-slate-500">
                <strong className="text-slate-700 font-bold">Actionable Next Step: </strong>
                {matchedBand.nextSteps}
              </div>
            )}
          </div>
        )}
      </div>

      {/* COMPOSITE DOMAINS BLOCK (Optional) */}
      {!isLocked && composite.visibilitySettings.showDomains && Object.keys(domainResults).length > 0 && (
        <div className="bg-white/50 backdrop-blur-xl border border-indigo-50/60 rounded-3xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex items-center gap-2 mb-6">
            <Layers className="w-5 h-5 text-indigo-500" />
            <h3 className="text-lg font-bold text-slate-800">Constituent Composite Domains</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {Object.values(domainResults).map(dom => {
              const domObj = composite.domains.find(d => d.id === dom.id);
              return (
                <div key={dom.id} className="bg-slate-50 border border-slate-100/60 p-5 rounded-2xl flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm mb-1">{dom.name}</h4>
                    <p className="text-xs text-slate-500 leading-relaxed mb-4">{domObj?.description}</p>
                  </div>
                  <div>
                    <div className="flex justify-between items-center text-xs font-semibold mb-1.5 text-slate-500">
                      <span>Domain Performance</span>
                      <span className="font-bold text-slate-700">{dom.score} / 100</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-indigo-500 to-sky-500 h-full rounded-full" 
                        style={{ width: `${dom.score}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COMPONENT SCALES DETAIL BLOCK (Optional) */}
      {!isLocked && composite.visibilitySettings.showComponentScores && Object.keys(componentResults).length > 0 && (
        <div className="bg-white/50 backdrop-blur-xl border border-indigo-50/60 rounded-3xl p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-5 h-5 text-indigo-500" />
            <h3 className="text-lg font-bold text-slate-800">Constituent Scale Scoring Details</h3>
          </div>

          <div className="space-y-6">
            {Object.values(componentResults).map(detail => {
              const compScale = questionnaires.find(q => q.id === detail.scaleId);
              return (
                <div key={detail.scaleId} className="bg-slate-50 border border-slate-100 rounded-2xl p-5 relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-3 mb-4">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{detail.scaleTitle}</h4>
                      <p className="text-xs text-slate-500">{compScale?.description?.substring(0, 100)}...</p>
                    </div>
                    <div className="shrink-0 flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">Raw Score</span>
                        <span className="font-bold text-slate-700 text-sm">{detail.rawScore} / {detail.maxScore}</span>
                      </div>
                      <div className="w-px h-8 bg-slate-200"></div>
                      <div className="text-right">
                        <span className="text-[10px] text-indigo-400 font-bold block uppercase">Normalized</span>
                        <span className="font-bold text-indigo-600 text-sm">{detail.normalizedScore.toFixed(1)} / 100</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-3 rounded-xl border border-slate-100 text-xs text-slate-600 mb-4">
                    <strong className="text-slate-700 block mb-0.5">Scale Severity Band Match: </strong>
                    <span className="font-medium text-indigo-700">{detail.matchedBandLabel}</span> — {detail.matchedBandMessage}
                  </div>

                  {detail.subscaleScores && Object.keys(detail.subscaleScores).length > 0 && (
                    <div className="border-t border-slate-100 pt-3 mt-3">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block mb-2">Subscale Breakdowns</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {Object.values(detail.subscaleScores).map((sub, sIdx) => (
                          <div key={sIdx} className="bg-slate-50/50 p-2.5 rounded-lg border border-slate-200/40 flex justify-between items-center">
                            <span className="text-slate-600 font-medium">{sub.name}</span>
                            <span className="font-bold text-slate-700">{sub.score} / {sub.maxScore} pts</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CORE CLINICAL & ACCREDITATION SAFETY NOTATION (MANDATORY) */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-slate-400 text-xs mb-8">
        <div className="flex gap-4 items-start">
          <ShieldAlert className="w-6 h-6 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-200 block mb-1 text-sm">Educational Simulation Disclosure & Methodology</strong>
            <p className="leading-relaxed mb-3">
              This Composite Assessment merges independent scales into an experimental scoring index. It has <strong>NOT</strong> been clinically validated as a singular instrument of general personality, mental health diagnostic standard, or intelligence quotient. Standardized calculations normalize component scores out of 100 and aggregates them via configured weights.
            </p>
            <p className="leading-relaxed">
              If using this tool for organizational alignment, career placements, or personal benchmarking, consider these scores illustrative and educational. Never use psychological self-assessment results to override professional medical advice or licensed clinical treatments.
            </p>
          </div>
        </div>
      </div>

      {/* ADMIN DEEPLOOK CALCULATION TRACE */}
      {!isLocked && (
        <div className="bg-white/45 backdrop-blur-md border border-slate-200/60 rounded-3xl p-6">
          <button
            onClick={() => setShowTrace(!showTrace)}
            className="w-full flex items-center justify-between font-semibold text-slate-700 text-sm cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-indigo-500" />
              <span>Developer Sandbox & Score Engine Calculation Trace</span>
            </div>
            <span className="text-xs text-indigo-600 font-bold hover:underline">
              {showTrace ? 'Hide Detail' : 'Show Detail'}
            </span>
          </button>

          {showTrace && (
            <div className="mt-4 border-t border-slate-100 pt-4 text-xs font-mono">
              <div className="mb-4 bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-emerald-800">
                <strong className="block mb-0.5">Integrity & Reproducibility Check</strong>
                Score Validation Result: {validationResult.valid ? 'VALID (PASSED REGRESSION)' : 'INVALID'}
                {validationResult.errors.length > 0 && (
                  <ul className="list-disc pl-4 mt-1">
                    {validationResult.errors.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                )}
              </div>

              <div className="bg-slate-900 text-slate-300 rounded-xl p-4 overflow-x-auto max-h-60 overflow-y-auto space-y-2">
                <div className="text-[10px] text-slate-500 uppercase tracking-widest border-b border-slate-800 pb-1 mb-2">Calculation Log Engine</div>
                {calculationTrace.map((log, lIdx) => (
                  <div key={lIdx} className="flex gap-2 items-start text-[11px]">
                    <span className="text-indigo-400 shrink-0">[{log.step}]</span>
                    <span>{log.details}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CLOSE ACTION BAR */}
      <div className="mt-8 flex justify-center">
        <button
          onClick={onClose}
          className="px-8 py-3 bg-slate-950 hover:bg-slate-800 text-white font-bold text-sm rounded-xl transition shadow-md cursor-pointer"
        >
          Return to Dashboard
        </button>
      </div>
    </motion.div>
  );
}
