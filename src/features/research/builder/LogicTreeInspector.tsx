import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  InstrumentSection, 
  InstrumentQuestion, 
  ResearchPublication, 
  QuestionLogic, 
  EligibilityCondition,
  LogicConditionType,
  LogicActionType
} from '../../../types';
import { EmptyState } from '../../../components/research/CoherenceUI';
import { 
  Network, CheckCircle2, AlertTriangle, Play, HelpCircle, 
  ArrowRight, Info, Sliders, ToggleLeft, Check, Compass, 
  CornerDownRight, RefreshCw, Sparkles, ChevronRight, CheckCircle, 
  FileText, Milestone, Power, ShieldAlert, ArrowDown, HelpCircle as HelpIcon
} from 'lucide-react';

interface LogicTreeInspectorProps {
  sections: InstrumentSection[];
  publications?: ResearchPublication[];
  instrumentId: string;
}

export type InspectorNodeType = 'entry' | 'eligibility_gate' | 'section_header' | 'question' | 'termination';

export interface InspectorNode {
  id: string; // unique node id e.g. 'start', 'eligibility', 'sec_id', 'q_id', 'end'
  type: InspectorNodeType;
  label: string;
  subtitle?: string;
  details?: React.ReactNode;
  targets: { nodeId: string; label?: string; condition?: string }[];
  originalQuestion?: InstrumentQuestion;
  originalSection?: InstrumentSection;
  originalEligibility?: EligibilityCondition[];
  logicRules?: QuestionLogic[];
}

export function LogicTreeInspector({ sections, publications = [], instrumentId }: LogicTreeInspectorProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('start');
  const [activeTab, setActiveTab] = useState<'flow' | 'simulation'>('flow');
  
  // Interactive Simulation state
  const [mockEligibilityAnswers, setMockEligibilityAnswers] = useState<Record<string, any>>({});
  const [mockQuestionAnswers, setMockQuestionAnswers] = useState<Record<string, any>>({});

  // 1. Find relevant publication containing eligibility logic
  const relevantPublication = useMemo(() => {
    return publications.find(p => p.instrumentId === instrumentId && p.requireEligibility);
  }, [publications, instrumentId]);

  const eligibilityConfig = relevantPublication?.eligibilityConfiguration;
  const hasEligibility = !!(eligibilityConfig && eligibilityConfig.conditions && eligibilityConfig.conditions.length > 0);

  // 2. Generate all nodes flatly
  const nodes: InspectorNode[] = useMemo(() => {
    const list: InspectorNode[] = [];

    // -- Entry Node --
    list.push({
      id: 'start',
      type: 'entry',
      label: 'Participant Entry Gateway',
      subtitle: 'Starting point for all prospective participants',
      targets: [{ nodeId: 'eligibility', label: 'Evaluate Eligibility' }]
    });

    // -- Eligibility Gate Node --
    const eligibilityConditions = eligibilityConfig?.conditions || [];
    list.push({
      id: 'eligibility',
      type: 'eligibility_gate',
      label: hasEligibility ? 'Eligibility Screener Gate' : 'No Pre-Survey Screener',
      subtitle: hasEligibility 
        ? `Evaluates eligibility using ${eligibilityConfig.matchType.toUpperCase()} rule criteria` 
        : 'Direct passage into instrument content',
      originalEligibility: eligibilityConditions,
      targets: [{ 
        nodeId: sections.length > 0 ? `sec_${sections[0].id}` : 'end',
        label: hasEligibility ? 'Eligible Participant Path' : 'Direct Path'
      }]
    });

    // -- Sections & Questions --
    sections.forEach((section, secIdx) => {
      const nextSection = sections[secIdx + 1];
      const sectionNodeId = `sec_${section.id}`;
      const firstQInSec = section.questions && section.questions[0];

      // Targets of the Section Header node
      const sectionTargets = firstQInSec 
        ? [{ nodeId: `q_${firstQInSec.id}`, label: 'Enter Section Questions' }]
        : [{ nodeId: nextSection ? `sec_${nextSection.id}` : 'end', label: 'Skip Empty Section' }];

      list.push({
        id: sectionNodeId,
        type: 'section_header',
        label: `Section ${secIdx + 1}: ${section.title}`,
        subtitle: section.description || 'No section description',
        originalSection: section,
        targets: sectionTargets
      });

      // Questions within section
      (section.questions || []).forEach((question, qIdx) => {
        const qNodeId = `q_${question.id}`;
        const nextQInSec = section.questions[qIdx + 1];
        
        let defaultNextNodeId = 'end';
        if (nextQInSec) {
          defaultNextNodeId = `q_${nextQInSec.id}`;
        } else if (nextSection) {
          defaultNextNodeId = `sec_${nextSection.id}`;
        }

        const targetsList: { nodeId: string; label?: string; condition?: string }[] = [];
        
        // Default sequential target
        targetsList.push({
          nodeId: defaultNextNodeId,
          label: 'Default sequential progression'
        });

        // Add logical branch targets if present
        if (question.logic && question.logic.length > 0) {
          question.logic.forEach((rule, ruleIdx) => {
            if (rule.targetId) {
              const ruleTargetNodeId = rule.action === 'skip_to_section' || rule.action === 'show_section'
                ? `sec_${rule.targetId}` 
                : rule.action === 'end_survey'
                ? 'end'
                : `q_${rule.targetId}`;

              const condDesc = rule.conditions.map(c => 
                `"${c.sourceQuestionId}" ${c.operator} "${c.value}"`
              ).join(` ${rule.matchType.toUpperCase()} `);

              targetsList.push({
                nodeId: ruleTargetNodeId,
                label: `Branch Target: ${rule.action.replace('_', ' ').toUpperCase()}`,
                condition: condDesc
              });
            }
          });
        }

        list.push({
          id: qNodeId,
          type: 'question',
          label: question.title,
          subtitle: `Var: ${question.variableName} • Type: ${question.type.replace('_', ' ')}`,
          originalQuestion: question,
          originalSection: section,
          logicRules: question.logic,
          targets: targetsList
        });
      });
    });

    // -- Termination Node --
    list.push({
      id: 'end',
      type: 'termination',
      label: 'Survey Completion & Submission',
      subtitle: 'Participant record successfully finalized',
      targets: []
    });

    return list;
  }, [sections, eligibilityConfig, hasEligibility]);

  // 3. Precompute question map for condition helper labels
  const questionMap = useMemo(() => {
    const map = new Map<string, InstrumentQuestion>();
    sections.forEach(s => {
      s.questions.forEach(q => {
        map.set(q.id, q);
      });
    });
    return map;
  }, [sections]);

  // 4. Run Live Simulation Logic Engine
  const simulationResult = useMemo(() => {
    const passedEligibility = (() => {
      if (!hasEligibility) return true;
      const conditions = eligibilityConfig?.conditions || [];
      const matchType = eligibilityConfig?.matchType || 'all';

      if (conditions.length === 0) return true;

      const evalCondition = (cond: EligibilityCondition) => {
        const val = mockEligibilityAnswers[cond.id];
        if (val === undefined || val === '') return false;

        const numVal = Number(val);
        const targetNum = Number(cond.targetValue);
        const useNum = !isNaN(numVal) && !isNaN(targetNum);

        switch (cond.operator) {
          case 'equals':
            return String(val).toLowerCase() === String(cond.targetValue).toLowerCase();
          case 'not_equals':
            return String(val).toLowerCase() !== String(cond.targetValue).toLowerCase();
          case 'greater_than':
            return useNum ? numVal > targetNum : String(val) > String(cond.targetValue);
          case 'less_than':
            return useNum ? numVal < targetNum : String(val) < String(cond.targetValue);
          case 'in':
            return Array.isArray(cond.targetValue) 
              ? cond.targetValue.includes(val) 
              : String(cond.targetValue).split(',').map(x => x.trim().toLowerCase()).includes(String(val).toLowerCase());
          case 'not_in':
            return Array.isArray(cond.targetValue) 
              ? !cond.targetValue.includes(val) 
              : !String(cond.targetValue).split(',').map(x => x.trim().toLowerCase()).includes(String(val).toLowerCase());
          default:
            return false;
        }
      };

      if (matchType === 'all') {
        return conditions.every(evalCondition);
      } else {
        return conditions.some(evalCondition);
      }
    })();

    // Trace active paths through questions
    const visitedNodes = new Set<string>();
    visitedNodes.add('start');
    visitedNodes.add('eligibility');

    if (passedEligibility && sections.length > 0) {
      let currentSectionIdx = 0;
      let currentQuestionIdx = 0;
      let forceEnd = false;

      while (currentSectionIdx < sections.length && !forceEnd) {
        const section = sections[currentSectionIdx];
        const sectionNodeId = `sec_${section.id}`;
        visitedNodes.add(sectionNodeId);

        const sectionQs = section.questions || [];
        
        while (currentQuestionIdx < sectionQs.length && !forceEnd) {
          const q = sectionQs[currentQuestionIdx];
          const qNodeId = `q_${q.id}`;
          visitedNodes.add(qNodeId);

          // Evaluate logic triggers on this question
          let skippedToNext = false;
          if (q.logic && q.logic.length > 0) {
            for (const rule of q.logic) {
              const ruleEvaluatesTrue = (() => {
                if (!rule.conditions || rule.conditions.length === 0) return false;
                
                const evalSingleCond = (c: any) => {
                  const ans = mockQuestionAnswers[c.sourceQuestionId];
                  if (ans === undefined || ans === '') return false;

                  const ansStr = String(ans).toLowerCase();
                  const targetStr = String(c.value).toLowerCase();

                  switch (c.operator) {
                    case 'equals':
                      return ansStr === targetStr;
                    case 'not_equals':
                      return ansStr !== targetStr;
                    case 'contains':
                      return ansStr.includes(targetStr);
                    case 'greater_than':
                      return Number(ans) > Number(c.value);
                    case 'less_than':
                      return Number(ans) < Number(c.value);
                    case 'is_empty':
                      return ans === '' || ans === undefined;
                    case 'is_not_empty':
                      return ans !== '' && ans !== undefined;
                    default:
                      return false;
                  }
                };

                if (rule.matchType === 'all') {
                  return rule.conditions.every(evalSingleCond);
                } else {
                  return rule.conditions.some(evalSingleCond);
                }
              })();

              if (ruleEvaluatesTrue && rule.targetId) {
                if (rule.action === 'end_survey') {
                  forceEnd = true;
                  skippedToNext = true;
                  break;
                } else if (rule.action === 'skip_to_section') {
                  // Find next section index matching the ID
                  const targetSecIdx = sections.findIndex(s => s.id === rule.targetId);
                  if (targetSecIdx !== -1 && targetSecIdx > currentSectionIdx) {
                    currentSectionIdx = targetSecIdx;
                    currentQuestionIdx = 0;
                    skippedToNext = true;
                    break;
                  }
                } else if (rule.action === 'hide_question') {
                  // Skip this specific question or hide it (in this trace, if it hides another, we mark that hidden)
                  // For the simulation visual flow, let's keep moving forward
                } else if (rule.action === 'show_question' || rule.action === 'show_section') {
                  // Standard flow helper rules
                }
              }
            }
          }

          if (!skippedToNext) {
            currentQuestionIdx++;
          }
        }

        if (currentQuestionIdx >= sectionQs.length) {
          currentSectionIdx++;
          currentQuestionIdx = 0;
        }
      }

      if (!forceEnd) {
        visitedNodes.add('end');
      }
    } else {
      // Failed eligibility or ended early
    }

    return {
      passedEligibility,
      visitedNodes
    };
  }, [sections, eligibilityConfig, hasEligibility, mockEligibilityAnswers, mockQuestionAnswers]);

  // Clean / reset mock inputs
  const handleResetSimulation = () => {
    setMockEligibilityAnswers({});
    setMockQuestionAnswers({});
  };

  const selectedNode = useMemo(() => {
    return nodes.find(n => n.id === selectedNodeId) || null;
  }, [nodes, selectedNodeId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
      
      {/* Flow & Simulation Navigation Panel (Left Side - 8 Cols) */}
      <div className="lg:col-span-8 flex flex-col space-y-4">
        
        {/* Tab Selection */}
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-purple-600" />
            <span className="text-sm font-bold text-slate-800">Logic Inspection Workspace</span>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('flow')}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === 'flow' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Network className="w-3.5 h-3.5" /> Dynamic Logic Flowchart
            </button>
            <button
              onClick={() => setActiveTab('simulation')}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg transition ${
                activeTab === 'simulation' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-amber-500" /> Live Logic Simulator
            </button>
          </div>
        </div>

        {/* Tab 1: Flowchart Layout */}
        {activeTab === 'flow' && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 overflow-y-auto max-h-[600px] space-y-4 relative shadow-inner">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-200/60 pb-3">
              <span>Interactive Flow Diagram</span>
              <span className="text-[10px] text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">Click any card to inspect detail</span>
            </div>

            <div className="flex flex-col items-center space-y-3 pt-2">
              {nodes.map((node, index) => {
                const isSelected = selectedNodeId === node.id;
                
                // Color mapping by node type
                let nodeStyle = "border-slate-200 bg-white hover:border-slate-300";
                let iconEl = <Info className="w-4 h-4 text-slate-500" />;

                if (node.type === 'entry') {
                  nodeStyle = isSelected 
                    ? "border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20" 
                    : "border-emerald-200 bg-emerald-50/20 hover:border-emerald-400";
                  iconEl = <Power className="w-4 h-4 text-emerald-600" />;
                } else if (node.type === 'eligibility_gate') {
                  const borderCol = hasEligibility ? 'border-blue-200 hover:border-blue-400' : 'border-slate-200';
                  nodeStyle = isSelected 
                    ? "border-blue-500 bg-blue-50/50 ring-2 ring-blue-500/20" 
                    : `${borderCol} bg-white`;
                  iconEl = <ShieldAlert className="w-4 h-4 text-blue-600" />;
                } else if (node.type === 'section_header') {
                  nodeStyle = isSelected
                    ? "border-purple-500 bg-purple-50/50 ring-2 ring-purple-500/20 font-bold"
                    : "border-purple-100 bg-purple-50/20 hover:border-purple-300 font-bold";
                  iconEl = <Milestone className="w-4 h-4 text-purple-600" />;
                } else if (node.type === 'question') {
                  const hasLogic = node.logicRules && node.logicRules.length > 0;
                  const borderCol = hasLogic ? 'border-amber-200 hover:border-amber-400' : 'border-slate-200';
                  nodeStyle = isSelected
                    ? "border-amber-500 bg-amber-50/50 ring-2 ring-amber-500/20"
                    : `${borderCol} bg-white`;
                  iconEl = hasLogic 
                    ? <AlertTriangle className="w-4 h-4 text-amber-600" />
                    : <FileText className="w-4 h-4 text-slate-500" />;
                } else if (node.type === 'termination') {
                  nodeStyle = isSelected
                    ? "border-rose-500 bg-rose-50/50 ring-2 ring-rose-500/20"
                    : "border-rose-200 bg-rose-50/20 hover:border-rose-400";
                  iconEl = <CheckCircle2 className="w-4 h-4 text-rose-600" />;
                }

                return (
                  <React.Fragment key={node.id}>
                    {/* Flow Card */}
                    <motion.div
                      whileHover={{ scale: 1.01 }}
                      onClick={() => setSelectedNodeId(node.id)}
                      className={`w-full max-w-lg p-4 border rounded-2xl cursor-pointer transition shadow-sm ${nodeStyle}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-xl bg-white border border-slate-100 shadow-inner flex-shrink-0 mt-0.5`}>
                          {iconEl}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-800 text-sm truncate">{node.label}</span>
                            {node.logicRules && node.logicRules.length > 0 && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200 shadow-sm uppercase tracking-wider">
                                Logic Trigger
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">{node.subtitle}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 mt-1 flex-shrink-0" />
                      </div>
                    </motion.div>

                    {/* Sequential Connection Line or Down Arrow */}
                    {index < nodes.length - 1 && (
                      <div className="flex flex-col items-center justify-center h-6 -my-1">
                        <div className="w-[2px] h-full bg-slate-300 border-dashed border-slate-300" />
                        <ArrowDown className="w-3.5 h-3.5 text-slate-400 -mt-2 bg-slate-50 rounded-full" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Simulation Layout */}
        {activeTab === 'simulation' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1">
            
            {/* Simulation Input Controllers (Left - 5 Cols) */}
            <div className="md:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm overflow-y-auto max-h-[550px] space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Set Simulator Answers</span>
                </div>
                <button
                  onClick={handleResetSimulation}
                  className="text-xs font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Reset
                </button>
              </div>

              {/* Eligibility inputs */}
              {hasEligibility && (
                <div className="space-y-3">
                  <div className="p-2 bg-blue-50/50 rounded-xl border border-blue-100/50">
                    <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">Screener Questions</span>
                  </div>
                  {eligibilityConfig.conditions.map((cond) => {
                    const value = mockEligibilityAnswers[cond.id] || '';
                    return (
                      <div key={cond.id} className="space-y-1 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                        <label className="text-xs font-semibold text-slate-700 leading-tight block">
                          {cond.questionText}
                        </label>
                        {cond.type === 'yes_no' ? (
                          <div className="flex gap-2 pt-1">
                            {['Yes', 'No'].map((option) => (
                              <button
                                key={option}
                                onClick={() => setMockEligibilityAnswers(prev => ({ ...prev, [cond.id]: option }))}
                                className={`flex-1 py-1 px-3 text-xs font-bold rounded-lg border transition ${
                                  value === option
                                    ? 'bg-purple-600 border-purple-600 text-white'
                                    : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                {option}
                              </button>
                            ))}
                          </div>
                        ) : cond.type === 'multiple_choice' && cond.options ? (
                          <select
                            value={value}
                            onChange={(e) => setMockEligibilityAnswers(prev => ({ ...prev, [cond.id]: e.target.value }))}
                            className="w-full mt-1 p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-purple-500 font-medium"
                          >
                            <option value="">Select answer...</option>
                            {cond.options.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={value}
                            placeholder="Enter test answer..."
                            onChange={(e) => setMockEligibilityAnswers(prev => ({ ...prev, [cond.id]: e.target.value }))}
                            className="w-full mt-1 p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-purple-500 font-medium"
                          />
                        )}
                        <span className="text-[10px] text-slate-400 font-mono block mt-1">
                          Requires: {cond.operator} "{cond.targetValue}"
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Branching questions inputs */}
              <div className="space-y-3">
                <div className="p-2 bg-amber-50/50 rounded-xl border border-amber-100/50">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">Branching Triggers</span>
                </div>
                {sections.flatMap(s => s.questions).filter(q => q.logic && q.logic.length > 0).map((question) => {
                  const value = mockQuestionAnswers[question.id] || '';
                  const choices = question.options || [];

                  return (
                    <div key={question.id} className="space-y-1.5 bg-slate-50/50 p-3 rounded-xl border border-slate-100">
                      <div className="flex items-start gap-1">
                        <span className="text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200 px-1 py-0.2 rounded font-mono uppercase">
                          {question.variableName}
                        </span>
                        <label className="text-xs font-semibold text-slate-700 leading-tight block">
                          {question.title}
                        </label>
                      </div>

                      {choices.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {choices.map((opt) => (
                            <button
                              key={opt.code}
                              onClick={() => setMockQuestionAnswers(prev => ({ ...prev, [question.id]: opt.code }))}
                              className={`py-1 px-2.5 text-[10px] font-bold rounded-lg border transition ${
                                value === opt.code
                                  ? 'bg-purple-600 border-purple-600 text-white'
                                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={value}
                          placeholder="Type simulated code/answer..."
                          onChange={(e) => setMockQuestionAnswers(prev => ({ ...prev, [question.id]: e.target.value }))}
                          className="w-full mt-1 p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:border-purple-500 font-medium"
                        />
                      )}
                    </div>
                  );
                })}
                {sections.flatMap(s => s.questions).filter(q => q.logic && q.logic.length > 0).length === 0 && (
                  <p className="text-xs text-slate-400 italic text-center py-4">No branching logic questions exist in this questionnaire.</p>
                )}
              </div>
            </div>

            {/* Simulation Results Visual Journey (Right - 7 Cols) */}
            <div className="md:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-inner overflow-y-auto max-h-[550px] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Calculated Participant Path</span>
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                  simulationResult.passedEligibility 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                }`}>
                  {simulationResult.passedEligibility ? 'Passed Eligibility' : 'Eligibility Failed'}
                </span>
              </div>

              <div className="space-y-2">
                {nodes.map((node) => {
                  const isActive = simulationResult.visitedNodes.has(node.id);
                  const isEligCheckFailed = node.id === 'eligibility' && !simulationResult.passedEligibility;
                  
                  return (
                    <div 
                      key={node.id} 
                      className={`flex items-start gap-3 p-3.5 border rounded-xl transition ${
                        isActive 
                          ? 'bg-white border-emerald-200 shadow-sm' 
                          : isEligCheckFailed
                          ? 'bg-rose-50/50 border-rose-200 text-slate-500 opacity-80'
                          : 'bg-slate-100/40 border-slate-100 text-slate-400 opacity-40'
                      }`}
                    >
                      <div className={`p-1.5 rounded-lg border mt-0.5 flex-shrink-0 ${
                        isActive 
                          ? 'bg-emerald-50 border-emerald-100 text-emerald-600' 
                          : isEligCheckFailed
                          ? 'bg-rose-50 border-rose-100 text-rose-500'
                          : 'bg-slate-100 border-slate-200 text-slate-400'
                      }`}>
                        {isActive ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : isEligCheckFailed ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <Info className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-bold truncate ${isActive ? 'text-slate-800 font-black' : 'text-slate-500'}`}>
                            {node.label}
                          </span>
                          {!isActive && (
                            <span className="text-[9px] font-mono font-bold bg-slate-100 border border-slate-200 px-1 py-0.2 rounded text-slate-400">
                              Skipped
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate">{node.subtitle}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

      </div>

      {/* Node Inspector Detail Panel (Right Side - 4 Cols) */}
      <div className="lg:col-span-4 flex flex-col">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between overflow-y-auto max-h-[660px]">
          <div>
            <div className="flex items-center gap-1.5 border-b border-slate-100 pb-3 mb-4">
              <Compass className="w-4 h-4 text-purple-600 animate-spin" style={{ animationDuration: '6s' }} />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Node Inspector Panel</span>
            </div>

            {selectedNode ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedNode.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="space-y-5"
                >
                  {/* Basic Metadata */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-600 inline-block">
                      {selectedNode.type.toUpperCase()}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">{selectedNode.label}</h3>
                    <p className="text-xs text-slate-500">{selectedNode.subtitle}</p>
                  </div>

                  {/* Sub-Details based on NodeType */}
                  {selectedNode.type === 'eligibility_gate' && selectedNode.originalEligibility && (
                    <div className="space-y-3 pt-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Eligibility Rules:</span>
                      {selectedNode.originalEligibility.length > 0 ? (
                        <div className="space-y-2">
                          {selectedNode.originalEligibility.map((cond, idx) => (
                            <div key={cond.id || idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                              <span className="text-[9px] font-mono font-bold text-slate-400">Rule {idx + 1} ({cond.type})</span>
                              <p className="text-xs font-bold text-slate-700 leading-tight">{cond.questionText}</p>
                              <div className="pt-1 flex items-center gap-1.5 text-xs text-purple-700">
                                <span className="font-mono bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100 font-bold">{cond.operator}</span>
                                <span className="font-bold">"{cond.targetValue}"</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
                          <p className="text-xs text-slate-500">No screener configurations are bound to this survey publication. Direct public routing is active.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedNode.type === 'question' && selectedNode.originalQuestion && (
                    <div className="space-y-4 pt-2">
                      
                      {/* Options List */}
                      {selectedNode.originalQuestion.options && selectedNode.originalQuestion.options.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Response Options:</span>
                          <div className="grid grid-cols-1 gap-1.5">
                            {selectedNode.originalQuestion.options.map(opt => (
                              <div key={opt.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-100 text-xs">
                                <span className="text-slate-700 font-medium">{opt.label}</span>
                                <span className="font-mono font-bold bg-slate-200/60 px-1.5 py-0.2 rounded text-slate-600">Code: {opt.code}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Logic rules defined on this question */}
                      <div className="space-y-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Branching Rules on this node:</span>
                        {selectedNode.logicRules && selectedNode.logicRules.length > 0 ? (
                          <div className="space-y-2">
                            {selectedNode.logicRules.map((rule, idx) => (
                              <div key={rule.id || idx} className="p-3 bg-amber-50/50 rounded-xl border border-amber-200 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Rule {idx + 1}</span>
                                  <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.2 rounded">
                                    {rule.action.toUpperCase()}
                                  </span>
                                </div>
                                <div className="space-y-1">
                                  <span className="text-[10px] text-slate-400 font-semibold block">Conditions ({rule.matchType.toUpperCase()}):</span>
                                  {rule.conditions.map((c, cIdx) => {
                                    const sourceQ = questionMap.get(c.sourceQuestionId);
                                    return (
                                      <div key={cIdx} className="text-xs text-slate-600 pl-2 border-l-2 border-amber-300">
                                        Answer to <span className="font-bold text-slate-800">"{sourceQ?.title || c.sourceQuestionId}"</span> <span className="font-mono text-amber-700 font-bold">{c.operator}</span> <span className="font-bold">"{c.value}"</span>
                                      </div>
                                    );
                                  })}
                                </div>
                                {rule.targetId && (
                                  <div className="flex items-center gap-1.5 text-xs text-slate-700 pt-1 border-t border-amber-200/60">
                                    <CornerDownRight className="w-3.5 h-3.5 text-slate-400" />
                                    <span>Target Node:</span>
                                    <span className="font-bold text-purple-700 font-mono">
                                      {rule.action === 'skip_to_section' || rule.action === 'show_section' ? `Section ID: ${rule.targetId}` : `Question ID: ${rule.targetId}`}
                                    </span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic">No custom skip patterns or conditional branching rule expressions are configured on this question node.</p>
                        )}
                      </div>

                    </div>
                  )}

                  {/* Flow Target connections list */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Outbound Flow Targets:</span>
                    {selectedNode.targets.length > 0 ? (
                      <div className="space-y-2">
                        {selectedNode.targets.map((tgt, tgtIdx) => (
                          <div key={tgtIdx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/60 flex items-start gap-2 text-xs">
                            <ArrowRight className="w-3.5 h-3.5 text-purple-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <span className="text-slate-800 font-bold font-mono text-[10px] block mb-0.5">
                                Target Node: {tgt.nodeId}
                              </span>
                              <p className="text-slate-600 font-semibold">{tgt.label || 'Direct transition'}</p>
                              {tgt.condition && (
                                <p className="text-[10px] text-amber-700 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded-md mt-1.5 font-mono">
                                  IF: {tgt.condition}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">Terminal node. End of user flow.</p>
                    )}
                  </div>

                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="text-center py-12 text-slate-400">
                <HelpIcon className="w-12 h-12 text-slate-200 mx-auto mb-3 animate-bounce" />
                <p className="text-xs">Click on any card in the flowchart timeline to inspect details and trace target paths here.</p>
              </div>
            )}
          </div>

          {/* Bottom helper card */}
          <div className="mt-6 pt-4 border-t border-slate-100 bg-slate-50 -mx-6 -mb-6 p-6 rounded-b-2xl">
            <div className="flex gap-2.5">
              <Info className="w-4 h-4 text-purple-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Coherence Note</span>
                <p className="text-[10px] text-slate-500 leading-normal">This inspector reads directly from live local draft states and publications without modifying the original survey schema.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
