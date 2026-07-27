import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Clock, 
  ChevronRight, 
  ChevronLeft, 
  AlertTriangle, 
  HelpCircle, 
  Play, 
  Pause, 
  Coffee, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { TestBattery, BatteryComponent, BatterySession, Question, TimingEvent } from '../../types';
import { getLocalStorage, saveLocalStorage } from '../../services/database';
import { SafetyCrisisNotice, isSafetyItemTriggered } from '../../components/common/SafetyCrisisNotice';

interface BatteryWizardProps {
  battery: TestBattery;
  currentUser: any;
  onCancel: () => void;
  onSubmitSession: (session: BatterySession) => void;
}

export function BatteryWizard({
  battery,
  currentUser,
  onCancel,
  onSubmitSession
}: BatteryWizardProps) {
  // Session Recovery or New Setup
  const [session, setSession] = useState<BatterySession>(() => {
    const sessions = getLocalStorage<BatterySession[]>('mindscore_battery_sessions', []);
    const userId = currentUser ? currentUser.id || currentUser.username : 'guest';
    const activeSession = sessions.find(s => s.batteryId === battery.id && s.userId === userId && s.status === 'in_progress');
    
    if (activeSession) {
      return activeSession;
    }

    // Initialize new session with randomized seed & order
    const seed = `seed-${Math.random().toString(36).substring(2, 9)}`;
    const compOrder = battery.components.map(c => c.id);
    
    const randomizedItemOrderMap: Record<string, string[]> = {};
    battery.components.forEach(comp => {
      const qIds = (comp.questions || []).map(q => q.id);
      if (comp.randomizeItems) {
        // shuffle questions cleanly
        qIds.sort(() => Math.random() - 0.5);
      }
      randomizedItemOrderMap[comp.id] = qIds;
    });

    const newSession: BatterySession = {
      id: `bsess-${Date.now()}`,
      batteryId: battery.id,
      batteryVersion: battery.version,
      userId: userId,
      startedAt: new Date().toISOString(),
      status: 'in_progress',
      randomizationSeedUsed: seed,
      randomizedComponentOrder: compOrder,
      randomizedItemOrderMap,
      randomizedOptionOrderMap: {},
      timingEvents: [{ type: 'start_battery', timestamp: new Date().toISOString() }],
      answers: {},
      timeAccommodationsPercent: 0 // default normal time
    };

    // Save initial session
    saveLocalStorage('mindscore_battery_sessions', [newSession, ...sessions]);
    return newSession;
  });

  // Navigation indexes
  const [activeComponentIndex, setActiveComponentIndex] = useState<number>(0);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number>(0);

  // Accommodated timing limits
  const activeComponent = battery.components.find(c => c.id === session.randomizedComponentOrder[activeComponentIndex]);
  const activeQuestionsList = activeComponent 
    ? (session.randomizedItemOrderMap[activeComponent.id] || []).map(qId => 
        (activeComponent.questions || []).find(q => q.id === qId)
      ).filter(Boolean) as Question[]
    : [];
  const activeQuestion = activeQuestionsList[activeQuestionIndex];

  // Timing limits calculations
  const componentTimeLimit = activeComponent?.timeLimitSeconds 
    ? activeComponent.timeLimitSeconds * (1 + (session.timeAccommodationsPercent || 0) / 100) 
    : undefined;

  const [timeRemaining, setTimeRemaining] = useState<number | null>(() => {
    if (!componentTimeLimit) return null;
    
    // Calculate elapsed time from session start/resume
    const componentStartEvents = session.timingEvents.filter(
      e => e.type === 'start_component' && e.componentId === activeComponent?.id
    );
    if (componentStartEvents.length > 0) {
      const lastStart = new Date(componentStartEvents[componentStartEvents.length - 1].timestamp).getTime();
      const elapsed = (Date.now() - lastStart) / 1000;
      return Math.max(0, Math.round(componentTimeLimit - elapsed));
    }
    return componentTimeLimit;
  });

  // Control flags
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isBreak, setIsBreak] = useState<boolean>(false);
  const [breakTimer, setBreakTimer] = useState<number>(0);
  const [showWarning, setShowWarning] = useState<boolean>(false);
  const [isConsentChecked, setIsConsentChecked] = useState<boolean>(false);
  const [viewState, setViewState] = useState<'consent' | 'instructions' | 'testing'>('consent');

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Time logging and heartbeat event
  useEffect(() => {
    if (viewState !== 'testing' || isPaused || isBreak) return;

    if (timeRemaining !== null) {
      timerRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev === null) return null;
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            handleComponentTimeout();
            return 0;
          }
          // Flash warning if below threshold
          const threshold = activeComponent?.warningThresholdSeconds || 30;
          if (prev - 1 <= threshold) {
            setShowWarning(true);
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [viewState, isPaused, isBreak, activeComponentIndex, timeRemaining]);

  // Handle automatic timeout submission
  const handleComponentTimeout = () => {
    logTimingEvent('end_component', activeComponent?.id);
    if (activeComponentIndex < session.randomizedComponentOrder.length - 1) {
      // Trigger break or move to next
      triggerBreakOrNext();
    } else {
      completeSession();
    }
  };

  // Helper to log timing events
  const logTimingEvent = (type: TimingEvent['type'], componentId?: string, questionId?: string, customSession?: BatterySession) => {
    setSession(prev => {
      const base = customSession || prev;
      const updatedEvents = [
        ...base.timingEvents,
        { type, timestamp: new Date().toISOString(), componentId, questionId }
      ];
      const updated = {
        ...base,
        timingEvents: updatedEvents
      };
      updateStoredSessions(updated);
      return updated;
    });
  };

  const updateStoredSessions = (updated: BatterySession) => {
    const sessions = getLocalStorage<BatterySession[]>('mindscore_battery_sessions', []);
    const idx = sessions.findIndex(s => s.id === updated.id);
    if (idx !== -1) {
      sessions[idx] = updated;
    } else {
      sessions.unshift(updated);
    }
    saveLocalStorage('mindscore_battery_sessions', sessions);
  };

  // Triggering the break countdown or directly moving to next component
  const triggerBreakOrNext = () => {
    if (activeComponent?.breakAfterSeconds && battery.visibilitySettings.showBreaks) {
      setIsBreak(true);
      setBreakTimer(activeComponent.breakAfterSeconds);
      logTimingEvent('break_start', activeComponent.id);
      
      const breakInterval = setInterval(() => {
        setBreakTimer(prev => {
          if (prev <= 1) {
            clearInterval(breakInterval);
            setIsBreak(false);
            logTimingEvent('break_end', activeComponent.id);
            advanceToNextComponent();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      advanceToNextComponent();
    }
  };

  const advanceToNextComponent = () => {
    const nextIdx = activeComponentIndex + 1;
    setActiveComponentIndex(nextIdx);
    setActiveQuestionIndex(0);
    setShowWarning(false);

    const nextComp = battery.components[nextIdx];
    if (nextComp) {
      logTimingEvent('start_component', nextComp.id);
      if (nextComp.timeLimitSeconds) {
        setTimeRemaining(nextComp.timeLimitSeconds * (1 + (session.timeAccommodationsPercent || 0) / 100));
      } else {
        setTimeRemaining(null);
      }
    }
  };

  // Handle individual input changes
  const handleAnswerChange = (value: string) => {
    if (!activeComponent || !activeQuestion) return;

    // Retrieve previous timing for question if view logged
    const qViews = session.timingEvents.filter(e => e.type === 'item_view' && e.questionId === activeQuestion.id);
    let timeSpent = 0;
    if (qViews.length > 0) {
      const lastView = new Date(qViews[qViews.length - 1].timestamp).getTime();
      timeSpent = Date.now() - lastView;
    }

    const compAnswers = session.answers[activeComponent.id] || {};
    const updatedAnswers = {
      ...session.answers,
      [activeComponent.id]: {
        ...compAnswers,
        [activeQuestion.id]: {
          value,
          timeElapsedMs: (compAnswers[activeQuestion.id]?.timeElapsedMs || 0) + timeSpent,
          answeredAt: new Date().toISOString()
        }
      }
    };

    const updatedSession = {
      ...session,
      answers: updatedAnswers
    };

    logTimingEvent('item_answer', activeComponent.id, activeQuestion.id, updatedSession);
  };

  // Next and Back navigation helpers
  const handleNext = () => {
    if (activeQuestionIndex < activeQuestionsList.length - 1) {
      setActiveQuestionIndex(prev => prev + 1);
      const nextQ = activeQuestionsList[activeQuestionIndex + 1];
      if (nextQ) logTimingEvent('item_view', activeComponent?.id, nextQ.id);
    } else {
      logTimingEvent('end_component', activeComponent?.id);
      if (activeComponentIndex < session.randomizedComponentOrder.length - 1) {
        triggerBreakOrNext();
      } else {
        completeSession();
      }
    }
  };

  const handleBack = () => {
    if (activeQuestionIndex > 0) {
      setActiveQuestionIndex(prev => prev - 1);
      const prevQ = activeQuestionsList[activeQuestionIndex - 1];
      if (prevQ) logTimingEvent('item_view', activeComponent?.id, prevQ.id);
    }
  };

  // Pause states
  const handleTogglePause = () => {
    if (!activeComponent?.allowPause) return;
    setIsPaused(prev => {
      const next = !prev;
      logTimingEvent(next ? 'pause' : 'resume', activeComponent.id);
      return next;
    });
  };

  // Accommodation toggle (only allowed prior to testing start)
  const toggleAccommodations = () => {
    if (viewState === 'testing') return;
    setSession(prev => {
      const updated = {
        ...prev,
        timeAccommodationsPercent: prev.timeAccommodationsPercent === 0 ? 50 : 0 // +50% extra time
      };
      updateStoredSessions(updated);
      return updated;
    });
  };

  // Start actual subtest
  const startTesting = () => {
    setViewState('testing');
    const firstComp = battery.components[0];
    if (firstComp) {
      logTimingEvent('start_component', firstComp.id);
      const firstQ = (firstComp.questions || [])[0];
      if (firstQ) logTimingEvent('item_view', firstComp.id, firstQ.id);
      
      if (firstComp.timeLimitSeconds) {
        setTimeRemaining(firstComp.timeLimitSeconds * (1 + (session.timeAccommodationsPercent || 0) / 100));
      }
    }
  };

  // Submit and evaluate full results
  const completeSession = () => {
    // Check if session contains any open text creativity responses
    let needsHumanReview = false;
    battery.components.forEach(comp => {
      if (comp.type === 'creativity_prompt' || comp.type === 'divergent_thinking') {
        needsHumanReview = true;
      }
    });

    const finalStatus = needsHumanReview ? 'awaiting_human_scoring' : 'completed';

    const completedSession: BatterySession = {
      ...session,
      completedAt: new Date().toISOString(),
      status: finalStatus
    };

    // Store completed session
    updateStoredSessions(completedSession);
    onSubmitSession(completedSession);
  };

  // Render logic for different states
  if (viewState === 'consent') {
    return (
      <div className="max-w-3xl mx-auto bg-white border border-slate-200/80 rounded-3xl p-8 shadow-md space-y-6" id="battery-consent-panel">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">{battery.title}</h2>
            <p className="text-slate-400 text-xs">Agreement for Clinical Screening & Educational Evaluation</p>
          </div>
        </div>

        <div className="space-y-4 text-slate-600 text-sm leading-relaxed max-h-96 overflow-y-auto bg-slate-50 border border-slate-200/50 p-4 rounded-2xl">
          <h4 className="font-bold text-slate-800">Pre-Assessment Disclaimers:</h4>
          <p>{battery.disclaimer}</p>
          
          <h4 className="font-bold text-slate-800">Purpose and Intended Group:</h4>
          <p>{battery.purpose} Intended primarily for {battery.intendedPopulation}.</p>

          <h4 className="font-bold text-slate-800 font-sans text-xs">Privacy & Data Safeguards:</h4>
          <p>MindSqore is committed to preserving local and private screening histories. All responses, including typing velocities and completed sequences, are calculated securely. No diagnostic evaluations or clinical records are generated or exported.</p>
        </div>

        {/* Accommodations Toggle */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between">
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold text-slate-700">Special Accommodations</h4>
            <p className="text-xs text-slate-400">Request additional processing and reading time limits.</p>
          </div>
          <button
            onClick={toggleAccommodations}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
              session.timeAccommodationsPercent && session.timeAccommodationsPercent > 0
                ? 'bg-amber-100 text-amber-800 border-amber-300'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {session.timeAccommodationsPercent && session.timeAccommodationsPercent > 0 ? '+50% Additional Time Active' : 'Configure +50% Time'}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="consent-checkbox"
            checked={isConsentChecked}
            onChange={(e) => setIsConsentChecked(e.target.checked)}
            className="w-4.5 h-4.5 text-indigo-600 border-slate-300 rounded cursor-pointer"
          />
          <label htmlFor="consent-checkbox" className="text-sm font-semibold text-slate-600 cursor-pointer select-none">
            I understand and agree to the educational screening terms outlined above.
          </label>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-6">
          <button
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            disabled={!isConsentChecked}
            onClick={() => setViewState('instructions')}
            className={`px-5 py-2.5 rounded-xl text-white font-bold transition flex items-center gap-1 cursor-pointer ${
              isConsentChecked ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-slate-300 cursor-not-allowed'
            }`}
          >
            <span>Proceed</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  if (viewState === 'instructions') {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200/80 rounded-3xl p-8 shadow-md space-y-6" id="battery-instr-panel">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
            <Clock className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Test Instructions</h2>
            <p className="text-slate-400 text-xs">Pacing and subtest administration rules</p>
          </div>
        </div>

        <div className="space-y-4 text-slate-600 text-sm leading-relaxed">
          <p>{battery.instructions}</p>
          <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl space-y-3">
            <h4 className="font-bold text-slate-700 flex items-center gap-1.5">
              <AlertCircle className="w-4.5 h-4.5 text-indigo-500" />
              Subtest Schedule:
            </h4>
            <ul className="list-disc pl-5 space-y-1 text-slate-500 text-xs">
              {battery.components.map((c, i) => (
                <li key={c.id}>
                  <strong>Subtest {i + 1}: {c.title}</strong> — {c.description} 
                  {c.timeLimitSeconds ? ` (${Math.round((c.timeLimitSeconds * (1 + (session.timeAccommodationsPercent || 0) / 100)) / 60)}m time limit)` : ' (Untimed)'}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-6">
          <button
            onClick={() => setViewState('consent')}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 transition cursor-pointer"
          >
            Back
          </button>
          <button
            onClick={startTesting}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition flex items-center gap-1 cursor-pointer shadow-lg shadow-indigo-100"
          >
            <span>Begin Evaluation</span>
            <Play className="w-4 h-4 fill-current" />
          </button>
        </div>
      </div>
    );
  }

  // Active testing viewport
  const currentAnswer = activeComponent && activeQuestion
    ? session.answers[activeComponent.id]?.[activeQuestion.id]?.value || ''
    : '';

  return (
    <div className="max-w-4xl mx-auto space-y-6" id="battery-testing-panel">
      {/* TIMING AND NAVIGATION TOP BAR */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-4 shadow-sm flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-600 text-xs font-bold uppercase border border-slate-200">
            {battery.abbreviation}
          </span>
          {battery.visibilitySettings.showComponentNames && activeComponent && (
            <h3 className="font-bold text-slate-700 text-sm md:text-base">
              {activeComponent.title}
            </h3>
          )}
        </div>

        {/* TIMER DISPLAY */}
        <div className="flex items-center gap-4">
          {componentTimeLimit && timeRemaining !== null && (
            <div className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl border text-sm font-bold transition-all ${
              showWarning 
                ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse' 
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}>
              <Clock className={`w-4 h-4 ${showWarning ? 'text-rose-500' : 'text-slate-400'}`} />
              <span>
                {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
              </span>
            </div>
          )}

          {/* PAUSE BUTTON */}
          {activeComponent?.allowPause && (
            <button
              onClick={handleTogglePause}
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title={isPaused ? "Resume Screener" : "Pause Screener"}
            >
              {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* PAUSE / OVERLAY SHIELD */}
      {isPaused && (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-md space-y-4">
          <Coffee className="w-12 h-12 text-indigo-500 mx-auto" />
          <h2 className="text-2xl font-bold text-slate-800">Screener Paused</h2>
          <p className="text-slate-500 text-sm max-w-md mx-auto">
            Your timers are frozen. Resume whenever you are ready to continue with focus.
          </p>
          <button
            onClick={handleTogglePause}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl transition cursor-pointer"
          >
            Resume Screener
          </button>
        </div>
      )}

      {/* BREAK OVERLAY */}
      {isBreak && (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center shadow-md space-y-4">
          <Coffee className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
          <h2 className="text-2xl font-bold text-slate-800">Intermission / Break</h2>
          <p className="text-slate-500 text-sm max-w-sm mx-auto">
            Rest your eyes and breathe deep before starting the next subtest.
          </p>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-50 border border-emerald-100 text-3xl font-extrabold text-emerald-600">
            {breakTimer}s
          </div>
        </div>
      )}

      {/* CORE ASSESSMENT QUESTION PANEL */}
      {!isPaused && !isBreak && activeComponent && activeQuestion && (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeComponent.id}-${activeQuestion.id}`}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white border border-slate-200/80 rounded-3xl p-8 shadow-sm space-y-8"
          >
            {/* Component instructions banner if set */}
            {activeQuestionIndex === 0 && activeComponent.instructions && (
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-4 text-xs text-indigo-800 font-medium leading-relaxed">
                {activeComponent.instructions}
              </div>
            )}

            {/* Question Text & Prompt */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                {battery.visibilitySettings.showProgressBySection && (
                  <span>Subtest {activeComponentIndex + 1} of {battery.components.length}</span>
                )}
                {battery.visibilitySettings.showProgressByItem && (
                  <span>Item {activeQuestionIndex + 1} of {activeQuestionsList.length}</span>
                )}
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-800 leading-snug tracking-tight">
                {activeQuestion.text}
              </h2>
            </div>

            {/* INPUT FIELDS / CHOICES DYNAMIC DISPLAY */}
            <div className="space-y-4">
              {(activeQuestion.type === 'multiple_choice' || 
                activeQuestion.type === 'multiple-choice' || 
                activeQuestion.type === 'likert' || 
                activeQuestion.type === 'rating_scale' || 
                (activeQuestion.options && activeQuestion.options.length > 0)) && (
                <div className="grid grid-cols-1 gap-3">
                  {activeQuestion.options.map(opt => {
                    const isSelected = currentAnswer === opt.value || currentAnswer === opt.label;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleAnswerChange(opt.value)}
                        className={`text-left px-5 py-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected 
                            ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-200 text-indigo-900 font-semibold' 
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {(activeQuestion.type === 'numeric_input' || activeQuestion.type === 'numeric-input' || activeQuestion.type === 'number') && (!activeQuestion.options || activeQuestion.options.length === 0) && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={currentAnswer}
                    onChange={(e) => handleAnswerChange(e.target.value)}
                    placeholder="Type numbers only..."
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-2xl outline-none text-lg font-bold tracking-widest text-slate-800 transition-all"
                  />
                  <p className="text-[11px] text-slate-400">Press Next when complete.</p>
                </div>
              )}

              {(activeQuestion.type === 'open_text' || activeQuestion.type === 'open-text' || activeQuestion.type === 'text' || activeQuestion.type === 'text_response') && (!activeQuestion.options || activeQuestion.options.length === 0) && (
                <div className="space-y-2">
                  <textarea
                    rows={4}
                    value={currentAnswer}
                    onChange={(e) => handleAnswerChange(e.target.value)}
                    placeholder="Type your response here..."
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-2xl outline-none text-sm text-slate-700 transition-all leading-relaxed"
                  />
                  <p className="text-[11px] text-slate-400">Provide your detailed response before advancing.</p>
                </div>
              )}

              {isSafetyItemTriggered(activeQuestion, currentAnswer) && (
                <SafetyCrisisNotice />
              )}
            </div>

            {/* FOOTER NAVIGATION */}
            <div className="border-t border-slate-100 pt-6 flex items-center justify-between">
              <button
                disabled={activeQuestionIndex === 0}
                onClick={handleBack}
                className={`px-4 py-2 rounded-xl font-bold border transition flex items-center gap-1 cursor-pointer ${
                  activeQuestionIndex === 0 
                    ? 'text-slate-300 border-slate-100 cursor-not-allowed' 
                    : 'text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                onClick={handleNext}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2.5 rounded-xl transition flex items-center gap-1 cursor-pointer shadow-md shadow-indigo-100"
              >
                <span>
                  {activeQuestionIndex < activeQuestionsList.length - 1 ? 'Next' : 'Submit Subtest'}
                </span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
