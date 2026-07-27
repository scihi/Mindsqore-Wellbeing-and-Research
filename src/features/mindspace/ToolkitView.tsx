import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, RotateCcw, X, Check, Volume2, VolumeX, Sparkles, 
  BookOpen, Brain, Zap, Moon, Compass, Timer, Settings, Activity, Lock
} from 'lucide-react';
import { Sound, MindModeType, User } from '../../types';
import { audioEngine } from '../../services/audio';

interface ToolkitViewProps {
  currentUser: User;
  sounds: Sound[];
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;
  onLogSessionCompletion: (mode: MindModeType, durationSeconds: number, details: any) => void;
}

const BREATH_INTERVALS = {
  slow: { inhale: 5, hold: 4, exhale: 5, holdEmpty: 4, label: 'Deep pranayama (5s inhale, 4s hold, 5s exhale)' },
  standard: { inhale: 4, hold: 2, exhale: 4, holdEmpty: 2, label: 'Resonant box (4s inhale, 4s hold)' },
  rapid: { inhale: 3, hold: 0, exhale: 3, holdEmpty: 0, label: 'Coherent balance (3s inhale, 3s exhale)' },
};

export function ToolkitView({
  currentUser,
  sounds,
  triggerNotification,
  onLogSessionCompletion
}: ToolkitViewProps) {
  const [activeMode, setActiveMode] = useState<MindModeType>('focus');
  
  // Timer Configuration States
  const [duration, setDuration] = useState<number>(1500); // in seconds (default 25 minutes)
  const [customDurationInput, setCustomDurationInput] = useState<string>('25');
  const [selectedSoundId, setSelectedSoundId] = useState<string>('s-rain');
  const [intention, setIntention] = useState<string>('');
  
  // Focus Mode Options
  const [breakReminder, setBreakReminder] = useState<boolean>(true);

  // Zen Mode Options
  const [breathPace, setBreathPace] = useState<'slow' | 'standard' | 'rapid'>('standard');
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale' | 'holdEmpty'>('inhale');
  const [breathSecondsLeft, setBreathSecondsLeft] = useState<number>(4);

  // Detox Mode Options
  const [detoxCompletedSeconds, setDetoxCompletedSeconds] = useState(0);

  // Study Mode Options
  const [studyFocusDuration, setStudyFocusDuration] = useState<number>(1500); // 25m
  const [studyBreakDuration, setStudyBreakDuration] = useState<number>(300); // 5m
  const [studyCycles, setStudyCycles] = useState<number>(4);
  const [studyCurrentCycle, setStudyCurrentCycle] = useState<number>(1);
  const [studyPhase, setStudyPhase] = useState<'focus' | 'break'>('focus');
  const [studyTaskName, setStudyTaskName] = useState<string>('');
  const [studyNotes, setStudyNotes] = useState<string>('');

  // Live Timer Run States
  const [timerStatus, setTimerStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [accumulatedElapsed, setAccumulatedElapsed] = useState<number>(0);
  const [startTime, setStartTime] = useState<number | null>(null);

  // Audio mute helper
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Ref to track actual timer interval
  const timerIntervalRef = useRef<any>(null);

  // Breathing guide sync loop
  useEffect(() => {
    let breathTimer: any;
    if (activeMode === 'zen' && timerStatus === 'running') {
      const pace = BREATH_INTERVALS[breathPace];
      
      breathTimer = setInterval(() => {
        setBreathSecondsLeft(prev => {
          if (prev <= 1) {
            // Transition phase
            setBreathPhase(currPhase => {
              if (currPhase === 'inhale') {
                if (pace.hold > 0) {
                  setBreathSecondsLeft(pace.hold);
                  return 'hold';
                }
                setBreathSecondsLeft(pace.exhale);
                return 'exhale';
              }
              if (currPhase === 'hold') {
                setBreathSecondsLeft(pace.exhale);
                return 'exhale';
              }
              if (currPhase === 'exhale') {
                if (pace.holdEmpty > 0) {
                  setBreathSecondsLeft(pace.holdEmpty);
                  return 'holdEmpty';
                }
                setBreathSecondsLeft(pace.inhale);
                return 'inhale';
              }
              // holdEmpty
              setBreathSecondsLeft(pace.inhale);
              return 'inhale';
            });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(breathTimer);
  }, [activeMode, timerStatus, breathPace]);

  // Main Timer Run Logic using Timestamps as Source of Truth
  useEffect(() => {
    if (timerStatus === 'running') {
      timerIntervalRef.current = setInterval(() => {
        if (!startTime) return;
        const currentSessionElapsed = Math.floor((Date.now() - startTime) / 1000);
        const totalElapsed = accumulatedElapsed + currentSessionElapsed;
        
        const targetDuration = getTargetDuration();
        
        if (totalElapsed >= targetDuration) {
          handleSessionComplete();
        } else {
          setElapsedSeconds(totalElapsed);
        }
      }, 250);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [timerStatus, startTime, accumulatedElapsed]);

  // Automatically start background sound when session starts
  useEffect(() => {
    if (timerStatus === 'running' && selectedSoundId && selectedSoundId !== 'none') {
      const snd = sounds.find(s => s.id === selectedSoundId);
      if (snd) {
        audioEngine.play(selectedSoundId, snd.audioUrl, isMuted ? 0 : 0.6);
      }
    } else {
      audioEngine.stopAll();
    }
    return () => {
      audioEngine.stopAll();
    };
  }, [timerStatus, selectedSoundId, isMuted]);

  const getTargetDuration = (): number => {
    if (activeMode === 'study') {
      return studyPhase === 'focus' ? studyFocusDuration : studyBreakDuration;
    }
    return duration;
  };

  const handleStartSession = () => {
    setElapsedSeconds(0);
    setAccumulatedElapsed(0);
    setStartTime(Date.now());
    setTimerStatus('running');
    setBreathPhase('inhale');
    setBreathSecondsLeft(BREATH_INTERVALS[breathPace].inhale);
    triggerNotification(`${activeMode.toUpperCase()} mode session has started. Focus on your breath.`, 'success');
  };

  const handlePauseSession = () => {
    if (startTime) {
      const currentSegment = Math.floor((Date.now() - startTime) / 1000);
      setAccumulatedElapsed(prev => prev + currentSegment);
    }
    setStartTime(null);
    setTimerStatus('paused');
    triggerNotification('Session paused', 'info');
  };

  const handleResumeSession = () => {
    setStartTime(Date.now());
    setTimerStatus('running');
    triggerNotification('Session resumed', 'success');
  };

  const handleResetSession = () => {
    audioEngine.stopAll();
    setStartTime(null);
    setElapsedSeconds(0);
    setAccumulatedElapsed(0);
    setTimerStatus('idle');
    triggerNotification('Session cancelled', 'info');
  };

  const handleToggleMute = () => {
    setIsMuted(!isMuted);
    if (selectedSoundId && selectedSoundId !== 'none') {
      audioEngine.setVolume(selectedSoundId, !isMuted ? 0 : 0.6);
    }
  };

  const handleSessionComplete = () => {
    audioEngine.stopAll();
    setStartTime(null);
    setTimerStatus('completed');
    
    const targetDur = getTargetDuration();
    
    // Log complete session to the history
    const details = {
      intention,
      soundTrackId: selectedSoundId,
      breathPace: activeMode === 'zen' ? breathPace : undefined,
      studyCycle: activeMode === 'study' ? `${studyCurrentCycle}/${studyCycles}` : undefined,
      studyTaskName: activeMode === 'study' ? studyTaskName : undefined,
      completedAt: new Date().toISOString()
    };
    
    onLogSessionCompletion(activeMode, targetDur, details);
    triggerNotification(`Congratulations! You completed your ${activeMode} session.`, 'success');
  };

  const handleNextStudyCycle = () => {
    setElapsedSeconds(0);
    setAccumulatedElapsed(0);
    
    if (studyPhase === 'focus') {
      setStudyPhase('break');
      setStartTime(Date.now());
      setTimerStatus('running');
      triggerNotification('Beginning short learning break cycle. Unwind.', 'info');
    } else {
      if (studyCurrentCycle < studyCycles) {
        setStudyCurrentCycle(prev => prev + 1);
        setStudyPhase('focus');
        setStartTime(Date.now());
        setTimerStatus('running');
        triggerNotification(`Starting Study Cycle ${studyCurrentCycle + 1}. Focus!`, 'success');
      } else {
        // Study mode finished entirely
        setTimerStatus('completed');
        onLogSessionCompletion('study', studyFocusDuration * studyCycles, {
          studyCycles,
          studyTaskName,
          studyNotes,
          intention
        });
      }
    }
  };

  const totalTimeLeft = getTargetDuration() - elapsedSeconds;
  const minutesLeft = Math.floor(totalTimeLeft / 60);
  const secondsLeft = totalTimeLeft % 60;
  
  const percentageCompleted = (elapsedSeconds / getTargetDuration()) * 100;

  // Filter sounds eligible for current mode
  const filteredSounds = sounds.filter(s => s.supportedModes.includes(activeMode) && s.isPublished);

  return (
    <div className="space-y-6">
      {/* MODE TABS SECTOR */}
      {timerStatus === 'idle' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/40 border border-slate-200/60 p-2 rounded-2xl">
          {[
            { id: 'focus', label: 'Focus Block', icon: Timer, desc: 'Deep workPomodoro attention blocks' },
            { id: 'zen', label: 'Zen Breathing', icon: Sparkles, desc: 'Interactive breath guides & bell rings' },
            { id: 'detox', label: 'Digital Detox', icon: Moon, desc: 'Close notifications, turn device down' },
            { id: 'study', label: 'Study Loop', icon: Brain, desc: 'Multi-cycle intensive learning phase' },
          ].map(m => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                onClick={() => {
                  setActiveMode(m.id as any);
                  // Setup initial duration default
                  if (m.id === 'focus' || m.id === 'study') setDuration(1500); // 25m
                  if (m.id === 'zen') setDuration(600); // 10m
                  if (m.id === 'detox') setDuration(900); // 15m
                }}
                className={`p-3.5 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                  activeMode === m.id
                    ? 'bg-gradient-to-tr from-sky-600 to-indigo-600 border-sky-600 text-white shadow-md'
                    : 'bg-white/80 border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-5 h-5 ${activeMode === m.id ? 'text-white' : 'text-sky-500'}`} />
                <span className="text-xs font-extrabold block">{m.label}</span>
                <span className={`text-[9px] block leading-tight ${activeMode === m.id ? 'text-sky-100' : 'text-slate-400'}`}>{m.desc}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* TWO PANEL SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* LEFT COLUMN: ACTIVE TIMER VISUALS */}
        <div className="lg:col-span-2 bg-slate-900/95 border border-slate-950 text-white rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center min-h-[460px] shadow-2xl relative overflow-hidden">
          {/* Animated Stars Background under timer */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff_0.8px,transparent_0.8px)] [background-size:20px_20px] opacity-5 pointer-events-none" />
          
          {/* Timer status badge */}
          <div className="absolute top-6 left-6 flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${timerStatus === 'running' ? 'bg-emerald-500 animate-ping' : 'bg-slate-500'}`} />
            <span className="text-[10px] uppercase font-bold tracking-widest font-mono text-slate-400">
              {timerStatus === 'running' ? `${activeMode} Active` : `${activeMode} ${timerStatus}`}
            </span>
          </div>

          {/* Sound toggle mute button */}
          {timerStatus === 'running' && selectedSoundId !== 'none' && (
            <button
              onClick={handleToggleMute}
              className="absolute top-5 right-5 p-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          )}

          {/* TIMER CONTENT STATE VIEWS */}
          {timerStatus === 'completed' ? (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center space-y-6 py-6"
            >
              <div className="w-20 h-20 bg-emerald-500/10 border-2 border-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400 mx-auto shadow-lg animate-bounce">
                <Check className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-extrabold text-white">Reflective Journey Complete</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Your nervous system has successfully registered {Math.round(getTargetDuration() / 60)} minutes of structured calmness. Take a moment to stretch, take a full deep breath, and thank yourself.
                </p>
              </div>
              <button
                onClick={handleResetSession}
                className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
              >
                Acknowledge & Close
              </button>
            </motion.div>
          ) : timerStatus === 'idle' ? (
            /* CONFIG PRE-START PANEL */
            <div className="text-center space-y-6 max-w-md w-full">
              <div className="space-y-2">
                <span className="text-sky-400 font-extrabold text-xs tracking-widest uppercase block">Ready to align your focus?</span>
                <h4 className="text-xl font-bold font-sans">
                  {activeMode === 'focus' ? 'Deep Attention Session' :
                   activeMode === 'zen' ? 'Vocal & Breath Centered Zen' :
                   activeMode === 'detox' ? 'Uninterrupted Sensory Detox' :
                   'Strategic Structured Study pomodoros'}
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {activeMode === 'focus' ? 'Set an intentional focus block. Ground your tasks while soft ambient sound waves buffer cognitive noise.' :
                   activeMode === 'zen' ? 'Take slow guided pranayama breathing cycles. Bronze singing bowls will play chime sequences dynamically.' :
                   activeMode === 'detox' ? 'Place your phone face down, minimize secondary tabs, and isolate your mind from technical notifications.' :
                   'Engage in highly productive multi-cycle learning intervals with customized task lists and detailed focus phases.'}
                </p>
              </div>

              {/* Quick Preset Durations */}
              <div className="space-y-2.5 text-left bg-white/5 border border-white/10 p-4 rounded-2xl">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">Select Duration Range</span>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 300, label: '5m' },
                    { id: 900, label: '15m' },
                    { id: 1500, label: '25m' },
                    { id: 2700, label: '45m' },
                  ].map(p => (
                    <button
                      key={p.id}
                      onClick={() => setDuration(p.id)}
                      className={`py-2 px-1 rounded-xl font-bold text-xs border transition cursor-pointer text-center ${
                        duration === p.id 
                          ? 'bg-sky-600 border-sky-500 text-white shadow-sm' 
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Start Trigger */}
              <button
                onClick={handleStartSession}
                className="w-full py-3 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white font-extrabold text-sm rounded-2xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Begin Mind Space Session</span>
              </button>
            </div>
          ) : (
            /* RUNNING TIMER VIEW */
            <div className="flex flex-col items-center justify-center space-y-8 w-full">
              
              {/* LARGE PROGRESS CIRCLE WITH TEXT */}
              <div className="relative w-56 h-56 flex items-center justify-center">
                
                {/* Visual breath expanding rings ONLY for Zen Mode */}
                {activeMode === 'zen' && (
                  <motion.div
                    animate={{ 
                      scale: breathPhase === 'inhale' ? 1.4 : breathPhase === 'hold' ? 1.4 : 0.9,
                      opacity: breathPhase === 'inhale' ? 0.25 : breathPhase === 'hold' ? 0.35 : 0.15 
                    }}
                    transition={{ 
                      duration: breathPhase === 'inhale' ? BREATH_INTERVALS[breathPace].inhale :
                                breathPhase === 'exhale' ? BREATH_INTERVALS[breathPace].exhale : 2,
                      ease: "easeInOut"
                    }}
                    className="absolute inset-0 rounded-full bg-indigo-500/10 pointer-events-none"
                  />
                )}

                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="44" fill="transparent" className="stroke-white/5" strokeWidth="4"/>
                  <motion.circle 
                    cx="50" cy="50" r="44" fill="transparent" 
                    className="stroke-sky-400" strokeWidth="4"
                    strokeDasharray="276.32"
                    animate={{ strokeDashoffset: 276.32 - (276.32 * percentageCompleted) / 100 }}
                    transition={{ duration: 0.35, ease: 'linear' }}
                    strokeLinecap="round"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-4xl font-extrabold tracking-tight font-mono text-white">
                    {String(minutesLeft).padStart(2, '0')}:{String(secondsLeft).padStart(2, '0')}
                  </span>
                  
                  {activeMode === 'zen' ? (
                    <motion.span 
                      key={breathPhase}
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-[11px] font-bold text-indigo-300 tracking-wider uppercase mt-1"
                    >
                      {breathPhase === 'inhale' ? '🌸 Inhale' :
                       breathPhase === 'hold' ? '🍃 Hold Breath' :
                       breathPhase === 'exhale' ? '💧 Exhale' : '🪵 Calm Hold'} ({breathSecondsLeft}s)
                    </motion.span>
                  ) : (
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                      {timerStatus === 'running' ? 'Remaining' : 'Paused'}
                    </span>
                  )}
                </div>
              </div>

              {/* Mode-Specific Status overlays */}
              {activeMode === 'study' && (
                <div className="text-center space-y-1">
                  <span className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                    Cycle {studyCurrentCycle} of {studyCycles} • {studyPhase.toUpperCase()} PHASE
                  </span>
                  {studyTaskName && <p className="text-xs text-slate-300 font-sans mt-1">Focusing on: <strong>{studyTaskName}</strong></p>}
                </div>
              )}

              {intention && (
                <div className="text-center max-w-xs text-slate-300 italic text-xs leading-relaxed font-sans px-4 border-l border-sky-400/30">
                  "{intention}"
                </div>
              )}

              {/* TIMERS CONTROL BUTTONS */}
              <div className="flex items-center gap-4">
                <button
                  onClick={handleResetSession}
                  className="p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-rose-500/10 hover:border-rose-500/20 text-slate-400 hover:text-rose-400 transition cursor-pointer"
                  title="Cancel & Reset"
                >
                  <X className="w-5 h-5" />
                </button>

                {timerStatus === 'running' ? (
                  <button
                    onClick={handlePauseSession}
                    className="w-14 h-14 rounded-full bg-white text-slate-900 hover:bg-slate-100 transition shadow-lg flex items-center justify-center cursor-pointer"
                    title="Pause Session"
                  >
                    <Pause className="w-6 h-6 fill-current text-slate-900" />
                  </button>
                ) : (
                  <button
                    onClick={handleResumeSession}
                    className="w-14 h-14 rounded-full bg-sky-500 hover:bg-sky-600 text-white transition shadow-lg flex items-center justify-center cursor-pointer"
                    title="Resume Session"
                  >
                    <Play className="w-6 h-6 fill-current text-white ml-0.5" />
                  </button>
                )}

                {activeMode === 'study' && timerStatus === 'running' && (
                  <button
                    onClick={handleNextStudyCycle}
                    className="p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-emerald-500/10 hover:border-emerald-500/20 text-slate-400 hover:text-emerald-400 transition cursor-pointer"
                    title="Next Phase / Cycle"
                  >
                    <Check className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: CONFIGURATION SETTINGS */}
        <div className="bg-white/50 border border-slate-200/80 rounded-3xl p-5 sm:p-6 space-y-6">
          <h3 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 pb-3 border-b border-slate-100">
            <Settings className="w-4 h-4 text-sky-500" />
            <span>Mode Settings</span>
          </h3>

          {/* Background sound picker */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Ambient Noise Buffer</label>
            <select
              value={selectedSoundId}
              onChange={(e) => setSelectedSoundId(e.target.value)}
              disabled={timerStatus !== 'idle'}
              className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 disabled:opacity-50"
            >
              <option value="none">No Sound (Silence)</option>
              {filteredSounds.map(s => (
                <option key={s.id} value={s.id}>{s.title} ({s.category})</option>
              ))}
            </select>
          </div>

          {/* Intention statement */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Session Intention / Mantra</label>
            <input
              type="text"
              placeholder="e.g., Clarity of attention, slow heartbeat..."
              value={intention}
              onChange={(e) => setIntention(e.target.value)}
              disabled={timerStatus !== 'idle'}
              className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 disabled:opacity-50"
            />
          </div>

          {/* MODE-SPECIFIC OPTIONS FOR IDLE */}
          {activeMode === 'focus' && (
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-700">Periodic break reminder</span>
                <input
                  type="checkbox"
                  checked={breakReminder}
                  onChange={(e) => setBreakReminder(e.target.checked)}
                  disabled={timerStatus !== 'idle'}
                  className="w-4 h-4 accent-sky-600 disabled:opacity-50"
                />
              </div>
            </div>
          )}

          {activeMode === 'zen' && (
            <div className="space-y-3.5 pt-3 border-t border-slate-100">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Breathing Pace Guide</span>
              <div className="space-y-1.5">
                {[
                  { id: 'slow', label: 'Pranayama deep block', desc: '5s inhale, 4s hold, 5s exhale' },
                  { id: 'standard', label: 'Box resonance', desc: '4s inhale, 2s hold, 4s exhale' },
                  { id: 'rapid', label: 'Coherent balance', desc: '3s inhale, 3s exhale (no hold)' },
                ].map(p => (
                  <button
                    key={p.id}
                    onClick={() => setBreathPace(p.id as any)}
                    disabled={timerStatus !== 'idle'}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs font-bold transition cursor-pointer flex flex-col ${
                      breathPace === p.id 
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-900' 
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    } disabled:opacity-50`}
                  >
                    <span>{p.label}</span>
                    <span className="text-[9px] text-slate-400 font-normal mt-0.5">{p.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeMode === 'study' && (
            <div className="space-y-3.5 pt-3 border-t border-slate-100">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Advanced Study Cycle Details</span>
              
              <div className="space-y-2">
                <label className="text-[10px] text-slate-500 block">Active Task Name</label>
                <input
                  type="text"
                  placeholder="e.g., Organic Chemistry Chapter 4..."
                  value={studyTaskName}
                  onChange={(e) => setStudyTaskName(e.target.value)}
                  disabled={timerStatus !== 'idle'}
                  className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[9px] text-slate-500 uppercase font-bold block mb-1">Focus Dur</label>
                  <select
                    value={studyFocusDuration}
                    onChange={(e) => setStudyFocusDuration(Number(e.target.value))}
                    disabled={timerStatus !== 'idle'}
                    className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2 focus:outline-none disabled:opacity-50"
                  >
                    <option value={600}>10m</option>
                    <option value={1500}>25m</option>
                    <option value={2700}>45m</option>
                    <option value={3600}>60m</option>
                  </select>
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 uppercase font-bold block mb-1">Break Dur</label>
                  <select
                    value={studyBreakDuration}
                    onChange={(e) => setStudyBreakDuration(Number(e.target.value))}
                    disabled={timerStatus !== 'idle'}
                    className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2 focus:outline-none disabled:opacity-50"
                  >
                    <option value={180}>3m</option>
                    <option value={300}>5m</option>
                    <option value={600}>10m</option>
                    <option value={900}>15m</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Static Disclaimer block */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-[10px] text-slate-400 leading-normal font-sans">
            <strong className="text-slate-600 block mb-1">Wellness Mode Safety Notes</strong>
            These configuration profiles do not block secondary web tasks, enforce technical operating system locks, or treat somatic anxiety or clinical panic. They represent soft attention filters to encourage regular mindfulness intervals.
          </div>
        </div>

      </div>
    </div>
  );
}
