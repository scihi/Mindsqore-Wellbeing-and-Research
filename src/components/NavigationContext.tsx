import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Sparkles, Activity, Pause, Play, X } from 'lucide-react';
import { User, Questionnaire, CompositeAssessment, MindModeType, hasPortalAccess } from '../types';
import { audioEngine } from '../services/audio';

export interface NavigationEntry {
  view: string;
  activeQuestionnaireId?: string | null;
  activeCompositeId?: string | null;
  activeSession?: any | null;
  activeCompositeSession?: any | null;
  editingQuestionnaireId?: string | null;
  editingCompositeId?: string | null;
  activeAdminTab?: string;
  activeMindSpaceTab?: string;
}

export interface ActiveMindSession {
  mode: MindModeType;
  timerStatus: 'idle' | 'running' | 'paused' | 'completed';
  duration: number;
  elapsedSeconds: number;
  accumulatedElapsed: number;
  startTime: number | null;
  intention: string;
  breathPace: 'slow' | 'standard' | 'rapid';
  breathPhase: 'inhale' | 'hold' | 'exhale' | 'holdEmpty';
  breathSecondsLeft: number;
  detoxCompletedSeconds: number;
  studyFocusDuration: number;
  studyBreakDuration: number;
  studyCycles: number;
  studyCurrentCycle: number;
  studyPhase: 'focus' | 'break';
  studyTaskName: string;
  studyNotes: string;
  isMuted: boolean;
  selectedSoundId: string;
}

interface NavigationContextType {
  currentView: string;
  history: NavigationEntry[];
  activeQuestionnaireId: string | null;
  activeCompositeId: string | null;
  activeSession: any | null;
  activeCompositeSession: any | null;
  editingQuestionnaireId: string | null;
  editingCompositeId: string | null;
  activeAdminTab: string;
  activeMindSpaceTab: string;
  
  // Navigation Methods
  navigateTo: (view: string, options?: Partial<NavigationEntry>) => void;
  goBack: () => void;
  canGoBack: boolean;
  
  // Dirty Checking Registry
  registerDirtyCheck: (id: string, checkFn: () => boolean | string | null) => () => void;
  isAnyViewDirty: () => boolean;
  getDirtyMessage: () => string | null;
  
  // Central Session State
  activeMindSession: ActiveMindSession | null;
  startCentralSession: (mode: MindModeType, duration: number, soundId: string, intention: string, extras?: any) => void;
  pauseCentralSession: () => void;
  resumeCentralSession: () => void;
  resetCentralSession: () => void;
  setCentralSessionVolume: (muted: boolean) => void;
  setCentralSessionElapsed: (seconds: number) => void;
  updateCentralSessionState: (updater: (prev: ActiveMindSession) => ActiveMindSession) => void;
  
  // Global App Context hooks (for validations)
  currentUser: User | null;
  questionnaires: Questionnaire[];
  composites: CompositeAssessment[];
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

const BREATH_PHASES = {
  slow: { inhale: 5, hold: 4, exhale: 5, holdEmpty: 4 },
  standard: { inhale: 4, hold: 2, exhale: 4, holdEmpty: 2 },
  rapid: { inhale: 3, hold: 0, exhale: 3, holdEmpty: 0 },
};

export function NavigationProvider({
  children,
  currentUser,
  questionnaires,
  composites,
  currentView: initialView,
  setAppView,
  activeQuestionnaireId,
  setActiveQuestionnaireId,
  activeCompositeId,
  setActiveCompositeId,
  activeSession,
  setActiveSession,
  activeCompositeSession,
  setActiveCompositeSession,
  editingQuestionnaireId,
  setEditingQuestionnaireId,
  editingCompositeId,
  setEditingCompositeId,
  activeAdminTab,
  setActiveAdminTab,
  activeMindSpaceTab,
  setActiveMindSpaceTab,
  onLogSessionCompletion,
  triggerNotification
}: {
  children: React.ReactNode;
  currentUser: User | null;
  questionnaires: Questionnaire[];
  composites: CompositeAssessment[];
  currentView: string;
  setAppView: (view: string) => void;
  activeQuestionnaireId: string | null;
  setActiveQuestionnaireId: (id: string | null) => void;
  activeCompositeId: string | null;
  setActiveCompositeId: (id: string | null) => void;
  activeSession: any | null;
  setActiveSession: (sess: any | null) => void;
  activeCompositeSession: any | null;
  setActiveCompositeSession: (sess: any | null) => void;
  editingQuestionnaireId: string | null;
  setEditingQuestionnaireId: (id: string | null) => void;
  editingCompositeId: string | null;
  setEditingCompositeId: (id: string | null) => void;
  activeAdminTab: string;
  setActiveAdminTab: (tab: string) => void;
  activeMindSpaceTab: string;
  setActiveMindSpaceTab: (tab: string) => void;
  onLogSessionCompletion: (mode: MindModeType, duration: number, details: any) => void;
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [history, setHistory] = useState<NavigationEntry[]>([]);
  const dirtyChecksRef = useRef<Record<string, () => boolean | string | null>>({});

  // CENTRAL SESSION STATE
  const [activeMindSession, setActiveMindSession] = useState<ActiveMindSession | null>(null);

  // Sync back history on first load
  useEffect(() => {
    window.history.replaceState({ view: initialView }, '');
  }, []);

  // Monitor Centralized Session Timer
  useEffect(() => {
    let interval: any;
    if (activeMindSession && activeMindSession.timerStatus === 'running') {
      interval = setInterval(() => {
        setActiveMindSession(prev => {
          if (!prev || prev.timerStatus !== 'running') return prev;

          const elapsed = prev.accumulatedElapsed + Math.floor((Date.now() - (prev.startTime || Date.now())) / 1000);
          const targetDuration = prev.mode === 'study' 
            ? (prev.studyPhase === 'focus' ? prev.studyFocusDuration : prev.studyBreakDuration)
            : prev.duration;

          if (elapsed >= targetDuration) {
            // Trigger completion
            clearInterval(interval);
            onLogSessionCompletion(prev.mode, targetDuration, { intention: prev.intention });
            triggerNotification(`Congratulations! Your ${prev.mode.toUpperCase()} session is complete.`, 'success');
            audioEngine.stopAll();
            return {
              ...prev,
              timerStatus: 'completed',
              elapsedSeconds: targetDuration,
            };
          }

          // Handle zen breathing updates
          let breathLeft = prev.breathSecondsLeft;
          let breathPh = prev.breathPhase;
          if (prev.mode === 'zen') {
            const pace = BREATH_PHASES[prev.breathPace];
            breathLeft = prev.breathSecondsLeft - 1;
            if (breathLeft <= 0) {
              if (prev.breathPhase === 'inhale') {
                if (pace.hold > 0) {
                  breathPh = 'hold';
                  breathLeft = pace.hold;
                } else {
                  breathPh = 'exhale';
                  breathLeft = pace.exhale;
                }
              } else if (prev.breathPhase === 'hold') {
                breathPh = 'exhale';
                breathLeft = pace.exhale;
              } else if (prev.breathPhase === 'exhale') {
                if (pace.holdEmpty > 0) {
                  breathPh = 'holdEmpty';
                  breathLeft = pace.holdEmpty;
                } else {
                  breathPh = 'inhale';
                  breathLeft = pace.inhale;
                }
              } else {
                breathPh = 'inhale';
                breathLeft = pace.inhale;
              }
            }
          }

          return {
            ...prev,
            elapsedSeconds: elapsed,
            breathSecondsLeft: breathLeft,
            breathPhase: breathPh
          };
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeMindSession?.timerStatus]);

  // Audio Playback Synchronization
  useEffect(() => {
    if (activeMindSession && activeMindSession.timerStatus === 'running' && activeMindSession.selectedSoundId && activeMindSession.selectedSoundId !== 'none') {
      // Find sound URL placeholder (synthesizer engine handles types)
      audioEngine.play(activeMindSession.selectedSoundId, activeMindSession.selectedSoundId, activeMindSession.isMuted ? 0 : 0.6);
    } else {
      audioEngine.stopAll();
    }
    return () => {
      audioEngine.stopAll();
    };
  }, [activeMindSession?.timerStatus, activeMindSession?.selectedSoundId, activeMindSession?.isMuted]);

  // Dirty Checker Helpers
  const registerDirtyCheck = (id: string, checkFn: () => boolean | string | null) => {
    dirtyChecksRef.current[id] = checkFn;
    return () => {
      delete dirtyChecksRef.current[id];
    };
  };

  const isAnyViewDirty = () => {
    return (Object.values(dirtyChecksRef.current) as Array<() => boolean | string | null>).some(fn => {
      const res = fn();
      return res === true || typeof res === 'string';
    });
  };

  const getDirtyMessage = () => {
    for (const fn of Object.values(dirtyChecksRef.current) as Array<() => boolean | string | null>) {
      const res = fn();
      if (typeof res === 'string') return res;
      if (res === true) return "You have unsaved changes that will be lost. Are you sure you want to navigate back?";
    }
    return null;
  };

  // Nav entry validity inspector (Role Boundaries + Existence check)
  const isNavEntryValid = (entry: NavigationEntry): boolean => {
    // 1. Role boundaries: Cannot go to admin views unless admin
    const isAdminView = ['admin', 'builder', 'composite_builder'].includes(entry.view);
    if (isAdminView && !hasPortalAccess(currentUser, 'control')) {
      return false;
    }

    // 2. Client context: if no user is authenticated, cannot navigate to client_dashboard
    if (entry.view === 'client_dashboard' && !currentUser) {
      return false;
    }

    // 3. Unpublished or deleted assessments
    if (entry.view === 'assessment' && entry.activeQuestionnaireId) {
      const quest = questionnaires.find(q => q.id === entry.activeQuestionnaireId);
      if (!quest) return false; // deleted
      if (!quest.active && !hasPortalAccess(currentUser, 'control')) return false; // unpublished
    }

    if (entry.view === 'composite_assessment' && entry.activeCompositeId) {
      const comp = composites.find(c => c.id === entry.activeCompositeId);
      if (!comp) return false; // deleted
      if (!comp.active && !hasPortalAccess(currentUser, 'control')) return false; // unpublished
    }

    return true;
  };

  // Central Session State Control Methods
  const startCentralSession = (mode: MindModeType, dur: number, soundId: string, intent: string, extras?: any) => {
    setActiveMindSession({
      mode,
      timerStatus: 'running',
      duration: dur,
      elapsedSeconds: 0,
      accumulatedElapsed: 0,
      startTime: Date.now(),
      intention: intent,
      breathPace: extras?.breathPace || 'standard',
      breathPhase: 'inhale',
      breathSecondsLeft: BREATH_PHASES[extras?.breathPace || 'standard'].inhale,
      detoxCompletedSeconds: 0,
      studyFocusDuration: extras?.studyFocusDuration || 1500,
      studyBreakDuration: extras?.studyBreakDuration || 300,
      studyCycles: extras?.studyCycles || 4,
      studyCurrentCycle: 1,
      studyPhase: 'focus',
      studyTaskName: extras?.studyTaskName || '',
      studyNotes: extras?.studyNotes || '',
      isMuted: false,
      selectedSoundId: soundId
    });
  };

  const pauseCentralSession = () => {
    setActiveMindSession(prev => {
      if (!prev || prev.timerStatus !== 'running') return prev;
      const elapsedSegment = prev.startTime ? Math.floor((Date.now() - prev.startTime) / 1000) : 0;
      return {
        ...prev,
        timerStatus: 'paused',
        accumulatedElapsed: prev.accumulatedElapsed + elapsedSegment,
        startTime: null
      };
    });
  };

  const resumeCentralSession = () => {
    setActiveMindSession(prev => {
      if (!prev || prev.timerStatus !== 'paused') return prev;
      return {
        ...prev,
        timerStatus: 'running',
        startTime: Date.now()
      };
    });
  };

  const resetCentralSession = () => {
    setActiveMindSession(null);
    audioEngine.stopAll();
  };

  const setCentralSessionVolume = (muted: boolean) => {
    setActiveMindSession(prev => {
      if (!prev) return prev;
      return { ...prev, isMuted: muted };
    });
  };

  const setCentralSessionElapsed = (seconds: number) => {
    setActiveMindSession(prev => {
      if (!prev) return prev;
      return { ...prev, elapsedSeconds: seconds };
    });
  };

  const updateCentralSessionState = (updater: (prev: ActiveMindSession) => ActiveMindSession) => {
    setActiveMindSession(prev => {
      if (!prev) return prev;
      return updater(prev);
    });
  };

  // Main Navigate-To Engine
  const navigateTo = (view: string, options: Partial<NavigationEntry> = {}) => {
    // Dirty check logic before navigating forward/anywhere manually
    if (isAnyViewDirty()) {
      const msg = getDirtyMessage();
      if (!window.confirm(msg || "Unsaved work detected. Continue?")) {
        return;
      }
    }

    // Capture current state of router as the history anchor
    const currentEntry: NavigationEntry = {
      view: initialView,
      activeQuestionnaireId,
      activeCompositeId,
      activeSession,
      activeCompositeSession,
      editingQuestionnaireId,
      editingCompositeId,
      activeAdminTab,
      activeMindSpaceTab
    };

    // Update history, avoiding duplicates or cyclic page A -> page B -> page A loops
    setHistory(prev => {
      const last = prev[prev.length - 1];
      if (last && last.view === currentEntry.view && 
          last.activeQuestionnaireId === currentEntry.activeQuestionnaireId && 
          last.activeCompositeId === currentEntry.activeCompositeId) {
        return prev;
      }
      return [...prev, currentEntry];
    });

    // Apply state transitions
    setAppView(view);
    if (options.activeQuestionnaireId !== undefined) setActiveQuestionnaireId(options.activeQuestionnaireId);
    if (options.activeCompositeId !== undefined) setActiveCompositeId(options.activeCompositeId);
    if (options.activeSession !== undefined) setActiveSession(options.activeSession);
    if (options.activeCompositeSession !== undefined) setActiveCompositeSession(options.activeCompositeSession);
    if (options.editingQuestionnaireId !== undefined) setEditingQuestionnaireId(options.editingQuestionnaireId);
    if (options.editingCompositeId !== undefined) setEditingCompositeId(options.editingCompositeId);
    if (options.activeAdminTab !== undefined) setActiveAdminTab(options.activeAdminTab || 'overview');
    if (options.activeMindSpaceTab !== undefined) setActiveMindSpaceTab(options.activeMindSpaceTab || 'journal');

    // Push state to browser history for physical browser back tracking
    window.history.pushState({ view }, '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Central Safe Fallback Route Evaluator
  const getSafeFallbackEntry = (): NavigationEntry => {
    switch (initialView) {
      case 'assessment':
      case 'composite_assessment':
        return { view: 'hub' };
      case 'results':
        return currentUser 
          ? { view: 'client_dashboard', activeMindSpaceTab: 'assessments' } 
          : { view: 'hub' };
      case 'composite_results':
        return currentUser 
          ? { view: 'client_dashboard', activeMindSpaceTab: 'composite' } 
          : { view: 'hub' };
      case 'builder':
        return { view: 'admin', activeAdminTab: 'questionnaires' };
      case 'composite_builder':
        return { view: 'admin', activeAdminTab: 'composites' };
      case 'admin':
        return { view: 'hub' };
      case 'client_dashboard':
        return { view: 'hub' };
      case 'login':
        return { view: 'hub' };
      default:
        return { view: 'hub' };
    }
  };

  // central goBack execution
  const goBack = () => {
    // 1. Dirty check
    if (isAnyViewDirty()) {
      const msg = getDirtyMessage();
      if (!window.confirm(msg || "Unsaved work detected. Continue?")) {
        // Re-push history to browser block so they don't pop out
        window.history.pushState({ view: initialView }, '');
        return;
      }
    }

    let targetEntry: NavigationEntry | null = null;
    let newHistory = [...history];

    // Find the nearest valid historical route
    while (newHistory.length > 0) {
      const potential = newHistory.pop();
      if (potential && isNavEntryValid(potential)) {
        targetEntry = potential;
        break;
      }
    }

    setHistory(newHistory);

    // If no valid history exists, use a context-specific safe fallback
    if (!targetEntry) {
      targetEntry = getSafeFallbackEntry();
    }

    // Apply target states
    setAppView(targetEntry.view);
    setActiveQuestionnaireId(targetEntry.activeQuestionnaireId ?? null);
    setActiveCompositeId(targetEntry.activeCompositeId ?? null);
    setActiveSession(targetEntry.activeSession ?? null);
    setActiveCompositeSession(targetEntry.activeCompositeSession ?? null);
    setEditingQuestionnaireId(targetEntry.editingQuestionnaireId ?? null);
    setEditingCompositeId(targetEntry.editingCompositeId ?? null);
    if (targetEntry.activeAdminTab) setActiveAdminTab(targetEntry.activeAdminTab);
    if (targetEntry.activeMindSpaceTab) setActiveMindSpaceTab(targetEntry.activeMindSpaceTab);

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sync browser back buttons
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      // Block standard pops and run central navigation loop
      event.preventDefault();
      goBack();
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [history, initialView, currentUser, questionnaires, composites]);

  const canGoBack = history.length > 0 || initialView !== 'hub';

  return (
    <NavigationContext.Provider value={{
      currentView: initialView,
      history,
      activeQuestionnaireId,
      activeCompositeId,
      activeSession,
      activeCompositeSession,
      editingQuestionnaireId,
      editingCompositeId,
      activeAdminTab,
      activeMindSpaceTab,
      navigateTo,
      goBack,
      canGoBack,
      registerDirtyCheck,
      isAnyViewDirty,
      getDirtyMessage,
      activeMindSession,
      startCentralSession,
      pauseCentralSession,
      resumeCentralSession,
      resetCentralSession,
      setCentralSessionVolume,
      setCentralSessionElapsed,
      updateCentralSessionState,
      currentUser,
      questionnaires,
      composites
    }}>
      {children}

      {/* Floating Active Focus Session Banner (Across non-toolkit pages) */}
      <AnimatePresence>
        {activeMindSession && 
         activeMindSession.timerStatus !== 'idle' && 
         activeMindSession.timerStatus !== 'completed' && 
         !(initialView === 'client_dashboard' && activeMindSpaceTab === 'toolkit') && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.95 }}
            className="fixed bottom-6 left-6 right-6 sm:left-auto sm:right-6 sm:w-96 bg-slate-900/95 border border-slate-800 text-white p-4 rounded-2xl shadow-2xl z-50 backdrop-blur-xl flex flex-col gap-3 font-sans"
            id="active-session-widget"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                    <Activity className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Active {activeMindSession.mode} Session
                  </h4>
                  <p className="text-[10px] text-slate-400 font-medium">
                    {activeMindSession.intention ? `"${activeMindSession.intention}"` : 'Mind Sanctuary Stream'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  navigateTo('client_dashboard', { activeMindSpaceTab: 'toolkit' });
                }}
                className="text-[10px] font-bold tracking-wider text-sky-400 hover:text-sky-300 transition uppercase bg-sky-500/10 border border-sky-500/10 px-2 py-1 rounded-md"
              >
                Open View
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-xs">
              <div className="flex items-center gap-1.5 text-slate-300 font-mono">
                <span>Elapsed:</span>
                <span className="font-bold">
                  {Math.floor(activeMindSession.elapsedSeconds / 60)}m {activeMindSession.elapsedSeconds % 60}s
                </span>
              </div>
              <div className="flex items-center gap-2">
                {activeMindSession.timerStatus === 'running' ? (
                  <button 
                    onClick={pauseCentralSession}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                    title="Pause"
                  >
                    <Pause className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button 
                    onClick={resumeCentralSession}
                    className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition"
                    title="Resume"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                )}
                <button 
                  onClick={resetCentralSession}
                  className="p-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-300 transition"
                  title="Stop"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  const context = useContext(NavigationContext);
  if (context === undefined) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
}

export function UniversalBackButton() {
  const { goBack, canGoBack, currentView } = useNavigation();

  // Hide the back button if we are on the main landing hub, inside research router, or can't go back further
  if (!canGoBack || currentView === 'hub' || window.location.pathname.startsWith('/research')) return null;

  return (
    <button
      onClick={goBack}
      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-semibold text-xs tracking-wide shadow-sm hover:shadow transition-all cursor-pointer select-none focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 touch-target-mobile outline-none"
      aria-label="Navigate back"
      id="universal-back-button"
      title="Go Back"
    >
      <ArrowLeft className="w-4 h-4 text-slate-500 group-hover:text-slate-800 shrink-0" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">Back</span>
    </button>
  );
}
