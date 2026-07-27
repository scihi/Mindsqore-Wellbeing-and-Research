import { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  Check, 
  Info, 
  Sliders, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Plus, 
  PlusCircle, 
  AlertTriangle, 
  CheckCircle,
  HelpCircle,
  ChevronLeft
} from 'lucide-react';
import { Questionnaire, Category, Question, Subscale, ScoreRange, Option } from '../../types';
import { auditQuestionnaire } from '../../services/scoringEngine';
import { useNavigation } from '../../components/NavigationContext';

interface QuestionnaireBuilderProps {
  questionnaireId: string | null;
  questionnaires: Questionnaire[];
  categories: Category[];
  onSave: (updatedQ: Questionnaire, isNew: boolean) => void;
  onCancel: () => void;
}

export function QuestionnaireBuilder({
  questionnaireId,
  questionnaires,
  categories,
  onSave,
  onCancel
}: QuestionnaireBuilderProps) {
  const isNew = !questionnaireId;
  const { registerDirtyCheck } = useNavigation();
  
  const original = useMemo(() => {
    if (isNew) {
      return {
        id: 'q-' + Date.now(),
        title: '',
        description: '',
        categoryId: categories[0]?.id || '',
        active: false,
        version: 1,
        estTime: '5 min',
        questions: [] as Question[],
        subscales: [] as Subscale[],
        scoreRanges: [] as ScoreRange[]
      };
    }
    const found = questionnaires.find(q => q.id === questionnaireId);
    return found ? JSON.parse(JSON.stringify(found)) : {
      id: 'q-' + Date.now(),
      title: '',
      description: '',
      categoryId: categories[0]?.id || '',
      active: false,
      version: 1,
      estTime: '5 min',
      questions: [],
      subscales: [],
      scoreRanges: []
    };
  }, [questionnaireId, questionnaires, isNew, categories]);

  // MASTER COMPONENT STATES
  const [title, setTitle] = useState(original.title);
  const [description, setDescription] = useState(original.description);
  const [categoryId, setCategoryId] = useState(original.categoryId);
  const [estTime, setEstTime] = useState(original.estTime);
  const [questions, setQuestions] = useState<Question[]>(original.questions);
  const [subscales, setSubscales] = useState<Subscale[]>(original.subscales);
  const [scoreRanges, setScoreRanges] = useState<ScoreRange[]>(original.scoreRanges);
  
  const [accessPolicy, setAccessPolicy] = useState<'guest_allowed' | 'account_required' | 'account_required_results'>(original.accessPolicy || 'guest_allowed');
  const [allowRetake, setAllowRetake] = useState(original.retakePolicy?.allowRetake !== false);
  const [minIntervalDays, setMinIntervalDays] = useState(original.retakePolicy?.minIntervalDays || 0);
  const [multipleAttemptsVisible, setMultipleAttemptsVisible] = useState(original.retakePolicy?.multipleAttemptsVisible !== false);
  const [attemptSelectionRule, setAttemptSelectionRule] = useState<'latest' | 'highest' | 'lowest' | 'average'>(original.retakePolicy?.attemptSelectionRule || 'latest');

  const [activeBuilderTab, setActiveBuilderTab] = useState<'metadata' | 'questions' | 'scoring'>('metadata');
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);

  const hasUnsavedChanges = useMemo(() => {
    return title !== original.title ||
           description !== original.description ||
           categoryId !== original.categoryId ||
           estTime !== original.estTime ||
           JSON.stringify(questions) !== JSON.stringify(original.questions) ||
           JSON.stringify(subscales) !== JSON.stringify(original.subscales) ||
           JSON.stringify(scoreRanges) !== JSON.stringify(original.scoreRanges) ||
           accessPolicy !== (original.accessPolicy || 'guest_allowed') ||
           allowRetake !== (original.retakePolicy?.allowRetake !== false) ||
           minIntervalDays !== (original.retakePolicy?.minIntervalDays || 0) ||
           multipleAttemptsVisible !== (original.retakePolicy?.multipleAttemptsVisible !== false) ||
           attemptSelectionRule !== (original.retakePolicy?.attemptSelectionRule || 'latest');
  }, [title, description, categoryId, estTime, questions, subscales, scoreRanges, accessPolicy, allowRetake, minIntervalDays, multipleAttemptsVisible, attemptSelectionRule, original]);

  useEffect(() => {
    return registerDirtyCheck('questionnaire-builder', () => {
      return hasUnsavedChanges ? "You have unsaved scale configuration changes. Are you sure you want to exit the builder?" : null;
    });
  }, [hasUnsavedChanges, registerDirtyCheck]);

  // Live Integrity Scan
  const validationAudit = useMemo(() => {
    return auditQuestionnaire(title, description, questions, subscales, scoreRanges);
  }, [title, description, questions, subscales, scoreRanges]);

  const handleSave = () => {
    if (!validationAudit.valid) {
      alert('Cannot complete saving this questionnaire. Please resolve all validation errors highlighted in red.');
      return;
    }

    const finalQuestionnaire: Questionnaire = {
      id: original.id,
      title,
      description,
      categoryId,
      estTime,
      active: original.active,
      version: isNew ? 1 : original.version + 1,
      questions,
      subscales,
      scoreRanges,
      accessPolicy,
      retakePolicy: {
        allowRetake,
        minIntervalDays,
        multipleAttemptsVisible,
        attemptSelectionRule
      }
    };

    onSave(finalQuestionnaire, isNew);
  };

  // CRUD & ORDER FOR QUESTIONS
  const addQuestion = () => {
    const newQ: Question = {
      id: 'q-item-' + Date.now(),
      text: 'Untitled assessment prompt',
      type: 'likert',
      required: true,
      reverseScored: false,
      subscaleId: '',
      options: [
        { label: 'Not at all', value: '0', score: 0 },
        { label: 'Several days', value: '1', score: 1 },
        { label: 'More than half the days', value: '2', score: 2 },
        { label: 'Nearly every day', value: '3', score: 3 }
      ]
    };
    setQuestions([...questions, newQ]);
    setActiveQuestionIndex(questions.length);
  };

  const updateQuestion = (index: number, updatedFields: Partial<Question>) => {
    setQuestions(prev => prev.map((q, i) => i === index ? { ...q, ...updatedFields } : q));
  };

  const removeQuestion = (index: number) => {
    setQuestions(prev => prev.filter((_, i) => i !== index));
    setActiveQuestionIndex(Math.max(0, index - 1));
  };

  const moveQuestion = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === questions.length - 1) return;

    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    const list = [...questions];
    const temp = list[index];
    list[index] = list[targetIdx];
    list[targetIdx] = temp;

    setQuestions(list);
    setActiveQuestionIndex(targetIdx);
  };

  // CRUD FOR SCORE BANDS
  const addScoreRange = () => {
    const newBand: ScoreRange = {
      min: 0,
      max: 10,
      label: 'Moderate Severity Level',
      color: 'amber',
      severity: 'moderate',
      message: 'Detail specific next steps or clinical warning signs here.'
    };
    setScoreRanges([...scoreRanges, newBand]);
  };

  const updateScoreRange = (index: number, updatedFields: Partial<ScoreRange>) => {
    setScoreRanges(prev => prev.map((r, i) => i === index ? { ...r, ...updatedFields } : r));
  };

  const removeScoreRange = (index: number) => {
    setScoreRanges(prev => prev.filter((_, i) => i !== index));
  };

  // CRUD FOR SUBSCALES
  const addSubscale = () => {
    const newSub: Subscale = {
      id: 'sub-' + Date.now(),
      name: 'Target Subscale Index',
      description: 'A brief explanation of what psychological focus this subscale evaluates.'
    };
    setSubscales([...subscales, newSub]);
  };

  const updateSubscale = (id: string, updatedFields: Partial<Subscale>) => {
    setSubscales(prev => prev.map(s => s.id === id ? { ...s, ...updatedFields } : s));
  };

  const removeSubscale = (id: string) => {
    setSubscales(prev => prev.filter(s => s.id !== id));
    setQuestions(prev => prev.map(q => q.subscaleId === id ? { ...q, subscaleId: '' } : q));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 font-sans">
      
      {/* HEADER BUILDER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1 text-xs text-slate-400 font-bold uppercase tracking-wider">
            <span>Scale Configuration Workspace</span>
            <span>•</span>
            <span>Active Versioning System</span>
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            {isNew ? 'Create New Survey' : `Configuring: ${original.title}`}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={onCancel} 
            className="px-4 py-2 text-sm font-semibold border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl transition cursor-pointer"
          >
            Discard Changes
          </button>
          <button 
            onClick={handleSave} 
            disabled={!validationAudit.valid}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm text-white transition shadow-md flex items-center gap-1.5 cursor-pointer ${
              validationAudit.valid 
                ? 'bg-sky-600 hover:bg-sky-700 shadow-sky-100' 
                : 'bg-slate-300 cursor-not-allowed shadow-none'
            }`}
          >
            <Check className="w-4.5 h-4.5" />
            <span>Publish Version {isNew ? '1' : original.version + 1}.0</span>
          </button>
        </div>
      </div>      {/* INTERNAL ROUTING SIDEBAR */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* WORKSPACE NAVIGATION */}
        <div className="space-y-4">
          <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-2xl p-4 shadow-sm space-y-1">
            <button 
              onClick={() => setActiveBuilderTab('metadata')}
              className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-between cursor-pointer ${
                activeBuilderTab === 'metadata' ? 'bg-sky-600/10 text-sky-700 border border-sky-200/20' : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
              }`}
            >
              <span>1. General Details</span>
              <Info className="w-4 h-4 shrink-0" />
            </button>
            <button 
              onClick={() => setActiveBuilderTab('questions')}
              className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-between cursor-pointer ${
                activeBuilderTab === 'questions' ? 'bg-sky-600/10 text-sky-700 border border-sky-200/20' : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
              }`}
            >
              <span>2. Question Editor</span>
              <span className="bg-white/80 border border-white/50 text-slate-600 rounded-full px-1.5 py-0.5 text-[9px] font-bold">
                {questions.length}
              </span>
            </button>
            <button 
              onClick={() => setActiveBuilderTab('scoring')}
              className={`w-full text-left px-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-between cursor-pointer ${
                activeBuilderTab === 'scoring' ? 'bg-sky-600/10 text-sky-700 border border-sky-200/20' : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
              }`}
            >
              <span>3. Scoring Logic Engine</span>
              <Sliders className="w-4 h-4 shrink-0" />
            </button>
          </div>

          {/* LIVE INTEGRITY SCANNER BOX */}
          <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-2xl p-5 shadow-sm">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
              <span>Configuration Integrity</span>
              <span className={`w-2.5 h-2.5 rounded-full ${validationAudit.valid ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`}></span>
            </h4>
            {validationAudit.valid && validationAudit.warnings.length === 0 ? (
              <div className="text-emerald-800 text-xs font-semibold flex items-start gap-1.5 bg-emerald-50/60 backdrop-blur-sm p-3 rounded-xl border border-emerald-100/50">
                <CheckCircle className="w-4.5 h-4.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>This survey has passed all validation integrity tests and is ready to publish.</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {validationAudit.errors.map((err, i) => (
                  <div key={i} className="text-[11px] text-rose-800 bg-rose-50/60 backdrop-blur-sm border border-rose-100/50 p-2.5 rounded-lg flex gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>{err}</span>
                  </div>
                ))}
                {validationAudit.warnings.map((wrn, i) => (
                  <div key={i} className="text-[11px] text-amber-800 bg-amber-50/60 backdrop-blur-sm border border-amber-100/50 p-2.5 rounded-lg flex gap-1.5">
                    <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>{wrn}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* TAB CONTENT SPACE */}
        <div className="lg:col-span-3 bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 sm:p-8 shadow-sm">
          
          {/* TAB CONTENT: METADATA */}
          {activeBuilderTab === 'metadata' && (
            <div className="space-y-6">
              <h3 className="font-bold text-lg text-slate-900 border-b border-slate-200/50 pb-3">Survey Metadata</h3>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Questionnaire Display Title
                </label>
                <input 
                  type="text" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-white/50 text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 focus:outline-none bg-white/40 backdrop-blur-sm font-semibold"
                  placeholder="e.g. Workplace Stress Screening Index"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Primary Assessment Category Mapping
                </label>
                <select 
                  value={categoryId} 
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-white/50 text-sm focus:ring-2 focus:ring-sky-500/20 focus:outline-none bg-white/40 backdrop-blur-sm font-semibold"
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Estimated Completion Time
                </label>
                <input 
                  type="text" 
                  value={estTime} 
                  onChange={(e) => setEstTime(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-white/50 text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 focus:outline-none bg-white/40 backdrop-blur-sm font-semibold"
                  placeholder="e.g. 5 min"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Detailed Public Catalog Description
                </label>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-white/50 text-sm focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 focus:outline-none resize-none bg-white/40 backdrop-blur-sm font-medium leading-relaxed"
                  placeholder="Explain what symptoms are analyzed and clinical references if applicable..."
                ></textarea>
              </div>

              {/* Access Policy Configuration */}
              <div className="border-t border-slate-200/50 pt-5 space-y-4">
                <h4 className="font-bold text-sm text-slate-800">Access & Privacy Controls</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Access Permissions Policy
                    </label>
                    <select
                      value={accessPolicy}
                      onChange={(e: any) => setAccessPolicy(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-white/50 text-sm focus:ring-2 focus:ring-sky-500/20 focus:outline-none bg-white/40 backdrop-blur-sm font-semibold"
                    >
                      <option value="guest_allowed">Guest Allowed (No Account Required)</option>
                      <option value="account_required">Account Required Before Starting</option>
                      <option value="account_required_results">Account Required Before Viewing Detailed Results</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Attempt Selection Rule (for Profile Metrics)
                    </label>
                    <select
                      value={attemptSelectionRule}
                      onChange={(e: any) => setAttemptSelectionRule(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-white/50 text-sm focus:ring-2 focus:ring-sky-500/20 focus:outline-none bg-white/40 backdrop-blur-sm font-semibold"
                    >
                      <option value="latest">Latest Completed Attempt</option>
                      <option value="highest">Highest Score Attempt</option>
                      <option value="lowest">Lowest Score Attempt</option>
                      <option value="average">Average of All Valid Attempts</option>
                    </select>
                  </div>
                </div>

                <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100 space-y-3.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700">Allow Scale Retakes</span>
                    <input
                      type="checkbox"
                      checked={allowRetake}
                      onChange={(e) => setAllowRetake(e.target.checked)}
                      className="w-4.5 h-4.5 rounded border-slate-300 text-sky-600"
                    />
                  </div>
                  {allowRetake && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Minimum Retake Delay (Days)
                        </label>
                        <input
                          type="number"
                          value={minIntervalDays}
                          onChange={(e) => setMinIntervalDays(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-full px-3 py-2 rounded-lg border border-white/50 text-xs focus:outline-none bg-white/40"
                          min="0"
                        />
                      </div>
                      <div className="flex items-center justify-between pt-5">
                        <span className="font-semibold text-slate-600">Keep Historic Attempts Visible</span>
                        <input
                          type="checkbox"
                          checked={multipleAttemptsVisible}
                          onChange={(e) => setMultipleAttemptsVisible(e.target.checked)}
                          className="w-4 h-4 rounded text-sky-600"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB CONTENT: QUESTION BUILDER */}
          {activeBuilderTab === 'questions' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* LEFT PANE: QUESTIONS DIRECTORY LIST */}
              <div className="md:col-span-1 border-r border-slate-200/50 pr-4 space-y-2">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-xs text-slate-400 uppercase tracking-widest">Question Stack</h4>
                  <button 
                    onClick={addQuestion} 
                    className="text-[10px] font-extrabold uppercase text-sky-600 hover:text-sky-800 flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Add Prompt
                  </button>
                </div>
                {questions.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6 border border-dashed border-white/60 rounded-xl bg-white/30">
                    No prompts configured.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
                    {questions.map((q, idx) => (
                      <button
                        key={q.id}
                        onClick={() => setActiveQuestionIndex(idx)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between border transition cursor-pointer ${
                          activeQuestionIndex === idx 
                            ? 'bg-slate-900/90 border-slate-950 text-white' 
                            : 'bg-white/40 border-white/50 text-slate-600 hover:bg-white/80'
                        }`}
                      >
                        <span className="truncate max-w-[120px]">{idx + 1}. {q.text}</span>
                        <span className="text-[9px] text-slate-400 font-bold shrink-0">{q.type}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* RIGHT PANE: FOCUS QUESTION CARD EDITOR */}
              <div className="md:col-span-2 space-y-6">
                {questions[activeQuestionIndex] ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/50">
                      <h4 className="font-bold text-slate-900 text-sm">Prompt Configurator #{activeQuestionIndex + 1}</h4>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => moveQuestion(activeQuestionIndex, 'up')}
                          disabled={activeQuestionIndex === 0}
                          className="p-1 border border-white/50 bg-white/30 rounded-lg hover:bg-white/80 text-slate-500 disabled:opacity-40 transition cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => moveQuestion(activeQuestionIndex, 'down')}
                          disabled={activeQuestionIndex === questions.length - 1}
                          className="p-1 border border-white/50 bg-white/30 rounded-lg hover:bg-white/80 text-slate-500 disabled:opacity-40 transition cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => removeQuestion(activeQuestionIndex)}
                          className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer ml-2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Prompt
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                        Question Text
                      </label>
                      <input 
                        type="text" 
                        value={questions[activeQuestionIndex].text}
                        onChange={(e) => updateQuestion(activeQuestionIndex, { text: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-white/50 text-xs font-semibold focus:ring-2 focus:ring-sky-500/20 focus:outline-none bg-white/40 backdrop-blur-sm"
                        placeholder="Enter the direct survey query prompt..."
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Reverse Scored Item
                        </label>
                        <div className="flex items-center gap-3 mt-1">
                          <input 
                            type="checkbox" 
                            id="chk-reverse"
                            checked={questions[activeQuestionIndex].reverseScored || false}
                            onChange={(e) => updateQuestion(activeQuestionIndex, { reverseScored: e.target.checked })}
                            className="w-4.5 h-4.5 text-sky-600 border-slate-300 rounded focus:ring-sky-500 cursor-pointer"
                          />
                          <label htmlFor="chk-reverse" className="text-xs text-slate-500 cursor-pointer select-none">
                            Enable score inversion logic
                          </label>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                          Subscale Assignment
                        </label>
                        <select 
                          value={questions[activeQuestionIndex].subscaleId || ''}
                          onChange={(e) => updateQuestion(activeQuestionIndex, { subscaleId: e.target.value })}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-white/50 text-xs focus:ring-2 focus:ring-sky-500/20 bg-white/40 backdrop-blur-sm focus:outline-none font-semibold"
                        >
                          <option value="">No subscale mapped</option>
                          {subscales.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* SCALE CHOICE OPTIONS BUILDER */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                          Answer Value Mapping (Options)
                        </label>
                        <button 
                          onClick={() => {
                            const currentOpts = questions[activeQuestionIndex].options || [];
                            const valStr = String(currentOpts.length);
                            const newOpts: Option[] = [...currentOpts, { label: 'New Option', value: valStr, score: currentOpts.length }];
                            updateQuestion(activeQuestionIndex, { options: newOpts });
                          }}
                          className="text-[9px] font-extrabold uppercase text-sky-600 flex items-center gap-0.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" /> Add Option
                        </button>
                      </div>
                      
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {(questions[activeQuestionIndex].options || []).map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input 
                              type="text" 
                              value={opt.label}
                              onChange={(e) => {
                                const updatedOpts = questions[activeQuestionIndex].options.map((o, oi) => 
                                  oi === optIdx ? { ...o, label: e.target.value } : o
                                );
                                updateQuestion(activeQuestionIndex, { options: updatedOpts });
                              }}
                              className="w-3/5 px-3 py-1.5 rounded-lg border border-white/50 text-xs font-medium focus:outline-none focus:border-slate-400 bg-white/40"
                              placeholder="Option label"
                            />
                            <input 
                              type="number" 
                              value={opt.score}
                              onChange={(e) => {
                                const updatedOpts = questions[activeQuestionIndex].options.map((o, oi) => 
                                  oi === optIdx ? { ...o, score: Number(e.target.value) } : o
                                );
                                updateQuestion(activeQuestionIndex, { options: updatedOpts });
                              }}
                              className="w-1/5 px-3 py-1.5 rounded-lg border border-white/50 text-xs font-semibold text-center focus:outline-none focus:border-slate-400 bg-white/40"
                              placeholder="Score"
                            />
                            <button 
                              onClick={() => {
                                const updatedOpts = questions[activeQuestionIndex].options.filter((_, oi) => oi !== optIdx);
                                updateQuestion(activeQuestionIndex, { options: updatedOpts });
                              }}
                              className="text-slate-400 hover:text-rose-600 transition p-1 cursor-pointer"
                              title="Delete option"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-12 bg-white/30 rounded-2xl border border-dashed border-white/60">
                    Select or add a prompt from the directory structure to customize parameters.
                  </p>
                )}
              </div>

            </div>
          )}

          {/* TAB CONTENT: SCORING ENGINE RULES */}
          {activeBuilderTab === 'scoring' && (
            <div className="space-y-8">
              
              {/* SUBSCALES REGISTRY */}
              <div className="border-b border-slate-200/50 pb-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold text-slate-900 text-sm">Target Analytics Subscales</h4>
                  <button 
                    onClick={addSubscale} 
                    className="text-xs font-bold text-sky-600 hover:text-sky-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add Subscale
                  </button>
                </div>
                {subscales.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No custom subscales constructed for this metric.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {subscales.map(sub => (
                      <div key={sub.id} className="p-4 border border-white/60 bg-white/35 backdrop-blur-sm rounded-xl relative">
                        <button 
                          onClick={() => removeSubscale(sub.id)}
                          className="absolute top-3 right-3 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <input 
                          type="text" 
                          value={sub.name}
                          onChange={(e) => updateSubscale(sub.id, { name: e.target.value })}
                          className="w-[85%] bg-transparent border-b border-transparent hover:border-slate-300 focus:border-sky-500 text-xs font-bold text-slate-800 focus:outline-none pb-0.5 mb-1"
                        />
                        <textarea 
                          value={sub.description}
                          onChange={(e) => updateSubscale(sub.id, { description: e.target.value })}
                          rows={2}
                          className="w-full bg-transparent border-none text-[10px] text-slate-500 focus:outline-none p-0 resize-none mt-1"
                          placeholder="Describe focus objectives..."
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SCORE RANGES BANDS REGISTRY */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Visual Clinical Ranges & Interpretation Bands</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Define interpreting logic bands mapping aggregate response scores.</p>
                  </div>
                  <button 
                    onClick={addScoreRange} 
                    className="text-xs font-bold text-sky-600 hover:text-sky-800 flex items-center gap-1 cursor-pointer font-sans"
                  >
                    <Plus className="w-4 h-4" /> Add Severity Band
                  </button>
                </div>

                {scoreRanges.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No severity scales configured. Gaps will cause evaluation calculation failures.</p>
                ) : (
                  <div className="space-y-4">
                    {scoreRanges.map((range, idx) => (
                      <div key={idx} className="p-4 border border-white/60 bg-white/35 backdrop-blur-sm rounded-xl grid grid-cols-1 md:grid-cols-12 gap-3 items-start relative">
                        <button 
                          onClick={() => removeScoreRange(idx)}
                          className="absolute -top-1 -right-1 md:top-3 md:right-3 text-slate-400 hover:text-rose-600 transition bg-white md:bg-transparent shadow-sm md:shadow-none p-1 rounded-full cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        
                        <div className="md:col-span-3">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Band Title</label>
                          <input 
                            type="text" 
                            value={range.label}
                            onChange={(e) => updateScoreRange(idx, { label: e.target.value })}
                            className="w-full px-2.5 py-1.5 border border-white/50 rounded-lg text-xs font-bold focus:outline-none bg-white/40"
                          />
                        </div>

                        <div className="md:col-span-2 grid grid-cols-2 gap-1.5">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Min</label>
                            <input 
                              type="number" 
                              value={range.min}
                              onChange={(e) => updateScoreRange(idx, { min: Number(e.target.value) })}
                              className="w-full px-2 py-1.5 border border-white/50 rounded-lg text-xs font-semibold text-center focus:outline-none bg-white/40"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Max</label>
                            <input 
                              type="number" 
                              value={range.max}
                              onChange={(e) => updateScoreRange(idx, { max: Number(e.target.value) })}
                              className="w-full px-2 py-1.5 border border-white/50 rounded-lg text-xs font-semibold text-center focus:outline-none bg-white/40"
                            />
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Color Scheme</label>
                          <select 
                            value={range.color}
                            onChange={(e) => updateScoreRange(idx, { color: e.target.value, severity: e.target.value })}
                            className="w-full px-2 py-1.5 border border-white/50 rounded-lg text-xs bg-white font-medium focus:outline-none"
                          >
                            <option value="emerald">Emerald (Safe)</option>
                            <option value="teal">Teal (Stable)</option>
                            <option value="amber">Amber (Warning)</option>
                            <option value="rose">Rose (Severe)</option>
                          </select>
                        </div>

                        <div className="md:col-span-5">
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Severity Custom Advice message</label>
                          <textarea 
                            value={range.message}
                            onChange={(e) => updateScoreRange(idx, { message: e.target.value })}
                            rows={2}
                            className="w-full px-2.5 py-1.5 border border-white/50 rounded-lg text-[11px] leading-relaxed resize-none focus:outline-none bg-white/40"
                            placeholder="Details shown to end user..."
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

        </div>
      </div>

    </div>
  );
}
