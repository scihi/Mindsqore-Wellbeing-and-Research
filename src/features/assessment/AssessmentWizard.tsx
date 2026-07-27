import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowLeft, ArrowRight, AlertCircle } from 'lucide-react';
import { Questionnaire, SessionResult } from '../../types';
import { ProgressIndicator } from '../../components/ProgressIndicator';
import { calculateItemScore } from '../../services/scoringEngine';
import { SafetyCrisisNotice, isSafetyItemTriggered } from '../../components/common/SafetyCrisisNotice';

interface AssessmentWizardProps {
  questionnaire: Questionnaire | undefined;
  onCancel: () => void;
  onSubmit: (sessionData: SessionResult) => void;
}

export function AssessmentWizard({ questionnaire, onCancel, onSubmit }: AssessmentWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState('');

  if (!questionnaire) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-slate-600">Questionnaire not found.</p>
        <button onClick={onCancel} className="mt-4 px-4 py-2 bg-slate-950 text-white rounded-xl">
          Return to Hub
        </button>
      </div>
    );
  }

  const totalQuestions = questionnaire.questions.length;
  const currentQuestion = questionnaire.questions[currentStep];

  const handleSelectOption = (value: string) => {
    setValidationError('');
    setAnswers(prev => ({
      ...prev,
      [currentQuestion.id]: value
    }));
  };

  const handleNext = () => {
    // Validate if question is required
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
    // Double check all responses are validated
    const missing = questionnaire.questions.filter(q => q.required && answers[q.id] === undefined);
    if (missing.length > 0) {
      setValidationError('Some required questions have not been completed.');
      return;
    }

    let totalScore = 0;
    const subscaleScores: Record<string, { name: string; score: number; maxScore: number }> = {};

    // Initialize subscales
    if (questionnaire.subscales) {
      questionnaire.subscales.forEach(sub => {
        subscaleScores[sub.id] = { name: sub.name, score: 0, maxScore: 0 };
      });
    }

    questionnaire.questions.forEach(q => {
      const rawValue = answers[q.id];
      if (rawValue !== undefined) {
        const itemScore = calculateItemScore(q, rawValue);
        totalScore += itemScore;

        // Log item score in Subscale structure
        if (q.subscaleId && subscaleScores[q.subscaleId]) {
          subscaleScores[q.subscaleId].score += itemScore;
          const maxOptScore = Math.max(...q.options.map(o => Number(o.score || 0)));
          subscaleScores[q.subscaleId].maxScore += maxOptScore;
        }
      }
    });

    // Determine max possible score
    const maxPossibleScore = questionnaire.questions.reduce((sum, q) => {
      const optScores = (q.options || []).map(o => Number(o.score || 0));
      return sum + (optScores.length > 0 ? Math.max(...optScores) : 0);
    }, 0);

    // Determine Matched Severity Band
    let matchedBand = questionnaire.scoreRanges?.find(r => totalScore >= r.min && totalScore <= r.max);

    if (!matchedBand && questionnaire.scoreRanges?.length > 0) {
      const sorted = [...questionnaire.scoreRanges].sort((a, b) => a.min - b.min);
      if (totalScore < sorted[0].min) matchedBand = sorted[0];
      else if (totalScore > sorted[sorted.length - 1].max) matchedBand = sorted[sorted.length - 1];
    }

    if (!matchedBand) {
      const pct = maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;
      let label = 'Moderate Alignment';
      let severity = 'moderate';
      let color = 'teal';
      let message = `Your evaluation on ${questionnaire.title} yielded a total score of ${totalScore} out of ${maxPossibleScore} (~${Math.round(pct)}%).`;

      if (pct <= 25) {
        label = 'Baseline Level';
        severity = 'low';
        color = 'emerald';
        message = `Your score of ${totalScore} out of ${maxPossibleScore} (~${Math.round(pct)}%) indicates minimal symptom endorsement or low trait expression.`;
      } else if (pct <= 50) {
        label = 'Mild / Moderate Range';
        severity = 'normal';
        color = 'teal';
        message = `Your score of ${totalScore} out of ${maxPossibleScore} (~${Math.round(pct)}%) indicates mild-to-moderate endorsement across primary sub-dimensions.`;
      } else if (pct <= 75) {
        label = 'Moderate / Elevated Range';
        severity = 'moderate';
        color = 'amber';
        message = `Your score of ${totalScore} out of ${maxPossibleScore} (~${Math.round(pct)}%) indicates moderate to elevated scores across several subscales.`;
      } else {
        label = 'Elevated Expression';
        severity = 'high';
        color = 'rose';
        message = `Your score of ${totalScore} out of ${maxPossibleScore} (~${Math.round(pct)}%) represents high endorsement across primary evaluated dimensions.`;
      }

      matchedBand = {
        min: 0,
        max: maxPossibleScore || 999,
        label,
        severity,
        message,
        color
      };
    }

    const sessionResult: SessionResult = {
      id: 'sess-' + Date.now(),
      questionnaireId: questionnaire.id,
      version: questionnaire.version,
      startedAt: new Date(Date.now() - 60000 * 3).toISOString(), // Simulated duration
      completedAt: new Date().toISOString(),
      answers,
      results: {
        score: totalScore,
        subscaleScores,
        matchedBand
      }
    };

    onSubmit(sessionResult);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      {/* HEADER METADATA */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-400">Assessment Process</h2>
          <h3 className="text-lg font-bold text-slate-800 line-clamp-1">{questionnaire.title}</h3>
        </div>
        <button 
          onClick={onCancel} 
          className="text-xs font-semibold text-slate-400 hover:text-slate-800 transition flex items-center gap-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>Exit Screening</span>
        </button>
      </div>

      {/* DETAILED PROGRESS INDICATOR */}
      <div className="mb-8">
        <ProgressIndicator current={currentStep + 1} total={totalQuestions} />
      </div>

      {/* MAIN QUESTION BLOCK CONTAINER */}
      <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 sm:p-10 shadow-sm transition-all min-h-[340px] flex flex-col justify-between">
        <div>
          {currentQuestion.subscaleId && questionnaire.subscales && (
            <span className="inline-block text-[10px] tracking-wider uppercase font-extrabold text-teal-700 bg-teal-100/60 border border-teal-200/20 px-2.5 py-1 rounded-md mb-2">
              Analyzing Focus: {questionnaire.subscales.find(s => s.id === currentQuestion.subscaleId)?.name || 'Category Focus'}
            </span>
          )}
          
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ duration: 0.2 }}
            >
              <h4 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug mb-8 font-sans">
                {currentQuestion.text}
              </h4>

              {/* ANSWER INPUT INTERFACES */}
              {currentQuestion.type === 'likert' && (
                <div className="grid grid-cols-1 gap-3">
                  {currentQuestion.options.map((opt) => {
                    const isSelected = answers[currentQuestion.id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleSelectOption(opt.value)}
                        className={`w-full p-4 rounded-xl text-left font-medium text-sm sm:text-base border transition-all flex items-center justify-between group cursor-pointer ${
                          isSelected 
                            ? 'bg-sky-600/10 border-sky-400 text-sky-950 ring-2 ring-sky-300/35 shadow-sm' 
                            : 'bg-white/40 backdrop-blur-md border-white/50 hover:bg-white/80 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-5 h-5 rounded-full border flex items-center justify-center text-xs shrink-0 ${
                            isSelected ? 'border-sky-500 bg-sky-500 text-white font-bold' : 'border-slate-300 bg-white group-hover:border-slate-400'
                          }`}>
                            {isSelected && <span className="w-1.5 h-1.5 bg-white rounded-full"></span>}
                          </span>
                          <span>{opt.label}</span>
                        </div>
                        {currentQuestion.reverseScored && (
                          <span className="text-[10px] font-bold text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity">
                            Adjusted scoring active
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {isSafetyItemTriggered(currentQuestion, answers[currentQuestion.id]) && (
                <SafetyCrisisNotice />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ACTION FOOTER */}
        <div className="mt-10 border-t border-slate-200/60 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            {validationError && (
              <span className="text-rose-600 text-xs font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                {validationError}
              </span>
            )}
          </div>
          <div className="flex items-center justify-end gap-3 self-end sm:self-auto w-full sm:w-auto">
            <button
              onClick={handlePrevious}
              disabled={currentStep === 0}
              className={`px-5 py-3 rounded-xl text-sm font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                currentStep === 0 
                  ? 'border-white/20 bg-white/10 text-slate-300 cursor-not-allowed' 
                  : 'border-white/50 bg-white/40 backdrop-blur-sm hover:bg-white/80 text-slate-600'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            <button
              onClick={handleNext}
              className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold flex items-center gap-1.5 shadow-lg shadow-sky-200/50 transition cursor-pointer"
            >
              <span>{currentStep === totalQuestions - 1 ? 'Finish & Analyze' : 'Next Question'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
