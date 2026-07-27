import React, { useState, useMemo } from 'react';
import { TestBattery, Question, BatteryComponent } from '../../../types';
import { ValidationStatus, HumanOversightRule } from '../../oversight/types';
import { ArrowLeft, ArrowRight, Check, X, ShieldAlert, Target, ShieldCheck, Play, Bug } from 'lucide-react';

interface QuestionVerificationModeProps {
  battery: TestBattery;
  initialCompId?: string;
  initialQId?: string;
  onExit: () => void;
  onUpdateQuestion: (compId: string, qId: string, updates: Partial<Question>) => void;
}

export function QuestionVerificationMode({
  battery,
  initialCompId,
  initialQId,
  onExit,
  onUpdateQuestion
}: QuestionVerificationModeProps) {
  const allQuestions = useMemo(() => {
    const qs: { comp: BatteryComponent; q: Question; index: number }[] = [];
    battery.components.forEach(c => {
      if (c.questions) {
        c.questions.forEach((q, i) => qs.push({ comp: c, q, index: i }));
      }
    });
    return qs;
  }, [battery]);

  const [currentIndex, setCurrentIndex] = useState(() => {
    if (initialCompId && initialQId) {
      const idx = allQuestions.findIndex(item => item.comp.id === initialCompId && item.q.id === initialQId);
      if (idx !== -1) return idx;
    }
    return 0;
  });
  const [sandboxAnswer, setSandboxAnswer] = useState<any>('');
  const [sandboxResult, setSandboxResult] = useState<any>(null);

  if (allQuestions.length === 0) {
    return (
      <div className="p-12 text-center text-slate-500">
        <Target className="w-12 h-12 mx-auto mb-4 opacity-20" />
        <h2 className="text-xl font-bold">No Questions Found</h2>
        <button onClick={onExit} className="mt-4 px-4 py-2 bg-slate-200 hover:bg-slate-300 rounded-lg font-bold text-slate-700">Go Back</button>
      </div>
    );
  }

  const current = allQuestions[currentIndex];
  const { comp, q } = current;

  const handleNextUnverified = () => {
    const nextIdx = allQuestions.findIndex((item, idx) => idx > currentIndex && item.q.validation?.status !== 'verified');
    if (nextIdx !== -1) setCurrentIndex(nextIdx);
    else setCurrentIndex((currentIndex + 1) % allQuestions.length);
  };

  const updateValidation = (updates: Partial<any>) => {
    onUpdateQuestion(comp.id, q.id, {
      validation: {
        ...(q.validation || { status: 'unconfigured' }),
        ...updates
      }
    });
  };

  const updateRule = (rule: HumanOversightRule) => {
    onUpdateQuestion(comp.id, q.id, { humanReviewRule: rule });
  };

  const handleRunSandbox = () => {
    let score = 0;
    let isCorrect = false;
    
    if (q.type === 'multiple_choice' || q.type === 'likert') {
      const opt = q.options?.find(o => o.value === sandboxAnswer);
      if (opt) {
        score = opt.score || 0;
        isCorrect = score > 0;
      }
    }
    
    setSandboxResult({ score, isCorrect, rawAnswer: sandboxAnswer });
  };

  const validationStatuses: { val: ValidationStatus; label: string }[] = [
    { val: 'unconfigured', label: 'Unconfigured' },
    { val: 'needs_verification', label: 'Needs Verification' },
    { val: 'verified', label: 'Verified' },
    { val: 'human_review_required', label: 'Human Review Required' },
    { val: 'disabled', label: 'Disabled' }
  ];

  const oversightRules: { val: HumanOversightRule; label: string }[] = [
    { val: 'default', label: 'Inherit Default' },
    { val: 'never_if_valid', label: 'Never Review (If Valid)' },
    { val: 'always', label: 'Always Review' },
    { val: 'fail_only', label: 'Review on Fail/Invalid' },
    { val: 'open_ended', label: 'Open-Ended Review' }
  ];

  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
      <div className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
        <div className="flex items-center gap-4">
          <button onClick={onExit} className="p-2 hover:bg-slate-100 rounded-full transition">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h2 className="text-lg font-extrabold text-slate-800">Question Verification Mode</h2>
            <p className="text-slate-400 text-xs font-mono">{currentIndex + 1} of {allQuestions.length} • {comp.title}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
            className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm font-bold rounded-xl transition"
          >
            Previous
          </button>
          <button 
            onClick={handleNextUnverified}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition flex items-center gap-2"
          >
            Next Unverified <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto p-6 grid grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Client Preview</h3>
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <h4 className="text-lg font-bold text-slate-800 mb-4">{q.text}</h4>
              <div className="space-y-2">
                {q.type === 'text_response' ? (
                  <textarea
                     value={sandboxAnswer}
                     onChange={(e) => setSandboxAnswer(e.target.value)}
                     className="w-full h-24 p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                     placeholder="Enter text response..."
                  />
                ) : q.type === 'numeric_input' ? (
                  <input
                     type="number"
                     value={sandboxAnswer}
                     onChange={(e) => setSandboxAnswer(e.target.value)}
                     className="w-full p-3 border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-500"
                     placeholder="Enter numeric response..."
                  />
                ) : (
                  (q.options || []).map(opt => (
                    <label key={opt.value} className="flex items-center gap-3 p-3 border border-slate-100 rounded-lg hover:bg-slate-50 cursor-pointer">
                      <input 
                        type="radio" 
                        name="sandbox" 
                        value={opt.value}
                        checked={sandboxAnswer === opt.value}
                        onChange={(e) => setSandboxAnswer(e.target.value)}
                        className="w-4 h-4 text-indigo-600"
                      />
                      <span className="text-sm font-medium text-slate-700">{opt.label}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Bug className="w-4 h-4" /> Question Scoring Sandbox
            </h3>
            <button 
              onClick={handleRunSandbox}
              disabled={!sandboxAnswer}
              className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-sm font-bold rounded-xl transition disabled:opacity-50"
            >
              <Play className="w-4 h-4" /> Execute Scoring Rule
            </button>
            {sandboxResult && (
              <div className="mt-4 p-4 bg-slate-900 rounded-xl font-mono text-xs text-emerald-400 space-y-1">
                <p>Input: {sandboxResult.rawAnswer}</p>
                <p>Scored: {sandboxResult.score}</p>
                <p>Correct: {sandboxResult.isCorrect ? 'YES' : 'NO'}</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div>
              <h3 className="font-bold text-slate-800 mb-3">Validation Status</h3>
              <div className="flex flex-wrap gap-2">
                {validationStatuses.map(vs => (
                  <button
                    key={vs.val}
                    onClick={() => updateValidation({ status: vs.val })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
                      (q.validation?.status || 'unconfigured') === vs.val 
                        ? 'bg-indigo-600 text-white border-indigo-600' 
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {vs.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Human Oversight Rule
              </h3>
              <select
                value={q.humanReviewRule || 'default'}
                onChange={(e) => updateRule(e.target.value as HumanOversightRule)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 outline-none focus:border-indigo-500"
              >
                {oversightRules.map(r => (
                  <option key={r.val} value={r.val}>{r.label}</option>
                ))}
              </select>
            </div>

            <div>
              <h3 className="font-bold text-slate-800 mb-3">Answer Key & Scoring</h3>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 overflow-x-auto text-xs font-mono text-slate-600 space-y-2 max-h-60">
                <button
                  onClick={() => {
                     const newOptions = [...(q.options || []), { value: String((q.options || []).length + 1), label: 'New Option', score: 0 }];
                     onUpdateQuestion(comp.id, q.id, { options: newOptions, validation: { ...(q.validation || { status: 'unconfigured' }), status: 'needs_verification' } });
                  }}
                  className="mb-2 px-2 py-1 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 rounded text-xs font-bold"
                >
                  + Add Option
                </button>
                {(q.options || []).map((o, idx) => (
                  <div key={idx} className="flex items-center gap-2 border-b border-slate-100 last:border-0 pb-2 pt-1">
                    <input 
                      type="text" 
                      value={o.label} 
                      onChange={(e) => {
                        const newOptions = [...(q.options || [])];
                        newOptions[idx] = { ...o, label: e.target.value };
                        onUpdateQuestion(comp.id, q.id, { 
                          options: newOptions,
                          validation: { ...(q.validation || { status: 'unconfigured' }), status: 'needs_verification' } 
                        });
                      }}
                      className="flex-1 bg-white border border-slate-200 rounded px-2 py-1 text-xs" 
                    />
                    <input 
                      type="text" 
                      value={o.value} 
                      onChange={(e) => {
                        const newOptions = [...(q.options || [])];
                        newOptions[idx] = { ...o, value: e.target.value };
                        onUpdateQuestion(comp.id, q.id, { 
                          options: newOptions,
                          validation: { ...(q.validation || { status: 'unconfigured' }), status: 'needs_verification' } 
                        });
                      }}
                      className="w-20 bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-400" 
                    />
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400">Score:</span>
                      <input 
                        type="number" 
                        value={o.score || 0} 
                        onChange={(e) => {
                          const newOptions = [...(q.options || [])];
                          newOptions[idx] = { ...o, score: parseFloat(e.target.value) || 0 };
                          onUpdateQuestion(comp.id, q.id, { 
                            options: newOptions,
                            validation: { ...(q.validation || { status: 'unconfigured' }), status: 'needs_verification' } 
                          });
                        }}
                        className={`w-16 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-bold ${o.score && o.score > 0 ? 'text-emerald-600' : 'text-slate-600'}`} 
                      />
                    </div>
                    <button
                      onClick={() => {
                        const newOptions = [...(q.options || [])];
                        newOptions.splice(idx, 1);
                        onUpdateQuestion(comp.id, q.id, { options: newOptions, validation: { ...(q.validation || { status: 'unconfigured' }), status: 'needs_verification' } });
                      }}
                      className="text-rose-500 hover:text-rose-700 ml-2"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-bold text-slate-800 mb-3">Verification Notes</h3>
              <textarea
                value={q.validation?.notes || ''}
                onChange={(e) => updateValidation({ notes: e.target.value })}
                placeholder="Add notes about edge cases, partial credit, or regressions..."
                className="w-full h-24 p-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            
            <button
              onClick={() => {
                updateValidation({ status: 'verified', lastVerifiedAt: new Date().toISOString() });
                handleNextUnverified();
              }}
              className="w-full py-3 bg-slate-900 hover:bg-black text-white font-bold rounded-xl transition flex justify-center items-center gap-2"
            >
              <Check className="w-4 h-4" /> Mark Verified & Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
