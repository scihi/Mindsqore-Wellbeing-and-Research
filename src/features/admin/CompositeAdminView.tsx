import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, Layers, Sliders, CheckCircle2, AlertCircle, Play, 
  Trash2, Edit, Plus, FolderSync, ShieldAlert, FileText, Terminal, List, RefreshCw, Activity, Copy, Archive
} from 'lucide-react';
import { 
  CompositeAssessment, Questionnaire, CompositeAssessmentSession, 
  SavedCompositeTestCase, CompositeApprovalRecord, CompositeVersion, AuditLog
} from '../../types';
import { validateCompositeAssessment, calculateCompositeAssessment } from '../../services/compositeEngine';

interface CompositeAdminViewProps {
  composites: CompositeAssessment[];
  questionnaires: Questionnaire[];
  compositeSessions: CompositeAssessmentSession[];
  compositeVersions: CompositeVersion[];
  compositeTestCases: SavedCompositeTestCase[];
  auditLogs: AuditLog[];
  onEditComposite: (id: string) => void;
  onDuplicateComposite: (id: string) => void;
  onDeleteComposite: (id: string) => void;
  onToggleCompositeActive: (id: string) => void;
  onCreateNewComposite: () => void;
  onRunTestCase: (testCaseId: string) => void;
  onAddTestCase: (newTestCase: SavedCompositeTestCase) => void;
}

export function CompositeAdminView({
  composites,
  questionnaires,
  compositeSessions,
  compositeVersions,
  compositeTestCases,
  auditLogs,
  onEditComposite,
  onDuplicateComposite,
  onDeleteComposite,
  onToggleCompositeActive,
  onCreateNewComposite,
  onRunTestCase,
  onAddTestCase
}: CompositeAdminViewProps) {
  const [subTab, setSubTab] = useState<'assessments' | 'normalization' | 'regression' | 'versions' | 'results' | 'audits'>('assessments');

  // Filter audit logs to only include composite activities
  const filteredAudits = useMemo(() => {
    return auditLogs.filter(log => log.action.toLowerCase().includes('composite') || log.details.toLowerCase().includes('composite'));
  }, [auditLogs]);

  // Test Case Runner state
  const [runningAll, setRunningAll] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, { pass: boolean; actualScore: number; expectedScore: number; details: string }>>({});

  const handleRunAllTests = () => {
    setRunningAll(true);
    const results: Record<string, { pass: boolean; actualScore: number; expectedScore: number; details: string }> = {};
    
    compositeTestCases.forEach(tc => {
      const composite = composites.find(c => c.id === tc.compositeId);
      const expected = tc.expectedScore ?? 50.0;
      if (!composite) {
        results[tc.id] = { pass: false, actualScore: 0, expectedScore: expected, details: 'Composite definition not found' };
        return;
      }

      try {
        const out = calculateCompositeAssessment(composite, questionnaires, tc.answers);
        const diff = Math.abs(out.compositeScore - expected);
        // within tolerance limit of 5.0
        const tolerance = 5.0;
        const pass = diff <= tolerance;
        results[tc.id] = {
          pass,
          actualScore: out.compositeScore,
          expectedScore: expected,
          details: pass ? 'Result matches configured target limits.' : `Assertion failed: score diff of ${diff.toFixed(2)} exceeds tolerance.`
        };
      } catch (err: any) {
        results[tc.id] = { pass: false, actualScore: 0, expectedScore: expected, details: `Execution fault: ${err?.message || err}` };
      }
    });

    setTestResults(results);
    setRunningAll(false);
  };

  const handleAddDemoTestCase = () => {
    if (composites.length === 0) return;
    const targetComp = composites[0];
    
    // Gather some inputs
    const mockAnswers: Record<string, string> = {};
    targetComp.components.forEach(comp => {
      const q = questionnaires.find(item => item.id === comp.scaleId);
      if (q && q.questions.length > 0) {
        // choose first options
        mockAnswers[q.questions[0].id] = q.questions[0].options[0].value;
      }
    });

    const newCase: SavedCompositeTestCase = {
      id: 'tc-' + Date.now().toString(36),
      compositeId: targetComp.id,
      name: `Regression test case for ${targetComp.title}`,
      answers: mockAnswers,
      expectedScore: 25.0,
      expectedBand: 'Reflective Independent Contributor (Demo Composite)'
    };

    onAddTestCase(newCase);
  };

  return (
    <div className="space-y-6 text-sm font-sans">
      {/* SECONDARY NAVIGATION BAR */}
      <div className="flex border-b border-slate-200 overflow-x-auto scrollbar-none gap-2 pb-2">
        <button
          onClick={() => setSubTab('assessments')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
            subTab === 'assessments'
              ? 'bg-slate-950 text-white shadow-md'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
        >
          Composite Suites
        </button>
        <button
          onClick={() => setSubTab('normalization')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
            subTab === 'normalization'
              ? 'bg-slate-950 text-white shadow-md'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
        >
          Normalization Rules
        </button>
        <button
          onClick={() => setSubTab('regression')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
            subTab === 'regression'
              ? 'bg-slate-950 text-white shadow-md'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
        >
          Sandbox & Regression ({compositeTestCases.length})
        </button>
        <button
          onClick={() => setSubTab('versions')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
            subTab === 'versions'
              ? 'bg-slate-950 text-white shadow-md'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
        >
          Snapshot Versions
        </button>
        <button
          onClick={() => setSubTab('results')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
            subTab === 'results'
              ? 'bg-slate-950 text-white shadow-md'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
        >
          Inspection Logs ({compositeSessions.length})
        </button>
        <button
          onClick={() => setSubTab('audits')}
          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition cursor-pointer ${
            subTab === 'audits'
              ? 'bg-slate-950 text-white shadow-md'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
          }`}
        >
          Audit Stream
        </button>
      </div>

      {/* SUBTAB: ASSESSMENTS */}
      {subTab === 'assessments' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white/40 border border-slate-100 p-4 rounded-2xl backdrop-blur-sm">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Composite Questionnaire Builder Catalog</h3>
              <p className="text-slate-500 text-xs mt-0.5">Define multi-scale composite scoring architectures and aggregate evaluation suites.</p>
            </div>
            <button
              onClick={onCreateNewComposite}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Composite</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {composites.map(comp => {
              const validation = validateCompositeAssessment(comp, questionnaires);
              
              // Count questions across all sub-questionnaires
              const questionCount = comp.components.reduce((sum, c) => {
                const q = questionnaires.find(item => item.id === c.scaleId);
                return sum + (q?.questions.length || 0);
              }, 0);

              return (
                <div key={comp.id} className="bg-white/60 backdrop-blur-xl border border-slate-100 rounded-3xl p-6 shadow-sm flex flex-col justify-between relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-3xl rounded-full"></div>
                  
                  <div>
                    <div className="flex justify-between items-start gap-4 mb-3">
                      <span className={`inline-block text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${
                        comp.active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          : 'bg-slate-100 text-slate-500 border border-slate-200'
                      }`}>
                        {comp.active ? 'Active / Published' : 'Draft Inactive'}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 font-mono">
                        v{comp.version}
                      </span>
                    </div>

                    <h4 className="font-bold text-slate-900 text-lg mb-1 leading-snug">{comp.title}</h4>
                    <p className="text-slate-500 text-xs mb-4 line-clamp-2">{comp.description}</p>

                    <div className="bg-slate-50/70 rounded-2xl p-3 border border-slate-100 text-xs space-y-1 mb-5">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Component Scales:</span>
                        <strong className="text-slate-700 font-semibold">{comp.components.length} units</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Aggregate Prompts:</span>
                        <strong className="text-slate-700 font-semibold">~{questionCount} prompts</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Scoring Integrity:</span>
                        <span className={`font-semibold ${validation.valid ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {validation.valid ? 'Verified Clean' : 'Structural Errors'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-4 flex flex-wrap gap-2 justify-between items-center">
                    <button
                      onClick={() => onToggleCompositeActive(comp.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                        comp.active
                          ? 'bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {comp.active ? 'Active (Tap to Deactivate)' : 'Activate Suite'}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onEditComposite(comp.id)}
                        className="p-2 hover:bg-indigo-50 border border-slate-100 rounded-xl transition text-slate-600 hover:text-indigo-600 cursor-pointer"
                        title="Edit Configuration"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDuplicateComposite(comp.id)}
                        className="p-2 hover:bg-indigo-50 border border-slate-100 rounded-xl transition text-slate-600 hover:text-indigo-600 cursor-pointer"
                        title="Duplicate"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteComposite(comp.id)}
                        className="p-2 hover:bg-rose-50 border border-slate-100 rounded-xl transition text-slate-600 hover:text-rose-600 cursor-pointer"
                        title="Delete Permanently"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {composites.length === 0 && (
              <div className="col-span-full py-16 text-center border border-dashed border-slate-200 bg-white/40 rounded-3xl">
                <ShieldAlert className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-500 text-xs">No multi-scale composite architectures exist in database.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: NORMALIZATION */}
      {subTab === 'normalization' && (
        <div className="space-y-6">
          <div className="bg-white/40 border border-slate-100 p-4 rounded-2xl backdrop-blur-sm">
            <h3 className="font-extrabold text-slate-900 text-base">Active Scale Normalization Registry</h3>
            <p className="text-slate-500 text-xs mt-0.5">Inspect conversion layers mapping standard raw outputs to standardized 0-100 dimensions.</p>
          </div>

          <div className="space-y-4">
            {composites.map(comp => (
              <div key={comp.id} className="bg-white/60 p-6 border border-slate-100 rounded-3xl space-y-4">
                <strong className="text-slate-800 text-sm block border-b border-slate-100 pb-2">{comp.title}</strong>
                <div className="grid grid-cols-1 gap-3">
                  {comp.components.map(cComp => {
                    const scale = questionnaires.find(q => q.id === cComp.scaleId);
                    return (
                      <div key={cComp.scaleId} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <strong className="text-xs text-slate-700 block">{scale?.title || cComp.scaleId}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">Reference Scale Code: {cComp.scaleId}</span>
                        </div>

                        <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Method</span>
                            <span className="font-semibold text-slate-800 font-mono">{cComp.normalization.method}</span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Direction</span>
                            <span className="font-semibold text-slate-800">{cComp.normalization.direction}</span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Range Max</span>
                            <span className="font-semibold text-slate-800 font-mono">{cComp.normalization.minScore} - {cComp.normalization.maxScore}</span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-slate-400 block">Weight</span>
                            <span className="font-bold text-indigo-600 font-mono">{cComp.weight}x</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB: REGRESSION */}
      {subTab === 'regression' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white/40 border border-slate-100 p-4 rounded-2xl backdrop-blur-sm">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">Regression Sandbox & Verification Deck</h3>
              <p className="text-slate-500 text-xs mt-0.5">Maintain automated regression test suites to guarantee calculation integrity when modifying formulas.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleAddDemoTestCase}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl transition cursor-pointer"
              >
                Create Test Case
              </button>
              <button
                onClick={handleRunAllTests}
                disabled={runningAll || compositeTestCases.length === 0}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1 cursor-pointer shadow-md shadow-indigo-100"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Assertions</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {compositeTestCases.map(tc => {
              const comp = composites.find(c => c.id === tc.compositeId);
              const result = testResults[tc.id];

              return (
                <div key={tc.id} className="bg-white/60 p-5 rounded-2xl border border-slate-100 relative">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4 mb-4">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                        <Activity className="w-4 h-4 text-indigo-500" />
                        {tc.name}
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">Asserts convergence against expected scoring targets.</p>
                      <span className="text-[10px] text-slate-400 font-mono block mt-1">Target Suite: {comp?.title || tc.compositeId}</span>
                    </div>

                    <div className="shrink-0 flex items-center gap-4 text-right">
                      <div>
                        <span className="text-[9px] uppercase font-bold text-slate-400 block">Expected</span>
                        <span className="font-bold text-slate-700 font-mono">{(tc.expectedScore ?? 50.0).toFixed(1)} ± 5.0</span>
                      </div>
                      <div className="w-px h-8 bg-slate-200"></div>
                      <div>
                        <span className="text-[9px] uppercase font-bold text-slate-400 block">Latest Status</span>
                        {result ? (
                          <span className={`font-bold uppercase text-xs ${result.pass ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {result.pass ? 'PASS' : 'FAIL'}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs font-bold uppercase">Untested</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {result && (
                    <div className={`p-3 rounded-xl border text-xs font-mono mb-2 ${
                      result.pass 
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                        : 'bg-rose-50 border-rose-100 text-rose-800'
                    }`}>
                      <strong>Execution Log:</strong> Actual calculated score = {result.actualScore.toFixed(2)} pts (Expected: {tc.expectedScore ?? 50.0}). Details: {result.details}
                    </div>
                  )}

                  <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-100">
                    <span className="text-[9px] uppercase font-bold text-slate-400 block mb-1">Injected Prompt State Snapshot</span>
                    <div className="flex flex-wrap gap-2 text-[10px] font-mono">
                      {Object.entries(tc.answers || {}).map(([qId, val]) => (
                        <span key={qId} className="bg-white border border-slate-200/50 px-2 py-0.5 rounded-md">
                          {qId}: <strong className="text-indigo-600">{val}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}

            {compositeTestCases.length === 0 && (
              <div className="py-12 text-center border border-dashed border-slate-200 bg-white/40 rounded-3xl">
                <Terminal className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-400 text-xs">No regression cases initialized. Press "Create Test Case" to deploy.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: VERSIONS */}
      {subTab === 'versions' && (
        <div className="space-y-6">
          <div className="bg-white/40 border border-slate-100 p-4 rounded-2xl backdrop-blur-sm">
            <h3 className="font-extrabold text-slate-900 text-base">Immutable Questionnaire Snapshots</h3>
            <p className="text-slate-500 text-xs mt-0.5">Review archived historic snapshots locked to prevent calculation drift when source elements are altered.</p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {compositeVersions.map(ver => (
              <div key={ver.id} className="bg-white/60 p-5 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <strong className="text-sm text-slate-800 block">{ver.snapshot.title}</strong>
                  <span className="text-xs text-slate-400 font-mono">UUID Reference: {ver.id} • Locked {new Date(ver.publishedAt).toLocaleDateString()}</span>
                  <div className="flex gap-2 mt-2">
                    {ver.snapshot.components.map(comp => (
                      <span key={comp.scaleId} className="text-[10px] font-mono bg-indigo-50 border border-indigo-100/50 text-indigo-700 px-2 py-0.5 rounded-md">
                        {comp.scaleId} (v{comp.scaleVersion})
                      </span>
                    ))}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Snapshot Version</span>
                  <span className="text-base font-extrabold text-indigo-600 font-mono">v{ver.version}.0</span>
                </div>
              </div>
            ))}

            {compositeVersions.length === 0 && (
              <div className="py-12 text-center border border-dashed border-slate-200 bg-white/40 rounded-3xl">
                <FolderSync className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-400 text-xs">No version snapshots frozen yet. These are created automatically on publish.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: RESULTS */}
      {subTab === 'results' && (
        <div className="space-y-6">
          <div className="bg-white/40 border border-slate-100 p-4 rounded-2xl backdrop-blur-sm">
            <h3 className="font-extrabold text-slate-900 text-base">Composite Inspection Logs</h3>
            <p className="text-slate-500 text-xs mt-0.5">Review multi-scale completed sessions including extensive scoring trace logs and validity diagnostics.</p>
          </div>

          <div className="space-y-4">
            {compositeSessions.map(sess => {
              const comp = composites.find(c => c.id === sess.compositeId);
              return (
                <div key={sess.id} className="bg-white/60 p-5 rounded-2xl border border-slate-100 space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                    <div>
                      <strong className="text-slate-800 text-sm block">{comp?.title || sess.compositeId}</strong>
                      <span className="text-xs text-slate-400 font-mono">Completed: {new Date(sess.completedAt).toLocaleString()} • ID: {sess.id}</span>
                    </div>

                    <div className="shrink-0 flex items-center gap-4 text-right">
                      <div>
                        <span className="text-[9px] uppercase font-bold text-slate-400 block">Calculated Index</span>
                        <strong className="text-indigo-600 text-base font-bold font-mono">{sess.results.compositeScore} / 100</strong>
                      </div>
                      <div className="w-px h-8 bg-slate-200"></div>
                      <div>
                        <span className="text-[9px] uppercase font-bold text-slate-400 block">Classification</span>
                        <span className="text-slate-700 text-xs font-bold block">{sess.results.matchedBand.label}</span>
                      </div>
                    </div>
                  </div>

                  {/* CALCULATION TRACE SNEAK PEEK */}
                  <div className="bg-slate-900 text-slate-300 rounded-xl p-3 max-h-36 overflow-y-auto space-y-1 text-[10px] font-mono">
                    <span className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Engine Execution Log</span>
                    {sess.results.calculationTrace.map((log, idx) => (
                      <div key={idx} className="flex gap-2">
                        <span className="text-indigo-400 shrink-0">[{log.step}]</span>
                        <span>{log.details}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {compositeSessions.length === 0 && (
              <div className="py-12 text-center border border-dashed border-slate-200 bg-white/40 rounded-3xl">
                <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-400 text-xs">No composite evaluation sessions logged in this workspace yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB: AUDITS */}
      {subTab === 'audits' && (
        <div className="space-y-6">
          <div className="bg-white/40 border border-slate-100 p-4 rounded-2xl backdrop-blur-sm">
            <h3 className="font-extrabold text-slate-900 text-base">Composite Action Audit Trail</h3>
            <p className="text-slate-500 text-xs mt-0.5">Permanent immutable ledger documenting composite additions, versioning shifts, or activation changes.</p>
          </div>

          <div className="bg-white/60 rounded-3xl border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 font-bold">
                    <th className="p-4">Timestamp</th>
                    <th className="p-4">Administrative User</th>
                    <th className="p-4">Target Event Action</th>
                    <th className="p-4">Transaction Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAudits.map(log => (
                    <tr key={log.id} className="hover:bg-slate-50/50">
                      <td className="p-4 text-slate-400 font-mono whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                      <td className="p-4 font-semibold text-slate-800">{log.user}</td>
                      <td className="p-4 font-semibold whitespace-nowrap">
                        <span className="px-2.5 py-1 text-[9px] uppercase tracking-wider font-bold bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-md">
                          {log.action}
                        </span>
                      </td>
                      <td className="p-4 text-slate-600 leading-relaxed font-sans">{log.details}</td>
                    </tr>
                  ))}

                  {filteredAudits.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-slate-400 italic">No composite transactions committed to the ledger yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
