import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Award, 
  TrendingUp, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  Layers, 
  Compass, 
  BookOpen, 
  BarChart4, 
  Terminal,
  Activity,
  UserCheck,
  RotateCcw,
  AlertTriangle,
  Flame,
  ThumbsUp,
  BrainCircuit
} from 'lucide-react';
import { TestBattery, BatterySession, User } from '../../types';
import { normsDb } from '../admin/norms/normsDatabase';
import { ClientReferenceDisclosure } from '../client/ClientReferenceDisclosure';

interface BatteryResultsViewProps {
  session: BatterySession;
  battery: TestBattery;
  onClose: () => void;
  currentUser: User | null;
}

export function BatteryResultsView({
  session,
  battery,
  onClose,
  currentUser
}: BatteryResultsViewProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'breakdown' | 'domains' | 'trace'>('overview');
  const [isDisclosureOpen, setIsDisclosureOpen] = useState(false);

  const activeNorm = useMemo(() => {
    const defs = normsDb.getDefinitions();
    return defs.find(d => d.targetId === battery.id && d.active && d.isPublished) || null;
  }, [battery]);

  const activeCrowd = useMemo(() => {
    const versions = normsDb.getCrowdVersions();
    return versions.find(v => v.targetId === battery.id && v.status === 'Published Crowd Reference') || null;
  }, [battery]);

  const results = session.results;
  if (!results) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
        <h2 className="text-2xl font-bold text-slate-800">Results Pending Human Oversight</h2>
        <p className="text-slate-500 text-sm">
          This assessment triggered a Human Oversight Rule and has been securely routed to the Admin Review Queue. Results and automated processing will be finalized once a reviewer adjudicates the case.
        </p>
        <button
          onClick={onClose}
          className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-6 py-2.5 rounded-xl transition cursor-pointer"
        >
          Return to Hub
        </button>
      </div>
    );
  }

  // Find primary composite calculation if any
  const primaryCalc = battery.compositeCalculations[0];
  const overallScore = primaryCalc ? results.compositeResults[primaryCalc.id] || 0 : 50;
  const interpretation = results.selectedInterpretation;

  // Norm-referenced details
  const normData = primaryCalc ? results.normReferencedResults?.[primaryCalc.id] : undefined;

  return (
    <div className="max-w-5xl mx-auto space-y-8" id="battery-results-container">
      {/* HEADER HERO */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-8 text-white relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3 relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Evaluation Profile Published
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            {battery.title} Results
          </h1>
          <p className="text-slate-400 text-sm">
            Completed on {new Date(session.completedAt || session.startedAt).toLocaleDateString()} at {new Date(session.completedAt || session.startedAt).toLocaleTimeString()}
          </p>
        </div>

        <button
          onClick={onClose}
          className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm px-5 py-3 rounded-xl transition shrink-0 cursor-pointer"
        >
          Return to Hub
        </button>
      </div>

      {/* TABS ROW */}
      <div className="flex border-b border-slate-200 overflow-x-auto scrollbar-none pb-1 gap-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-all cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
              : 'bg-white text-slate-500 hover:text-slate-800 border-slate-200 hover:border-slate-300'
          }`}
        >
          Overview & Interpretation
        </button>
        <button
          onClick={() => setActiveTab('breakdown')}
          className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-all cursor-pointer ${
            activeTab === 'breakdown'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
              : 'bg-white text-slate-500 hover:text-slate-800 border-slate-200 hover:border-slate-300'
          }`}
        >
          Subtest Performances
        </button>
        <button
          onClick={() => setActiveTab('domains')}
          className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-all cursor-pointer ${
            activeTab === 'domains'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
              : 'bg-white text-slate-500 hover:text-slate-800 border-slate-200 hover:border-slate-300'
          }`}
        >
          Cognitive Domain Scores
        </button>
        <button
          onClick={() => setActiveTab('trace')}
          className={`px-4 py-2 text-sm font-semibold rounded-xl border transition-all cursor-pointer ${
            activeTab === 'trace'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
              : 'bg-white text-slate-500 hover:text-slate-800 border-slate-200 hover:border-slate-300'
          }`}
        >
          Calculation Trace logs
        </button>
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* PRIMARY METRICS PANEL */}
          <div className="md:col-span-1 space-y-6">
            {/* SCORE CARD */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 text-center space-y-4">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Reasoning Index</h4>
              <div className="relative inline-flex items-center justify-center">
                {/* SVG Radial Meter */}
                <svg className="w-36 h-36 transform -rotate-90">
                  <circle cx="72" cy="72" r="62" stroke="#e2e8f0" strokeWidth="8" fill="transparent" />
                  <circle cx="72" cy="72" r="62" stroke="#4f46e5" strokeWidth="10" fill="transparent" 
                    strokeDasharray={389.5} strokeDashoffset={389.5 - (389.5 * overallScore) / 100}
                    strokeLinecap="round" />
                </svg>
                <div className="absolute text-center">
                  <span className="text-3xl font-extrabold text-slate-900">{Math.round(overallScore)}</span>
                  <span className="text-slate-400 text-xs block">of 100</span>
                </div>
              </div>

              {/* Norm Referenced Card Details */}
              {normData && (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3 text-left">
                  <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Standard Norm-Reference</h5>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <span className="text-2xl font-extrabold text-indigo-600">{normData.standardScore || 'N/A'}</span>
                      <span className="text-[10px] text-slate-400 block uppercase">Standard Score</span>
                    </div>
                    <div>
                      <span className="text-2xl font-extrabold text-indigo-600">{normData.percentile || 'N/A'}th</span>
                      <span className="text-[10px] text-slate-400 block uppercase">Percentile Rank</span>
                    </div>
                  </div>
                  {normData.confidenceInterval && (
                    <p className="text-[10px] text-slate-400 text-center font-medium">
                      95% Confidence Interval: [{normData.confidenceInterval[0]} - {normData.confidenceInterval[1]}]
                    </p>
                  )}

                  {(activeNorm || activeCrowd) && (
                    <div className="pt-2.5 border-t border-slate-200/40 text-center">
                      <button
                        type="button"
                        onClick={() => setIsDisclosureOpen(true)}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition bg-indigo-50 border border-indigo-100/40 px-2.5 py-1 rounded-lg cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" />
                        <span>About This Reference</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* HIGH IMPACT WARNING DISCLAIMER */}
            <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 flex gap-3 text-xs text-amber-800">
              <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold">Interpretation Safeguard Policy:</span>
                <p className="leading-relaxed">MindSqore profiles represent developmental self-awareness screening. Scores are NOT diagnostic, do not provide IQ classifications, and do not reflect character, intelligence, or cognitive limits.</p>
              </div>
            </div>
          </div>

          {/* INTERPRETIVE TEXTS */}
          <div className="md:col-span-2 space-y-6">
            {interpretation ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-8 space-y-6">
                <div className="space-y-2">
                  <span className="text-xs font-bold text-indigo-600 tracking-wider uppercase block">Matched Interpretation Profile</span>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none">{interpretation.title}</h2>
                  <p className="text-slate-500 text-sm font-medium">{interpretation.summary}</p>
                </div>

                <div className="border-t border-slate-100 pt-6 space-y-5 text-sm text-slate-600 leading-relaxed">
                  <p>{interpretation.message}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                    <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 space-y-1.5">
                      <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5 text-indigo-600">
                        <ThumbsUp className="w-4 h-4 text-indigo-500" />
                        Key Tendencies & Strengths
                      </h4>
                      <p className="text-xs text-slate-500">{interpretation.strengths}</p>
                    </div>

                    <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 space-y-1.5">
                      <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5 text-amber-600">
                        <Flame className="w-4 h-4 text-amber-500" />
                        Potential Limitations
                      </h4>
                      <p className="text-xs text-slate-500">{interpretation.limitations}</p>
                    </div>
                  </div>

                  <div className="bg-indigo-50/30 p-5 rounded-2xl border border-indigo-100/40 space-y-2">
                    <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5 text-indigo-700">
                      <BookOpen className="w-4.5 h-4.5 text-indigo-500" />
                      Recommended Next Developmental Steps
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed">{interpretation.nextSteps}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200/60 rounded-3xl p-12 text-center text-slate-500">
                No matching interpretive feedback schema configured for this range score.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SUBTEST PERFORMANCES */}
      {activeTab === 'breakdown' && (
        <div className="space-y-6" id="battery-subtests-breakdown">
          {battery.components.map(comp => {
            const compRes = results.componentResults[comp.id];
            if (!compRes) return null;

            return (
              <div key={comp.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-extrabold bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200 uppercase">
                      {comp.type.replace('_', ' ')}
                    </span>
                    <h3 className="text-lg font-bold text-slate-800 tracking-tight">{comp.title}</h3>
                  </div>

                  {/* Normalized Score Bar / Pending Indicator */}
                  <div>
                    {compRes.isHumanScoredPending ? (
                      <span className="bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-semibold px-3 py-1.5 rounded-xl animate-pulse">
                        Awaiting Human Rubric Evaluation
                      </span>
                    ) : (
                      <div className="text-right">
                        <span className="text-2xl font-black text-indigo-600">{Math.round(compRes.normalizedScore)}%</span>
                        <span className="text-slate-400 text-xs block">Component Normalized Score</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Subtest stats grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                  <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase block tracking-wider">Raw Performance</span>
                    <span className="text-base font-bold text-slate-700">{compRes.rawScore} / {compRes.maxScore}</span>
                  </div>

                  <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase block tracking-wider">Speed (Ms)</span>
                    <span className="text-base font-bold text-slate-700">
                      {compRes.speedMs ? `${Math.round(compRes.speedMs / 1000)}s` : 'Untimed'}
                    </span>
                  </div>

                  <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase block tracking-wider">Accuracy Rank</span>
                    <span className="text-base font-bold text-slate-700">
                      {compRes.accuracyPercent ? `${Math.round(compRes.accuracyPercent)}%` : 'N/A'}
                    </span>
                  </div>

                  <div className="bg-slate-50/50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase block tracking-wider">Processing Efficiency</span>
                    <span className="text-base font-bold text-slate-700">
                      {compRes.efficiencyMetric ? `${compRes.efficiencyMetric.toFixed(1)} items/m` : 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Question level breakdown if available */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Process Logs</h4>
                  <div className="bg-slate-50 p-4 rounded-2xl text-xs space-y-1.5 text-slate-500 font-mono overflow-x-auto max-h-40">
                    {compRes.trace.map((tr, tIdx) => (
                      <div key={tIdx} className="flex gap-2">
                        <span className="text-slate-400">[{tIdx + 1}]</span>
                        <span>{tr}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: COGNITIVE DOMAINS */}
      {activeTab === 'domains' && (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-8" id="battery-domains-breakdown">
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <Compass className="w-5 h-5 text-indigo-500" />
              Cognitive & Skill Constructs Mapping
            </h3>
            <p className="text-slate-400 text-sm">
              Standardized evaluation scores consolidated across congruent subtest contributions.
            </p>
          </div>

          <div className="space-y-6">
            {battery.domains.map(dom => {
              const domScore = results.domainResults[dom.id] || 0;
              return (
                <div key={dom.id} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm md:text-base">{dom.name}</h4>
                      <p className="text-xs text-slate-400 leading-snug">{dom.description}</p>
                    </div>
                    <span className="text-xl font-black text-indigo-600">{Math.round(domScore)}</span>
                  </div>

                  {/* Horizonal Meter */}
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${domScore}%` }}
                    />
                  </div>
                  
                  {/* Contribution list */}
                  <div className="flex gap-4 text-[10px] text-slate-400 font-semibold uppercase">
                    <span>Contributing Subtests:</span>
                    {Object.entries(dom.componentWeights || {}).map(([compId, weight]) => {
                      const c = battery.components.find(item => item.id === compId);
                      return (
                        <span key={compId} className="text-slate-500">
                          {c?.title || compId} (wt: {weight})
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: TRACE LOGS */}
      {activeTab === 'trace' && (
        <div className="bg-slate-950 border border-slate-900 rounded-3xl p-6 shadow-sm space-y-4" id="battery-trace-breakdown">
          <div className="flex items-center justify-between border-b border-slate-900 pb-3">
            <h3 className="font-mono text-sm font-bold text-slate-200 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              Transparent Logical Core Math Trace
            </h3>
            <span className="text-[10px] font-mono text-slate-500 uppercase">Audit Trail v{battery.version}</span>
          </div>

          <div className="font-mono text-xs text-emerald-400 bg-slate-900/40 p-4 rounded-2xl space-y-1.5 overflow-x-auto max-h-[450px] leading-relaxed scrollbar-thin">
            {results.calculationTrace.map((line, lIdx) => (
              <div key={lIdx} className="flex gap-2">
                <span className="text-slate-600 select-none">{(lIdx + 1).toString().padStart(3, '0')}</span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>
      )}
        {isDisclosureOpen && (
          <ClientReferenceDisclosure
            isOpen={isDisclosureOpen}
            onClose={() => setIsDisclosureOpen(false)}
            normDefinition={activeNorm || undefined}
            crowdVersion={activeCrowd || undefined}
            targetName={battery.title}
          />
        )}
    </div>
  );
}
