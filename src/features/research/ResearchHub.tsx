import React, { useState } from 'react';
import { User, ResearchWorkspace, ResearchProject, WorkspaceMembership } from '../../types';
import { BookOpen, Folder, Plus, Settings, ChevronDown, Check, Activity, FileText, Globe, Trash2, FlaskConical, BarChart3, ShieldCheck, Database, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { apiCall, projectService } from '../../services/researchBackend';

interface ResearchHubProps {
  currentUser: User;
  users: User[];
  myWorkspaces: ResearchWorkspace[];
  activeWorkspaceId: string | null;
  setActiveWorkspaceId: (id: string) => void;
  workspaces: ResearchWorkspace[];
  setWorkspaces: React.Dispatch<React.SetStateAction<ResearchWorkspace[]>>;
  projects: ResearchProject[];
  setProjects: React.Dispatch<React.SetStateAction<ResearchProject[]>>;
  workspaceMemberships: WorkspaceMembership[];
  setWorkspaceMemberships: React.Dispatch<React.SetStateAction<WorkspaceMembership[]>>;
  setInstruments: React.Dispatch<React.SetStateAction<any[]>>;
  setVersions: React.Dispatch<React.SetStateAction<any[]>>;
  setPublications: React.Dispatch<React.SetStateAction<any[]>>;
  setParticipantSessions: React.Dispatch<React.SetStateAction<any[]>>;
  setRawSubmissions: React.Dispatch<React.SetStateAction<any[]>>;
  navigateToProject: (id: string) => void;
  onOpenSettings: () => void;
  onOpenPublications?: () => void;
  triggerNotification: (msg: string, type?: 'success'|'error'|'info') => void;
  logEvent: (action: string, type: any, id: string, details: string) => void;
  events: any[];
}

export function ResearchHub({ 
  currentUser, myWorkspaces, activeWorkspaceId, setActiveWorkspaceId,
  workspaces, setWorkspaces, projects, setProjects, 
  workspaceMemberships, setWorkspaceMemberships, 
  setInstruments, setVersions,
  setPublications, setParticipantSessions, setRawSubmissions,
  navigateToProject, onOpenSettings, onOpenPublications, triggerNotification, logEvent, events,
  
}: ResearchHubProps) {
  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  
  const activeWorkspace = myWorkspaces.find(w => w.id === activeWorkspaceId);
  const activeWsProjects = projects.filter(p => p.workspaceId === activeWorkspaceId && p.status !== 'archived');

  const activeWsEvents = events.filter(e => e.workspaceId === activeWorkspaceId).slice(0, 10);
  const myRole = workspaceMemberships.find(m => m.workspaceId === activeWorkspaceId && m.userId === (currentUser?.id || currentUser?.username))?.role;

  const handleCreateWorkspace = () => {
    if (!currentUser) return;
    const id = 'ws-' + Date.now();
    const newWs: ResearchWorkspace = {
      id,
      name: 'New Research Workspace',
      slug: 'new-research-workspace-' + Date.now(),
      ownerId: currentUser.id || currentUser.username,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const newMem: WorkspaceMembership = {
      id: 'mem-' + Date.now(),
      workspaceId: id,
      userId: currentUser.id || currentUser.username,
      role: 'owner',
      joinedAt: new Date().toISOString()
    };
    setWorkspaces([...workspaces, newWs]);
    setWorkspaceMemberships([...workspaceMemberships, newMem]);
    setActiveWorkspaceId(id);
    logEvent('CREATE_WORKSPACE', 'workspace', id, 'Created workspace.');
    triggerNotification('Workspace created successfully');
  };

  const handleCreateProject = async () => {
    if (!activeWorkspaceId) return;
    try {
      const newProj = await projectService.create(activeWorkspaceId, 'New Research Project', '');
      setProjects([newProj, ...projects]);
      logEvent('CREATE_PROJECT', 'project', newProj.id, 'Created new project.');
      navigateToProject(newProj.id);
      triggerNotification('Project created successfully', 'success');
    } catch (err: any) {
      triggerNotification(err.message || 'Failed to create project', 'error');
    }
  };

  const handleDeleteProject = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    const targetProj = projects.find(p => p.id === projectId);
    const projName = targetProj?.title || 'this project';
    if (!window.confirm(`Are you sure you want to delete "${projName}"? This action cannot be undone.`)) return;
    try {
      await apiCall(`/api/research/projects/${projectId}`, 'DELETE');
      setProjects(prev => prev.filter(p => p.id !== projectId));
      logEvent('DELETE_PROJECT', 'project', projectId, `Deleted project: ${projName}`);
      triggerNotification('Project deleted successfully', 'success');
    } catch (err: any) {
      console.warn('Backend delete project error, removing locally:', err);
      setProjects(prev => prev.filter(p => p.id !== projectId));
      triggerNotification('Project deleted successfully', 'success');
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6">
      {/* RESEARCH HERO SECTION */}
      <div className="bg-gradient-to-br from-indigo-950/90 via-slate-900/95 to-purple-950/90 rounded-3xl p-8 sm:p-12 text-white mb-10 shadow-xl border border-white/10 backdrop-blur-2xl relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-purple-500/10 blur-[80px] rounded-full pointer-events-none"></div>
        <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#c084fc_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-3xl">
            <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-400/20 inline-flex items-center gap-2 mb-4 backdrop-blur-sm font-sans">
              <FlaskConical className="w-3.5 h-3.5 text-purple-300" />
              Scientific Infrastructure • Validated Instruments • Ethical Governance
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-4 font-sans leading-tight bg-gradient-to-r from-white via-purple-100 to-indigo-200 bg-clip-text text-transparent">
              Unified Infrastructure for Psychological Research & Scientific Discovery
            </h1>
            <p className="text-base sm:text-lg text-slate-300 mb-6 leading-relaxed font-sans max-w-2xl">
              Design multi-scale psychological studies, deploy standardized assessment batteries, collect real-time participant cohorts, and run automated psychometric & EFA analyses—all within an institutional-grade, secure research platform.
            </p>

            {/* ACTION BUTTONS & SYNC */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={handleCreateProject}
                disabled={!activeWorkspaceId || myRole === 'viewer'}
                className="px-6 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 font-sans"
              >
                <Plus className="w-4 h-4" />
                <span>New Research Project</span>
              </button>

              {onOpenPublications && (
                <button
                  onClick={onOpenPublications}
                  className="px-5 py-3.5 rounded-xl font-semibold text-sm bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-sm transition-all flex items-center justify-center gap-2 cursor-pointer font-sans"
                >
                  <Globe className="w-4 h-4 text-purple-300" />
                  <span>Publications Workspace</span>
                </button>
              )}

              <button
                onClick={() => {
                  apiCall<any>('/api/research/sync-state')
                  .then(data => {
                    if (data.workspaces) setWorkspaces(data.workspaces);
                    if (data.workspaceMemberships) setWorkspaceMemberships(data.workspaceMemberships);
                    if (data.projects) setProjects(data.projects);
                    if (data.instruments) setInstruments(data.instruments);
                    if (data.instrumentVersions) setVersions(data.instrumentVersions);
                    if (data.publications) setPublications(data.publications);
                    if (data.sessions) setParticipantSessions(data.sessions);
                    if (data.rawSubmissions) setRawSubmissions(data.rawSubmissions);
                    triggerNotification('Synchronized with research database', 'success');
                  })
                  .catch(err => triggerNotification('Sync failed: ' + err.message, 'error'));
                }}
                className="px-4 py-3.5 rounded-xl text-sm font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition flex items-center gap-2 cursor-pointer"
                title="Sync with database"
              >
                <Activity className="w-4 h-4 text-emerald-400" />
                <span className="hidden sm:inline">Database Sync</span>
              </button>
            </div>
          </div>

          {/* RIGHT WORKSPACE SWITCHER & STATS */}
          <div className="bg-white/10 border border-white/15 rounded-2xl p-6 backdrop-blur-md shrink-0 w-full lg:w-80 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Folder className="w-3.5 h-3.5 text-purple-300" />
                Current Workspace
              </span>
              <button 
                onClick={onOpenSettings}
                disabled={!activeWorkspaceId || (myRole !== 'owner' && myRole !== 'admin')}
                className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition disabled:opacity-30 cursor-pointer"
                title="Workspace Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>

            {/* WORKSPACE DROPDOWN */}
            <div className="relative">
              <button 
                onClick={() => setIsWorkspaceMenuOpen(!isWorkspaceMenuOpen)}
                className="w-full flex items-center justify-between px-4 py-3 bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl text-white transition shadow-sm cursor-pointer"
              >
                <span className="font-bold text-sm truncate">{activeWorkspace?.name || 'Select Workspace'}</span>
                <ChevronDown className="w-4 h-4 text-slate-300 shrink-0" />
              </button>

              <AnimatePresence>
                {isWorkspaceMenuOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 left-0 top-full mt-2 bg-slate-900 rounded-xl shadow-2xl border border-slate-700 overflow-hidden z-50 text-slate-100"
                  >
                    <div className="p-2 border-b border-slate-800 bg-slate-950">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">Available Workspaces</p>
                    </div>
                    <div className="p-1 max-h-60 overflow-y-auto">
                      {myWorkspaces.map(ws => (
                        <button
                          key={ws.id}
                          onClick={() => { setActiveWorkspaceId(ws.id); setIsWorkspaceMenuOpen(false); }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-purple-950/60 transition cursor-pointer"
                        >
                          <span className={`text-xs ${activeWorkspaceId === ws.id ? 'font-bold text-purple-300' : 'font-medium text-slate-300'}`}>{ws.name}</span>
                          {activeWorkspaceId === ws.id && <Check className="w-3.5 h-3.5 text-purple-400" />}
                        </button>
                      ))}
                    </div>
                    <div className="p-2 border-t border-slate-800">
                      <button onClick={() => { setIsWorkspaceMenuOpen(false); handleCreateWorkspace(); }} className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-purple-400 hover:bg-purple-950/50 rounded-lg transition cursor-pointer">
                        <Plus className="w-3.5 h-3.5" /> Create Workspace
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* WORKSPACE QUICK STATS */}
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium block mb-0.5">Active Studies</span>
                <span className="text-lg font-bold text-white">{activeWsProjects.length}</span>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3 text-center">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium block mb-0.5">Your Role</span>
                <span className="text-xs font-bold text-purple-300 capitalize">{myRole || 'Member'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {!activeWorkspaceId ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 border-dashed">
          <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Folder className="w-8 h-8 text-purple-600" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Welcome to Research</h3>
          <p className="text-slate-600 max-w-md mx-auto mb-6">
            Create or select a workspace to organize your research projects, collected data, and team members.
          </p>
          <button
            onClick={handleCreateWorkspace}
            className="px-6 py-2 bg-purple-600 text-white rounded-full font-semibold hover:bg-purple-700 transition flex items-center gap-2 mx-auto"
          >
            <Plus className="w-4 h-4" /> Create Workspace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Research Projects</h3>
                  <p className="text-sm text-slate-500">Active and upcoming studies in this workspace.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      apiCall<any>('/api/research/sync-state')
                      .then(data => {
                        if (data.workspaces) setWorkspaces(data.workspaces);
                        if (data.workspaceMemberships) setWorkspaceMemberships(data.workspaceMemberships);
                        if (data.projects) setProjects(data.projects);
                        if (data.instruments) setInstruments(data.instruments);
                        if (data.instrumentVersions) setVersions(data.instrumentVersions);
                        if (data.publications) setPublications(data.publications);
                        if (data.sessions) setParticipantSessions(data.sessions);
                        if (data.rawSubmissions) setRawSubmissions(data.rawSubmissions);
                        triggerNotification('Synchronized with research database', 'success');
                      })
                      .catch(err => triggerNotification('Sync failed: ' + err.message, 'error'));
                    }}
                    className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition"
                    title="Sync with database"
                  >
                    <Activity className="w-5 h-5" />
                  </button>
                  {onOpenPublications && (
                    <button 
                      onClick={onOpenPublications}
                      className="px-4 py-2 border border-slate-200 text-slate-700 text-sm font-semibold rounded-full hover:bg-slate-50 flex items-center gap-2 transition"
                      title="Manage Study Publications"
                    >
                      <Globe className="w-4 h-4 text-purple-600" /> Publications
                    </button>
                  )}
                  <button 
                    onClick={handleCreateProject}
                    disabled={myRole === 'viewer'}
                    className="px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-full hover:bg-slate-800 disabled:opacity-50 flex items-center gap-2 transition"
                  >
                    <Plus className="w-4 h-4" /> New Project
                  </button>
                </div>
              </div>

              {activeWsProjects.length === 0 ? (
                <div className="text-center py-12 px-4 bg-slate-50 border-t border-slate-100">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-900 font-bold">No projects yet</p>
                  <p className="text-sm text-slate-500 mt-1">Create your first project to configure surveys and start collecting data.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeWsProjects.map(p => (
                    <div 
                      key={p.id} 
                      onClick={() => navigateToProject(p.id)}
                      className="p-6 hover:bg-purple-50/50 transition cursor-pointer flex items-center justify-between group"
                    >
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h4 className="font-bold text-slate-900 group-hover:text-purple-700 transition">{p.title}</h4>
                          <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md border ${
                            p.status === 'collecting' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            p.status === 'draft' ? 'bg-slate-100 text-slate-600 border-slate-200' :
                            'bg-sky-50 text-sky-700 border-sky-200'
                          }`}>
                            {p.status.replace('_', ' ')}
                          </span>
                          {(p as any).submissionCount > 0 && (
                            <span className="bg-purple-100 text-purple-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              {(p as any).submissionCount} Submissions
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-500 line-clamp-1">{p.shortDescription || 'No description provided.'}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        {p.status === 'collecting' && (
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100">
                            <Activity className="w-3 h-3" />
                            Live Data
                          </div>
                        )}
                        <button
                          onClick={(e) => handleDeleteProject(e, p.id)}
                          disabled={myRole === 'viewer'}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition disabled:opacity-50"
                          title="Delete Project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <div className="text-sm text-slate-400 group-hover:text-purple-600 font-semibold transition">
                          Manage &rarr;
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5 text-purple-500" />
                Recent Activity
              </h3>
              {activeWsEvents.length === 0 ? (
                <p className="text-sm text-slate-500 italic">No activity recorded yet.</p>
              ) : (
                <div className="space-y-4">
                  {activeWsEvents.map(e => (
                    <div key={e.id} className="flex gap-3 text-sm">
                      <div className="w-1.5 h-1.5 rounded-full bg-purple-400 mt-1.5 flex-shrink-0" />
                      <div>
                        <p className="text-slate-900"><span className="font-medium">{e.userId}</span> {e.details}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{new Date(e.timestamp).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
