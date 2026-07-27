import { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, ArrowLeft, ArrowRight, Save, Trash2, Plus, CheckCircle2, 
  AlertCircle, ShieldCheck, Terminal, Layers, Scale, Sliders, HelpCircle, Eye, Settings
} from 'lucide-react';
import { 
  CompositeAssessment, Questionnaire, Category, NormalizationRule, 
  CompositeComponent, CompositeDomain, CompositeInterpretationRange, 
  VisibilitySettings, MissingDataRule, SavedCompositeTestCase, 
  CompositeApprovalRecord, CompositeVersion 
} from '../../types';
import { validateCompositeAssessment, calculateCompositeAssessment } from '../../services/compositeEngine';
import { useNavigation } from '../../components/NavigationContext';

interface CompositeBuilderWizardProps {
  compositeId: string | null; // null if creating new
  composites: CompositeAssessment[];
  questionnaires: Questionnaire[];
  onSave: (updatedComposite: CompositeAssessment, approvalComment?: string) => void;
  onCancel: () => void;
}

const STAGES = [
  'Composite Details',
  'Select Component Scales',
  'Select Published Versions',
  'Questionnaire Ordering',
  'User Visibility Settings',
  'Normalization Rules',
  'Component Weights',
  'Composite Domains',
  'Missing-Data Rules',
  'Interpretation Ranges',
  'Validation',
  'Scoring Sandbox & Approval'
];

export function CompositeBuilderWizard({
  compositeId,
  composites,
  questionnaires,
  onSave,
  onCancel
}: CompositeBuilderWizardProps) {
  const [currentStage, setCurrentStage] = useState(0);

  // Initialize draft state
  const [draft, setDraft] = useState<CompositeAssessment>(() => {
    if (compositeId) {
      const match = composites.find(c => c.id === compositeId);
      if (match) {
        // Deep copy to prevent mutating database directly
        return JSON.parse(JSON.stringify(match));
      }
    }
    // Default initial template
    return {
      id: 'c-' + Date.now().toString(36),
      title: '',
      description: '',
      active: false,
      version: 1,
      estTime: '5 min',
      purpose: '',
      instructions: 'Please answer each prompt honestly.',
      consentText: 'I agree to participate in this evaluation and review my compiled scoring profile.',
      components: [],
      domains: [],
      scoreRanges: [
        { min: 0, max: 40, label: 'Developing Balance', message: 'You have room to develop balanced traits.', strengths: 'Strong analytical focus', challenges: 'Prone to isolation', nextSteps: 'Develop peer collaboration routines.' },
        { min: 41, max: 70, label: 'Adaptive Balance', message: 'You exhibit highly functional adaptive buffers.', strengths: 'Versatile versatility', challenges: 'Minor stress fatigue', nextSteps: 'Explicitly allocate solo deep-work hours.' },
        { min: 71, max: 100, label: 'High-Agility Catalyst', message: 'You operate at a high-agility baseline.', strengths: 'Energetic group coordination', challenges: 'Risk of burnouts', nextSteps: 'Maintain daily restoration limits.' }
      ],
      visibilitySettings: {
        showScaleNames: true,
        showScaleBoundaries: true,
        showDomains: true,
        showComponentScores: true
      },
      missingDataRule: {
        minComponentsRequired: 1,
        exclusionPolicy: 'allow_incomplete'
      }
    };
  });

  const { registerDirtyCheck } = useNavigation();
  const originalDraftRef = useRef<CompositeAssessment | null>(null);

  useEffect(() => {
    if (!originalDraftRef.current) {
      originalDraftRef.current = JSON.parse(JSON.stringify(draft));
    }
  }, [draft]);

  const hasUnsavedChanges = useMemo(() => {
    if (!originalDraftRef.current) return false;
    return JSON.stringify(draft) !== JSON.stringify(originalDraftRef.current);
  }, [draft]);

  useEffect(() => {
    return registerDirtyCheck('composite-builder', () => {
      return hasUnsavedChanges ? "You have unsaved composite configuration changes. Are you sure you want to discard them?" : null;
    });
  }, [hasUnsavedChanges, registerDirtyCheck]);

  // Sandbox testing states
  const [sandboxAnswers, setSandboxAnswers] = useState<Record<string, string>>({});
  const [sandboxTraceOpen, setSandboxTraceOpen] = useState(false);
  const [approvalComment, setApprovalComment] = useState('Configuration verified. Ready to activate.');

  // Group all questions for sandbox preview
  const sandboxQuestions = useMemo(() => {
    return draft.components.flatMap(comp => {
      const qObj = questionnaires.find(q => q.id === comp.scaleId);
      if (!qObj) return [];
      return qObj.questions.map(q => ({
        ...q,
        scaleTitle: qObj.title
      }));
    });
  }, [draft.components, questionnaires]);

  // Run scoring preview for sandbox
  const sandboxResult = useMemo(() => {
    if (sandboxQuestions.length === 0) return null;
    return calculateCompositeAssessment(draft, questionnaires, sandboxAnswers);
  }, [draft, questionnaires, sandboxAnswers, sandboxQuestions]);

  // Handle stage validations before continuing
  const validation = useMemo(() => {
    return validateCompositeAssessment(draft, questionnaires);
  }, [draft, questionnaires]);

  const updateDraft = (updater: (prev: CompositeAssessment) => void) => {
    setDraft(prev => {
      const next = { ...prev };
      updater(next);
      return next;
    });
  };

  const handleNext = () => {
    if (currentStage < STAGES.length - 1) {
      setCurrentStage(prev => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStage > 0) {
      setCurrentStage(prev => prev - 1);
    }
  };

  const handleAddComponent = (scaleId: string) => {
    const scale = questionnaires.find(q => q.id === scaleId);
    if (!scale) return;

    // Check if already exists
    if (draft.components.some(c => c.scaleId === scaleId)) return;

    const newComp: CompositeComponent = {
      scaleId,
      scaleVersion: scale.version,
      weight: 1.0,
      normalization: {
        method: 'min_max',
        minScore: 0,
        maxScore: scale.questions.reduce((sum, q) => sum + Math.max(...q.options.map(o => o.score)), 0),
        direction: 'positive',
        sourceOutput: 'raw',
        version: 1
      }
    };

    updateDraft(prev => {
      prev.components.push(newComp);
    });
  };

  const handleRemoveComponent = (scaleId: string) => {
    updateDraft(prev => {
      prev.components = prev.components.filter(c => c.scaleId !== scaleId);
      // Clean up domains referencing this
      prev.domains.forEach(d => {
        d.componentScaleIds = d.componentScaleIds.filter(id => id !== scaleId);
      });
      prev.domains = prev.domains.filter(d => d.componentScaleIds.length > 0);
    });
  };

  const handleAddDomain = () => {
    const newDom: CompositeDomain = {
      id: 'dom-' + Date.now().toString(36),
      name: 'New Composite Domain',
      description: 'Groups related constituent scales.',
      componentScaleIds: []
    };
    updateDraft(prev => {
      prev.domains.push(newDom);
    });
  };

  const handleRemoveDomain = (idx: number) => {
    updateDraft(prev => {
      prev.domains.splice(idx, 1);
    });
  };

  const handleAddInterpretationRange = () => {
    const newRange: CompositeInterpretationRange = {
      min: 0,
      max: 100,
      label: 'New Range Insight',
      message: 'Write description details here.',
      strengths: 'List core strengths.',
      challenges: 'List possible challenges.',
      nextSteps: 'List recommendations.'
    };
    updateDraft(prev => {
      prev.scoreRanges.push(newRange);
    });
  };

  const handleRemoveRange = (idx: number) => {
    updateDraft(prev => {
      prev.scoreRanges.splice(idx, 1);
    });
  };

  const handleSaveDraft = () => {
    // Save draft or published composite
    onSave(draft, approvalComment);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 font-sans">
      {/* HEADER BAR */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-5 mb-8">
        <div>
          <button 
            onClick={onCancel}
            className="text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 transition flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Cancel Builder</span>
          </button>
          <h2 className="text-2xl font-extrabold text-slate-900 mt-2 flex items-center gap-2">
            <Settings className="w-6 h-6 text-indigo-600" />
            {compositeId ? `Modify Composite Profile: ${draft.title}` : 'Construct All-in-One Personality Profile'}
          </h2>
        </div>

        <button
          onClick={handleSaveDraft}
          disabled={!validation.valid}
          className={`px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition cursor-pointer ${
            validation.valid
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-100'
              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
          }`}
        >
          <Save className="w-4 h-4" />
          <span>Save & Activate Suite</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* LEFT RAIL: PROGRESS PATH */}
        <div className="space-y-1">
          <span className="text-[10px] uppercase font-extrabold tracking-widest text-slate-400 block mb-3 pl-3">
            Builder Stages
          </span>
          {STAGES.map((stage, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentStage(idx)}
              className={`w-full text-left py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                currentStage === idx
                  ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-100'
                  : 'hover:bg-slate-100 text-slate-600'
              }`}
            >
              <span>{idx + 1}. {stage}</span>
              {idx === 10 && !validation.valid && (
                <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
              )}
            </button>
          ))}
        </div>

        {/* RIGHT AREA: STAGE EDITOR PANELS */}
        <div className="lg:col-span-3 bg-white/60 border border-white/60 shadow-sm backdrop-blur-xl rounded-3xl p-6 sm:p-8 flex flex-col justify-between min-h-[500px]">
          <div>
            <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-6">
              <h3 className="font-extrabold text-slate-800 text-base uppercase tracking-wider">
                Stage {currentStage + 1} of {STAGES.length}: {STAGES[currentStage]}
              </h3>
              <span className="text-xs text-indigo-600 font-bold bg-indigo-50 px-2.5 py-1 rounded-md">
                Active Config Node
              </span>
            </div>

            {/* STAGE 1: COMPOSITE DETAILS */}
            {currentStage === 0 && (
              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Composite Title</label>
                  <input 
                    type="text"
                    value={draft.title}
                    onChange={e => updateDraft(p => { p.title = e.target.value; })}
                    placeholder="e.g. Executive Leadership & Adaptability Profile (Demo Composite)"
                    className="w-full p-3 rounded-xl border border-slate-200 focus:outline-indigo-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Directory Description</label>
                  <textarea 
                    value={draft.description}
                    onChange={e => updateDraft(p => { p.description = e.target.value; })}
                    placeholder="A brief high-level overview explaining what psychological traits this combines and why..."
                    rows={3}
                    className="w-full p-3 rounded-xl border border-slate-200 focus:outline-indigo-500 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Estimated Duration</label>
                    <input 
                      type="text"
                      value={draft.estTime}
                      onChange={e => updateDraft(p => { p.estTime = e.target.value; })}
                      placeholder="e.g. 5-7 min"
                      className="w-full p-3 rounded-xl border border-slate-200 focus:outline-indigo-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Primary Intent/Purpose</label>
                    <input 
                      type="text"
                      value={draft.purpose}
                      onChange={e => updateDraft(p => { p.purpose = e.target.value; })}
                      placeholder="e.g. Strategic Agility and Team Fit Benchmarking"
                      className="w-full p-3 rounded-xl border border-slate-200 focus:outline-indigo-500 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Detailed Intro Instructions</label>
                  <textarea 
                    value={draft.instructions}
                    onChange={e => updateDraft(p => { p.instructions = e.target.value; })}
                    placeholder="Provide onboarding guidelines for the user before beginning..."
                    rows={2}
                    className="w-full p-3 rounded-xl border border-slate-200 focus:outline-indigo-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Consent / Disclaimer Text</label>
                  <textarea 
                    value={draft.consentText}
                    onChange={e => updateDraft(p => { p.consentText = e.target.value; })}
                    placeholder="Enter medical disclosure or user consent specifications..."
                    rows={2}
                    className="w-full p-3 rounded-xl border border-slate-200 focus:outline-indigo-500 text-sm"
                  />
                </div>

                {/* Access Policy and Retake Configuration for Composites */}
                <div className="border-t border-slate-200/50 pt-5 space-y-4">
                  <h4 className="font-bold text-sm text-slate-800">Composite Access & Retakes Policy</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Access permissions policy</label>
                      <select
                        value={draft.accessPolicy || 'guest_allowed'}
                        onChange={e => updateDraft(p => { p.accessPolicy = e.target.value as any; })}
                        className="w-full p-3 rounded-xl border border-slate-200 focus:outline-indigo-500 text-sm font-semibold"
                      >
                        <option value="guest_allowed">Guest Allowed (No Account Required)</option>
                        <option value="account_required">Account Required Before Starting</option>
                        <option value="account_required_results">Account Required Before Viewing Detailed Results</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Attempt selection rule</label>
                      <select
                        value={draft.retakePolicy?.attemptSelectionRule || 'latest'}
                        onChange={e => updateDraft(p => { 
                          if (!p.retakePolicy) p.retakePolicy = { allowRetake: true, minIntervalDays: 0, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' };
                          p.retakePolicy.attemptSelectionRule = e.target.value as any; 
                        })}
                        className="w-full p-3 rounded-xl border border-slate-200 focus:outline-indigo-500 text-sm font-semibold"
                      >
                        <option value="latest">Latest Completed Attempt</option>
                        <option value="highest">Highest Score Attempt</option>
                        <option value="lowest">Lowest Score Attempt</option>
                        <option value="average">Average of All Valid Attempts</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700 text-xs">Allow Profile Retakes</span>
                      <input
                        type="checkbox"
                        checked={draft.retakePolicy?.allowRetake !== false}
                        onChange={e => updateDraft(p => {
                          if (!p.retakePolicy) p.retakePolicy = { allowRetake: true, minIntervalDays: 0, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' };
                          p.retakePolicy.allowRetake = e.target.checked;
                        })}
                        className="w-4.5 h-4.5 rounded border-slate-300 text-indigo-600"
                      />
                    </div>
                    {(draft.retakePolicy?.allowRetake !== false) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Minimum Retake Delay (Days)</label>
                          <input
                            type="number"
                            value={draft.retakePolicy?.minIntervalDays || 0}
                            onChange={e => updateDraft(p => {
                              if (!p.retakePolicy) p.retakePolicy = { allowRetake: true, minIntervalDays: 0, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' };
                              p.retakePolicy.minIntervalDays = Math.max(0, parseInt(e.target.value) || 0);
                            })}
                            className="w-full p-2.5 rounded-lg border border-slate-200 text-xs"
                            min="0"
                          />
                        </div>
                        <div className="flex items-center justify-between pt-5">
                          <span className="font-semibold text-slate-600 text-xs">Keep Historic Attempts Visible</span>
                          <input
                            type="checkbox"
                            checked={draft.retakePolicy?.multipleAttemptsVisible !== false}
                            onChange={e => updateDraft(p => {
                              if (!p.retakePolicy) p.retakePolicy = { allowRetake: true, minIntervalDays: 0, multipleAttemptsVisible: true, attemptSelectionRule: 'latest' };
                              p.retakePolicy.multipleAttemptsVisible = e.target.checked;
                            })}
                            className="w-4 h-4 rounded text-indigo-600"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 2: SELECT COMPONENT SCALES */}
            {currentStage === 1 && (
              <div className="space-y-4">
                <span className="text-xs text-slate-500 block mb-2">
                  Select two or more independently configured, published scales from the database catalog to combine.
                </span>
                <div className="grid grid-cols-1 gap-3">
                  {questionnaires.map(scale => {
                    const isAdded = draft.components.some(c => c.scaleId === scale.id);
                    return (
                      <div key={scale.id} className="bg-slate-50 p-4 border border-slate-100 rounded-2xl flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-slate-800 text-sm">{scale.title}</h4>
                          <span className="text-[10px] text-slate-400 block font-mono">ID: {scale.id} • v{scale.version} • {scale.questions.length} prompts</span>
                        </div>
                        <button
                          onClick={() => isAdded ? handleRemoveComponent(scale.id) : handleAddComponent(scale.id)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            isAdded
                              ? 'bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100'
                              : 'bg-indigo-50 text-indigo-600 border border-indigo-200 hover:bg-indigo-100'
                          }`}
                        >
                          {isAdded ? 'Exclude Scale' : 'Include Scale'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STAGE 3: SELECT PUBLISHED VERSIONS */}
            {currentStage === 2 && (
              <div className="space-y-4">
                <span className="text-xs text-slate-500 block">
                  Lock each component scale to a specific published version. Historical user calculations will remain anchored to this reference snapshot.
                </span>
                {draft.components.map((comp, idx) => {
                  const scale = questionnaires.find(q => q.id === comp.scaleId);
                  return (
                    <div key={comp.scaleId} className="bg-slate-50 p-4 rounded-xl border border-slate-200/50 flex justify-between items-center">
                      <div>
                        <strong className="text-slate-800 text-sm block">{scale?.title || comp.scaleId}</strong>
                        <span className="text-xs text-slate-400 font-mono">Referencing Questionnaire Target: {comp.scaleId}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-500">Locked Version:</span>
                        <select
                          value={comp.scaleVersion}
                          onChange={e => updateDraft(p => { p.components[idx].scaleVersion = Number(e.target.value); })}
                          className="bg-white p-2 rounded-lg border border-slate-200 text-xs font-mono font-bold"
                        >
                          <option value={scale?.version || 1}>v{scale?.version || 1} (Latest Published)</option>
                          <option value="1">v1</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
                {draft.components.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-6">Please complete Stage 2 to select component scales first.</p>
                )}
              </div>
            )}

            {/* STAGE 4: QUESTIONNAIRE ORDERING */}
            {currentStage === 3 && (
              <div className="space-y-4">
                <span className="text-xs text-slate-500 block mb-2">
                  Determine the sequential ordering of constituent scales in the questionnaire flow. You can optionally reorder sections.
                </span>
                <div className="space-y-2">
                  {draft.components.map((comp, idx) => {
                    const scale = questionnaires.find(q => q.id === comp.scaleId);
                    return (
                      <div key={comp.scaleId} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
                            {idx + 1}
                          </span>
                          <div>
                            <h4 className="font-bold text-slate-800 text-xs">{scale?.title || comp.scaleId}</h4>
                            <p className="text-[10px] text-slate-400">Total section prompts: {scale?.questions.length || 0}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            disabled={idx === 0}
                            onClick={() => updateDraft(p => {
                              const temp = p.components[idx];
                              p.components[idx] = p.components[idx - 1];
                              p.components[idx - 1] = temp;
                            })}
                            className="bg-white hover:bg-slate-50 p-2 rounded-lg border border-slate-200 text-slate-500 disabled:opacity-40 cursor-pointer"
                          >
                            ▲
                          </button>
                          <button
                            disabled={idx === draft.components.length - 1}
                            onClick={() => updateDraft(p => {
                              const temp = p.components[idx];
                              p.components[idx] = p.components[idx + 1];
                              p.components[idx + 1] = temp;
                            })}
                            className="bg-white hover:bg-slate-50 p-2 rounded-lg border border-slate-200 text-slate-500 disabled:opacity-40 cursor-pointer"
                          >
                            ▼
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {draft.components.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-6">Please include at least two components in Stage 2.</p>
                  )}
                </div>
              </div>
            )}

            {/* STAGE 5: USER VISIBILITY SETTINGS */}
            {currentStage === 4 && (
              <div className="space-y-4">
                <span className="text-xs text-slate-500 block mb-4">
                  Configure whether constituent scale names, score boundaries, and domain summaries are presented transparently to taking users.
                </span>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div>
                      <strong className="text-sm font-bold text-slate-800 block">Show Scale Names</strong>
                      <span className="text-xs text-slate-500">Expose individual scale titles to users during the survey.</span>
                    </div>
                    <input 
                      type="checkbox"
                      checked={draft.visibilitySettings.showScaleNames}
                      onChange={e => updateDraft(p => { p.visibilitySettings.showScaleNames = e.target.checked; })}
                      className="w-5 h-5 accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div>
                      <strong className="text-sm font-bold text-slate-800 block">Show Scale Boundaries</strong>
                      <span className="text-xs text-slate-500">Indicate the start and transitions of constituent sections.</span>
                    </div>
                    <input 
                      type="checkbox"
                      checked={draft.visibilitySettings.showScaleBoundaries}
                      onChange={e => updateDraft(p => { p.visibilitySettings.showScaleBoundaries = e.target.checked; })}
                      className="w-5 h-5 accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div>
                      <strong className="text-sm font-bold text-slate-800 block">Show Composite Domains</strong>
                      <span className="text-xs text-slate-500">Present intermediate domain scores in the final user report.</span>
                    </div>
                    <input 
                      type="checkbox"
                      checked={draft.visibilitySettings.showDomains}
                      onChange={e => updateDraft(p => { p.visibilitySettings.showDomains = e.target.checked; })}
                      className="w-5 h-5 accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div>
                      <strong className="text-sm font-bold text-slate-800 block">Show Component Scores</strong>
                      <span className="text-xs text-slate-500">Expose individual scale normalized scores (0-100) on the results page.</span>
                    </div>
                    <input 
                      type="checkbox"
                      checked={draft.visibilitySettings.showComponentScores}
                      onChange={e => updateDraft(p => { p.visibilitySettings.showComponentScores = e.target.checked; })}
                      className="w-5 h-5 accent-indigo-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 6: NORMALIZATION RULES */}
            {currentStage === 5 && (
              <div className="space-y-6">
                <span className="text-xs text-slate-500 block mb-2">
                  Establish standard scoring formulas to convert each scale's variable maximum score into a standardized 0-100 metric.
                </span>

                {draft.components.map((comp, idx) => {
                  const scale = questionnaires.find(q => q.id === comp.scaleId);
                  return (
                    <div key={comp.scaleId} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 space-y-4">
                      <div className="flex justify-between items-center border-b border-slate-200/50 pb-2">
                        <strong className="text-slate-800 text-sm block">{scale?.title || comp.scaleId}</strong>
                        <span className="text-[10px] uppercase font-bold text-indigo-600 bg-indigo-50 px-2 rounded-md font-mono">Scale Config Node</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Normalization Method</label>
                          <select
                            value={comp.normalization.method}
                            onChange={e => updateDraft(p => { p.components[idx].normalization.method = e.target.value as any; })}
                            className="w-full bg-white p-2.5 rounded-lg border border-slate-200 text-xs font-semibold"
                          >
                            <option value="min_max">Linear Min-Max (0-100)</option>
                            <option value="reverse_min_max">Reverse Linear Min-Max (Lower score → Trait)</option>
                            <option value="already_normalized">Expose raw score directly (Pre-Normalized)</option>
                            <option value="formula">Admin Safe Transformation Formula</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Score Association Direction</label>
                          <select
                            value={comp.normalization.direction}
                            onChange={e => updateDraft(p => { p.components[idx].normalization.direction = e.target.value as any; })}
                            className="w-full bg-white p-2.5 rounded-lg border border-slate-200 text-xs font-semibold"
                          >
                            <option value="positive">Positive (Higher raw is more trait intensity)</option>
                            <option value="negative">Negative (Lower raw is more trait intensity)</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Theoretical Minimum Potential</label>
                          <input 
                            type="number"
                            value={comp.normalization.minScore}
                            onChange={e => updateDraft(p => { p.components[idx].normalization.minScore = Number(e.target.value); })}
                            className="w-full p-2 rounded-lg border border-slate-200 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Theoretical Maximum Potential</label>
                          <input 
                            type="number"
                            value={comp.normalization.maxScore}
                            onChange={e => updateDraft(p => { p.components[idx].normalization.maxScore = Number(e.target.value); })}
                            className="w-full p-2 rounded-lg border border-slate-200 bg-white"
                          />
                        </div>
                      </div>

                      {comp.normalization.method === 'formula' && (
                        <div className="text-xs">
                          <label className="block font-bold text-slate-500 uppercase mb-1">Custom Safe Scoring Formula</label>
                          <input 
                            type="text"
                            value={comp.normalization.customFormula || ''}
                            onChange={e => updateDraft(p => { p.components[idx].normalization.customFormula = e.target.value; })}
                            placeholder="e.g. (raw - min) * 100 / (max - min)"
                            className="w-full p-2.5 rounded-lg border border-slate-200 font-mono bg-white text-xs"
                          />
                          <span className="text-[10px] text-slate-400 block mt-1">Available variable tokens: <strong className="font-mono text-indigo-500">raw</strong>, <strong className="font-mono text-indigo-500">min</strong>, <strong className="font-mono text-indigo-500">max</strong>. Simple math operators (+, -, *, /) and parens supported.</span>
                        </div>
                      )}
                    </div>
                  );
                })}
                {draft.components.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-6">Include component scales first in Stage 2.</p>
                )}
              </div>
            )}

            {/* STAGE 7: COMPONENT WEIGHTS */}
            {currentStage === 6 && (
              <div className="space-y-4">
                <span className="text-xs text-slate-500 block mb-2">
                  Assign proportional relative weights to each scale. These contribute directly to the aggregate Composite score average calculation.
                </span>

                {draft.components.map((comp, idx) => {
                  const scale = questionnaires.find(q => q.id === comp.scaleId);
                  return (
                    <div key={comp.scaleId} className="bg-slate-50 p-4 rounded-xl border border-slate-200/50 flex justify-between items-center text-xs">
                      <div>
                        <strong className="text-slate-800 text-sm block">{scale?.title || comp.scaleId}</strong>
                        <span className="text-slate-400">Section Weight multiplier</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input 
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={comp.weight}
                          onChange={e => updateDraft(p => { p.components[idx].weight = Number(e.target.value); })}
                          className="w-20 p-2 text-center rounded-lg border border-slate-200 text-xs font-bold"
                        />
                        <span className="text-slate-400">x</span>
                      </div>
                    </div>
                  );
                })}
                {draft.components.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-6">Include component scales first in Stage 2.</p>
                )}
              </div>
            )}

            {/* STAGE 8: COMPOSITE DOMAINS */}
            {currentStage === 7 && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-slate-500 block">
                    Define distinct scoring domains (e.g., Interpersonal, Emotional, Cognitive) and assign which scale(s) contribute to them.
                  </span>
                  <button
                    onClick={handleAddDomain}
                    className="px-3.5 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Domain</span>
                  </button>
                </div>

                <div className="space-y-4 text-xs">
                  {draft.domains.map((dom, idx) => (
                    <div key={dom.id} className="bg-slate-50 p-4 border border-slate-100 rounded-2xl relative">
                      <button 
                        onClick={() => handleRemoveDomain(idx)}
                        className="absolute top-4 right-4 text-rose-500 hover:text-rose-700 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="grid grid-cols-1 gap-3 pr-8 mb-4">
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Domain Name</label>
                          <input 
                            type="text"
                            value={dom.name}
                            onChange={e => updateDraft(p => { p.domains[idx].name = e.target.value; })}
                            className="w-full bg-white p-2.5 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Domain Description</label>
                          <textarea 
                            value={dom.description}
                            onChange={e => updateDraft(p => { p.domains[idx].description = e.target.value; })}
                            rows={2}
                            className="w-full bg-white p-2.5 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-500 uppercase mb-1.5">Assign Member Component Scales</label>
                        <div className="flex flex-wrap gap-2">
                          {draft.components.map(comp => {
                            const scale = questionnaires.find(q => q.id === comp.scaleId);
                            const isMember = dom.componentScaleIds.includes(comp.scaleId);
                            return (
                              <button
                                key={comp.scaleId}
                                onClick={() => {
                                  updateDraft(p => {
                                    if (isMember) {
                                      p.domains[idx].componentScaleIds = p.domains[idx].componentScaleIds.filter(id => id !== comp.scaleId);
                                    } else {
                                      p.domains[idx].componentScaleIds.push(comp.scaleId);
                                    }
                                  });
                                }}
                                className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition cursor-pointer ${
                                  isMember
                                    ? 'bg-indigo-600 border-indigo-600 text-white'
                                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                }`}
                              >
                                {scale?.title?.substring(0, 30)}...
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  {draft.domains.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-6">No custom domains configured for this composite. Scores will fall back to overall average only.</p>
                  )}
                </div>
              </div>
            )}

            {/* STAGE 9: MISSING-DATA RULES */}
            {currentStage === 8 && (
              <div className="space-y-4">
                <span className="text-xs text-slate-500 block mb-4">
                  Define data-integrity policies regarding how the engine handles uncompleted or skipped constituent scales.
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs bg-slate-50 border border-slate-100 rounded-2xl p-6">
                  <div>
                    <label className="block font-bold text-slate-500 uppercase mb-1.5">Minimum Required Component Count</label>
                    <select
                      value={draft.missingDataRule.minComponentsRequired}
                      onChange={e => updateDraft(p => { p.missingDataRule.minComponentsRequired = Number(e.target.value); })}
                      className="w-full bg-white p-2.5 border border-slate-200 rounded-lg text-xs font-semibold"
                    >
                      <option value="1">At least 1 valid component</option>
                      {draft.components.length >= 2 && <option value="2">At least 2 valid components</option>}
                      {draft.components.length >= 3 && <option value="3">At least 3 valid components</option>}
                      <option value={draft.components.length}>Require ALL component scales ({draft.components.length})</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-500 uppercase mb-1.5">Exclusion Policy</label>
                    <select
                      value={draft.missingDataRule.exclusionPolicy}
                      onChange={e => updateDraft(p => { p.missingDataRule.exclusionPolicy = e.target.value as any; })}
                      className="w-full bg-white p-2.5 border border-slate-200 rounded-lg text-xs font-semibold"
                    >
                      <option value="allow_incomplete">Allow incomplete runs (score completed parts only)</option>
                      <option value="exclude_incomplete">Strict validation (fail completely if scales omitted)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 10: INTERPRETATION RANGES */}
            {currentStage === 9 && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-slate-500 block">
                    Configure scoring range interpretation bands for the aggregate 0-100 overall composite score.
                  </span>
                  <button
                    onClick={handleAddInterpretationRange}
                    className="px-3.5 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Range Band</span>
                  </button>
                </div>

                <div className="space-y-4 text-xs">
                  {draft.scoreRanges.map((range, idx) => (
                    <div key={idx} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl relative space-y-3">
                      <button 
                        onClick={() => handleRemoveRange(idx)}
                        className="absolute top-4 right-4 text-rose-500 hover:text-rose-700 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pr-8">
                        <div>
                          <label className="block font-bold text-slate-400 uppercase mb-1">Min Boundary</label>
                          <input 
                            type="number"
                            value={range.min}
                            onChange={e => updateDraft(p => { p.scoreRanges[idx].min = Number(e.target.value); })}
                            className="w-full bg-white p-2 border border-slate-200 rounded-lg text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-400 uppercase mb-1">Max Boundary</label>
                          <input 
                            type="number"
                            value={range.max}
                            onChange={e => updateDraft(p => { p.scoreRanges[idx].max = Number(e.target.value); })}
                            className="w-full bg-white p-2 border border-slate-200 rounded-lg text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Band Label</label>
                          <input 
                            type="text"
                            value={range.label}
                            onChange={e => updateDraft(p => { p.scoreRanges[idx].label = e.target.value; })}
                            className="w-full bg-white p-2 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-500 uppercase mb-1">Core Interpretation Insight Message</label>
                        <textarea 
                          value={range.message}
                          onChange={e => updateDraft(p => { p.scoreRanges[idx].message = e.target.value; })}
                          rows={2}
                          className="w-full bg-white p-2.5 border border-slate-200 rounded-lg text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Strengths / Tendencies</label>
                          <input 
                            type="text"
                            value={range.strengths}
                            onChange={e => updateDraft(p => { p.scoreRanges[idx].strengths = e.target.value; })}
                            className="w-full bg-white p-2 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Possible Challenges</label>
                          <input 
                            type="text"
                            value={range.challenges}
                            onChange={e => updateDraft(p => { p.scoreRanges[idx].challenges = e.target.value; })}
                            className="w-full bg-white p-2 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-500 uppercase mb-1">Recommended Next Steps</label>
                          <input 
                            type="text"
                            value={range.nextSteps}
                            onChange={e => updateDraft(p => { p.scoreRanges[idx].nextSteps = e.target.value; })}
                            className="w-full bg-white p-2 border border-slate-200 rounded-lg text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  {draft.scoreRanges.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-6">Please define at least one interpretation band.</p>
                  )}
                </div>
              </div>
            )}

            {/* STAGE 11: VALIDATION SNAPSHOT */}
            {currentStage === 10 && (
              <div className="space-y-4 text-xs">
                <span className="text-xs text-slate-500 block mb-2">
                  System structural scan of the Composite configuration. Any logic bugs, overlap faults, or missing boundaries will be captured here.
                </span>

                {validation.valid ? (
                  <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex gap-3 items-start">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block mb-0.5">Validation Scan Successful!</strong>
                      No overlapping ranges, zero weight faults, or structural missing definitions found. This configuration is structurally validated.
                    </div>
                  </div>
                ) : (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl flex gap-3 items-start">
                    <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block mb-0.5">Critical Configuration Errors Block Publication</strong>
                      <ul className="list-disc pl-4 mt-2 space-y-1">
                        {validation.errors.map((err, idx) => (
                          <li key={idx}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {validation.warnings.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-2xl flex gap-3 items-start">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block mb-0.5">Scoring Gaps & Warnings Found</strong>
                      <ul className="list-disc pl-4 mt-1 space-y-1">
                        {validation.warnings.map((warn, idx) => (
                          <li key={idx}>{warn}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STAGE 12: SCORING SANDBOX & ADMIN APPROVAL */}
            {currentStage === 11 && (
              <div className="space-y-6 text-xs">
                <div className="bg-slate-900 text-slate-200 rounded-2xl p-5 border border-slate-800 space-y-4">
                  <div className="flex items-center gap-1.5 text-indigo-400">
                    <Terminal className="w-4 h-4" />
                    <span className="font-bold tracking-wider uppercase text-[10px]">Scoring Sandbox Simulator</span>
                  </div>
                  
                  <p className="text-slate-400 text-xs">
                    Input sample values for individual section prompts to inspect real-time component scoring, normalization calculations, weight additions, and range classification.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-300">
                    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 max-h-60 overflow-y-auto space-y-3">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">Prompt Simulation Deck</span>
                      {sandboxQuestions.map(q => (
                        <div key={q.id} className="border-b border-slate-700/50 pb-2">
                          <label className="block mb-1 text-[11px] leading-tight text-slate-400">({q.scaleTitle}) - {q.text}</label>
                          <select
                            value={sandboxAnswers[q.id] || ''}
                            onChange={e => setSandboxAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                            className="bg-slate-950 p-1.5 rounded-lg border border-slate-600 text-[10px] w-full"
                          >
                            <option value="">Select option...</option>
                            {q.options.map(o => (
                              <option key={o.value} value={o.value}>{o.label} (Value: {o.value}, Score: {o.score})</option>
                            ))}
                          </select>
                        </div>
                      ))}
                      {sandboxQuestions.length === 0 && (
                        <p className="text-xs text-slate-500 py-4 text-center">Include questions in Stage 2 to simulate.</p>
                      )}
                    </div>

                    <div className="bg-slate-950 rounded-xl p-4 space-y-3 flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">Sandbox Evaluation</span>
                        {sandboxResult ? (
                          <div className="space-y-2">
                            <div className="flex justify-between items-center bg-slate-900 p-2 rounded-lg border border-slate-800">
                              <span>Aggregate Composite Score</span>
                              <strong className="text-indigo-400 font-bold text-sm">{sandboxResult.compositeScore} / 100</strong>
                            </div>
                            <div className="flex justify-between items-center bg-slate-900 p-2 rounded-lg border border-slate-800">
                              <span>Classification Match</span>
                              <strong className="text-emerald-400 font-bold text-[11px]">{sandboxResult.matchedBand.label}</strong>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[10px] text-slate-500 italic">Complete entries to preview scores.</p>
                        )}
                      </div>

                      <button
                        onClick={() => setSandboxTraceOpen(!sandboxTraceOpen)}
                        className="text-[10px] text-indigo-400 font-bold hover:underline self-end cursor-pointer"
                      >
                        {sandboxTraceOpen ? 'Hide Trace Logs' : 'View Trace Logs'}
                      </button>
                    </div>
                  </div>

                  {sandboxTraceOpen && sandboxResult && (
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 max-h-40 overflow-y-auto space-y-1 text-[10px] font-mono text-slate-400">
                      {sandboxResult.calculationTrace.map((tr, idx) => (
                        <div key={idx} className="flex gap-2">
                          <span className="text-indigo-500 font-bold">[{tr.step}]</span>
                          <span>{tr.details}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* APPROVAL LOG COMMENT */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Administrator Peer Approval & Activation Notes</span>
                  </div>
                  <p className="text-slate-500 text-xs">
                    Provide permanent documentation for the audit records detailing validation parameters or screening intentions.
                  </p>
                  <textarea
                    value={approvalComment}
                    onChange={e => setApprovalComment(e.target.value)}
                    rows={2}
                    placeholder="Enter peer approval comments..."
                    className="w-full bg-white p-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* LOWER NAVIGATION CONTROL BAR */}
          <div className="flex justify-between items-center mt-8 pt-5 border-t border-slate-100">
            <button
              onClick={handleBack}
              disabled={currentStage === 0}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1 transition cursor-pointer ${
                currentStage === 0
                  ? 'text-slate-300 border border-slate-100 cursor-not-allowed'
                  : 'text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Back
            </button>

            <button
              onClick={currentStage === STAGES.length - 1 ? handleSaveDraft : handleNext}
              disabled={currentStage === 10 && !validation.valid}
              className="px-5 py-2.5 bg-slate-950 hover:bg-slate-800 disabled:opacity-40 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <span>{currentStage === STAGES.length - 1 ? 'Finalize & Publish' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
