import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, 
  Gauge, 
  Settings, 
  ShieldCheck, 
  ClipboardList, 
  Power, 
  Activity, 
  Shield, 
  History, 
  Edit3, 
  Trash2,
  FolderTree,
  Sliders,
  BrainCircuit,
  Award,
  Users,
  GraduationCap,
  ShieldAlert,
  Database
} from 'lucide-react';
import { 
  Questionnaire, Category, SessionResult, AuditLog, 
  CompositeAssessment, CompositeAssessmentSession, CompositeVersion, SavedCompositeTestCase,
  ProfileDomain, ProfileMetricOutput, InterpretationRule,
  SoundLibrary, Sound, TestBattery, BatterySession, User
} from '../../types';
import { CompositeAdminView } from './CompositeAdminView';
import { ProfileRulesAdminView } from './ProfileRulesAdminView';
import { AdminSoundPanel } from '../mindspace/AdminSoundPanel';
import { HumanOversightCenter } from '../oversight/HumanOversightCenter';
import { NormManagementDashboard } from './norms/NormManagementDashboard';
import { ReviewCase } from '../oversight/types';
import { MigrationPanel } from './MigrationPanel';
import { ProfileAssessmentManager } from './ProfileAssessmentManager';

interface AdminPanelProps {
  questionnaires: Questionnaire[];
  categories: Category[];
  sessions: SessionResult[];
  auditLogs: AuditLog[];
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onEditQuestionnaire: (id: string) => void;
  onDeleteQuestionnaire: (id: string) => void;
  onToggleActive: (id: string) => void;
  onCreateNew: () => void;
  
  // Composite administration props
  composites: CompositeAssessment[];
  compositeSessions: CompositeAssessmentSession[];
  compositeVersions: CompositeVersion[];
  compositeTestCases: SavedCompositeTestCase[];
  onEditComposite: (id: string) => void;
  onDuplicateComposite: (id: string) => void;
  onDeleteComposite: (id: string) => void;
  onToggleCompositeActive: (id: string) => void;
  onCreateNewComposite: () => void;
  onAddTestCase: (tc: SavedCompositeTestCase) => void;

  // Psychological status / client profile management props
  domains: ProfileDomain[];
  metrics: ProfileMetricOutput[];
  rules: InterpretationRule[];
  onSaveDomains: (domains: ProfileDomain[]) => void;
  onSaveMetrics: (metrics: ProfileMetricOutput[]) => void;
  onSaveRules: (rules: InterpretationRule[]) => void;

  reviewCases: ReviewCase[];
  onUpdateReviewCase: (updatedCase: ReviewCase) => void;
  onAddReviewCases: (cases: ReviewCase[]) => void;

  // Sound Admin props
  soundLibraries: SoundLibrary[];
  sounds: Sound[];
  onSaveSoundLibraries: (libs: SoundLibrary[]) => void;
  onSaveSounds: (sounds: Sound[]) => void;
  onLogAdminAction: (user: string, action: string, details: string) => void;
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;

  // Battery props
  batteries: TestBattery[];
  batterySessions: BatterySession[];
  onEditBattery: (id: string) => void;
  onDeleteBattery: (id: string) => void;
  onToggleBatteryActive: (id: string) => void;
  onCreateNewBattery: () => void;
  onUpdateBatterySession: (updatedSession: BatterySession) => void;
  currentUser: User | null;
}

export function AdminPanel({
  questionnaires,
  categories,
  sessions,
  auditLogs,
  activeTab,
  setActiveTab,
  onEditQuestionnaire,
  onDeleteQuestionnaire,
  onToggleActive,
  onCreateNew,
  
  // Composite props
  composites,
  compositeSessions,
  compositeVersions,
  compositeTestCases,
  onEditComposite,
  onDuplicateComposite,
  onDeleteComposite,
  onToggleCompositeActive,
  onCreateNewComposite,
  onAddTestCase,

  // Profile props
  domains,
  metrics,
  rules,
  onSaveDomains,
  onSaveMetrics,
  onSaveRules,

  // Sound Admin props
  soundLibraries,
  sounds,
  onSaveSoundLibraries,
  onSaveSounds,
  onLogAdminAction,
  triggerNotification,

  // Battery props
  batteries,
  batterySessions,
  onEditBattery,
  onDeleteBattery,
  onToggleBatteryActive,
  onCreateNewBattery,
  onUpdateBatterySession,
  reviewCases,
  onUpdateReviewCase,
  onAddReviewCases,
  currentUser
}: AdminPanelProps) {

  const ratios = useMemo(() => {
    let moodCount = 0;
    let stressCount = 0;
    let burnoutCount = 0;

    sessions.forEach(sess => {
      const q = questionnaires.find(item => item.id === sess.questionnaireId);
      if (q) {
        if (q.categoryId === 'cat-mood') moodCount++;
        else if (q.categoryId === 'cat-stress') stressCount++;
        else if (q.categoryId === 'cat-burnout') burnoutCount++;
      }
    });

    const total = moodCount + stressCount + burnoutCount;
    if (total === 0) {
      return { mood: 50, stress: 30, burnout: 20, total: 100 };
    }
    return {
      mood: Math.round((moodCount / total) * 100),
      stress: Math.round((stressCount / total) * 100),
      burnout: Math.round((burnoutCount / total) * 100),
      total
    };
  }, [sessions, questionnaires]);

  // SVG calculations for the dynamic category doughnut chart
  // Circumference of r=40 is ~251.3
  const moodDash = 251.3 * (ratios.mood / 100);
  const stressDash = 251.3 * (ratios.stress / 100);
  const burnoutDash = 251.3 * (ratios.burnout / 100);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
    >
      {/* INTRO BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">System Controls</h2>
          <p className="text-slate-500 text-sm">Secure configuration of assessment items and analytical scoring parameters.</p>
        </div>
        {activeTab === 'composites' ? (
          <button 
            onClick={onCreateNewComposite}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-5 py-3 rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-200/50 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>Create Composite Profile</span>
          </button>
        ) : activeTab === 'batteries' ? (
          <button 
            onClick={onCreateNewBattery}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-5 py-3 rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-200/50 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>Create Test Battery</span>
          </button>
        ) : activeTab === 'rater-queue' ? (
          null
        ) : (
          <button 
            onClick={onCreateNew}
            className="bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm px-5 py-3 rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-sky-200/50 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            <span>New Questionnaire</span>
          </button>
        )}
      </div>

      {/* ADMIN INTERACTIVE TABS */}
      <div className="flex border-b border-slate-200 mb-8 overflow-x-auto scrollbar-none">
        <button 
          onClick={() => setActiveTab('overview')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'overview' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Gauge className="w-4 h-4" />
          Dashboard Overview
        </button>
        <button 
          onClick={() => setActiveTab('questionnaires')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'questionnaires' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Settings className="w-4 h-4" />
          Manage Scales ({questionnaires.length})
        </button>
        <button 
          onClick={() => setActiveTab('batteries')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'batteries' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <BrainCircuit className="w-4 h-4" />
          Test Batteries ({batteries.length})
        </button>
        <button 
          onClick={() => setActiveTab('rater-queue')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'rater-queue' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Human Oversight Center ({reviewCases.filter(c => c.status !== 'resolved' && c.status !== 'archived').length})
        </button>
        <button 
          onClick={() => setActiveTab('composites')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'composites' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <FolderTree className="w-4 h-4" />
          Composite Assessments ({composites.length})
        </button>
        <button 
          onClick={() => setActiveTab('profile-rules')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'profile-rules' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Profile Rules & Domains
        </button>
        <button 
          onClick={() => setActiveTab('profile-assessments')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'profile-assessments' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Shield className="w-4 h-4" />
          Research Profile Assessments
        </button>
        <button 
          onClick={() => setActiveTab('sounds')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'sounds' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Sound Libraries ({soundLibraries.length})
        </button>
        <button 
          onClick={() => setActiveTab('audits')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'audits' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Security Audits
        </button>
        <button 
          onClick={() => setActiveTab('norms')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'norms' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          Norm Control Center
        </button>
        <button 
          onClick={() => setActiveTab('migration')} 
          className={`pb-3.5 px-4 font-bold text-sm tracking-wide border-b-2 whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'migration' ? 'border-sky-600 text-sky-600 font-extrabold' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Database className="w-4 h-4" />
          Data Migration
        </button>
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* KEY STAT CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Questionnaires</span>
                <div className="w-9 h-9 rounded-lg bg-sky-100 border border-sky-200/25 flex items-center justify-center">
                  <ClipboardList className="w-5 h-5 text-sky-600" />
                </div>
              </div>
              <h4 className="text-3xl font-extrabold text-slate-900">{questionnaires.length}</h4>
              <span className="text-[10px] text-slate-400 block mt-1">Configured instruments</span>
            </div>

            <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Screeners</span>
                <div className="w-9 h-9 rounded-lg bg-emerald-100 border border-emerald-200/25 flex items-center justify-center">
                  <Power className="w-5 h-5 text-emerald-600" />
                </div>
              </div>
              <h4 className="text-3xl font-extrabold text-slate-900">{questionnaires.filter(q => q.active).length}</h4>
              <span className="text-[10px] text-slate-400 block mt-1">Published live on catalog</span>
            </div>

            <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Completed Sessions</span>
                <div className="w-9 h-9 rounded-lg bg-teal-100 border border-teal-200/25 flex items-center justify-center">
                  <Activity className="w-5 h-5 text-teal-600" />
                </div>
              </div>
              <h4 className="text-3xl font-extrabold text-slate-900">{sessions.length}</h4>
              <span className="text-[10px] text-slate-400 block mt-1">Aggregate completions logged</span>
            </div>

            <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Audit Incidents</span>
                <div className="w-9 h-9 rounded-lg bg-indigo-100 border border-indigo-200/25 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-indigo-600" />
                </div>
              </div>
              <h4 className="text-3xl font-extrabold text-slate-900">{auditLogs.length}</h4>
              <span className="text-[10px] text-slate-400 block mt-1">Actions tracked in logs</span>
            </div>
          </div>

          {/* DYNAMIC METRIC CHARTS & RECENT SESSIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* RECENT SESSION LOGS */}
            <div className="lg:col-span-2 bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm">
              <h3 className="font-bold text-base text-slate-900 mb-5 flex items-center gap-1.5">
                <History className="w-5 h-5 text-slate-500" />
                <span>Recent Assessment Activities</span>
              </h3>
              <div className="overflow-x-auto">
                {sessions.length > 0 ? (
                   <table className="w-full text-left text-sm">
                     <thead>
                       <tr className="text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-200/55">
                         <th className="pb-3 pr-4">Survey Name</th>
                         <th className="pb-3 px-4">Completion Date</th>
                         <th className="pb-3 px-4 text-center">Index Score</th>
                         <th className="pb-3 pl-4">Classification</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-200/40">
                       {sessions.slice(0, 6).map(sess => {
                         const q = questionnaires.find(item => item.id === sess.questionnaireId);
                         return (
                           <tr key={sess.id} className="hover:bg-white/35 transition-colors">
                             <td className="py-3.5 pr-4 font-semibold text-slate-900 truncate max-w-[200px]" title={q ? q.title : 'Deleted Scale'}>
                               {q ? q.title : 'Deleted Scale'}
                             </td>
                             <td className="py-3.5 px-4 text-slate-500 text-xs whitespace-nowrap">
                               {new Date(sess.completedAt).toLocaleDateString()} at {new Date(sess.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                             </td>
                             <td className="py-3.5 px-4 font-bold text-slate-700 text-center">
                               {sess.results.score}
                             </td>
                             <td className="py-3.5 pl-4 whitespace-nowrap">
                               <span className="inline-block px-2.5 py-1 bg-white/45 border border-white/50 text-slate-700 text-xs font-semibold rounded-full">
                                 {sess.results.matchedBand?.label || 'Inconclusive'}
                               </span>
                             </td>
                           </tr>
                         );
                       })}
                     </tbody>
                   </table>
                ) : (
                  <p className="py-6 text-center text-slate-400 text-sm">No assessment histories logged yet.</p>
                )}
              </div>
            </div>

            {/* VISUAL QUICK STAT (DYNAMIC SVG DOUGHNUT CHART) */}
            <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 mb-5">Response Ratio Analysis</h3>
                <div className="w-full h-36 flex items-center justify-center mb-6 relative">
                  <svg className="w-32 h-32 transform -rotate-90">
                    {/* Background circle */}
                    <circle cx="64" cy="64" r="40" stroke="rgba(255,255,255,0.4)" strokeWidth="16" fill="transparent" />
                    
                    {/* Mood & Affect segment */}
                    {ratios.mood > 0 && (
                      <circle 
                        cx="64" 
                        cy="64" 
                        r="40" 
                        stroke="#0ea5e9" 
                        strokeWidth="16" 
                        strokeDasharray="251.3" 
                        strokeDashoffset={251.3 - moodDash} 
                        fill="transparent" 
                        strokeLinecap="round"
                        style={{ transformOrigin: 'center', transition: 'stroke-dashoffset 0.5s' }}
                      />
                    )}
                    
                    {/* Stress & Resilience segment */}
                    {ratios.stress > 0 && (
                      <circle 
                        cx="64" 
                        cy="64" 
                        r="40" 
                        stroke="#14b8a6" 
                        strokeWidth="16" 
                        strokeDasharray="251.3" 
                        strokeDashoffset={251.3 - stressDash} 
                        fill="transparent" 
                        strokeLinecap="round"
                        style={{ 
                          transformOrigin: 'center', 
                          transform: `rotate(${ratios.mood * 3.6}deg)`, 
                          transition: 'stroke-dashoffset 0.5s' 
                        }}
                      />
                    )}

                    {/* Work & Burnout segment */}
                    {ratios.burnout > 0 && (
                      <circle 
                        cx="64" 
                        cy="64" 
                        r="40" 
                        stroke="#6366f1" 
                        strokeWidth="16" 
                        strokeDasharray="251.3" 
                        strokeDashoffset={251.3 - burnoutDash} 
                        fill="transparent" 
                        strokeLinecap="round"
                        style={{ 
                          transformOrigin: 'center', 
                          transform: `rotate(${(ratios.mood + ratios.stress) * 3.6}deg)`, 
                          transition: 'stroke-dashoffset 0.5s' 
                        }}
                      />
                    )}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-extrabold text-slate-800">{sessions.length}</span>
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold font-mono">Answers</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center gap-2 font-semibold text-slate-700"><span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span> Mood & Affect</span>
                    <span className="font-bold">{ratios.mood}%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center gap-2 font-semibold text-slate-700"><span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span> Stress & Resilience</span>
                    <span className="font-bold">{ratios.stress}%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center gap-2 font-semibold text-slate-700"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span> Work & Burnout</span>
                    <span className="font-bold">{ratios.burnout}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: QUESTIONNAIRES LIST */}
      {activeTab === 'questionnaires' && (
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-white/50 flex items-center justify-between flex-wrap gap-2 bg-white/20">
            <h3 className="font-bold text-base text-slate-900">Configured Scales</h3>
            <span className="text-xs text-slate-400 font-medium">Click items to configure formulas and validation logic</span>
          </div>
          <div className="divide-y divide-slate-200/40">
            {questionnaires.map((q) => {
              const cat = categories.find(c => c.id === q.categoryId);
              return (
                <div key={q.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/35 transition">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                      <span className="px-2.5 py-0.5 bg-white/60 border border-white/60 text-slate-600 rounded text-[10px] font-bold uppercase tracking-wider">
                        {cat ? cat.name : 'Category'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Version {q.version}.0</span>
                      {q.active ? (
                        <span className="px-2 py-0.5 bg-emerald-50/70 border border-emerald-100/50 text-emerald-800 rounded text-[10px] font-bold uppercase tracking-wider">Active</span>
                      ) : (
                        <span className="px-2 py-0.5 bg-slate-100/70 border border-slate-200/50 text-slate-500 rounded text-[10px] font-bold uppercase tracking-wider">Draft</span>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-slate-900">{q.title}</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed line-clamp-2">{q.description}</p>
                    <div className="flex items-center gap-4 mt-3 text-[11px] text-slate-400 font-medium">
                      <span className="flex items-center gap-1">
                        <ClipboardList className="w-3.5 h-3.5 stroke-[2]" /> {q.questions.length} Items
                      </span>
                      <span className="flex items-center gap-1">
                        <Settings className="w-3.5 h-3.5" /> {q.subscales?.length || 0} Subscales
                      </span>
                      <span className="flex items-center gap-1">
                        <Gauge className="w-3.5 h-3.5" /> {q.scoreRanges?.length || 0} Score Bands
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col lg:flex-row items-center gap-2 shrink-0 self-start sm:self-center">
                    <button 
                      onClick={() => onToggleActive(q.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                        q.active 
                          ? 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100/50 text-emerald-700' 
                          : 'border-white/50 bg-white/40 backdrop-blur-sm hover:bg-white/80 text-slate-600'
                      }`}
                    >
                      {q.active ? 'Unpublish' : 'Publish'}
                    </button>
                    <button 
                      onClick={() => onEditQuestionnaire(q.id)}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Configure</span>
                    </button>
                    <button 
                      onClick={() => onDeleteQuestionnaire(q.id)}
                      className="px-3 py-1.5 border border-rose-200 bg-rose-50/20 hover:bg-rose-50 text-rose-700 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: COMPOSITE ASSESSMENTS */}
      {activeTab === 'composites' && (
        <CompositeAdminView 
          composites={composites}
          questionnaires={questionnaires}
          compositeSessions={compositeSessions}
          compositeVersions={compositeVersions}
          compositeTestCases={compositeTestCases}
          auditLogs={auditLogs}
          onEditComposite={onEditComposite}
          onDuplicateComposite={onDuplicateComposite}
          onDeleteComposite={onDeleteComposite}
          onToggleCompositeActive={onToggleCompositeActive}
          onCreateNewComposite={onCreateNewComposite}
          onRunTestCase={() => {}}
          onAddTestCase={onAddTestCase}
        />
      )}

      {/* TAB: TEST BATTERIES */}
      {activeTab === 'batteries' && (
        <div className="space-y-6">
          <div className="flex flex-col gap-1">
            <h3 className="font-extrabold text-base text-slate-900">Configured Evaluation Batteries</h3>
            <p className="text-slate-400 text-xs">Publish, revise, or edit immutable test batteries for multidimensional cognitive diagnostics.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {batteries.map(bat => (
              <div key={bat.id} className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm flex flex-col justify-between relative group">
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-4">
                    <span className="text-[10px] uppercase tracking-wider font-extrabold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-md">
                      {bat.category}
                    </span>
                    <span className="text-xs font-bold text-slate-400 uppercase">
                      {bat.abbreviation} v{bat.version}
                    </span>
                  </div>

                  <h4 className="text-lg font-black text-slate-900 tracking-tight leading-snug group-hover:text-indigo-600 transition">
                    {bat.title}
                  </h4>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {bat.description}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1 text-[10px] text-slate-400 font-semibold uppercase">
                    <span className="bg-slate-100/60 px-2.5 py-1 rounded">
                      {bat.components.length} Subtest(s)
                    </span>
                    <span className="bg-slate-100/60 px-2.5 py-1 rounded">
                      {bat.domains.length} Domain(s)
                    </span>
                    <span className="bg-slate-100/60 px-2.5 py-1 rounded">
                      {bat.estTime} Completed
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100/50 mt-5 pt-4">
                  <button
                    onClick={() => onToggleBatteryActive(bat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      bat.active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {bat.active ? 'Unpublish' : 'Publish'}
                  </button>
                  <button
                    onClick={() => onEditBattery(bat.id)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Configure</span>
                  </button>
                  <button
                    onClick={() => onDeleteBattery(bat.id)}
                    className="px-3 py-1.5 border border-rose-200 bg-rose-50/20 text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}

            {batteries.length === 0 && (
              <div className="col-span-full py-16 text-center border-2 border-dashed border-white/50 rounded-3xl bg-white/30 backdrop-blur-xl">
                <BrainCircuit className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="font-bold text-slate-800 text-sm">No batteries created</h4>
                <p className="text-slate-400 text-xs mt-1">Click Create Test Battery in the header to instantiate your first assessment block.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: HUMAN OVERSIGHT CENTER */}
      {activeTab === 'rater-queue' && (
        <HumanOversightCenter
          reviewCases={reviewCases}
          sessions={batterySessions}
          batteries={batteries}
          currentUser={currentUser!}
          onUpdateCase={onUpdateReviewCase}
          onAddReviewCases={onAddReviewCases}
          onUpdateSession={onUpdateBatterySession}
          triggerNotification={triggerNotification}
        />
      )}

      {/* TAB: PROFILE RULES & DOMAINS */}
      {activeTab === 'profile-rules' && (
        <ProfileRulesAdminView 
          domains={domains}
          metrics={metrics}
          rules={rules}
          questionnaires={questionnaires}
          onSaveDomains={onSaveDomains}
          onSaveMetrics={onSaveMetrics}
          onSaveRules={onSaveRules}
        />
      )}

      {/* TAB: SECURITY AUDIT INCIDENTS */}
      {activeTab === 'audits' && (
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-white/50 bg-white/20">
            <h3 className="font-bold text-base text-slate-900">System Log Audits</h3>
            <p className="text-slate-400 text-xs mt-1">Role-based modification audit trail. These logs are immutable.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[640px]">
              <thead>
                <tr className="bg-white/30 border-b border-white/40 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="py-3 px-6">Timestamp</th>
                  <th className="py-3 px-6">User Identity</th>
                  <th className="py-3 px-6">Action Flag</th>
                  <th className="py-3 px-6">Audit Trails & Specific Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/40">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/35 transition-colors">
                    <td className="py-3.5 px-6 whitespace-nowrap text-xs text-slate-500 font-mono">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-6 font-semibold text-slate-700 text-xs">
                      <span className="inline-block px-2 py-0.5 bg-white/65 border border-white/60 text-slate-600 rounded">
                        {log.user}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-extrabold text-xs tracking-wider text-sky-700">
                      {log.action}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-600 font-medium leading-relaxed max-w-sm sm:max-w-md truncate" title={log.details}>
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: RESEARCH PROFILE ASSESSMENTS MANAGER */}
      {activeTab === 'profile-assessments' && (
        <ProfileAssessmentManager triggerNotification={triggerNotification} />
      )}

      {/* TAB: SOUNDS SYSTEM CONFIGURATION */}
      {activeTab === 'sounds' && (
        <AdminSoundPanel
          libraries={soundLibraries}
          sounds={sounds}
          onSaveLibraries={onSaveSoundLibraries}
          onSaveSounds={onSaveSounds}
          onLogAction={onLogAdminAction}
          triggerNotification={triggerNotification}
        />
      )}

      {/* TAB: NORMS CONTROL CENTER */}
      {activeTab === 'norms' && (
        <NormManagementDashboard
          questionnaires={questionnaires}
          composites={composites}
          batteries={batteries}
          allQuestionnaireSessions={sessions}
          allBatterySessions={batterySessions}
          onLogAdminAction={onLogAdminAction}
          triggerNotification={triggerNotification}
          currentUser={currentUser}
        />
      )}

      {/* TAB: DATA MIGRATION */}
      {activeTab === 'migration' && (
        <MigrationPanel
          onLogAction={onLogAdminAction}
          triggerNotification={triggerNotification}
        />
      )}
    </motion.div>
  );
}
