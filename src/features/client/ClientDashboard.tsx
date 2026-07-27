import { getBatterySnapshot } from '../../services/batteryEngine';
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User as UserIcon, 
  Calendar, 
  Activity, 
  History, 
  TrendingUp, 
  CheckCircle, 
  ChevronRight, 
  ArrowRight, 
  AlertCircle, 
  ChevronDown, 
  ChevronUp, 
  ShieldCheck, 
  Clipboard, 
  BookOpen, 
  ExternalLink,
  RotateCcw,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Brain,
  Compass,
  Music,
  Database,
  Clock
} from 'lucide-react';
import { getUserActivitiesFromFirestore, ActivityData } from '../../lib/firebase';
import { 
  User, 
  SessionResult, 
  CompositeAssessmentSession, 
  Questionnaire, 
  CompositeAssessment, 
  ProfileDomain, 
  ProfileMetricOutput, 
  InterpretationRule,
  ProfileSnapshot,
  SoundLibrary,
  Sound,
  JournalEntry,
  MindModeType,
  BatterySession,
  TestBattery
} from '../../types';
import { calculateProfile, calculateProfileCompleteness } from '../../services/profileEngine';
import { JournalView } from '../mindspace/JournalView';
import { ToolkitView } from '../mindspace/ToolkitView';
import { SoundLibraryView } from '../mindspace/SoundLibraryView';
import { ResearchProfileView } from './ResearchProfileView';

interface ClientDashboardProps {
  currentUser: User;
  sessions: SessionResult[];
  compositeSessions: CompositeAssessmentSession[];
  questionnaires: Questionnaire[];
  composites: CompositeAssessment[];
  domains: ProfileDomain[];
  metrics: ProfileMetricOutput[];
  rules: InterpretationRule[];
  onStartAssessment: (id: string) => void;
  onStartComposite: (id: string) => void;
  onViewResults: (session: SessionResult) => void;
  onViewCompositeResults: (session: CompositeAssessmentSession) => void;
  onResumeAssessment: (id: string, answers: Record<string, string>) => void;
  savedProgress: Record<string, Record<string, string>>;
  
  // Mind Space States
  soundLibraries: SoundLibrary[];
  sounds: Sound[];
  journalEntries: JournalEntry[];
  onSaveJournalEntries: (entries: JournalEntry[]) => void;
  onLogSessionCompletion: (mode: MindModeType, durationSeconds: number, details: any) => void;
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;

  // Battery props
  batterySessions: BatterySession[];
  batteries: TestBattery[];
  onStartBattery: (batteryId: string) => void;
  onViewBatteryResults: (session: BatterySession) => void;
}

export function ClientDashboard({
  currentUser,
  sessions,
  compositeSessions,
  questionnaires,
  composites,
  domains,
  metrics,
  rules,
  onStartAssessment,
  onStartComposite,
  onViewResults,
  onViewCompositeResults,
  onResumeAssessment,
  savedProgress,
  soundLibraries,
  sounds,
  journalEntries,
  onSaveJournalEntries,
  onLogSessionCompletion,
  triggerNotification,

  // Battery props
  batterySessions,
  batteries,
  onStartBattery,
  onViewBatteryResults
}: ClientDashboardProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'research_profile' | 'history' | 'trends' | 'completeness' | 'mindspace' | 'batteries' | 'activities'>('research_profile');
  const [activeMindSpaceTab, setActiveMindSpaceTab] = useState<'journal' | 'toolkit' | 'sounds'>('journal');
  const [showTrace, setShowTrace] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<{ type: 'scale' | 'composite'; data: any } | null>(null);
  const [firestoreActivities, setFirestoreActivities] = useState<ActivityData[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(false);

  React.useEffect(() => {
    if (currentUser?.id) {
      setLoadingActivities(true);
      getUserActivitiesFromFirestore(currentUser.id)
        .then(res => {
          if (res && res.length > 0) {
            setFirestoreActivities(res);
          } else {
            // Fallback to fetch from server activities endpoint
            fetch('/api/auth/activities', {
              headers: { Authorization: `Bearer ${localStorage.getItem('ms_session_token') || ''}` }
            })
              .then(r => r.json())
              .then(data => {
                if (data.success && data.activities) setFirestoreActivities(data.activities);
              })
              .catch(() => {});
          }
        })
        .catch(() => {})
        .finally(() => setLoadingActivities(false));
    }
  }, [currentUser?.id, activeTab]);

  // Filter sessions that belong to this client
  const clientSessions = useMemo(() => {
    return sessions.filter(s => s.userId === currentUser?.id);
  }, [sessions, currentUser?.id]);

  const clientCompositeSessions = useMemo(() => {
    return compositeSessions.filter(s => s.userId === currentUser?.id);
  }, [compositeSessions, currentUser?.id]);

  // Compute profile snapshot
  const { profileSnapshot, trace } = useMemo(() => {
    return calculateProfile(clientSessions, metrics, domains, questionnaires, rules, currentUser?.id || 'client');
  }, [clientSessions, metrics, domains, questionnaires, rules, currentUser?.id]);

  // Compute completeness
  const completeness = useMemo(() => {
    return calculateProfileCompleteness(clientSessions, metrics, domains);
  }, [clientSessions, metrics, domains]);

  // Trend analysis over time
  const chronologicalHistory = useMemo(() => {
    const items: {
      id: string;
      title: string;
      type: 'scale' | 'composite';
      completedAt: string;
      score: number;
      label: string;
      color: string;
      raw: any;
    }[] = [];

    clientSessions.forEach(s => {
      const q = questionnaires.find(item => item.id === s.questionnaireId);
      items.push({
        id: s.id,
        title: q ? q.title : 'Deleted Scale',
        type: 'scale',
        completedAt: s.completedAt,
        score: s.results.score,
        label: s.results.matchedBand.label,
        color: s.results.matchedBand.color || 'sky',
        raw: s
      });
    });

    clientCompositeSessions.forEach(s => {
      const c = composites.find(item => item.id === s.compositeId);
      items.push({
        id: s.id,
        title: c ? c.title : 'Deleted Composite',
        type: 'composite',
        completedAt: s.completedAt,
        score: s.results.compositeScore,
        label: s.results.matchedBand?.label || 'Completed',
        color: 'indigo',
        raw: s
      });
    });

    // Sort chronologically descending for display, but ascending for trend line
    return items.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  }, [clientSessions, clientCompositeSessions, questionnaires, composites]);

  // Trend Data for Line Chart (ascending)
  const trendLineData = useMemo(() => {
    const data = [...chronologicalHistory]
      .reverse()
      .filter(item => item.type === 'scale') // We map scale scores
      .map(item => ({
        date: new Date(item.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        score: item.score,
        title: item.title
      }));
    return data;
  }, [chronologicalHistory]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* HEADER CARD */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-white/10 backdrop-blur-xl relative overflow-hidden flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-10 pointer-events-none"></div>
        <div className="relative z-10 flex items-center gap-4.5">
          <div className="w-14 h-14 rounded-2xl bg-sky-500/10 border border-sky-400/20 flex items-center justify-center text-sky-400 shadow-lg">
            <UserIcon className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-bold tracking-tight">{currentUser?.name || 'Well-Being Client'}</h2>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Private Account
              </span>
              <span className="bg-sky-500/10 text-sky-300 border border-sky-500/30 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                <Database className="w-2.5 h-2.5" />
                Firestore Storage
              </span>
            </div>
            <p className="text-slate-400 text-xs mt-1 font-mono">{currentUser?.email}</p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 text-xs bg-white/5 border border-white/10 px-4 py-2.5 rounded-2xl backdrop-blur-sm">
          <Calendar className="w-4 h-4 text-sky-400" />
          <span className="text-slate-300 font-sans">
            Profile Created:{' '}
            <strong className="text-white">
              {currentUser?.createdAt ? new Date(currentUser.createdAt).toLocaleDateString() : 'N/A'}
            </strong>
          </span>
        </div>
      </div>

      {/* TABS CONTROLS */}
      <div className="flex border-b border-slate-200/60 pb-px gap-2 flex-wrap sm:flex-nowrap">
        {[
          { id: 'research_profile', label: 'Research Profile System', icon: ShieldCheck },
          { id: 'profile', label: 'Well-Being Profile', icon: Activity },
          { id: 'mindspace', label: 'Mind Space', icon: Brain },
          { id: 'batteries', label: 'Cognitive Batteries', icon: Clipboard },
          { id: 'history', label: 'History & Claiming', icon: History },
          { id: 'trends', label: 'Score Trends', icon: TrendingUp },
          { id: 'completeness', label: 'Completeness', icon: CheckCircle },
          { id: 'activities', label: 'Activity Log (Firestore)', icon: Database }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all relative rounded-t-xl cursor-pointer ${
                activeTab === tab.id
                  ? 'text-sky-600 bg-white border border-slate-200 border-b-white -mb-px z-10'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {tab.id === 'completeness' && completeness.percentage < 100 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-ping" />
              )}
            </button>
          );
        })}
      </div>

      {/* TAB PANELS */}
      <div className="min-h-[400px]">
        {/* TAB 0: RESEARCH PROFILE SYSTEM */}
        {activeTab === 'research_profile' && (
          <ResearchProfileView currentUser={currentUser} triggerNotification={triggerNotification} />
        )}

        {/* TAB 1: WELL-BEING PROFILE */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* LEFT COLUMN: GLOWING radial score */}
            <div className="bg-white/50 border border-white/60 rounded-3xl p-6 flex flex-col items-center justify-center text-center shadow-sm relative overflow-hidden">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Overall Psychological Index</h3>
              
              <div className="relative w-44 h-44 flex items-center justify-center mb-4">
                {/* SVG circular track */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    fill="transparent" 
                    className="stroke-slate-100" 
                    strokeWidth="8"
                  />
                  <motion.circle 
                    cx="50" 
                    cy="50" 
                    r="40" 
                    fill="transparent" 
                    className="stroke-sky-600" 
                    strokeWidth="8"
                    strokeDasharray="251.2"
                    initial={{ strokeDashoffset: 251.2 }}
                    animate={{ strokeDashoffset: 251.2 - (251.2 * (profileSnapshot.overallScore || 0)) / 100 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-extrabold tracking-tight text-slate-900 font-sans">
                    {profileSnapshot.overallScore !== undefined ? Math.round(profileSnapshot.overallScore) : '--'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Score Index</span>
                </div>
              </div>

              {profileSnapshot.matchedInterpretation ? (
                <>
                  <span className="px-3.5 py-1.5 bg-sky-50 text-sky-700 border border-sky-100 font-bold text-xs rounded-full uppercase tracking-wider mb-2">
                    {profileSnapshot.matchedInterpretation.title}
                  </span>
                  <p className="text-slate-500 text-xs px-2 leading-relaxed">
                    {profileSnapshot.matchedInterpretation.summary}
                  </p>
                </>
              ) : (
                <div className="text-slate-400 text-xs px-4">
                  Complete required core scales to trigger rule-based overall status interpretation.
                </div>
              )}

              {/* Completeness mini bar */}
              <div className="w-full border-t border-slate-100 mt-6 pt-5">
                <div className="flex justify-between items-center text-xs text-slate-500 mb-1.5 font-medium">
                  <span>Profile Completeness</span>
                  <span>{completeness.percentage}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-500" 
                    style={{ width: `${completeness.percentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN (SPANS 2): DETAILS & DOMAINS */}
            <div className="lg:col-span-2 space-y-6">
              {profileSnapshot.matchedInterpretation && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-white to-sky-50/20 border border-slate-200/80 rounded-3xl p-6 space-y-5 shadow-sm"
                >
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-5 h-5 text-indigo-500" />
                      Status Analysis & Guidance
                    </h3>
                    <p className="text-slate-600 text-xs mt-1.5 leading-relaxed font-sans">
                      {profileSnapshot.matchedInterpretation.message}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-emerald-50/50 border border-emerald-100/50 rounded-2xl p-4">
                      <h4 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider mb-2">Psychological Assets</h4>
                      <p className="text-emerald-950 text-xs leading-relaxed">
                        {profileSnapshot.matchedInterpretation.strengths}
                      </p>
                    </div>
                    <div className="bg-amber-50/50 border border-amber-100/50 rounded-2xl p-4">
                      <h4 className="text-[10px] font-bold text-amber-800 uppercase tracking-wider mb-2">Potential Vulnerabilities</h4>
                      <p className="text-amber-950 text-xs leading-relaxed">
                        {profileSnapshot.matchedInterpretation.challenges}
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100">
                    <h4 className="text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-2">Recommended Clinical & Wellness Steps</h4>
                    <p className="text-slate-800 text-xs leading-relaxed font-sans">
                      {profileSnapshot.matchedInterpretation.nextSteps}
                    </p>
                  </div>
                </motion.div>
              )}

              {/* Domain Scores Breakdown */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Psychological Domain Breakdowns</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {domains.map(dom => {
                    const snap = profileSnapshot.domainScores[dom.id];
                    return (
                      <div key={dom.id} className="bg-white/70 border border-slate-200/80 rounded-2xl p-5 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start gap-4 mb-2">
                            <h4 className="font-bold text-slate-900 text-sm leading-tight">{dom.name}</h4>
                            <span className="font-mono text-sm font-extrabold text-sky-600 shrink-0">
                              {snap ? `${Math.round(snap.score)}/100` : 'Omitted'}
                            </span>
                          </div>
                          <p className="text-slate-500 text-[11px] leading-relaxed mb-4">{dom.description}</p>
                        </div>

                        {snap && snap.contributingScores.length > 0 ? (
                          <div className="border-t border-slate-100 pt-3 space-y-1.5">
                            <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400 block">Contributing Screenings</span>
                            {snap.contributingScores.map((scoreItem, idx) => (
                              <div key={idx} className="flex justify-between items-center text-[10px]">
                                <span className="text-slate-600 truncate max-w-[150px]">{scoreItem.metricName}</span>
                                <span className="font-mono font-medium text-slate-500">Score: {scoreItem.rawValue} (Norm: {Math.round(scoreItem.normalizedValue)}%)</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 border-t border-slate-100 pt-3">
                            No completed screenings contribute to this domain yet.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: HISTORY & GUEST SESSION CLAIMING */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Your Secure Assessment History</h3>
                <p className="text-slate-500 text-xs mt-0.5">Immutable records from the exact scale and composite versions completed.</p>
              </div>
              <div className="flex gap-2">
                <span className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600">
                  Total Scales: <strong>{clientSessions.length}</strong>
                </span>
                <span className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600">
                  Total Composites: <strong>{clientCompositeSessions.length}</strong>
                </span>
              </div>
            </div>

            {/* In-Progress Progress Trackers */}
            {Object.keys(savedProgress).length > 0 && (
              <div className="bg-sky-50/40 border border-sky-100/50 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-sky-800 uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
                  In-Progress Saved Screenings
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(savedProgress).map(([qId, answers]) => {
                    const qObj = questionnaires.find(q => q.id === qId);
                    if (!qObj) return null;
                    const ansCount = Object.keys(answers).length;
                    const totalQ = qObj.questions.length;
                    const percent = Math.round((ansCount / totalQ) * 100);

                    return (
                      <div key={qId} className="bg-white border border-sky-100 rounded-xl p-4 flex justify-between items-center gap-4">
                        <div className="space-y-1">
                          <strong className="text-slate-800 text-xs font-bold block">{qObj.title}</strong>
                          <span className="text-[10px] text-slate-400 block font-sans">
                            {ansCount} of {totalQ} items answered ({percent}%)
                          </span>
                        </div>
                        <button
                          onClick={() => onResumeAssessment(qId, answers)}
                          className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] rounded-lg transition"
                        >
                          Resume
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* IMMUTABLE HISTORY ITEMS LIST */}
            {chronologicalHistory.length > 0 ? (
              <div className="bg-white/50 border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-400 text-[10px] uppercase tracking-wider font-extrabold">
                      <th className="px-6 py-3.5">Assessment Name</th>
                      <th className="px-6 py-3.5">Type</th>
                      <th className="px-6 py-3.5">Completion Date</th>
                      <th className="px-6 py-3.5 text-center">Score Result</th>
                      <th className="px-6 py-3.5">Matched Diagnostic Range</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {chronologicalHistory.map(item => (
                      <tr key={item.id} className="hover:bg-white/80 transition">
                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-900 block">{item.title}</span>
                          <span className="text-[10px] text-slate-400 font-mono">v{item.raw.version || 1} • ID: {item.id}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide border ${
                            item.type === 'composite' 
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-100' 
                              : 'bg-sky-50 text-sky-700 border-sky-100'
                          }`}>
                            {item.type}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-500 font-sans">
                          {new Date(item.completedAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-4 text-center font-mono font-bold text-slate-900">
                          {item.score}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`font-semibold inline-flex items-center gap-1.5 ${
                            item.color === 'emerald' || item.color === 'teal' ? 'text-emerald-600' :
                            item.color === 'amber' ? 'text-amber-600' : 'text-rose-600'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              item.color === 'emerald' || item.color === 'teal' ? 'bg-emerald-500' :
                              item.color === 'amber' ? 'bg-amber-500' : 'bg-rose-500'
                            }`} />
                            {item.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => {
                              if (item.type === 'scale') {
                                onViewResults(item.raw);
                              } else {
                                onViewCompositeResults(item.raw);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-sky-600 hover:text-white border border-slate-200 text-slate-700 font-bold text-[11px] rounded-lg transition"
                          >
                            <span>Report</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-16 text-center border border-dashed border-slate-200 rounded-3xl bg-white/40">
                <FolderOpen className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
                <h4 className="font-bold text-slate-700">No Assessment Results Registered</h4>
                <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto">
                  Browse the public screening hub, pick a validated scale or composite personality suite, and complete it to build your status metrics.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB: COGNITIVE BATTERIES */}
        {activeTab === 'batteries' && (
          <div className="space-y-8 animate-fadeIn">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Standardized Testing Batteries</h3>
              <p className="text-slate-500 text-sm mt-0.5">Participate in advanced assessment blocks measuring core cognitive ability, intelligence indicators, and creative divergent thinking.</p>
            </div>

            {/* Batteries catalog available */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Available Test Batteries</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {batteries.filter(b => b.active).map(bat => {
                  // Find any existing session for this battery by this user
                  const activeSession = batterySessions.find(
                    s => s.batteryId === bat.id && s.userId === currentUser?.id
                  );

                  return (
                    <div key={bat.id} className="bg-white/50 backdrop-blur-xl border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[40px] rounded-full pointer-events-none" />
                      <div>
                        <div className="flex justify-between items-start gap-4 mb-3">
                          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-md">
                            {bat.category}
                          </span>
                          <span className="text-xs font-semibold text-slate-400">
                            v{bat.version}
                          </span>
                        </div>

                        <h4 className="text-lg font-black text-slate-900 group-hover:text-indigo-600 transition tracking-tight leading-snug">
                          {bat.title}
                        </h4>
                        <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
                          {bat.description}
                        </p>

                        <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-100/50 my-4 text-[11px] text-slate-600 space-y-2">
                          <div>
                            <strong className="text-slate-700 block uppercase tracking-wider text-[8px]">Administration Constraints</strong>
                            <span>Contains {bat.components.length} timed subtest blocks. Total time required: ~{bat.estTime}.</span>
                          </div>
                          <div>
                            <strong className="text-slate-700 block uppercase tracking-wider text-[8px]">Domains Scored</strong>
                            <span>{bat.domains.join(', ')}</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100/60 flex items-center justify-between gap-4">
                        <div className="text-[10px] font-semibold text-slate-400 font-mono">
                          ID: {bat.abbreviation}
                        </div>

                        {activeSession ? (
                          <div className="flex items-center gap-2">
                            {activeSession.status === 'in_progress' && (
                              <button
                                onClick={() => onStartBattery(bat.id)}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                              >
                                Resume Battery
                              </button>
                            )}
                            {activeSession.status === 'awaiting_human_scoring' && (
                              <span className="px-3 py-1.5 bg-amber-50 border border-amber-100 text-amber-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                                Awaiting Rubric Scoring
                              </span>
                            )}
                            {activeSession.status === 'results_pending_review' && (
                              <span className="px-3 py-1.5 bg-amber-50 border border-amber-100 text-amber-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">
                                Pending Supervisor Review
                              </span>
                            )}
                            {activeSession.status === 'completed' && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => onViewBatteryResults(activeSession)}
                                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                                >
                                  View Diagnostics
                                </button>
                                <button
                                  onClick={() => onStartBattery(bat.id)}
                                  className="px-2.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-500 rounded-xl transition cursor-pointer"
                                  title="Retake assessment"
                                >
                                  Retake
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            onClick={() => onStartBattery(bat.id)}
                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1"
                          >
                            <span>Launch Battery</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {batteries.filter(b => b.active).length === 0 && (
                  <div className="col-span-full py-12 text-center border border-dashed border-slate-200 bg-white/40 rounded-3xl">
                    <Clipboard className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
                    <h5 className="font-bold text-slate-700">No batteries published yet</h5>
                    <p className="text-slate-400 text-xs mt-1">Please log in as an administrator to create and publish test batteries.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Past session history logs */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Battery History & Activity Logs</h4>
              <div className="bg-white/50 border border-slate-200/80 rounded-3xl overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-400 text-[10px] uppercase tracking-wider font-extrabold">
                      <th className="px-6 py-3.5">Battery</th>
                      <th className="px-6 py-3.5">Started At</th>
                      <th className="px-6 py-3.5">Completed At</th>
                      <th className="px-6 py-3.5">Operational Status</th>
                      <th className="px-6 py-3.5 text-center">Score Index</th>
                      <th className="px-6 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {batterySessions
                      .filter(s => s.userId === currentUser?.id)
                      .map(s => {
                        const bObj = getBatterySnapshot(s.batteryId, s.batteryVersion);
                        return (
                          <tr key={s.id} className="hover:bg-white/80 transition">
                            <td className="px-6 py-4">
                              <strong className="text-slate-900 block">{bObj ? bObj.title : 'Deleted Battery'}</strong>
                              <span className="text-[10px] text-slate-400 font-mono">v{s.batteryVersion} • ID: {s.id}</span>
                            </td>
                            <td className="px-6 py-4 text-slate-500 font-sans">
                              {new Date(s.startedAt).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 text-slate-500 font-sans">
                              {s.completedAt ? new Date(s.completedAt).toLocaleString() : '--'}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide border ${
                                s.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                s.status === 'in_progress' ? 'bg-sky-50 text-sky-700 border-sky-100' :
                                'bg-amber-50 text-amber-700 border-amber-100'
                              }`}>
                                {s.status.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center font-mono font-bold text-slate-900">
                              {(() => {
                                if (!s.results) return '--';
                                const compositeScores = Object.values(s.results.compositeResults);
                                if (compositeScores.length > 0) {
                                  return Math.round(compositeScores[0]);
                                }
                                const domainScores = Object.values(s.results.domainResults);
                                if (domainScores.length > 0) {
                                  return Math.round(domainScores.reduce((a, b) => a + b, 0) / domainScores.length);
                                }
                                return '--';
                              })()}
                            </td>
                            <td className="px-6 py-4 text-right">
                              {s.status === 'completed' && (
                                <button
                                  onClick={() => onViewBatteryResults(s)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-sky-600 hover:text-white border border-slate-200 text-slate-700 font-bold text-[11px] rounded-lg transition"
                                >
                                  <span>Report</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {s.status === 'in_progress' && (
                                <button
                                  onClick={() => onStartBattery(s.batteryId)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-emerald-700 font-bold text-[11px] rounded-lg transition"
                                >
                                  <span>Resume</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {s.status !== 'completed' && s.status !== 'in_progress' && (
                                <span className="text-[10px] text-slate-400 font-medium">Under Grading</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}

                    {batterySessions.filter(s => s.userId === currentUser?.id).length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 font-medium text-xs">
                          No active or completed test battery sessions on file.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PROFILE TRENDS SYSTEM */}
        {activeTab === 'trends' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Psychological Score Development</h3>
              <p className="text-slate-500 text-xs mt-0.5">Visualize positive or negative adaptive developments based on your chronological screenings.</p>
            </div>

            {trendLineData.length >= 2 ? (
              <div className="bg-white/50 border border-slate-200/80 rounded-3xl p-6 shadow-sm space-y-6">
                <div className="flex justify-between items-center flex-wrap gap-4">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block">Validated Scale Score Progression</span>
                  <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    Tracking {trendLineData.length} chronological data points
                  </span>
                </div>

                {/* SVG-BASED BULLETPROOF INTERACTIVE PROGRESSION CHART */}
                <div className="w-full h-64 bg-slate-50/50 rounded-2xl border border-slate-100 p-4 relative flex flex-col justify-between">
                  <div className="flex-1 flex items-end justify-between relative px-8 pb-4">
                    {/* Grid lines */}
                    <div className="absolute inset-x-0 top-0 h-px bg-slate-100" />
                    <div className="absolute inset-x-0 top-1/4 h-px bg-slate-100" />
                    <div className="absolute inset-x-0 top-2/4 h-px bg-slate-100" />
                    <div className="absolute inset-x-0 top-3/4 h-px bg-slate-100" />

                    {/* SVG Line & Dots */}
                    <svg className="absolute inset-0 w-full h-full p-4 pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                      {/* Draw connected lines */}
                      <polyline
                        fill="none"
                        stroke="#0284c7"
                        strokeWidth="3"
                        points={trendLineData.map((d, index) => {
                          const x = (index / (trendLineData.length - 1)) * 100;
                          // Invert score since high score is top
                          const y = 100 - d.score;
                          return `${x},${y}`;
                        }).join(' ')}
                      />
                    </svg>

                    {trendLineData.map((d, index) => {
                      const percentLeft = (index / (trendLineData.length - 1)) * 100;
                      return (
                        <div 
                          key={index} 
                          className="absolute flex flex-col items-center group cursor-pointer z-10"
                          style={{ left: `calc(${percentLeft}% * 0.8 + 10%)`, bottom: `calc(${d.score}% * 0.7 + 10px)` }}
                        >
                          <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-sky-600 shadow group-hover:scale-125 transition" />
                          
                          {/* Tooltip */}
                          <div className="absolute bottom-6 bg-slate-900 text-white text-[9px] p-2 rounded shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition duration-150 whitespace-nowrap z-50 flex flex-col items-center">
                            <span className="font-bold">{d.title}</span>
                            <span>Score: {d.score}</span>
                            <span>{d.date}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* X-Axis labels */}
                  <div className="flex justify-between text-[10px] text-slate-400 px-6 border-t border-slate-100 pt-2 font-mono">
                    {trendLineData.map((d, idx) => (
                      <span key={idx}>{d.date}</span>
                    ))}
                  </div>
                </div>

                <div className="p-4 bg-sky-50/40 rounded-2xl border border-sky-100 text-slate-600 text-xs leading-relaxed">
                  Hover over the progression nodes to inspect score details, scale titles, and dates. Ensure you complete screenings regularly to keep your well-being analytics up-to-date and maintain score accuracy.
                </div>
              </div>
            ) : (
              <div className="py-16 text-center border border-dashed border-slate-200 rounded-3xl bg-white/40">
                <TrendingUp className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-700">Progression Graph Requires Data</h4>
                <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto">
                  Complete at least two validated scale screenings (like GAD-7 and Brief Resilience) to activate interactive trend line metrics.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PROFILE COMPLETENESS & ADVICE */}
        {activeTab === 'completeness' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-white/50 border border-white/60 rounded-3xl p-6 text-center flex flex-col justify-center items-center shadow-sm">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Core Completeness</h3>
              
              <div className="relative w-40 h-40 flex items-center justify-center mb-4">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="transparent" className="stroke-slate-100" strokeWidth="8"/>
                  <circle 
                    cx="50" cy="50" r="40" fill="transparent" className="stroke-emerald-500" strokeWidth="8"
                    strokeDasharray="251.2"
                    strokeDashoffset={251.2 - (251.2 * completeness.percentage) / 100}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-3xl font-extrabold text-slate-900">{completeness.percentage}%</span>
              </div>

              <span className="text-xs text-slate-500 font-sans">
                {completeness.percentage === 100 
                  ? 'Your diagnostics profile is 100% complete!' 
                  : `Completed ${completeness.completedRequiredCount} of ${completeness.totalRequiredCount} core diagnostic standards.`}
              </span>
            </div>

            <div className="lg:col-span-2 space-y-6">
              {completeness.missingRequiredScales.length > 0 ? (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest text-left">Missing Required Clinical Scales</h3>
                  <div className="space-y-3">
                    {completeness.missingRequiredScales.map(missing => (
                      <div key={missing.scaleId} className="bg-amber-50/30 border border-amber-100/50 rounded-2xl p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                        <div>
                          <span className="px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-100/40 rounded text-[9px] font-extrabold uppercase tracking-wider mb-1.5 inline-block">
                            Required for "{missing.domainName}"
                          </span>
                          <strong className="text-slate-900 text-sm font-bold block">{missing.scaleName}</strong>
                        </div>
                        <button
                          onClick={() => onStartAssessment(missing.scaleId)}
                          className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition shadow flex items-center gap-1 shrink-0"
                        >
                          <span>Begin Scale</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-6 bg-emerald-50/50 border border-emerald-100 rounded-3xl flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-emerald-950 text-sm">Perfect Completeness!</h4>
                    <p className="text-emerald-900 text-xs mt-0.5 leading-relaxed">
                      You have satisfied all administrator-configured core assessment requirements. Your overall index and clinical status rules have maximum accuracy.
                    </p>
                  </div>
                </div>
              )}

              {completeness.suggestedScales.length > 0 && (
                <div className="space-y-4 pt-2">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest text-left">Suggested Screeners</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {completeness.suggestedScales.map(suggested => (
                      <div key={suggested.scaleId} className="bg-white/50 border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between items-start">
                        <div className="mb-3">
                          <span className="px-2 py-0.5 bg-sky-50 text-sky-700 border border-sky-100/40 rounded text-[9px] font-extrabold uppercase tracking-wider mb-1 inline-block">
                            {suggested.domainName}
                          </span>
                          <strong className="text-slate-900 text-xs font-bold block leading-snug">{suggested.scaleName}</strong>
                        </div>
                        <button
                          onClick={() => onStartAssessment(suggested.scaleId)}
                          className="text-[11px] font-bold text-sky-600 hover:text-sky-800 flex items-center gap-0.5"
                        >
                          <span>Start Screener</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: MIND SPACE */}
        {activeTab === 'mindspace' && (
          <div className="space-y-6">
            {/* SUB-TABS SECTOR */}
            <div className="flex border-b border-slate-200/50 pb-px gap-3 flex-wrap sm:flex-nowrap">
              {[
                { id: 'journal', label: 'Private Journal', icon: BookOpen },
                { id: 'toolkit', label: 'Mind Management Toolkit', icon: Compass },
                { id: 'sounds', label: 'Sound Sanctuary', icon: Music },
              ].map(sub => {
                const SubIcon = sub.icon;
                return (
                  <button
                    key={sub.id}
                    onClick={() => setActiveMindSpaceTab(sub.id as any)}
                    className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition rounded-xl cursor-pointer border ${
                      activeMindSpaceTab === sub.id
                        ? 'text-indigo-600 bg-white border-slate-200 border-b-transparent shadow-sm'
                        : 'text-slate-500 border-transparent hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <SubIcon className="w-3.5 h-3.5" />
                    <span>{sub.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              {activeMindSpaceTab === 'journal' && (
                <JournalView
                  currentUser={currentUser}
                  entries={journalEntries}
                  onSaveEntries={onSaveJournalEntries}
                  triggerNotification={triggerNotification}
                />
              )}
              {activeMindSpaceTab === 'toolkit' && (
                <ToolkitView
                  currentUser={currentUser}
                  sounds={sounds}
                  triggerNotification={triggerNotification}
                  onLogSessionCompletion={onLogSessionCompletion}
                />
              )}
              {activeMindSpaceTab === 'sounds' && (
                <SoundLibraryView
                  currentUser={currentUser}
                  libraries={soundLibraries}
                  sounds={sounds}
                  triggerNotification={triggerNotification}
                />
              )}
            </div>
          </div>
        )}

        {/* TAB 6: ACTIVITIES & FIRESTORE LOGS */}
        {activeTab === 'activities' && (
          <div className="space-y-6">
            <div className="bg-white/80 backdrop-blur border border-slate-200/80 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Database className="w-5 h-5 text-sky-600" />
                  <h3 className="text-base font-bold text-slate-900">Firebase Firestore Activity Log</h3>
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                    Cloud Synced
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
                  All profile changes, test submissions, and login activities are persistently stored in Firebase Firestore, guaranteeing your progress and account changes remain safely preserved even across server restarts.
                </p>
              </div>

              <button
                onClick={() => {
                  if (currentUser?.id) {
                    setLoadingActivities(true);
                    getUserActivitiesFromFirestore(currentUser.id)
                      .then(res => setFirestoreActivities(res))
                      .finally(() => setLoadingActivities(false));
                  }
                }}
                disabled={loadingActivities}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingActivities ? 'animate-spin' : ''}`} />
                <span>Refresh Log</span>
              </button>
            </div>

            {loadingActivities ? (
              <div className="py-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-sky-600" />
                <span>Loading activities from Firebase Firestore...</span>
              </div>
            ) : firestoreActivities.length > 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
                <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest">
                  Recent Cloud Activities ({firestoreActivities.length})
                </h4>
                <div className="relative border-l-2 border-sky-100 ml-3 pl-6 space-y-6 my-4">
                  {firestoreActivities.map((act, idx) => (
                    <div key={act.id || idx} className="relative group">
                      <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-sky-500 border-4 border-white shadow-sm group-hover:scale-125 transition" />
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <div className="flex items-center gap-2">
                          <strong className="text-sm font-bold text-slate-800">{act.title}</strong>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold uppercase">
                            {act.type}
                          </span>
                        </div>
                        {act.timestamp && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{new Date(act.timestamp).toLocaleString()}</span>
                          </div>
                        )}
                      </div>
                      {act.description && (
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{act.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center bg-white rounded-3xl border border-slate-200/80 p-8">
                <Database className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-700 text-sm">Firestore Ready & Waiting</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">
                  Your profile and session changes are linked to Firebase Firestore. Take a screening test, update your profile, or navigate the platform to record activity logs!
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* FOOTER MEDICAL DISCLAIMER */}
      <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 text-xs text-slate-500 leading-relaxed font-sans shadow-sm">
        <strong className="text-slate-700 block mb-1">Evidence-Based Reference Screening Disclaimer</strong>
        These summaries, metric scores, and deterministic interpretations represent structured screening reference data to support informational self-awareness. They do not constitute formal diagnostic decisions, psychological therapy, medical advice, or clinical evaluations. No diagnostic conclusions should be formulated or medication schedules altered solely based on MindSqore data snapshots. If you are experiencing immediate psychological crises or persistent emotional strain, please reach out to licensed professional counseling services or local emergency lines.
      </div>

      {/* TECHNICAL AGGREGATION TRACE LOGS */}
      <div className="border-t border-slate-200/60 pt-6">
        <button
          onClick={() => setShowTrace(!showTrace)}
          className="flex items-center gap-1.5 text-xs font-extrabold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition"
        >
          {showTrace ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          <span>Profile Interpretation Calculation Trace</span>
          <span className="bg-slate-100 text-slate-500 text-[9px] px-1.5 py-0.5 rounded font-mono font-bold lowercase">
            {showTrace ? 'visible' : 'collapsed'}
          </span>
        </button>

        <AnimatePresence>
          {showTrace && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mt-3"
            >
              <div className="bg-slate-900 text-slate-300 rounded-2xl p-5 font-mono text-[11px] leading-relaxed max-h-72 overflow-y-auto shadow-inner border border-slate-950">
                <div className="flex justify-between items-center border-b border-white/5 pb-2 mb-3">
                  <span className="text-white font-bold">Chronological Evaluation Trace Logs</span>
                  <span className="text-slate-500 text-[10px]">Deterministic Engine v1.1</span>
                </div>
                {trace.map((tLine, index) => (
                  <div key={index} className="py-0.5 border-b border-white/5 last:border-0">
                    <span className="text-slate-500 select-none mr-2">[{index + 1}]</span>
                    {tLine}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
