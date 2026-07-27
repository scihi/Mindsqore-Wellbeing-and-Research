import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  Sliders, 
  HelpCircle, 
  ChevronRight, 
  ChevronLeft, 
  Save, 
  Sparkles, 
  Play,
  Layers, 
  Clock, 
  BookOpen, 
  Award,
  SlidersHorizontal,
  CheckCircle2,
  Terminal,
  Activity,
  UserCheck,
  AlertTriangle,
  Flame,
  ThumbsUp,
  RotateCcw
} from 'lucide-react';
import { BatteryValidationDashboard } from './validation/BatteryValidationDashboard';
import { QuestionVerificationMode } from './validation/QuestionVerificationMode';
import { OversightTriggerSimulator } from './validation/OversightTriggerSimulator';
import { validateBatteryPrePublish } from './validation/BatteryValidationEngine';
import { 
  TestBattery, 
  BatteryComponent, 
  Question, 
  BatteryDomain, 
  BatteryCompositeCalculation, 
  BatteryInterpretation,
  NormTable,
  BatterySession
} from '../../types';
import { runBatteryRegressionTest, calculateBatteryResults } from '../../services/batteryEngine';
import { normsDb } from '../admin/norms/normsDatabase';
import { NormDefinition } from '../admin/norms/normsTypes';
import { NormAssignmentManager } from './norms/NormAssignmentManager';
import { InterpretationBuilder } from './interpretation/InterpretationBuilder';
import { InterpretationSandbox } from './interpretation/InterpretationSandbox';

interface BatteryBuilderWizardProps {
  batteryId?: string | null;
  batteries: TestBattery[];
  onSave: (battery: TestBattery, isNew: boolean) => void;
  onCancel: () => void;
}

export function BatteryBuilderWizard({
  batteryId,
  batteries,
  onSave,
  onCancel
}: BatteryBuilderWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [sandboxTrace, setSandboxTrace] = useState<string[]>([]);
  const [sandboxResult, setSandboxResult] = useState<any>(null);
  const [isVerificationMode, setIsVerificationMode] = useState(false);
  const [verificationTarget, setVerificationTarget] = useState<{compId: string, qId: string} | undefined>();

  // Core state for battery details matching TestBattery
  const [battery, setBattery] = useState<TestBattery>(() => {
    const existing = batteryId ? batteries.find(b => b.id === batteryId) : null;
    if (existing) return { ...existing };
    return {
      id: `bat-${Date.now()}`,
      title: 'New Cognitive Assessment Battery',
      abbreviation: 'CAB',
      category: 'cognitive',
      description: 'A multi-dimensional evaluation of immediate recall, executive speeds, and creative thinking.',
      purpose: 'Evaluate core memory thresholds and Divergent thinking output.',
      intendedPopulation: 'Adults 18+',
      ageRange: '18-80',
      instructions: 'Complete all subtests sequentially. Take recommended breaks.',
      estTime: '20 minutes',
      referenceInfo: 'Standard neurocognitive assessment criteria.',
      administrationRequirements: 'Quiet environment, headphones recommended.',
      active: false,
      version: 1,
      isArchived: false,
      disclaimer: 'This assessment is a self-administered developmental screening tool. It does not constitute diagnostic, psychological, or intelligence testing.',
      components: [
        {
          id: `comp-mem-${Date.now()}`,
          title: 'Immediate recall span',
          description: 'Measure instant digital span retention.',
          instructions: 'Type the exact numbers shown in order.',
          type: 'cognitive_accuracy',
          questions: [
            {
              id: 'q-mem-1',
              text: 'Reconstruct sequence: 4 - 8 - 2 - 9',
              type: 'numeric_input',
              options: []
            },
            {
              id: 'q-mem-2',
              text: 'Reconstruct sequence: 3 - 7 - 1 - 5 - 8',
              type: 'numeric_input',
              options: []
            }
          ],
          randomizeItems: false,
      randomizeOptions: false,
          allowPause: true,
          breakAfterSeconds: 15,
          timeLimitSeconds: 120,
          warningThresholdSeconds: 30
        }
      ],
      domains: [
        {
          id: `dom-wm-${Date.now()}`,
          name: 'Working Memory',
          description: 'Immediate recall and digit consolidation.',
          componentWeights: {}
        }
      ],
      compositeCalculations: [
        {
          id: `formula-${Date.now()}`,
          name: 'Overall Cognitive Index',
          formula: 'AVG(COMPONENTS)',
          isIQRefLabelAllowed: false,
          normTableId: ''
        }
      ],
      interpretationRules: [
        {
          id: `rule-1-${Date.now()}`,
          compositeId: '',
          minScore: 0,
          maxScore: 40,
          title: 'Standard Attentional Support Needs',
          summary: 'Attentional spans indicate moderate pacing requirements.',
          message: 'Pacing metrics indicate deliberate and systematic attention pathways.',
          strengths: 'Analytical pacing, procedural task management.',
          limitations: 'Decreased executive speed under strict clock pressure.',
          nextSteps: 'Practice spaced memory intervals and low-pressure digital span tasks.'
        },
        {
          id: `rule-2-${Date.now()}`,
          compositeId: '',
          minScore: 41,
          maxScore: 100,
          title: 'Optimal Attentional Consolidation',
          summary: 'Cognitive retention represents solid working memory capacity.',
          message: 'Your consolidation strategies indicate rapid digit recall and resilient focus.',
          strengths: 'High attention capacity, resilient processing accuracy.',
          limitations: 'May over-focus on details during timed scenario changes.',
          nextSteps: 'Engage with dual N-back practices and divergent mental tasks.'
        }
      ],
      visibilitySettings: {
        showComponentNames: true,
        showSectionBoundaries: true,
        showProgressBySection: true,
        showProgressByItem: true,
        showTimeRemaining: true,
        showBreaks: true
      }
    } as any;
  });

  const updateBatteryField = (field: keyof TestBattery, value: any) => {
    setBattery(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddComponent = () => {
    const newComp: BatteryComponent = {
      id: `comp-${Date.now()}`,
      title: 'New Subtest Component',
      description: 'Describe what cognitive or creative skill this component evaluates.',
      instructions: 'Provide directions for the test taker.',
      type: 'timed_cognitive_task',
      questions: [
        {
          id: `q-${Date.now()}`,
          text: 'Sample multiple choice question?',
          type: 'multiple_choice',
          required: true,
          options: [
            { value: '1', label: 'Option A', score: 100 },
            { value: '2', label: 'Option B', score: 0 }
          ]
        }
      ],
      randomizeItems: false,
      randomizeOptions: false,
      allowPause: true,
      breakAfterSeconds: 15,
      timeLimitSeconds: 120,
      warningThresholdSeconds: 30
    };

    setBattery(prev => ({
      ...prev,
      components: [...prev.components, newComp]
    }));
  };

  const handleDeleteComponent = (id: string) => {
    setBattery(prev => ({
      ...prev,
      components: prev.components.filter(c => c.id !== id)
    }));
  };

  const updateComponentField = (id: string, field: keyof BatteryComponent, value: any) => {
    setBattery(prev => ({
      ...prev,
      components: (prev.components || []).map(c => c.id === id ? { ...c, [field]: value } : c)
    }));
  };

  const handleAddQuestion = (compId: string) => {
    const newQ: Question = {
      id: `q-${Date.now()}`,
      text: 'Sample Item Question?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: '1', label: 'Choice A', score: 100 },
        { value: '2', label: 'Choice B', score: 0 }
      ]
    };

    setBattery(prev => ({
      ...prev,
      components: (prev.components || []).map(c => {
        if (c.id === compId) {
          return {
            ...c,
            questions: [...(c.questions || []), newQ]
          };
        }
        return c;
      })
    }));
  };

  const handleDeleteQuestion = (compId: string, qId: string) => {
    setBattery(prev => ({
      ...prev,
      components: (prev.components || []).map(c => {
        if (c.id === compId) {
          return {
            ...c,
            questions: (c.questions || []).filter(q => q.id !== qId)
          };
        }
        return c;
      })
    }));
  };

  const updateQuestionField = (compId: string, qId: string, field: keyof Question, value: any) => {
    setBattery(prev => ({
      ...prev,
      components: (prev.components || []).map(c => {
        if (c.id === compId) {
          return {
            ...c,
            questions: (c.questions || []).map(q => {
              if (q.id === qId) {
                const updated = { ...q, [field]: value };
                if (field !== 'validation') {
                  updated.validation = {
                    ...(updated.validation || {}),
                    status: 'needs_verification'
                  };
                }
                return updated;
              }
              return q;
            })
          };
        }
        return c;
      })
    }));
  };

  const updateQuestionBatch = (compId: string, qId: string, updates: Partial<Question>) => {
    setBattery(prev => ({
      ...prev,
      components: (prev.components || []).map(c => {
        if (c.id === compId) {
          return {
            ...c,
            questions: (c.questions || []).map(q => {
              if (q.id === qId) {
                const updated = { ...q, ...updates };
                if (Object.keys(updates).some(k => k !== 'validation')) {
                  updated.validation = {
                    ...(updated.validation || {}),
                    status: 'needs_verification'
                  };
                }
                return updated;
              }
              return q;
            })
          };
        }
        return c;
      })
    }));
  };

  const handleAddDomain = () => {
    const newDom: BatteryDomain = {
      id: `dom-${Date.now()}`,
      name: 'Executive Speed',
      description: 'Rapid spatial decision making.',
      componentWeights: {},
      minComponentsRequired: 1,
      missingComponentPolicy: 'average'
    };

    setBattery(prev => ({
      ...prev,
      domains: [...prev.domains, newDom]
    }));
  };

  const updateDomainField = (id: string, field: keyof BatteryDomain, value: any) => {
    setBattery(prev => ({
      ...prev,
      domains: (prev.domains || []).map(d => d.id === id ? { ...d, [field]: value } : d)
    }));
  };

  const handleAddFormula = () => {
    const newFormula: BatteryCompositeCalculation = {
      id: `formula-${Date.now()}`,
      name: 'Alternate Index',
      formula: 'average',
      domainWeights: {}
    };

    setBattery(prev => ({
      ...prev,
      compositeCalculations: [...prev.compositeCalculations, newFormula]
    }));
  };

  const updateFormulaField = (id: string, field: keyof BatteryCompositeCalculation, value: any) => {
    setBattery(prev => ({
      ...prev,
      compositeCalculations: (prev.compositeCalculations || []).map(f => f.id === id ? { ...f, [field]: value } : f)
    }));
  };

  const handleAddInterpretationRule = () => {
    const newRule: BatteryInterpretation = {
      id: `rule-${Date.now()}`,
      minScore: 0,
      maxScore: 50,
      title: 'Attentional Support',
      summary: 'Brief description.',
      message: 'Comprehensive feedback.',
      strengths: 'List strengths.',
      limitations: 'List limitations.',
      nextSteps: 'List developmental steps.',
      visibilityRules: {
        showComponentScores: true,
        showDomainScores: true,
        showCompositeScores: true,
        showDetailedInterpretation: true
      }
    };

    setBattery(prev => ({
      ...prev,
      interpretationRules: [...prev.interpretationRules, newRule]
    }));
  };

  const updateInterpretationRuleField = (id: string, field: keyof BatteryInterpretation, value: any) => {
    setBattery(prev => ({
      ...prev,
      interpretationRules: (prev.interpretationRules || []).map(r => r.id === id ? { ...r, [field]: value } : r)
    }));
  };

  // Live Sandbox Simulation
  const handleRunSandbox = () => {
    // Generate simulated answers mapping to the battery questions
    const mockAnswers: Record<string, Record<string, { value: string; timeElapsedMs: number }>> = {};
    battery.components.forEach(comp => {
      mockAnswers[comp.id] = {};
      (comp.questions || []).forEach(q => {
        let val = '1';
        if (q.type === 'numeric_input') val = '15';
        if (q.type === 'open_text') val = 'Brilliant Divergent Idea, Alternate Creative Suggestion';
        
        mockAnswers[comp.id][q.id] = {
          value: val,
          timeElapsedMs: 12000
        };
      });
    });

    const mockSession: BatterySession = {
      id: 'mock-sandbox-sess',
      batteryId: battery.id,
      batteryVersion: battery.version,
      userId: 'sandbox-admin',
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      status: 'completed',
      randomizationSeedUsed: 'seed-sandbox',
      randomizedComponentOrder: (battery.components || []).map(c => c.id),
      randomizedItemOrderMap: {},
      randomizedOptionOrderMap: {},
      timingEvents: [],
      answers: mockAnswers,
      timeAccommodationsPercent: 0
    };

    try {
      const results = calculateBatteryResults(battery, mockSession);
      setSandboxResult(results);
      setSandboxTrace(results.calculationTrace);
    } catch (err: any) {
      setSandboxTrace([`Error evaluating scoring formulas: ${err.message}`]);
    }
  };

  const handleSaveAndPublish = () => {
    const report = validateBatteryPrePublish(battery);
    if (!report.isValid) {
      alert('Cannot publish battery. There are validation blockers. Please check the Validation tab.');
      setStep(6);
      return;
    }

    const isNew = !batteryId;
    const finalBattery = {
      ...battery,
      active: true,
      version: !isNew ? (batteries.find(b => b.id === batteryId)?.version || 1) + 1 : 1
    };
    onSave(finalBattery, isNew);
  };

  if (isVerificationMode) {
    return (
      <QuestionVerificationMode
        battery={battery}
        initialCompId={verificationTarget?.compId}
        initialQId={verificationTarget?.qId}
        onExit={() => {
          setIsVerificationMode(false);
          setVerificationTarget(undefined);
        }}
        onUpdateQuestion={updateQuestionBatch}
      />
    );
  }

  return (
    <div className="bg-white border border-slate-200/80 rounded-3xl p-8 shadow-sm space-y-8" id="battery-builder-panel">
      {/* HEADER SECTION */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Test Battery Constructor</h2>
          <p className="text-slate-500 text-sm">Design structured, multi-dimensional cognitive, creativity, and situational assessment batteries.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveAndPublish}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md transition text-sm font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4.5 h-4.5" />
            <span>Publish Version {batteryId ? (batteries.find(b => b.id === batteryId)?.version || 1) + 1 : 1}</span>
          </button>
        </div>
      </div>

      {/* STEP PROGRESS BAR */}
      <div className="grid grid-cols-5 gap-2 pb-4">
        {[
          { idx: 1, name: '1. Metadata' },
          { idx: 2, name: '2. Subtests' },
          { idx: 3, name: '3. Norm Tables' },
          { idx: 4, name: '4. Scoring & Rules' },
          { idx: 5, name: '5. Sandbox Check' },
          { idx: 6, name: '6. Validation' }
        ].map(s => (
          <button
            key={s.idx}
            onClick={() => setStep(s.idx)}
            className={`py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
              step === s.idx 
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-sm' 
                : 'bg-white text-slate-400 border-slate-200'
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      {/* STEP CONTENT 1: METADATA */}
      {step === 1 && (
        <div className="space-y-6">
          <h3 className="font-extrabold text-slate-800 text-lg">Step 1: Core Battery Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Title</label>
              <input
                type="text"
                value={battery.title}
                onChange={(e) => updateBatteryField('title', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700 font-medium"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Abbreviation</label>
              <input
                type="text"
                value={battery.abbreviation}
                onChange={(e) => updateBatteryField('abbreviation', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700 font-semibold"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Category</label>
              <select
                value={battery.category}
                onChange={(e) => updateBatteryField('category', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700 font-semibold"
              >
                <option value="Cognitive Abilities">Cognitive Abilities</option>
                <option value="Intelligence-Related Skills">Intelligence-Related Skills</option>
                <option value="Creativity">Creativity</option>
                <option value="Social Understanding">Social Understanding</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase">Description</label>
            <textarea
              rows={3}
              value={battery.description}
              onChange={(e) => updateBatteryField('description', e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Intended Population</label>
              <input
                type="text"
                value={battery.intendedPopulation}
                onChange={(e) => updateBatteryField('intendedPopulation', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase">Age Range</label>
              <input
                type="text"
                value={battery.ageRange}
                onChange={(e) => updateBatteryField('ageRange', e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 uppercase">Interpretation Pre-Assessment Disclaimers</label>
            <textarea
              rows={2}
              value={battery.disclaimer}
              onChange={(e) => updateBatteryField('disclaimer', e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700"
            />
          </div>

          <div className="border-t border-slate-200/80 pt-4 space-y-3">
            <h4 className="text-xs font-black uppercase text-indigo-700 tracking-wider">Normative Constants & IQ Standardization Engine</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Population Mean (μ)</label>
                <input
                  type="number"
                  step="0.01"
                  value={battery.normMean ?? 18.50}
                  onChange={(e) => updateBatteryField('normMean', parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Population SD (σ)</label>
                <input
                  type="number"
                  step="0.01"
                  value={battery.normSd ?? 5.20}
                  onChange={(e) => updateBatteryField('normSd', parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Standard IQ Mean</label>
                <input
                  type="number"
                  value={battery.iqMean ?? 100}
                  onChange={(e) => updateBatteryField('iqMean', parseFloat(e.target.value) || 100)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Standard IQ SD</label>
                <input
                  type="number"
                  value={battery.iqSd ?? 15}
                  onChange={(e) => updateBatteryField('iqSd', parseFloat(e.target.value) || 15)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP CONTENT 2: SUBTEST COMPONENTS */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-slate-800 text-lg">Step 2: Subtests Assembly ({battery.components.length})</h3>
            <button
              onClick={handleAddComponent}
              className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl transition text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Component Subtest
            </button>
          </div>

          <div className="space-y-8">
            {(battery.components || []).map((comp, compIdx) => (
              <div key={comp.id} className="border border-slate-200/80 rounded-2xl p-6 bg-slate-50/40 relative space-y-4">
                <button
                  onClick={() => handleDeleteComponent(comp.id)}
                  className="absolute top-4 right-4 p-2 text-rose-500 hover:text-rose-700 rounded-xl transition cursor-pointer"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>

                <h4 className="font-black text-slate-800 text-sm">Subtest #{compIdx + 1}: {comp.title || 'New Subtest'}</h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Title</label>
                    <input
                      type="text"
                      value={comp.title}
                      onChange={(e) => updateComponentField(comp.id, 'title', e.target.value)}
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700 text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Subtest Type</label>
                    <select
                      value={comp.type}
                      onChange={(e) => updateComponentField(comp.id, 'type', e.target.value)}
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700 text-sm font-semibold"
                    >
                      <option value="cognitive_speed">Cognitive Speed</option>
                      <option value="cognitive_accuracy">Cognitive Accuracy</option>
                      <option value="creativity_prompt">Creativity Divergent Thinking</option>
                      <option value="situational_judgment">Situational Judgment Scenarios</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Time Limit (Seconds)</label>
                    <input
                      type="number"
                      value={comp.timeLimitSeconds || 0}
                      onChange={(e) => updateComponentField(comp.id, 'timeLimitSeconds', parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700 text-sm font-semibold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Break Timer (Seconds)</label>
                    <input
                      type="number"
                      value={comp.breakAfterSeconds || 0}
                      onChange={(e) => updateComponentField(comp.id, 'breakAfterSeconds', parseInt(e.target.value) || 0)}
                      className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none text-slate-700 text-sm font-semibold"
                    />
                  </div>
                  <div className="flex items-center gap-3 mt-5">
                    <input
                      type="checkbox"
                      id={`allow-pause-${comp.id}`}
                      checked={comp.allowPause}
                      onChange={(e) => updateComponentField(comp.id, 'allowPause', e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                    />
                    <label htmlFor={`allow-pause-${comp.id}`} className="text-xs font-semibold text-slate-500 cursor-pointer select-none">
                      Allow Pause State
                    </label>
                  </div>
                </div>

                {/* Subtest Items */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <h5 className="text-[11px] font-bold text-slate-400 uppercase">Screener Items ({comp.questions?.length || 0})</h5>
                    <button
                      onClick={() => handleAddQuestion(comp.id)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Item
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(comp.questions || []).map((q, qIdx) => (
                      <div key={q.id} className="bg-white border border-slate-100 rounded-xl p-4 flex gap-4 items-start relative">
                        <span className="text-[10px] font-bold text-slate-300 font-mono">Q{qIdx + 1}</span>
                        <div className="flex-1 space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={q.text}
                              onChange={(e) => updateQuestionField(comp.id, q.id, 'text', e.target.value)}
                              placeholder="Type prompt or question text here..."
                              className="w-full px-3 py-1.5 bg-slate-50/50 border border-slate-150 rounded-lg focus:border-indigo-500 outline-none text-sm font-medium"
                            />
                            <input
                              type="text"
                              value={q.variableName || ''}
                              onChange={(e) => updateQuestionField(comp.id, q.id, 'variableName', e.target.value)}
                              placeholder="Variable Name (e.g. mscib_gf_1)"
                              className="w-full px-3 py-1.5 bg-slate-50/50 border border-slate-150 rounded-lg focus:border-indigo-500 outline-none text-xs font-mono"
                            />
                          </div>
                          <div className="flex flex-wrap gap-3 items-center">
                            <select
                               value={q.type}
                               onChange={(e) => updateQuestionField(comp.id, q.id, 'type', e.target.value)}
                               className="px-2 py-1 bg-slate-50 border border-slate-150 rounded-lg text-xs font-semibold outline-none"
                            >
                               <option value="multiple_choice">Multiple Choice</option>
                               <option value="likert">Likert Scale</option>
                               <option value="numeric_input">Numeric Input</option>
                               <option value="open_text">Open Text</option>
                            </select>

                            <select
                               value={q.sphereTag || ''}
                               onChange={(e) => updateQuestionField(comp.id, q.id, 'sphereTag', e.target.value)}
                               className="px-2 py-1 bg-slate-50 border border-slate-150 rounded-lg text-xs outline-none"
                            >
                               <option value="">-- Select Sphere Tag --</option>
                               <option value="Fluid_Reasoning">Fluid Reasoning (Gf)</option>
                               <option value="Crystallized_Intelligence">Crystallized Verbal Intelligence (Gc)</option>
                               <option value="Executive_Control_Working_Memory">Executive Control / Working Memory (Gwm)</option>
                               <option value="Emotional_Intelligence">Trait Emotional Intelligence (Geq)</option>
                            </select>

                            {q.type === 'multiple_choice' && (
                              <input
                                type="text"
                                value={q.correctAnswerKey || ''}
                                onChange={(e) => updateQuestionField(comp.id, q.id, 'correctAnswerKey', e.target.value)}
                                placeholder="Correct Key (e.g. 127)"
                                className="px-2 py-1 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-800 outline-none w-36"
                              />
                            )}

                            {q.type === 'likert' && (
                              <label className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={!!q.isReverseCoded}
                                  onChange={(e) => updateQuestionField(comp.id, q.id, 'isReverseCoded', e.target.checked)}
                                  className="rounded text-amber-600 focus:ring-amber-500"
                                />
                                <span>Reverse Coded (6 - Score)</span>
                              </label>
                            )}

                            <select
                               value={q.humanReviewRule || 'default'}
                               onChange={(e) => updateQuestionField(comp.id, q.id, 'humanReviewRule', e.target.value)}
                               className="px-2 py-1 bg-slate-50 border border-slate-150 rounded-lg text-xs outline-none ml-auto"
                            >
                               <option value="default">Default Review Policy</option>
                               <option value="always">Always Review</option>
                               <option value="fail_only">Review on Failure/Invalid</option>
                               <option value="open_ended">Review Open-ended</option>
                               <option value="never_if_valid">Never if Valid</option>
                            </select>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteQuestion(comp.id, q.id)}
                          className="text-rose-500 hover:text-rose-700 p-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STEP CONTENT 3: NORM TABLES */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-extrabold text-slate-800 text-lg">Step 3: Population Normative Tables</h3>
              <p className="text-slate-400 text-sm">Assign published normative data for score standardization.</p>
            </div>
          </div>
          
          <NormAssignmentManager battery={battery} onUpdateBattery={updateBatteryField} />
        </div>
      )}

      {/* STEP CONTENT 4: RULES & INTEPRETATIVE SCHEMAS */}
      {step === 4 && (
        <InterpretationBuilder battery={battery} onUpdateBattery={updateBatteryField} />
      )}

      {/* STEP CONTENT 5: LIVE SANDBOX SIMULATOR & TESTING */}
      {step === 5 && (
        <div className="space-y-12">
          <InterpretationSandbox battery={battery} />
          <div className="pt-8 border-t border-slate-200">
            <OversightTriggerSimulator battery={battery} />
          </div>
        </div>
      )}

      {step === 6 && (
        <BatteryValidationDashboard
          battery={battery}
          onEnterVerificationMode={() => setIsVerificationMode(true)}
          onNavigateToError={(compId, qId) => {
            setVerificationTarget({ compId, qId });
            setIsVerificationMode(true);
          }}
        />
      )}

      {/* FOOTER MULTI-STEP NAVIGATION */}
      <div className="flex justify-between items-center border-t border-slate-100 pt-5">
        <button
          disabled={step === 1}
          onClick={() => setStep(prev => prev - 1)}
          className={`px-4 py-2 rounded-xl font-semibold text-sm border transition flex items-center gap-1 cursor-pointer ${
            step === 1 
              ? 'text-slate-300 border-slate-100 cursor-not-allowed' 
              : 'text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Step</span>
        </button>

        {step < 5 ? (
          <button
            onClick={() => setStep(prev => prev + 1)}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-semibold text-sm transition flex items-center gap-1 cursor-pointer"
          >
            <span>Next Step</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleSaveAndPublish}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold text-sm shadow-md transition flex items-center gap-1 cursor-pointer"
          >
            <CheckCircle2 className="w-4.5 h-4.5" />
            <span>Finish & Publish Version</span>
          </button>
        )}
      </div>
    </div>
  );
}
