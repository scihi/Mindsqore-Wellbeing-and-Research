import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowLeft, ArrowRight, AlertCircle, Sparkles, ShieldCheck, Activity, BookOpen, Clock } from 'lucide-react';
import { CompositeAssessment, Questionnaire, CompositeAssessmentSession } from '../../types';
import { ProgressIndicator } from '../../components/ProgressIndicator';
import { calculateCompositeAssessment } from '../../services/compositeEngine';
import { SafetyCrisisNotice, isSafetyItemTriggered } from '../../components/common/SafetyCrisisNotice';

interface CompositeAssessmentWizardProps {
  composite: CompositeAssessment | undefined;
  questionnaires: Questionnaire[];
  onCancel: () => void;
  onSubmit: (sessionData: CompositeAssessmentSession) => void;
}

export function CompositeAssessmentWizard({ composite, questionnaires, onCancel, onSubmit }: CompositeAssessmentWizardProps) {
  const [started, setStarted] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState('');

  // 1. Flatten all questions with scale ownership
  const allQuestions = useMemo(() => {
    if (!composite) return [];
    
    return composite.components.flatMap((comp, scaleIdx) => {
      const qObj = questionnaires.find(q => q.id === comp.scaleId);
      if (!qObj) return [];
      
      return qObj.questions.map(q => ({
        ...q,
        scaleId: comp.scaleId,
        scaleTitle: qObj.title,
        scaleIndex: scaleIdx + 1,
        totalScales: composite.components.length
      }));
    });
  }, [composite, questionnaires]);

  if (!composite) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center font-sans">
        <p className="text-slate-600">Composite Assessment not found.</p>
        <button onClick={onCancel} className="mt-4 px-4 py-2 bg-slate-950 text-white rounded-xl cursor-pointer">
          Return to Hub
        </button>
      </div>
    );
  }

  const totalQuestions = allQuestions.length;
  const currentQuestion = allQuestions[currentStep] || null;

  const handleSelectOption = (value: string) => {
    if (!currentQuestion) return;
    setValidationError('');
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: value
    }));
  };

  const handleNext = () => {
    if (!currentQuestion) return;
    if (currentQuestion.required && answers[currentQuestion.id] === undefined) {
      setValidationError('Please select an option to continue.');
      return;
    }
    
    if (currentStep < totalQuestions - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      calculateAndSubmit();
    }
  };

  const handlePrevious = () => {
    setValidationError('');
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const calculateAndSubmit = () => {
    // Check if any required question is missing
    const missing = allQuestions.filter(q => q.required && answers[q.id] === undefined);
    if (missing.length > 0) {
      setValidationError('Some required prompts have not been answered.');
      return;
    }

    // Run scoring engine
    const results = calculateCompositeAssessment(composite, questionnaires, answers);

    const sessionResult: CompositeAssessmentSession = {
      id: 'c-sess-' + Date.now(),
      compositeId: composite.id,
      version: composite.version,
      startedAt: new Date(Date.now() - 60000 * 5).toISOString(), // 5 mins ago approx
      completedAt: new Date().toISOString(),
      answers,
      results
    };

    onSubmit(sessionResult);
  };

  // Render Intro Screen if not started
  if (!started) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto px-4 py-12 font-sans"
      >
        <div className="bg-white/65 backdrop-blur-2xl border border-indigo-100 rounded-3xl p-8 sm:p-12 shadow-xl relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-48 h-48 bg-indigo-500/5 blur-[50px] rounded-full"></div>
          
          <div className="flex items-center justify-between mb-6">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              Unified Profile Evaluation
            </span>
            <button 
              onClick={onCancel} 
              className="text-slate-400 hover:text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-4 leading-tight">
            {composite.title}
          </h1>

          <p className="text-base text-slate-600 mb-6 leading-relaxed">
            {composite.description}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex gap-3 items-start">
              <BookOpen className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-xs text-slate-700 block uppercase tracking-wider mb-0.5">Primary Purpose</strong>
                <span className="text-xs text-slate-500">{composite.purpose}</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex gap-3 items-start">
              <Clock className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <strong className="text-xs text-slate-700 block uppercase tracking-wider mb-0.5">Estimated Duration</strong>
                <span className="text-xs text-slate-500">{composite.estTime} • {totalQuestions} total prompts</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-6 mb-8">
            <h3 className="text-sm font-bold text-slate-800 mb-2">Instructions</h3>
            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              {composite.instructions}
            </p>

            <div className="bg-amber-50/50 border border-amber-200/50 rounded-2xl p-4 flex gap-3 text-xs text-amber-900 leading-relaxed">
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-800 block mb-0.5">Agreement & Disclosure</strong>
                {composite.consentText}
              </div>
            </div>

            {totalQuestions === 0 && (
              <div className="mt-4 bg-rose-50 border border-rose-200/50 rounded-2xl p-4 flex gap-3 text-xs text-rose-900 leading-relaxed">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-rose-800 block mb-0.5">Configuration Required</strong>
                  This composite assessment does not have any questions or component scales configured yet. Please contact the system administrator.
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => setStarted(true)}
            disabled={totalQuestions === 0}
            className={`w-full bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2 cursor-pointer ${
              totalQuestions === 0 ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <span>Agree & Begin Profile</span>
            <ArrowRight className="w-4 h-4 text-white" />
          </button>
        </div>
      </motion.div>
    );
  }

  // Determine section headers based on visibility settings
  const showSectionHeader = currentQuestion && (composite.visibilitySettings.showScaleNames || composite.visibilitySettings.showScaleBoundaries);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 font-sans">
      {/* HEADER METADATA */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-0.5">Unified Questionnaire</span>
          <h3 className="text-lg font-bold text-slate-800 line-clamp-1">{composite.title}</h3>
        </div>
        <button 
          onClick={onCancel} 
          className="text-xs font-semibold text-slate-400 hover:text-slate-800 transition flex items-center gap-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>Exit Assessment</span>
        </button>
      </div>

      {/* DETAILED PROGRESS INDICATOR */}
      <div className="mb-8">
        <ProgressIndicator current={currentStep + 1} total={totalQuestions} />
      </div>

      {/* MAIN QUESTION BLOCK CONTAINER */}
      <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 sm:p-10 shadow-sm transition-all min-h-[340px] flex flex-col justify-between">
        <div>
          {showSectionHeader && currentQuestion && (
            <span className="inline-flex items-center gap-1 text-[10px] tracking-wider uppercase font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-200/50 px-2.5 py-1 rounded-md mb-3">
              <Activity className="w-3.5 h-3.5 text-indigo-500" />
              Section {currentQuestion.scaleIndex} of {currentQuestion.totalScales}: {currentQuestion.scaleTitle}
            </span>
          )}
          
          <AnimatePresence mode="wait">
            {currentQuestion && (
              <motion.div
                key={currentQuestion.id}
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.2 }}
                className="mt-2"
              >
                <h4 className="text-lg sm:text-xl font-bold text-slate-800 leading-snug mb-8">
                  {currentQuestion.text}
                </h4>

                {/* LIKERT OPTIONS */}
                <div className="space-y-3">
                  {currentQuestion.options.map((opt) => {
                    const isSelected = answers[currentQuestion.id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleSelectOption(opt.value)}
                        className={`w-full text-left p-4 rounded-2xl border text-sm font-semibold transition-all flex items-center justify-between cursor-pointer ${
                          isSelected 
                            ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-100' 
                            : 'bg-white/60 border-slate-200 text-slate-700 hover:bg-white/90 hover:border-slate-300'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? 'border-white bg-white/20' : 'border-slate-300 bg-slate-50'
                        }`}>
                          {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-white"></div>}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {isSafetyItemTriggered(currentQuestion, answers[currentQuestion.id]) && (
                  <SafetyCrisisNotice />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* CONTROLS BAR */}
        <div className="border-t border-slate-100 mt-8 pt-6">
          {validationError && (
            <div className="mb-4 text-xs font-semibold text-rose-600 flex items-center gap-1.5 bg-rose-50 p-3 rounded-xl border border-rose-100">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="flex justify-between items-center gap-4">
            <button
              onClick={handlePrevious}
              disabled={currentStep === 0}
              className={`px-5 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition cursor-pointer ${
                currentStep === 0 
                  ? 'text-slate-300 border border-slate-100 cursor-not-allowed bg-slate-50/50' 
                  : 'text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <button
              onClick={handleNext}
              className="px-6 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-md cursor-pointer"
            >
              <span>{currentStep === totalQuestions - 1 ? 'Submit & Process' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
