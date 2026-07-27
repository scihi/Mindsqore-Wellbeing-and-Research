import React, { useState } from 'react';
import { ResearchPublication, ResearchProject, ResearchInstrument, ParticipantSession, RawSubmissionSnapshot } from '../../types';
import { 
  Trash2, 
  Ban, 
  Play, 
  Globe, 
  Search, 
  Filter, 
  Copy, 
  ExternalLink, 
  Activity, 
  AlertTriangle, 
  ChevronRight, 
  X, 
  Check, 
  CheckCircle,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { publicationService } from '../../services/researchBackend';

interface PublicationManagementProps {
  publications: ResearchPublication[];
  setPublications: React.Dispatch<React.SetStateAction<ResearchPublication[]>>;
  projects: ResearchProject[];
  instruments: ResearchInstrument[];
  sessions: ParticipantSession[];
  rawSubmissions: RawSubmissionSnapshot[];
  onOpenPublication: (pubId: string, projectId: string) => void;
  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success'|'error'|'info') => void;
  logEvent: (action: string, resourceType: 'workspace'|'project'|'membership'|'invitation', resourceId: string, details: string) => void;
  activeWorkspaceId: string;
}

export function PublicationManagement({
  publications,
  setPublications,
  projects,
  instruments,
  sessions,
  rawSubmissions,
  onOpenPublication,
  onBack,
  triggerNotification,
  logEvent,
  activeWorkspaceId
}: PublicationManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  
  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<ResearchPublication | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filter projects belonging to this workspace
  const workspaceProjects = projects.filter(p => p.workspaceId === activeWorkspaceId);
  const workspaceProjectIds = workspaceProjects.map(p => p.id);

  // Filter publications belonging to workspace projects
  const workspacePublications = publications.filter(pub => workspaceProjectIds.includes(pub.projectId));

  // Filtered publications list
  const filteredPublications = workspacePublications.filter(pub => {
    const project = projects.find(p => p.id === pub.projectId);
    const instrument = instruments.find(i => i.id === pub.instrumentId);
    
    const matchesSearch = 
      pub.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (pub.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (project?.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (instrument?.title || '').toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesStatus = statusFilter === 'all' || pub.status === statusFilter;
    const matchesProject = projectFilter === 'all' || pub.projectId === projectFilter;

    return matchesSearch && matchesStatus && matchesProject;
  });

  // Global Statistics across this workspace's publications
  const totalPublicationsCount = workspacePublications.length;
  const activePublicationsCount = workspacePublications.filter(p => p.status === 'active').length;
  
  const workspacePubIds = workspacePublications.map(p => p.id);
  const workspaceSessions = sessions.filter(s => workspacePubIds.includes(s.publicationId));
  const workspaceSubmissions = rawSubmissions.filter(s => workspacePubIds.includes(s.publicationId));

  // Toggle Publish/Unpublish status
  const handleTogglePublish = async (pub: ResearchPublication) => {
    const isCurrentlyActive = pub.status === 'active';
    const newStatus = isCurrentlyActive ? 'paused' : 'active';
    const newDiscovery = isCurrentlyActive ? false : true;

    try {
      const updated = await publicationService.update(pub.id, {
        status: newStatus,
        isDiscovery: newDiscovery,
        publicDiscovery: {
          ...pub.publicDiscovery,
          appearInDiscovery: newDiscovery
        }
      } as any);

      setPublications(prev => prev.map(p => p.id === pub.id ? { 
        ...p, 
        status: newStatus,
        isDiscovery: newDiscovery,
        publicDiscovery: {
          ...p.publicDiscovery,
          appearInDiscovery: newDiscovery
        }
      } as any : p));

      logEvent(
        isCurrentlyActive ? 'UNPUBLISH_STUDY' : 'PUBLISH_STUDY', 
        'project', 
        pub.projectId, 
        `${isCurrentlyActive ? 'Unpublished' : 'Published'} study: ${pub.title}`
      );

      triggerNotification(
        isCurrentlyActive 
          ? 'Study unpublished. It will no longer appear in public indices.' 
          : 'Study published successfully! It is now live for participants.',
        isCurrentlyActive ? 'info' : 'success'
      );
    } catch (err: any) {
      triggerNotification('Failed to update study publication state: ' + err.message, 'error');
    }
  };

  // Perform permanent deletion
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);

    try {
      await publicationService.delete(deleteTarget.id);
      
      setPublications(prev => prev.filter(p => p.id !== deleteTarget.id));
      
      logEvent('DELETE_PUBLICATION', 'project', deleteTarget.projectId, `Deleted publication: ${deleteTarget.title}`);
      triggerNotification('Publication deleted successfully and removed from public APIs', 'success');
      setDeleteTarget(null);
    } catch (err: any) {
      triggerNotification('Failed to delete publication: ' + err.message, 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  // Copy participant gateway enrollment URL to clipboard
  const handleCopyLink = (pub: ResearchPublication) => {
    // Fallback to internal ID if publicId is somehow missing (e.g. legacy data)
    const identifier = pub.publicId || pub.id;
    const enrollmentUrl = `${window.location.origin}/study/${identifier}`;
    navigator.clipboard.writeText(enrollmentUrl);
    triggerNotification('Participant registration link copied to clipboard', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <Globe className="w-8 h-8 text-purple-600" />
            Publication Management
          </h1>
          <p className="text-slate-500 mt-1">
            Global workspace registry. Unpublish, pause, delete, or inspect discoverability of your research studies.
          </p>
        </div>
        <div>
          <button 
            onClick={onBack}
            className="px-5 py-2 border border-slate-200 text-slate-750 font-semibold bg-white hover:bg-slate-50 rounded-xl shadow-sm transition"
          >
            &larr; Back to Portal
          </button>
        </div>
      </div>

      {/* Overview Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Globe className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Publications</p>
            <h3 className="text-2xl font-bold text-slate-900">{totalPublicationsCount}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Studies</p>
            <h3 className="text-2xl font-bold text-slate-950">{activePublicationsCount}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Sessions</p>
            <h3 className="text-2xl font-bold text-slate-900">{workspaceSessions.length}</h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Submissions</p>
            <h3 className="text-2xl font-bold text-slate-900">{workspaceSubmissions.length}</h3>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input 
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search studies by title, project, instrument or keyword..."
            className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none text-sm transition"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold text-slate-500 uppercase">Filters:</span>
          </div>
          
          {/* Status filter */}
          <select 
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500 transition font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active (Live)</option>
            <option value="paused">Paused (Unpublished)</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed</option>
          </select>

          {/* Project filter */}
          <select 
            value={projectFilter}
            onChange={e => setProjectFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500 transition font-medium max-w-xs"
          >
            <option value="all">All Projects</option>
            {workspaceProjects.map(p => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Studies List */}
      {filteredPublications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-16 text-center shadow-sm">
          <Globe className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-900 mb-1">No studies found</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {searchTerm || statusFilter !== 'all' || projectFilter !== 'all' 
              ? "No publications matched your current filter criteria."
              : "No publications have been set up for projects in this workspace yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredPublications.map(pub => {
            const project = projects.find(p => p.id === pub.projectId);
            const instrument = instruments.find(i => i.id === pub.instrumentId);
            const pubSessions = sessions.filter(s => s.publicationId === pub.id);
            const pubSubmissions = rawSubmissions.filter(s => s.publicationId === pub.id);
            const completionRate = pubSessions.length > 0 
              ? Math.round((pubSubmissions.length / pubSessions.length) * 100) 
              : 0;

            const isLive = pub.status === 'active';

            return (
              <div 
                key={pub.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-purple-200 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="flex-1 min-w-0">
                  {/* Title & Status */}
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h3 className="text-lg font-bold text-slate-900 truncate max-w-xl">{pub.title}</h3>
                    <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-md tracking-wider border ${
                      isLive 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : pub.status === 'paused' 
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : pub.status === 'draft'
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                      {pub.status === 'active' ? 'Live' : pub.status}
                    </span>
                    {(pub.publicDiscovery?.appearInDiscovery === true || (pub as any).isDiscovery === true) && isLive && (
                      <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase bg-purple-50 text-purple-700 border border-purple-200 rounded-md tracking-wider flex items-center gap-1">
                        <Globe className="w-3 h-3" /> Public Index
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-sm text-slate-500 mb-4 line-clamp-2 leading-relaxed">
                    {pub.description || 'No description provided.'}
                  </p>

                  {/* Meta Tags */}
                  <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-400 uppercase tracking-tight text-[10px]">Project:</span>
                      <span className="text-slate-800 font-medium">{project?.title || 'Unknown'}</span>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-400 uppercase tracking-tight text-[10px]">Instrument:</span>
                      <span className="text-slate-800 font-medium">{instrument?.title || 'Unknown'}</span>
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="flex items-center gap-1.5">
                      <span className="font-semibold text-slate-400 uppercase tracking-tight text-[10px]">Target Version:</span>
                      <code className="bg-slate-50 border border-slate-150 px-1.5 py-0.5 rounded text-purple-700 font-mono text-[10px]">
                        {pub.instrumentVersionId}
                      </code>
                    </span>
                  </div>
                </div>

                {/* Response Metrics Box */}
                <div className="bg-slate-50 border border-slate-150 rounded-xl px-5 py-3 flex items-center gap-6 min-w-[280px] justify-between self-start lg:self-center">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sessions</span>
                    <span className="text-xl font-bold text-slate-800">{pubSessions.length}</span>
                  </div>
                  <div className="h-8 w-px bg-slate-200" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Submissions</span>
                    <span className="text-xl font-bold text-purple-600">{pubSubmissions.length}</span>
                  </div>
                  <div className="h-8 w-px bg-slate-200" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completion</span>
                    <span className="text-xl font-bold text-slate-800">{completionRate}%</span>
                  </div>
                </div>

                {/* Visible Recruitment URL */}
                <div className="w-full mt-2 mb-2 lg:hidden">
                  {/* Keep it visible for E2E testing */}
                </div>
                <input 
                  type="text" 
                  readOnly 
                  defaultValue={`${window.location.origin}/study/${pub.publicId || pub.id}`} 
                  className="w-full text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded p-2 mb-4 font-mono"
                  onClick={e => (e.target as HTMLInputElement).select()}
                />

                {/* Operations Actions */}
                <div className="flex items-center gap-2.5 self-end lg:self-center flex-wrap">
                  {/* Collection Dashboard Launch */}
                  <button
                    onClick={() => onOpenPublication(pub.id, pub.projectId)}
                    className="p-2.5 border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 rounded-xl shadow-sm hover:text-purple-600 transition"
                    title="Open Collection Dashboard"
                  >
                    <Activity className="w-4 h-4" />
                  </button>

                  {/* Copy enrollment URL */}
                  <button
                    onClick={() => handleCopyLink(pub)}
                    className="p-2.5 border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 rounded-xl shadow-sm hover:text-purple-600 transition"
                    title="Copy Participant Enrollment Link"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  {/* Unpublish / Publish Action */}
                  {isLive ? (
                    <button
                      onClick={() => handleTogglePublish(pub)}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 transition shadow-sm"
                      title="Unpublish Study (Stop active public enrollment)"
                    >
                      <Ban className="w-4 h-4" /> Unpublish
                    </button>
                  ) : (
                    <button
                      onClick={() => handleTogglePublish(pub)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 transition shadow-sm"
                      title="Publish Study (Enable enrollment & public listings)"
                    >
                      <Play className="w-4 h-4" /> Publish
                    </button>
                  )}

                  {/* Delete Action */}
                  <button
                    onClick={() => setDeleteTarget(pub)}
                    className="p-2.5 bg-rose-50 border border-rose-100 hover:bg-rose-100 text-rose-600 hover:text-rose-700 rounded-xl transition"
                    title="Permanently Delete Publication"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl max-w-md w-full border border-slate-100 shadow-2xl p-6"
            >
              <div className="flex items-center gap-3 text-rose-600 mb-4">
                <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold">Delete Publication?</h3>
              </div>
              
              <p className="text-sm text-slate-600 mb-1">
                You are about to permanently delete the study publication:
              </p>
              <p className="text-sm font-bold text-slate-800 mb-4 italic">
                "{deleteTarget.title}"
              </p>
              
              <div className="bg-rose-50 border border-rose-100 rounded-xl p-3 text-xs text-rose-800 leading-relaxed mb-6">
                <strong>CRITICAL WARNING:</strong> Deleting this study removes it from the public directory instantly and permanently. Any active participant attempts to enter this link will fail immediately. This operation is irreversible.
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setDeleteTarget(null)}
                  disabled={isDeleting}
                  className="px-4 py-2 border border-slate-200 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition text-sm disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold flex items-center gap-1.5 transition text-sm disabled:opacity-50"
                >
                  {isDeleting ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
