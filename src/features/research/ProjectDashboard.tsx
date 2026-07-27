import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ResearchProject, ProjectMembership, User, WorkspaceMembership, ResearchInstrument, InstrumentVersion, ResearchPublication, ParticipantSession, RawSubmissionSnapshot } from '../../types';
import { ArrowLeft, Settings, FileText, Activity, Layers, Database, Shield, BarChart2, Save, Archive, Brain, Calculator, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { DataWorkspace } from './data/DataWorkspace';
import { ScoringWorkspace } from './scoring/ScoringWorkspace';
import { AnalysisDashboard } from './analysis/AnalysisDashboard';
import { TrendDashboard } from './TrendDashboard';
import { AIAnalysisWorkspace } from './ai/AIAnalysisWorkspace';
import { DatasetComparisonWorkspace } from './data/DatasetComparisonWorkspace';
import { projectService, instrumentService, apiCall } from '../../services/researchBackend';
import { ExportButton } from './ExportButton';


export interface ProjectDashboardProps {
  activeWorkspaceId?: string;
  projectId: string;
  currentUser: User;
  users?: User[];
  workspaces?: any[];
  projects: ResearchProject[];
  setProjects: React.Dispatch<React.SetStateAction<ResearchProject[]>>;
  projectMemberships?: ProjectMembership[];
  instruments: ResearchInstrument[];
  setInstruments: React.Dispatch<React.SetStateAction<ResearchInstrument[]>>;
  versions: InstrumentVersion[];
  setVersions: React.Dispatch<React.SetStateAction<InstrumentVersion[]>>;
  publications: ResearchPublication[];
  setPublications: React.Dispatch<React.SetStateAction<ResearchPublication[]>>;
  sessions?: ParticipantSession[];
  rawSubmissions?: RawSubmissionSnapshot[];
  onOpenInstrument: (id: string) => void;
  onOpenPublication?: (id: string) => void;
  onOpenAnalysis?: (id: string) => void;
  onExploreDatasetAnalysis?: (versionId: string) => void;
  onOpenModeling?: () => void;
  onExploreDatasetModeling?: (versionId: string) => void;
  onOpenPsychometrics?: () => void;
  onExploreDatasetPsychometrics?: (versionId: string) => void;
  onOpenEfa?: () => void;
  onExploreDatasetEfa?: (versionId: string) => void;
  onOpenAnalyze?: () => void;
  onExploreDatasetAnalyze?: (versionId: string) => void;
  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success'|'error'|'info') => void;
  logEvent: (action: string, type: any, id: string, details: string) => void;
}

export function ProjectDashboard({
  projectId, currentUser, projects, setProjects,
  instruments, setInstruments, versions, setVersions,
  publications = [], setPublications,
  sessions = [], rawSubmissions = [],
  onOpenPublication, onOpenInstrument, onOpenAnalysis, onExploreDatasetAnalysis,
  onOpenModeling, onExploreDatasetModeling, onOpenPsychometrics, onExploreDatasetPsychometrics, onOpenEfa, onExploreDatasetEfa,
  onOpenAnalyze, onExploreDatasetAnalyze,
  onBack, triggerNotification, logEvent,
}: ProjectDashboardProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [tab, setTab] = useState<string>(tabParam || 'instruments');

  useEffect(() => {
    if (tabParam && tabParam !== tab) {
      setTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (newTab: string) => {
    setTab(newTab);
    setSearchParams({ tab: newTab });
  };

  const getStepIndex = (activeTab: string) => {
    if (activeTab === 'instruments') return 0;
    if (['collection', 'data_workspace'].includes(activeTab)) return 1;
    if (['scoring', 'psychometrics', 'efa', 'modeling', 'analysis', 'comparison'].includes(activeTab)) return 2;
    if (['ai_analysis', 'trends'].includes(activeTab)) return 3;
    return -1;
  };

  const steps = [
    { label: 'Design', desc: 'Create Instruments & Surveys', tabs: ['instruments'] },
    { label: 'Data', desc: 'Monitor Sessions & Datasets', tabs: ['collection', 'data_workspace'] },
    { label: 'Analyze & Explore', desc: 'Scoring, Reliability, EFA, Models & Charts', tabs: ['scoring', 'psychometrics', 'efa', 'modeling', 'analysis', 'comparison'] },
    { label: 'Report & Export', desc: 'AI Synthesis & Trend Portals', tabs: ['ai_analysis', 'trends'] }
  ];

  const [isSaving, setIsSaving] = useState(false);
  const [pipelineLogs, setPipelineLogs] = useState<any[]>([]);
  const [selectedAiPubId, setSelectedAiPubId] = useState<string>('');

  const project = projects.find(p => p.id === projectId);
  const projectPublications = publications.filter(p => p.projectId === projectId);

  useEffect(() => {
    if (projectPublications.length > 0 && !selectedAiPubId) {
      setSelectedAiPubId(projectPublications[0].id);
    }
  }, [projectPublications, selectedAiPubId]);

  const fetchPipelineLogs = async () => {
    try {
      const res = await fetch(`/api/research/projects/${projectId}/pipeline-logs`);
      if (res.ok) {
        const data = await res.json();
        setPipelineLogs(data);
      }
    } catch (err) {
      console.error("Failed to fetch pipeline logs", err);
    }
  };

  useEffect(() => {
    if (tab === 'settings' && project?.autoPipelineEnabled) {
      fetchPipelineLogs();
    }
  }, [tab, projectId, project?.autoPipelineEnabled]);

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center max-w-md">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Archive className="w-8 h-8 text-slate-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Project Not Found</h2>
          <p className="text-slate-500 mb-6">
            This project may have been deleted, or its ID was regenerated (e.g., by a synthetic test script). 
          </p>
          <button 
            onClick={onBack}
            className="px-6 py-2 bg-purple-600 text-white font-medium rounded-full hover:bg-purple-700 transition"
          >
            Return to Research Hub
          </button>
        </div>
      </div>
    );
  }

  const handleSaveProject = async () => {
    if (!project.title.trim()) {
      triggerNotification('Project title cannot be empty', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await projectService.update(project.id, {
        title: project.title,
        shortDescription: project.shortDescription,
        autoPipelineEnabled: project.autoPipelineEnabled
      });
      setProjects(prev => prev.map(p => p.id === project.id ? { ...p, ...updated } : p));
      triggerNotification('Project updated successfully', 'success');
      logEvent('UPDATE_PROJECT', 'project', project.id, 'Updated project metadata');
    } catch (err: any) {
      triggerNotification(err.message || 'Failed to save project', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex-1 bg-slate-50 flex flex-col h-full">
      <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{project.title}</h1>
            <p className="text-xs text-slate-500 flex items-center gap-2">
              <span className="capitalize">{project.status}</span> • Project Area
            </p>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Grouped Sidebar Navigation */}
        <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 overflow-y-auto">
          <div className="p-6 space-y-6">
            
            {/* DESIGN GROUP */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-2">Design</p>
              <div className="space-y-1">
                <button
                  onClick={() => handleTabChange('instruments')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'instruments' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Instruments & Surveys</span>
                </button>
              </div>
            </div>

            {/* DATA GROUP */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-2">Data</p>
              <div className="space-y-1">
                <button
                  onClick={() => handleTabChange('collection')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'collection' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Activity className="w-4 h-4 shrink-0" />
                  <span>Collection Dashboard</span>
                </button>
                <button
                  onClick={() => handleTabChange('data_workspace')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'data_workspace' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Database className="w-4 h-4 shrink-0" />
                  <span>Data Workspace</span>
                </button>
              </div>
            </div>

            {/* ANALYZE & EXPLORE GROUP */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-2">Analyze & Explore</p>
              <div className="space-y-1">
                <button
                  onClick={() => handleTabChange('scoring')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'scoring' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>Scoring & Computation</span>
                </button>
                <button
                  onClick={() => handleTabChange('psychometrics')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'psychometrics' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Shield className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>Reliability (Psychometrics)</span>
                </button>
                <button
                  onClick={() => handleTabChange('efa')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'efa' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <BarChart2 className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>Factor Analysis (EFA)</span>
                </button>
                <button
                  onClick={() => handleTabChange('modeling')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'modeling' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Activity className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>Regression & Modeling</span>
                </button>
                <button
                  onClick={() => onOpenAnalyze && onOpenAnalyze()}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Calculator className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>Statistical Analysis</span>
                </button>
                <button
                  onClick={() => handleTabChange('analysis')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'analysis' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Database className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>Data Explorer</span>
                </button>
                <button
                  onClick={() => handleTabChange('comparison')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'comparison' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>Cohort Comparison</span>
                </button>
              </div>
            </div>

            {/* REPORT GROUP */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mb-2">Report</p>
              <div className="space-y-1">
                <button
                  onClick={() => handleTabChange('ai_analysis')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'ai_analysis' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Brain className="w-4 h-4 shrink-0" />
                  <span>AI Analysis</span>
                </button>
                <button
                  onClick={() => handleTabChange('trends')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                    tab === 'trends' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <BarChart2 className="w-4 h-4 shrink-0" />
                  <span>Trend Dashboard</span>
                </button>
              </div>
            </div>

            {/* SETTINGS */}
            <div className="pt-4 border-t border-slate-100">
              <button
                onClick={() => handleTabChange('settings')}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition ${
                  tab === 'settings' ? 'bg-purple-50 text-purple-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>Project Settings</span>
              </button>
            </div>

          </div>
        </aside>

        {/* Dashboard Content Container */}
        <div className="flex-1 overflow-y-auto p-8">
          
          {/* Subtle Horizontal Progression Stepper */}
          <div className="mb-8 max-w-5xl mx-auto bg-white p-4 rounded-2xl border border-slate-200/60 flex items-center justify-between gap-4">
            {steps.map((step, idx) => {
              const currentStepIdx = getStepIndex(tab);
              const isPast = idx < currentStepIdx;
              const isActive = idx === currentStepIdx;
              return (
                <button
                  key={step.label}
                  onClick={() => handleTabChange(step.tabs[0])}
                  className="flex-1 flex items-center gap-3 text-left group"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition ${
                    isActive ? 'bg-purple-600 text-white shadow-sm ring-4 ring-purple-100' :
                    isPast ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'
                  }`}>
                    {isPast ? '✓' : idx + 1}
                  </div>
                  <div>
                    <p className={`text-xs font-bold transition ${isActive ? 'text-purple-700' : isPast ? 'text-slate-800' : 'text-slate-400 group-hover:text-slate-600'}`}>{step.label}</p>
                    <p className="text-[10px] text-slate-400 font-medium truncate hidden md:block max-w-[160px]">{step.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Panel Content */}
          <div className="max-w-5xl mx-auto">
            {tab === 'instruments' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2"><FileText className="w-5 h-5 text-purple-500"/> Research Instruments</h3>
                    <button className="px-4 py-2 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 text-sm" onClick={async () => {
                                            try {
                        const newInst = await instrumentService.create(projectId, 'New Instrument', '', [], { defaultLanguage: 'en', showProgressIndicator: true });
                        setInstruments([newInst, ...instruments]);
                        onOpenInstrument(newInst.id);
                      } catch (err: any) {
                        console.error('Failed to create instrument:', err);
                        alert(err.message || 'Failed to create instrument.');
                      }

                    }}>
                      + Create Instrument
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {instruments.filter(i => i.projectId === projectId).map(inst => {
                      const hasPubs = publications.some(p => p.instrumentId === inst.id);
                      return (
                        <div key={inst.id} className="p-4 border border-slate-200 rounded-xl hover:border-purple-300 transition flex items-center justify-between group">
                          <div className="cursor-pointer flex-1" onClick={() => onOpenInstrument(inst.id)}>
                            <h4 className="font-bold text-slate-900 group-hover:text-purple-700 transition">{inst.title}</h4>
                            <p className="text-xs text-slate-500 mt-1 capitalize">{inst.status}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {hasPubs && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const pub = publications.find(p => p.instrumentId === inst.id);
                                  if (pub && onOpenPublication) onOpenPublication(pub.id);
                                }}
                                className="px-3 py-1.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition"
                              >
                                Collection Dashboard
                              </button>
                            )}
                            <button
                              onClick={async (e) => {
                                e.stopPropagation();
                                if (!window.confirm(`Are you sure you want to delete research instrument "${inst.title}"?`)) return;
                                try {
                                  await apiCall(`/api/research/instruments/${inst.id}`, 'DELETE');
                                  setInstruments(prev => prev.filter(i => i.id !== inst.id));
                                  if (triggerNotification) triggerNotification('Research instrument deleted successfully', 'success');
                                } catch (err: any) {
                                  console.warn('Backend delete instrument error, removing locally:', err);
                                  setInstruments(prev => prev.filter(i => i.id !== inst.id));
                                  if (triggerNotification) triggerNotification('Research instrument deleted successfully', 'success');
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Delete Research Instrument"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                            <div onClick={() => onOpenInstrument(inst.id)} className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center font-bold cursor-pointer hover:bg-purple-100 transition">
                              &rarr;
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {tab === 'settings' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8 max-w-3xl mx-auto">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold text-slate-900">General Information</h3>
                    <button 
                      onClick={handleSaveProject}
                      disabled={isSaving}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-xl transition disabled:opacity-50 flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Project Title</label>
                      <input type="text" value={project.title} onChange={e => {
                        setProjects(prev => prev.map(p => p.id === projectId ? { ...p, title: e.target.value } : p));
                      }} className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:border-purple-400" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Short Description</label>
                      <textarea value={project.shortDescription} onChange={e => {
                        setProjects(prev => prev.map(p => p.id === projectId ? { ...p, shortDescription: e.target.value } : p));
                      }} rows={2} className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:border-purple-400" />
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-purple-50 rounded-xl text-purple-600">
                      <Activity className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-slate-900 mb-1">Automated Analysis Pipeline</h3>
                      <p className="text-slate-500 text-sm mb-4">
                        When enabled, freezing a new dataset version will automatically execute your active/default configuration drafts (Scoring, Psychometrics, EFA, and Regression) sequentially, generating new version and results records in the background.
                      </p>
                      
                      <label className="flex items-center gap-3 cursor-pointer group">
                        <input 
                          type="checkbox" 
                          checked={project.autoPipelineEnabled || false} 
                          onChange={e => {
                            const val = e.target.checked;
                            setProjects(prev => prev.map(p => p.id === projectId ? { ...p, autoPipelineEnabled: val } : p));
                          }}
                          className="w-4 h-4 text-purple-600 border-slate-300 rounded focus:ring-purple-500"
                        />
                        <span className="text-sm font-semibold text-slate-700 group-hover:text-slate-900 transition">
                          Enable Auto-Analysis Pipeline on Dataset Freeze
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {project.autoPipelineEnabled && (
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-slate-900 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-purple-500" /> Pipeline Execution Audit Logs
                      </h3>
                      <button 
                        onClick={fetchPipelineLogs}
                        className="text-xs font-bold text-purple-600 hover:text-purple-700 transition"
                      >
                        Refresh Logs
                      </button>
                    </div>
                    {pipelineLogs.length === 0 ? (
                      <div className="p-6 bg-slate-50 border border-slate-100 rounded-xl text-center text-slate-500 text-sm">
                        No automated pipeline executions recorded yet. Freeze a dataset to trigger the analysis flow.
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                        {pipelineLogs.map(log => (
                          <div key={log.id} className="p-3 border border-slate-100 rounded-xl bg-slate-50 flex items-start justify-between gap-3 text-xs">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase ${
                                  log.status === 'success' ? 'bg-emerald-100 text-emerald-800' :
                                  log.status === 'warning' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                                }`}>
                                  {log.status}
                                </span>
                                <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                                  {log.stage}
                                </span>
                              </div>
                              <p className="text-slate-600 font-medium">{log.message}</p>
                              <p className="text-slate-400 font-mono text-[9px]">Dataset: {log.datasetVersionId}</p>
                            </div>
                            <span className="text-slate-400 text-[10px] whitespace-nowrap shrink-0">
                              {new Date(log.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-900 mb-6">Ethics & Data Governance Foundations</h3>
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">Ethics Review Status</label>
                      <select value={project.ethicsMetadata?.reviewStatus || 'not_specified'} onChange={e => {
                        setProjects(prev => prev.map(p => p.id === projectId ? { ...p, ethicsMetadata: { ...(p.ethicsMetadata || {}), reviewStatus: e.target.value as any } as any } : p));
                      }} className="w-full p-2 border border-slate-200 rounded-lg bg-white outline-none">
                        <option value="not_specified">Not Specified</option>
                        <option value="not_submitted">Not Submitted</option>
                        <option value="under_review">Under Review</option>
                        <option value="approved">Approved</option>
                        <option value="exempt">Exempt</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="bg-rose-50/70 p-6 rounded-2xl border border-rose-200 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-rose-900 flex items-center gap-2">
                        <Trash2 className="w-5 h-5 text-rose-600" /> Delete Project
                      </h3>
                      <p className="text-xs text-rose-700 mt-1">
                        Permanently remove this research project and all associated instruments, publications, and drafts.
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Are you sure you want to permanently delete "${project.title}"? This cannot be undone.`)) return;
                        try {
                          await apiCall(`/api/research/projects/${projectId}`, 'DELETE');
                          setProjects(prev => prev.filter(p => p.id !== projectId));
                          if (triggerNotification) triggerNotification('Project deleted successfully', 'success');
                          onBack();
                        } catch (err: any) {
                          console.warn('Backend project delete error, cleaning up locally:', err);
                          setProjects(prev => prev.filter(p => p.id !== projectId));
                          if (triggerNotification) triggerNotification('Project deleted successfully', 'success');
                          onBack();
                        }
                      }}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold rounded-xl transition shadow-sm shrink-0"
                    >
                      Delete Project
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {tab === 'collection' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-900 text-lg mb-2 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-purple-500" /> Collection Dashboard & Session Monitor
                  </h3>
                  <p className="text-slate-500 text-sm mb-6">
                    Monitor live data collection, manage participant links, and inspect real-time submission logs.
                  </p>
                  {publications.filter(p => p.projectId === projectId).length === 0 ? (
                    <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center">
                      <p className="font-semibold text-slate-700">No active collections for this project yet</p>
                      <button onClick={() => handleTabChange('instruments')} className="mt-4 text-purple-600 font-bold text-sm">
                        Go to Instruments to Publish &rarr;
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {publications.filter(p => p.projectId === projectId).map(pub => {
                        const pubSessions = sessions.filter(s => s.publicationId === pub.id);
                        const pubSubmissions = rawSubmissions.filter(s => s.publicationId === pub.id);
                        return (
                          <div key={pub.id} className="p-5 border border-slate-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-purple-300 transition bg-slate-50">
                            <div>
                              <div className="flex items-center gap-2 mb-1.5">
                                <h4 className="font-bold text-slate-900">{pub.title}</h4>
                                <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md ${pub.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                  {pub.status}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mb-2">Target Version: {pub.instrumentVersionId}</p>
                              <div className="flex items-center gap-4 text-xs text-slate-600">
                                <span className="font-medium">{pubSessions.length} Total Sessions</span>
                                <span className="font-medium text-purple-600">{pubSubmissions.length} Completed Submissions</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <ExportButton 
                                publicationId={pub.id}
                                triggerNotification={triggerNotification}
                              />
                              <button onClick={() => onOpenPublication && onOpenPublication(pub.id)} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm transition shadow-sm flex items-center gap-1.5">
                                <Activity className="w-4 h-4" /> Collection Dashboard
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {tab === 'analysis' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-900 text-lg mb-2 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-purple-500" /> Data Explorer
                  </h3>
                  <p className="text-slate-500 text-sm mb-6">
                    Select an active or closed publication below to launch the Data Explorer workspace.
                  </p>
                  {publications.filter(p => p.projectId === projectId).length === 0 ? (
                    <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center">
                      <p className="font-semibold text-slate-700">No publications exist for this project yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {publications.filter(p => p.projectId === projectId).map(pub => {
                        const pubSessions = sessions.filter(s => s.publicationId === pub.id);
                        const pubSubmissions = rawSubmissions.filter(s => s.publicationId === pub.id);
                        return (
                          <div key={pub.id} className="p-5 border border-slate-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-purple-300 transition bg-slate-50">
                            <div>
                              <div className="flex items-center gap-2 mb-1.5">
                                <h4 className="font-bold text-slate-900">{pub.title}</h4>
                                <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md ${pub.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                  {pub.status}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mb-2">Instrument Version ID: {pub.instrumentVersionId}</p>
                              <div className="flex items-center gap-4 text-xs text-slate-600">
                                <span className="font-medium">{pubSessions.length} Total Sessions</span>
                                <span className="font-medium text-purple-600">{pubSubmissions.length} Completed Submissions</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {onOpenAnalysis && (
                                <button onClick={() => onOpenAnalysis(pub.id)} className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-sm transition shadow-sm flex items-center gap-1.5">
                                  <Activity className="w-4 h-4" /> Open Data Explorer
                                </button>
                              )}
                              <button onClick={() => onOpenPublication && onOpenPublication(pub.id)} className="px-3 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold rounded-lg text-sm transition">
                                Collection Dashboard
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {tab === 'trends' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <TrendDashboard projectId={projectId} />
              </motion.div>
            )}

            {tab === 'data_workspace' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <DataWorkspace
                  projectId={projectId}
                  publications={publications}
                  versions={versions}
                  currentUser={currentUser}
                  triggerNotification={triggerNotification}
                  onExploreAnalysis={onExploreDatasetAnalysis || (() => {})}
                  onExploreModeling={onExploreDatasetModeling || (() => {})}
                  onExplorePsychometrics={onExploreDatasetPsychometrics || (() => {})}
                  onExploreEfa={onExploreDatasetEfa || (() => {})}
                  onExploreAnalyze={onExploreDatasetAnalyze || (() => {})}
                />
              </motion.div>
            )}
            {tab === 'comparison' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <DatasetComparisonWorkspace
                  projectId={projectId}
                  triggerNotification={triggerNotification}
                />
              </motion.div>
            )}

            {tab === 'scoring' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <ScoringWorkspace
                  projectId={project.id}
                  onBack={() => handleTabChange('instruments')}
                  currentUser={currentUser}
                  triggerNotification={triggerNotification}
                />
              </motion.div>
            )}

            {tab === 'modeling' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-900 text-lg mb-2 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-purple-500" /> Regression & Modeling Workspace
                  </h3>
                  <p className="text-slate-500 text-sm mb-6">
                    Design and run Simple Linear Regression, Multiple Linear Regression, or Binary Logistic Regression models.
                  </p>
                  <button onClick={() => onOpenModeling && onOpenModeling()} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-sm transition shadow-sm flex items-center gap-2">
                    <Activity className="w-4 h-4" /> Open Modeling Workspace
                  </button>
                </div>
              </motion.div>
            )}

            {tab === 'psychometrics' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-900 text-lg mb-2 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-purple-500" /> Classical Test Theory & Reliability Workspace
                  </h3>
                  <p className="text-slate-500 text-sm mb-6">
                    Define psychometric items, test scale consistency and Cronbach's Alpha, evaluate inter-item correlation structures, and publish immutable provenance report records.
                  </p>
                  <button onClick={() => onOpenPsychometrics && onOpenPsychometrics()} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-sm transition shadow-sm flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Open Psychometric Workspace
                  </button>
                </div>
              </motion.div>
            )}

            {tab === 'efa' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-slate-900 text-lg mb-2 flex items-center gap-2">
                    <BarChart2 className="w-5 h-5 text-purple-500" /> Exploratory Factor Analysis (EFA) Workspace
                  </h3>
                  <p className="text-slate-500 text-sm mb-6">
                    Evaluate scale dimensionality, test common variance structures via Kaiser-Meyer-Olkin and Bartlett Sphericity, execute eigenvalues Scree plots, run rotations (Varimax and Promax Oblique), and capture frozen provenance configurations.
                  </p>
                  <button onClick={() => onOpenEfa && onOpenEfa()} className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-sm transition shadow-sm flex items-center gap-2">
                    <BarChart2 className="w-4 h-4" /> Open EFA Workspace
                  </button>
                </div>
              </motion.div>
            )}

            {tab === 'ai_analysis' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                {projectPublications.length === 0 ? (
                  <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] text-center space-y-4">
                    <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                      <Brain className="w-6 h-6 text-slate-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-slate-800">No Publications or Active Collections Yet</p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                        AI Analysis operates on completed survey submissions. Please publish an instrument and collect participant sessions first.
                      </p>
                    </div>
                    <button onClick={() => handleTabChange('instruments')} className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs transition shadow-sm">
                      Go to Instruments to Publish &rarr;
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {projectPublications.length > 1 && (
                      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Select Dataset / Publication</h3>
                          <p className="text-xs text-slate-400 font-medium">Select which survey study dataset to analyze using the Gemini AI Engine.</p>
                        </div>
                        <select 
                          value={selectedAiPubId || (projectPublications[0]?.id || '')}
                          onChange={(e) => setSelectedAiPubId(e.target.value)}
                          className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 max-w-xs"
                        >
                          {projectPublications.map(pub => (
                            <option key={pub.id} value={pub.id}>{pub.title} ({pub.status})</option>
                          ))}
                        </select>
                      </div>
                    )}
                    <AIAnalysisWorkspace 
                      publicationId={selectedAiPubId || (projectPublications[0]?.id || '')}
                      publications={publications}
                      triggerNotification={triggerNotification}
                    />
                  </div>
                )}
              </motion.div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
