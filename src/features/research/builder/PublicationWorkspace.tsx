import React, { useState, useEffect } from 'react';
import { ResearchPublication, ResearchInstrument, InstrumentVersion, User, RawSubmissionSnapshot, ParticipantSession, EligibilityCondition, SessionConfiguration } from '../../../types';
import { 
  ArrowLeft, CheckCircle, AlertTriangle, Play, Settings, Share2, Users, Database, 
  AlertCircle, Plus, Trash, Wrench, ShieldCheck, Edit3, Activity, Globe, Lock, 
  Eye, FileText, Check, Calendar, BarChart3, Search, Terminal, DownloadCloud, Loader2
} from 'lucide-react';
import { motion } from 'motion/react';
import { publicationService, dashboardService, participantPipelineService } from '../../../services/researchBackend';
import { ExportButton } from '../ExportButton';

interface PublicationWorkspaceProps {
  publicationId: string;
  publications: ResearchPublication[];
  setPublications: React.Dispatch<React.SetStateAction<ResearchPublication[]>>;
  instruments: ResearchInstrument[];
  versions: InstrumentVersion[];
  currentUser: User;
  rawSubmissions: RawSubmissionSnapshot[];
  sessions: ParticipantSession[];
  
  onBack: () => void;
  onOpenAnalysis?: (pubId: string) => void;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
  logEvent: (action: string, type: any, id: string, details: string) => void;
}

export function PublicationWorkspace({
  publicationId, publications, setPublications, instruments, versions,
  currentUser, rawSubmissions = [], sessions = [], onBack, onOpenAnalysis, triggerNotification, logEvent
}: PublicationWorkspaceProps) {
  const [tab, setTab] = useState<'config' | 'validation' | 'links' | 'collection' | 'diagnostics'>('config');
  const [highlightField, setHighlightField] = useState<string | null>(null);

  // For diagnostic run
  const [diagnosticLogs, setDiagnosticLogs] = useState<string[]>([]);
  const [diagnosticIssues, setDiagnosticIssues] = useState<{ id: string; type: 'error' | 'warning'; msg: string; repairable: boolean; repairAction?: () => void }[]>([]);

  // Backend collection analytics and logs states
  const [backendMetrics, setBackendMetrics] = useState<any>(null);
  const [backendSubmissions, setBackendSubmissions] = useState<any[]>([]);
  const [backendSessions, setBackendSessions] = useState<any[]>([]);
  const [backendDiagnostics, setBackendDiagnostics] = useState<any>(null);
  const [isLoadingBackend, setIsLoadingBackend] = useState<boolean>(false);

  // Response amendment state
  const [amendingSubmissionId, setAmendingSubmissionId] = useState<string | null>(null);
  const [amendQuestionId, setAmendQuestionId] = useState<string>('');
  const [amendNewValue, setAmendNewValue] = useState<string>('');
  const [amendReason, setAmendReason] = useState<string>('');
  const [isAmending, setIsAmending] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [searchFilter, setSearchFilter] = useState<string>('');

  const pub = publications.find(p => p.id === publicationId);
  if (!pub) return <div className="p-8">Publication not found.</div>;

  const instrument = instruments.find(i => i.id === pub.instrumentId);
  const version = versions.find(v => v.id === pub.instrumentVersionId);

  const updatePub = async (updates: Partial<ResearchPublication>) => {
    try {
      const updated = await publicationService.update(publicationId, updates);
      setPublications(prev => prev.map(p => p.id === publicationId ? updated : p));
    } catch (err: any) {
      triggerNotification('Failed to save publication updates to backend: ' + err.message, 'error');
    }
  };

  const loadBackendCollectionData = async () => {
    setIsLoadingBackend(true);
    try {
      const data = await dashboardService.fetchAnalytics(publicationId);
      setBackendMetrics(data.metrics);
      setBackendSubmissions(data.submissions);
      if (data.sessions) {
         setBackendSessions(data.sessions);
      }
    } catch (err: any) {
      console.error("Failed to load publication analytics from backend:", err);
    } finally {
      setIsLoadingBackend(false);
    }
  };

  const loadBackendDiagnosticsData = async () => {
    setDiagnosticLogs(["Initializing comprehensive backend integrity scan...", "Querying sqlite relational schemas...", "Analyzing orphan records and missing raw snapshots..."]);
    try {
      const diag = await dashboardService.fetchDiagnostics(publicationId);
      setBackendDiagnostics(diag);
      
      const issuesList: any[] = [];
      if (diag.issues.orphanResponses.length > 0) {
        diag.issues.orphanResponses.forEach((r: any) => {
          issuesList.push({
            id: `orphan-${r.sessionId}`,
            type: 'warning',
            msg: `Orphan responses detected: ${r.error}`,
            repairable: false
          });
        });
      }
      if (diag.issues.versionMismatches.length > 0) {
        diag.issues.versionMismatches.forEach((r: any) => {
          issuesList.push({
            id: `mismatch-${r.sessionId}`,
            type: 'error',
            msg: `Version Integrity Warning: Session ${r.sessionId} is initialized on version ${r.sessionVersion}, but active configuration requires ${r.pubVersion}.`,
            repairable: false
          });
        });
      }
      if (diag.issues.missingSnapshots.length > 0) {
        diag.issues.missingSnapshots.forEach((r: any) => {
          issuesList.push({
            id: `missing-${r.sessionId}`,
            type: 'error',
            msg: `Missing raw snapshot: Session ${r.sessionId} has status 'submitted' but has no immutable raw snapshot!`,
            repairable: true,
            repairAction: async () => {
              try {
                await participantPipelineService.submitSessionFinal(r.sessionId);
                triggerNotification("Successfully repaired session snapshot atomically!", "success");
                loadBackendDiagnosticsData();
              } catch (err: any) {
                triggerNotification("Failed to repair: " + err.message, "error");
              }
            }
          });
        });
      }
      
      setDiagnosticIssues(issuesList);
      setDiagnosticLogs(prev => [
        ...prev,
        `Scan completed at ${new Date(diag.scanCompletedAt).toLocaleTimeString()}`,
        `Integrity scan status: ${diag.isHealthy ? '100% HEALTHY' : 'ISSUES DETECTED'}`
      ]);
    } catch (err: any) {
      setDiagnosticLogs(prev => [...prev, `Scan failed: ${err.message}`]);
    }
  };



  const handleAmendSubmit = async () => {
    if (!amendQuestionId || !amendNewValue.trim() || !amendReason.trim() || !amendingSubmissionId) {
      triggerNotification("All response amendment details are mandatory.", "error");
      return;
    }
    
    const sub = backendSubmissions.find(s => s.id === amendingSubmissionId);
    if (!sub) return;
    const original = sub.responses.find((r: any) => r.questionId === amendQuestionId)?.value || '';

    setIsAmending(true);
    try {
      await dashboardService.amendResponse(amendingSubmissionId, {
        questionId: amendQuestionId,
        originalValue: original,
        newValue: amendNewValue,
        reason: amendReason
      });
      triggerNotification("Response amended successfully, and immutable audit trail recorded.", "success");
      setAmendingSubmissionId(null);
      setAmendQuestionId('');
      setAmendNewValue('');
      setAmendReason('');
      loadBackendCollectionData(); // reload
    } catch (err: any) {
      triggerNotification("Failed to amend: " + err.message, "error");
    } finally {
      setIsAmending(false);
    }
  };

  useEffect(() => {
    if (tab === 'collection') {
      loadBackendCollectionData();
    } else if (tab === 'diagnostics') {
      loadBackendDiagnosticsData();
    }
  }, [tab]);

  // Helper to trigger UI highlight of a field
  const triggerHighlight = (fieldId: string) => {
     setTab('config');
     setHighlightField(fieldId);
     setTimeout(() => {
        const el = document.getElementById(fieldId);
        if (el) {
           el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
     }, 100);
     setTimeout(() => setHighlightField(null), 3000);
  };

  // 1. Validation Engine
  const validatePublication = () => {
     const blockers: { msg: string; field: string }[] = [];
     const warnings: { msg: string; field: string }[] = [];
     
     // Title
     if (!pub.title.trim()) {
        blockers.push({ msg: "Publication Title is required.", field: "field-title" });
     }
     
     // Instrument version check
     if (!pub.instrumentVersionId) {
        blockers.push({ msg: "Missing Instrument Version reference.", field: "field-version" });
     } else {
        const v = versions.find(x => x.id === pub.instrumentVersionId);
        if (!v) {
           blockers.push({ msg: "Referenced Instrument Version does not exist in the repository.", field: "field-version" });
        } else if (v.status !== 'published') {
           blockers.push({ msg: `Referenced Instrument Version is in state '${v.status}' rather than 'published'.`, field: "field-version" });
        }
     }

     // Informed consent completeness
     if (pub.requireConsent) {
        if (!pub.consentConfiguration?.purpose?.trim() || !pub.consentConfiguration?.procedures?.trim()) {
           blockers.push({ 
              msg: "Informed Consent requires a completed Purpose and Procedures statement.", 
              field: "field-consent" 
           });
        }
     }

     // Eligibility rules completeness
     if (pub.requireEligibility) {
        if (!pub.eligibilityConfiguration || !pub.eligibilityConfiguration.conditions || pub.eligibilityConfiguration.conditions.length === 0) {
           blockers.push({ 
              msg: "Eligibility Screening is enabled, but no eligibility conditions are configured.", 
              field: "field-eligibility" 
           });
        }
     }

     // Public Discovery Metadata
     if (pub.mode === 'public' && pub.publicDiscovery?.appearInDiscovery) {
        if (!pub.publicDiscovery?.category?.trim()) {
           blockers.push({ msg: "Category is required for Public Discovery listing.", field: "field-discovery" });
        }
        if (!pub.publicDiscovery?.tags || pub.publicDiscovery.tags.length === 0) {
           warnings.push({ msg: "No tags are configured for Public Discovery listing.", field: "field-discovery" });
        }
     }

     // Invalid / Conflict configurations
     if (pub.duplicatePolicy === 'one_per_account' && pub.allowAnonymous) {
        warnings.push({ 
           msg: "Duplicate-prevention by account is ineffective when anonymous access is enabled.", 
           field: "field-duplicate" 
        });
     }

     return { blockers, warnings };
  };

  const { blockers, warnings } = validatePublication();

  // Lifecycle Transitions
  const handleActivate = () => {
    if (blockers.length > 0) {
       triggerNotification('Cannot publish. Resolve blocking validation issues first.', 'error');
       setTab('validation');
       return;
    }
    
    updatePub({
       status: 'active',
       activatedAt: new Date().toISOString()
    });
    logEvent('ACTIVATE_PUBLICATION', 'publication', pub.id, 'Activated publication.');
    triggerNotification('Publication published successfully. Collection is now live.', 'success');
  };

  const handlePause = () => {
    updatePub({
       status: 'paused'
    });
    logEvent('PAUSE_PUBLICATION', 'publication', pub.id, 'Paused publication.');
    triggerNotification('Publication unpublished. New sessions blocked.', 'info');
  };

  const handleClose = () => {
    updatePub({
       status: 'closed',
       closedAt: new Date().toISOString()
    });
    logEvent('CLOSE_PUBLICATION', 'publication', pub.id, 'Closed publication.');
    triggerNotification('Publication closed. Data collection has ended.', 'info');
  };

  const handleArchive = () => {
    updatePub({
       status: 'archived',
       archivedAt: new Date().toISOString()
    });
    logEvent('ARCHIVE_PUBLICATION', 'publication', pub.id, 'Archived publication.');
    triggerNotification('Publication archived.', 'info');
    onBack();
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this publication? This action cannot be undone.')) {
      try {
        await publicationService.delete(pub.id);
        setPublications(prev => prev.filter(p => p.id !== pub.id));
        triggerNotification('Publication deleted successfully.', 'success');
        onBack();
      } catch (err: any) {
        triggerNotification('Failed to delete publication: ' + err.message, 'error');
      }
    }
  };

  // Eligibility setup helpers
  const handleAddEligibilityCondition = () => {
     const newCond: EligibilityCondition = {
        id: 'cond_' + Date.now() + '_' + Math.random().toString(36).substring(4, 8),
        type: 'age',
        questionText: 'What is your age?',
        operator: 'greater_than',
        targetValue: 18,
        options: []
     };
     const currentConf = pub.eligibilityConfiguration || { conditions: [], matchType: 'all' };
     updatePub({
        eligibilityConfiguration: {
           ...currentConf,
           conditions: [...currentConf.conditions, newCond]
        }
     });
  };

  const handleRemoveEligibilityCondition = (condId: string) => {
     const currentConf = pub.eligibilityConfiguration || { conditions: [], matchType: 'all' };
     updatePub({
        eligibilityConfiguration: {
           ...currentConf,
           conditions: currentConf.conditions.filter(c => c.id !== condId)
        }
     });
  };

  const handleUpdateEligibilityCondition = (condId: string, updates: Partial<EligibilityCondition>) => {
     const currentConf = pub.eligibilityConfiguration || { conditions: [], matchType: 'all' };
     updatePub({
        eligibilityConfiguration: {
           ...currentConf,
           conditions: currentConf.conditions.map(c => c.id === condId ? { ...c, ...updates } : c)
        }
     });
  };

  // Diagnostics and Reconciliation
  const runDiagnostics = () => {
     const logs: string[] = ["Initializing diagnostic sequence...", `Scanning records for publication ${pub.id}...`];
     const issuesList: typeof diagnosticIssues = [];

     // Scan active sessions
     const pubSessions = sessions.filter(s => s.publicationId === pub.id);
     logs.push(`Found ${pubSessions.length} total participant sessions.`);

     pubSessions.forEach(sess => {
        // Missing Instrument version snapshot
        const verExists = versions.some(v => v.id === sess.instrumentVersionId);
        if (!verExists) {
           issuesList.push({
              id: `issue-sess-ver-${sess.id}`,
              type: 'error',
              msg: `Session ${sess.id} references non-existent Instrument Version ID: ${sess.instrumentVersionId}`,
              repairable: false
           });
        }

        // submitted session without Raw Submission Snapshot
        if (sess.status === 'submitted') {
           const snapshotExists = rawSubmissions.some(sub => sub.sessionId === sess.id);
           if (!snapshotExists) {
              issuesList.push({
                 id: `issue-sess-snap-${sess.id}`,
                 type: 'error',
                 msg: `Session ${sess.id} is marked 'submitted' but lacks an immutable Raw Submission Snapshot.`,
                 repairable: false
              });
           }
        }
     });

     // Scan raw submissions
     const pubSubs = rawSubmissions.filter(sub => sub.publicationId === pub.id);
     logs.push(`Found ${pubSubs.length} raw submission snapshots.`);

     pubSubs.forEach(sub => {
        // Raw Submission referencing missing session
        const sessExists = sessions.some(s => s.id === sub.sessionId);
        if (!sessExists) {
           issuesList.push({
              id: `issue-sub-sess-${sub.id}`,
              type: 'warning',
              msg: `Submission ${sub.id} references missing Session ID: ${sub.sessionId}`,
              repairable: false
           });
        }

        // Raw Submission version mismatch
        if (sub.instrumentVersionId !== pub.instrumentVersionId) {
           issuesList.push({
              id: `issue-sub-ver-${sub.id}`,
              type: 'warning',
              msg: `Submission ${sub.id} is bound to Instrument Version ${sub.instrumentVersionId} which differs from current publication version ${pub.instrumentVersionId}. (This is normal for historical sessions but flagged for review)`,
              repairable: false
           });
        }
     });

     // Check publication version integrity
     if (pub.instrumentVersionId) {
        const pubVer = versions.find(v => v.id === pub.instrumentVersionId);
        if (!pubVer) {
           issuesList.push({
              id: `issue-pub-ver-missing`,
              type: 'error',
              msg: `Publication references a missing Instrument Version: ${pub.instrumentVersionId}`,
              repairable: false
           });
        }
     }

     logs.push("Diagnostic sequence completed successfully.");
     setDiagnosticLogs(logs);
     setDiagnosticIssues(issuesList);
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50/50">
      <header className="bg-white/85 backdrop-blur-md border-b border-slate-100 flex items-center justify-between px-6 h-16 flex-shrink-0 sticky top-0 z-30 shadow-[0_1px_3px_rgba(0,0,0,0.01)]">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-50 rounded-xl border border-slate-100 transition-all duration-200">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-bold text-slate-950 text-sm tracking-tight">Collection Dashboard: {pub.title}</h1>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border ${
                pub.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                pub.status === 'draft' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                pub.status === 'paused' ? 'bg-indigo-50 text-indigo-700 border-indigo-100' :
                'bg-slate-100 text-slate-600 border-slate-200'
              }`}>
                {pub.status === 'active' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                {pub.status}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-slate-50 border border-slate-150 text-slate-500">
                {pub.mode === 'public' ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                {pub.mode}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium">MindSqore Central Repository Suite</p>
          </div>
        </div>

        {/* Central Segment Tabs */}
        <div className="hidden lg:flex bg-slate-100/70 p-1 rounded-2xl border border-slate-200/40 gap-0.5">
          <button onClick={() => setTab('config')} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${tab === 'config' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            <Settings className="w-3.5 h-3.5" />
            <span>Config</span>
          </button>
          <button onClick={() => setTab('validation')} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${tab === 'validation' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Validation</span>
            {blockers.length > 0 && <span className="bg-rose-500 text-white w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold">{blockers.length}</span>}
          </button>
          <button onClick={() => setTab('links')} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${tab === 'links' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            <Share2 className="w-3.5 h-3.5" />
            <span>Recruitment</span>
          </button>
          <button onClick={() => setTab('collection')} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${tab === 'collection' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            <Database className="w-3.5 h-3.5" />
            <span>Data Records</span>
            {(backendSubmissions.length > 0 || rawSubmissions.filter(s => s.publicationId === publicationId).length > 0) && (
              <span className="bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-full text-[9px] font-bold">
                {backendSubmissions.length > 0 ? backendSubmissions.length : rawSubmissions.filter(s => s.publicationId === publicationId).length}
              </span>
            )}
          </button>
          <button onClick={() => { setTab('diagnostics'); runDiagnostics(); }} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${tab === 'diagnostics' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
            <Activity className="w-3.5 h-3.5" />
            <span>Diagnostics</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
            {onOpenAnalysis && (
               <button onClick={() => onOpenAnalysis(pub.id)} className="px-3 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100/60 rounded-xl transition-all duration-200 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" /> Workspace
               </button>
            )}
            {pub.status === 'draft' || pub.status === 'paused' ? (
               <button onClick={handleActivate} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all duration-200 flex items-center gap-1.5 shadow-[0_2px_8px_rgba(16,185,129,0.2)]">
                  <Play className="w-3.5 h-3.5" /> Publish Study
               </button>
            ) : pub.status === 'active' ? (
               <button onClick={handlePause} className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-all duration-200">
                  Pause Study
               </button>
            ) : null}
            {pub.status !== 'closed' && pub.status !== 'archived' && (
               <button onClick={handleClose} className="px-3.5 py-1.5 bg-rose-50 text-rose-600 hover:bg-rose-100 text-xs font-bold rounded-xl transition-all duration-200">
                  End Collection
               </button>
            )}
            {pub.status === 'closed' && (
               <button onClick={handleArchive} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all duration-200">
                  Archive
               </button>
            )}
            <button onClick={handleDelete} className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-all duration-200" title="Delete Publication">
               <Trash className="w-4 h-4" />
            </button>
        </div>
      </header>

      {/* Fallback Tab Bar for Smaller Viewports */}
      <div className="flex lg:hidden bg-white border-b border-slate-100 p-2 overflow-x-auto gap-1">
        <button onClick={() => setTab('config')} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${tab === 'config' ? 'bg-slate-100 text-slate-900' : 'text-slate-500'}`}>Config</button>
        <button onClick={() => setTab('validation')} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${tab === 'validation' ? 'bg-slate-100 text-slate-900' : 'text-slate-500'}`}>Validation</button>
        <button onClick={() => setTab('links')} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${tab === 'links' ? 'bg-slate-100 text-slate-900' : 'text-slate-500'}`}>Recruitment</button>
        <button onClick={() => setTab('collection')} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${tab === 'collection' ? 'bg-slate-100 text-slate-900' : 'text-slate-500'}`}>Data Records</button>
        <button onClick={() => { setTab('diagnostics'); runDiagnostics(); }} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${tab === 'diagnostics' ? 'bg-slate-100 text-slate-900' : 'text-slate-500'}`}>Diagnostics</button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
         {tab === 'config' && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="max-w-4xl mx-auto space-y-8">
               {/* Card 1: Publication Mode */}
               <div id="field-mode" className={`bg-white p-6 rounded-3xl border transition-all duration-300 ${highlightField === 'field-mode' ? 'border-indigo-500 ring-4 ring-indigo-50 shadow-md' : 'border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.015)]'} flex flex-col md:flex-row items-start md:items-center justify-between gap-6`}>
                  <div className="space-y-1">
                     <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                       <Globe className="w-4 h-4 text-indigo-500" />
                       <span>Publication Mode</span>
                     </h2>
                     <p className="text-xs text-slate-400 font-medium">Determine who has authority and authorization to access this study link.</p>
                  </div>
                  <select value={pub.mode} onChange={e => updatePub({mode: e.target.value as any})} disabled={pub.status === 'active'} className="py-2 px-3.5 border border-slate-200 hover:border-slate-300 rounded-xl bg-white font-semibold text-xs text-slate-700 outline-none w-52 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all cursor-pointer">
                     <option value="private">Private (Invites Only)</option>
                     <option value="unlisted">Unlisted (Link Sharing)</option>
                     <option value="public">Public (Discoverable)</option>
                  </select>
               </div>
               
               {/* Card 2: Participant Facing Details */}
               <div id="field-title" className={`bg-white p-7 rounded-3xl border transition-all duration-300 ${highlightField === 'field-title' ? 'border-indigo-500 ring-4 ring-indigo-50 shadow-md' : 'border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.015)]'} space-y-6`}>
                  <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
                     <FileText className="w-4 h-4 text-indigo-500" />
                     <h3 className="font-bold text-slate-950 text-sm uppercase tracking-wider">Participant Cover Details</h3>
                  </div>
                  <div className="space-y-5">
                     <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Publication Title</label>
                        <input type="text" value={pub.title} onChange={e => updatePub({title: e.target.value})} className="w-full py-2.5 px-3.5 border border-slate-200 hover:border-slate-300 rounded-xl text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all duration-200" />
                        <p className="text-[11px] text-slate-400 font-medium mt-1.5">Displayed prominently as the header on the study cover screen.</p>
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Invitation & Context Description</label>
                        <textarea value={pub.description} onChange={e => updatePub({description: e.target.value})} rows={3} className="w-full py-2.5 px-3.5 border border-slate-200 hover:border-slate-300 rounded-xl text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all duration-200 resize-none" placeholder="Enter study instructions or contextual welcoming text..." />
                     </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Completion Message</label>
                        <textarea value={pub.completionMessage || ''} onChange={e => updatePub({completionMessage: e.target.value})} rows={2} placeholder="Thank you for your participation." className="w-full py-2.5 px-3.5 border border-slate-200 hover:border-slate-300 rounded-xl text-sm font-medium text-slate-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all duration-200 resize-none" />
                     </div>
                  </div>
               </div>

               {/* Card 3: Informed Consent */}
               <div id="field-consent" className={`bg-white p-7 rounded-3xl border transition-all duration-300 ${highlightField === 'field-consent' ? 'border-indigo-500 ring-4 ring-indigo-50 shadow-md' : 'border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.015)]'} space-y-6`}>
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                     <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-indigo-500" />
                        <h3 className="font-bold text-slate-950 text-sm uppercase tracking-wider">Informed Consent Form</h3>
                     </div>
                     <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input type="checkbox" checked={pub.requireConsent} onChange={e => updatePub({requireConsent: e.target.checked})} className="w-4.5 h-4.5 rounded-lg border-slate-200 text-indigo-600 focus:ring-indigo-500" />
                        <span className="text-xs font-bold text-slate-700">Require Consent Gateway</span>
                     </label>
                  </div>
                  {pub.requireConsent && (
                     <div className="space-y-4 animate-fade-in text-sm">
                        <div>
                           <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Purpose of Research</label>
                           <textarea value={pub.consentConfiguration?.purpose || ''} onChange={e => updatePub({consentConfiguration: {...(pub.consentConfiguration||{} as any), purpose: e.target.value}})} rows={2} className="w-full py-2 px-3 text-xs border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all duration-200 resize-none" placeholder="Describe core study objectives clearly..." />
                        </div>
                        <div>
                           <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Procedures & Time Commitments</label>
                           <textarea value={pub.consentConfiguration?.procedures || ''} onChange={e => updatePub({consentConfiguration: {...(pub.consentConfiguration||{} as any), procedures: e.target.value}})} rows={2} className="w-full py-2 px-3 text-xs border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all duration-200 resize-none" placeholder="List active steps and estimated runtime..." />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                           <div>
                              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Risks & Protective Safeguards</label>
                              <textarea value={pub.consentConfiguration?.risksAndDiscomforts || ''} onChange={e => updatePub({consentConfiguration: {...(pub.consentConfiguration||{} as any), risksAndDiscomforts: e.target.value}})} rows={2} className="w-full py-2 px-3 text-xs border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all duration-200 resize-none" placeholder="Mention potential discomforts, if any..." />
                           </div>
                           <div>
                              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Data Privacy & Confidentiality</label>
                              <textarea value={pub.consentConfiguration?.confidentiality || ''} onChange={e => updatePub({consentConfiguration: {...(pub.consentConfiguration||{} as any), confidentiality: e.target.value}})} rows={2} className="w-full py-2 px-3 text-xs border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all duration-200 resize-none" placeholder="Specify anonymity and encryption protocols..." />
                           </div>
                        </div>
                        <div>
                           <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Voluntary Engagement Notice</label>
                           <textarea value={pub.consentConfiguration?.voluntaryStatement || ''} onChange={e => updatePub({consentConfiguration: {...(pub.consentConfiguration||{} as any), voluntaryStatement: e.target.value}})} rows={1} className="w-full py-2 px-3 text-xs border border-slate-200 hover:border-slate-300 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all duration-200 resize-none" placeholder="e.g. Participation is fully voluntary. You may cease response at any time." />
                        </div>
                     </div>
                  )}
               </div>

               {/* Card 4: Screening Criteria */}
               <div id="field-eligibility" className={`bg-white p-7 rounded-3xl border transition-all duration-300 ${highlightField === 'field-eligibility' ? 'border-indigo-500 ring-4 ring-indigo-50 shadow-md' : 'border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.015)]'} space-y-6`}>
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                     <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-indigo-500" />
                        <h3 className="font-bold text-slate-950 text-sm uppercase tracking-wider">Eligibility Criteria Screening</h3>
                     </div>
                     <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input type="checkbox" checked={pub.requireEligibility} onChange={e => updatePub({requireEligibility: e.target.checked})} className="w-4.5 h-4.5 rounded-lg border-slate-200 text-indigo-600 focus:ring-indigo-500" />
                        <span className="text-xs font-bold text-slate-700">Enable Screening Gateway</span>
                     </label>
                  </div>
                  {pub.requireEligibility && (
                     <div className="space-y-4">
                        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100">
                           <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                             <Check className="w-4 h-4 text-indigo-600" /> Rules Configuration
                           </span>
                           <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Required Match:</span>
                              <select value={pub.eligibilityConfiguration?.matchType || 'all'} onChange={e => updatePub({eligibilityConfiguration: {...(pub.eligibilityConfiguration||{conditions: [], matchType: 'all'}), matchType: e.target.value as any}})} className="py-1 px-2 border border-slate-200 rounded-lg text-xs bg-white font-bold text-slate-700">
                                 <option value="all">ALL Conditions</option>
                                 <option value="any">ANY Condition</option>
                              </select>
                           </div>
                        </div>
                        <div className="space-y-3">
                           {pub.eligibilityConfiguration?.conditions?.map((c) => (
                              <div key={c.id} className="p-4 border border-slate-100 rounded-2xl bg-slate-50/50 space-y-3 shadow-inner">
                                 <div className="flex justify-between items-center">
                                    <div className="flex gap-2 items-center">
                                       <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Rule Type:</span>
                                       <select value={c.type} onChange={e => handleUpdateEligibilityCondition(c.id, {type: e.target.value as any})} className="py-1 px-2 border border-slate-200 rounded-lg text-xs bg-white font-bold text-slate-700 cursor-pointer">
                                          <option value="age">Age Threshold</option>
                                          <option value="yes_no">Yes / No Condition</option>
                                          <option value="multiple_choice">Multiple Choice Constraint</option>
                                          <option value="location">Location Constraint</option>
                                       </select>
                                    </div>
                                    <button onClick={() => handleRemoveEligibilityCondition(c.id)} className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all duration-200">
                                       <Trash className="w-3.5 h-3.5" />
                                    </button>
                                 </div>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                       <label className="block text-[10px] text-slate-400 mb-1 font-bold uppercase tracking-wider">Question Text shown to Participant</label>
                                       <input type="text" value={c.questionText} onChange={e => handleUpdateEligibilityCondition(c.id, {questionText: e.target.value})} className="w-full py-1.5 px-3 text-xs font-medium border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all bg-white text-slate-900" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                       <div>
                                          <label className="block text-[10px] text-slate-400 mb-1 font-bold uppercase tracking-wider">Operator</label>
                                          <select value={c.operator} onChange={e => handleUpdateEligibilityCondition(c.id, {operator: e.target.value as any})} className="w-full py-1.5 px-2 text-xs border border-slate-200 rounded-xl bg-white font-semibold text-slate-800">
                                             <option value="equals">Equals</option>
                                             <option value="not_equals">Does Not Equal</option>
                                             <option value="greater_than">Greater than</option>
                                             <option value="less_than">Less than</option>
                                             <option value="in">In List</option>
                                             <option value="not_in">Not In List</option>
                                          </select>
                                       </div>
                                       <div>
                                          <label className="block text-[10px] text-slate-400 mb-1 font-bold uppercase tracking-wider">Target Value</label>
                                          <input type="text" value={c.targetValue} onChange={e => handleUpdateEligibilityCondition(c.id, {targetValue: e.target.value})} className="w-full py-1.5 px-3 text-xs font-medium border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all bg-white text-slate-900" placeholder="e.g. 18 or yes" />
                                       </div>
                                    </div>
                                 </div>
                              </div>
                           ))}
                           <button onClick={handleAddEligibilityCondition} className="text-xs text-indigo-600 font-bold flex items-center gap-1.5 hover:text-indigo-800 transition py-1 px-2 rounded-lg hover:bg-indigo-50/50 w-fit cursor-pointer">
                              <Plus className="w-3.5 h-3.5" /> Add Screening Condition
                           </button>
                        </div>
                     </div>
                  )}
               </div>

               {/* Card 5: Access Rules */}
               <div id="field-duplicate" className={`bg-white p-7 rounded-3xl border transition-all duration-300 ${highlightField === 'field-duplicate' ? 'border-indigo-500 ring-4 ring-indigo-50 shadow-md' : 'border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.015)]'} space-y-6`}>
                  <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
                     <Lock className="w-4 h-4 text-indigo-500" />
                     <h3 className="font-bold text-slate-950 text-sm uppercase tracking-wider">Access & Session Security</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Duplicate Entry Policy</label>
                        <select value={pub.duplicatePolicy} onChange={e => updatePub({duplicatePolicy: e.target.value as any})} className="w-full py-2.5 px-3 border border-slate-200 rounded-xl bg-white outline-none text-xs font-bold text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50">
                           <option value="allow_multiple">Allow Multiple Submissions (No limit)</option>
                           <option value="one_per_account">One Per Authenticated Account (Identified)</option>
                           <option value="anonymous_best_effort">Best Effort Anonymous Prevention (Browser Storage)</option>
                        </select>
                     </div>
                     <div className="space-y-4">
                        <label className="flex items-center gap-3 p-3.5 border border-slate-150 rounded-2xl hover:bg-slate-50/50 cursor-pointer select-none transition-colors duration-150">
                           <input type="checkbox" checked={pub.allowSaveAndResume} onChange={e => updatePub({allowSaveAndResume: e.target.checked})} className="w-4.5 h-4.5 text-indigo-600 rounded-lg focus:ring-indigo-500" />
                           <div>
                              <span className="block text-xs font-bold text-slate-850">Save & Resume Response Progress</span>
                              <span className="block text-[10px] text-slate-400 font-medium mt-0.5">Provide browser resume-tokens to participants to finish surveys later.</span>
                           </div>
                        </label>
                        <label className="flex items-center gap-3 p-3.5 border border-slate-150 rounded-2xl hover:bg-slate-50/50 cursor-pointer select-none transition-colors duration-150">
                           <input type="checkbox" checked={pub.sessionConfig?.allowSessionRestarts || false} onChange={e => updatePub({sessionConfig: {...(pub.sessionConfig || {}), allowSessionRestarts: e.target.checked}})} className="w-4.5 h-4.5 text-indigo-600 rounded-lg focus:ring-indigo-500" />
                           <div>
                              <span className="block text-xs font-bold text-slate-850">Allow Participant Session Restarts</span>
                              <span className="block text-[10px] text-slate-400 font-medium mt-0.5">If enabled, participants who re-open the study link with an active/incomplete session can choose to archive their previous session and start fresh.</span>
                           </div>
                        </label>
                     </div>
                  </div>
               </div>
               
               {pub.mode === 'public' && (
                  <div id="field-discovery" className={`bg-indigo-50/30 border transition-all duration-300 ${highlightField === 'field-discovery' ? 'border-indigo-500 ring-4 ring-indigo-50 shadow-md' : 'border-indigo-100'} p-7 rounded-3xl space-y-4`}>
                     <div className="flex items-center gap-2 border-b border-indigo-100/50 pb-3">
                        <Eye className="w-4.5 h-4.5 text-indigo-600" />
                        <h3 className="font-bold text-indigo-950 text-sm uppercase tracking-wider">Public Discovery Index</h3>
                     </div>
                     <p className="text-xs text-indigo-800 font-semibold">List study in the discoverable MindSqore Community Study Feed.</p>
                     
                     <label className="flex items-center gap-3 cursor-pointer select-none w-fit py-1">
                        <input type="checkbox" checked={pub.publicDiscovery?.appearInDiscovery || false} onChange={e => updatePub({publicDiscovery: {...(pub.publicDiscovery||{} as any), appearInDiscovery: e.target.checked}})} className="w-4.5 h-4.5 text-indigo-600 rounded-lg focus:ring-indigo-500" />
                        <span className="text-xs font-bold text-indigo-950">Opt-In Study to Discovery Feed</span>
                     </label>

                     {pub.publicDiscovery?.appearInDiscovery && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in text-xs font-medium text-slate-700">
                           <div>
                              <label className="block text-[10px] font-bold text-indigo-900 uppercase tracking-wider mb-2">Category Assignment</label>
                              <select value={pub.publicDiscovery?.category || ''} onChange={e => updatePub({publicDiscovery: {...(pub.publicDiscovery||{} as any), category: e.target.value}})} className="w-full py-2.5 px-3 border border-indigo-250 rounded-xl bg-white outline-none focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500">
                                 <option value="">-- Select Category --</option>
                                 <option value="Cognitive Science">Cognitive Science</option>
                                 <option value="Personality Psychology">Personality Psychology</option>
                                 <option value="Creativity & Innovation">Creativity & Innovation</option>
                                 <option value="Mental Health">Mental Health</option>
                              </select>
                           </div>
                           <div>
                              <label className="block text-[10px] font-bold text-indigo-900 uppercase tracking-wider mb-2">Metadata Search Tags (Comma-separated)</label>
                              <input type="text" value={pub.publicDiscovery?.tags?.join(', ') || ''} onChange={e => updatePub({publicDiscovery: {...(pub.publicDiscovery||{} as any), tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean)}})} className="w-full py-2.5 px-3.5 border border-indigo-250 rounded-xl outline-none focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 bg-white" placeholder="e.g. creativity, thinking, memory" />
                           </div>
                        </div>
                     )}
                  </div>
               )}
            </motion.div>
         )}
         
          {tab === 'validation' && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="max-w-3xl mx-auto space-y-6">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                     <h2 className="text-lg font-bold text-slate-900 tracking-tight">Publication Verification Diagnostic</h2>
                     <p className="text-xs text-slate-400 font-medium">Auto-scanned checks to identify configuration issues prior to recruitment.</p>
                  </div>
               </div>
               {blockers.length === 0 && warnings.length === 0 ? (
                  <div className="bg-emerald-50/40 border border-emerald-100 rounded-3xl p-10 text-center shadow-[0_4px_16px_rgba(16,185,129,0.04)]">
                     <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
                        <CheckCircle className="w-6 h-6 text-emerald-600" />
                     </div>
                     <h3 className="text-sm font-bold text-emerald-950 uppercase tracking-wider">Ready for Activation</h3>
                     <p className="text-xs text-emerald-600 mt-1.5 max-w-sm mx-auto font-medium leading-relaxed">This publication meets all diagnostic specifications and possesses zero blocking criteria. It is ready for public or private deployment.</p>
                  </div>
               ) : (
                  <div className="space-y-4">
                     {blockers.map((b, i) => (
                        <div key={i} className="bg-rose-50/40 border border-rose-100 rounded-2xl p-4 flex justify-between items-start gap-4 shadow-[0_2px_8px_rgba(244,63,94,0.02)]">
                           <div className="flex gap-3.5 items-start">
                              <div className="w-9 h-9 rounded-xl bg-rose-100/60 flex items-center justify-center flex-shrink-0">
                                 <AlertTriangle className="w-4.5 h-4.5 text-rose-600" />
                              </div>
                              <div>
                                 <h4 className="text-xs font-bold text-rose-950 uppercase tracking-wider mt-1">Activation Blocker</h4>
                                 <p className="text-xs text-slate-600 mt-1 font-medium leading-relaxed">{b.msg}</p>
                              </div>
                           </div>
                           <button onClick={() => triggerHighlight(b.field)} className="px-3 py-1.5 bg-white border border-rose-200 hover:bg-rose-50 hover:border-rose-300 text-rose-700 text-xs font-bold rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition flex items-center gap-1.5">
                              <Wrench className="w-3.5 h-3.5" /> <span>Fix Field</span>
                           </button>
                        </div>
                     ))}
                     {warnings.map((w, i) => (
                        <div key={i} className="bg-amber-50/40 border border-amber-100 rounded-2xl p-4 flex justify-between items-start gap-4 shadow-[0_2px_8px_rgba(245,158,11,0.02)]">
                           <div className="flex gap-3.5 items-start">
                              <div className="w-9 h-9 rounded-xl bg-amber-100/60 flex items-center justify-center flex-shrink-0">
                                 <AlertTriangle className="w-4.5 h-4.5 text-amber-600" />
                              </div>
                              <div>
                                 <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider mt-1">Policy Recommendation</h4>
                                 <p className="text-xs text-slate-600 mt-1 font-medium leading-relaxed">{w.msg}</p>
                              </div>
                           </div>
                           <button onClick={() => triggerHighlight(w.field)} className="px-3 py-1.5 bg-white border border-amber-200 hover:bg-amber-50 hover:border-amber-300 text-amber-700 text-xs font-bold rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition flex items-center gap-1.5">
                              <Wrench className="w-3.5 h-3.5" /> <span>Adjust</span>
                           </button>
                        </div>
                     ))}
                  </div>
               )}
            </motion.div>
         )}
         
         {tab === 'links' && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="max-w-3xl mx-auto space-y-6">
               <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-lg font-bold text-slate-900 tracking-tight">Participant Recruitment & Links</h2>
                  <p className="text-xs text-slate-400 font-medium">Establish private or discovery-based recruitment corridors to collect survey metrics.</p>
               </div>
               {pub.status === 'draft' ? (
                  <div className="bg-slate-50 border border-slate-150 p-10 rounded-3xl text-center text-slate-500">
                     <Share2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                     <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Publication Status: Draft</p>
                     <p className="text-xs text-slate-400 mt-1.5 max-w-xs mx-auto leading-relaxed">Please activate and publish this study first using the header buttons. This will establish secure link generation for recruitment.</p>
                  </div>
               ) : (
                  <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.015)] text-center space-y-6">
                     <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center mx-auto">
                        <Share2 className="w-6 h-6 text-indigo-600" />
                     </div>
                     <div className="space-y-1.5">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Live Secure Gateway URL</h3>
                        <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">Distribute this URL to target participants. It automatically prompts consent, verifies screening rules, and records session responses in real-time.</p>
                     </div>
                     <div className="flex max-w-lg mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-1.5 transition-all focus-within:ring-4 focus-within:ring-indigo-50 focus-within:border-indigo-500">
                        <input type="text" readOnly value={`${window.location.origin}/study/${pub.publicId || pub.id}`} className="flex-1 px-3 bg-transparent border-none outline-none text-slate-700 font-mono text-xs select-all" />
                        <button onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/study/${pub.publicId || pub.id}`); triggerNotification('Recruitment URL copied!', 'success'); }} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-md shadow-indigo-100">
                           Copy Link
                        </button>
                     </div>
                  </div>
               )}
            </motion.div>
         )}
         

         {tab === 'collection' && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="max-w-5xl mx-auto space-y-8">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                     <h2 className="text-lg font-bold text-slate-900 tracking-tight">Data Records & Session Monitor</h2>
                     <p className="text-xs text-slate-400 font-medium">Track interactive survey submissions and session telemetry across all channels.</p>
                  </div>
               </div>
               
               {isLoadingBackend ? (
                  <div className="py-16 text-center text-slate-400 font-medium space-y-3">
                     <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mx-auto" />
                     <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Loading live database metrics...</p>
                  </div>
               ) : (backendMetrics?.totalSessions || sessions.filter(s => s.publicationId === publicationId).length) === 0 ? (
                  <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_2px_8px_rgba(0,0,0,0.01)] p-12 text-center text-slate-500 space-y-4">
                     <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                        <Database className="w-5 h-5 text-slate-400" />
                     </div>
                     <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-800">No Active Participant Sessions Yet</p>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">Once participants open the recruitment link and begin response, their telemetry will record here instantly.</p>
                     </div>
                  </div>
               ) : (
                  <div className="space-y-8">
                     {/* Dashboard Stat Cards */}
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-[0_2px_8px_rgba(0,0,0,0.015)] text-center space-y-1">
                           <span className="block text-2xl font-black text-slate-900 tracking-tight">
                              {backendMetrics ? backendMetrics.totalSessions : sessions.filter(s => s.publicationId === publicationId).length}
                           </span>
                           <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Sessions</span>
                        </div>
                        <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-[0_2px_8px_rgba(0,0,0,0.015)] text-center space-y-1">
                           <span className="block text-2xl font-black text-indigo-600 tracking-tight animate-pulse">
                              {backendMetrics ? backendMetrics.inProgress : sessions.filter(s => s.publicationId === publicationId && s.status === 'in_progress').length}
                           </span>
                           <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider">In Progress</span>
                        </div>
                        <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-[0_2px_8px_rgba(0,0,0,0.015)] text-center space-y-1">
                           <span className="block text-2xl font-black text-emerald-600 tracking-tight">
                              {backendMetrics ? backendMetrics.completed : rawSubmissions.filter(s => s.publicationId === publicationId).length}
                           </span>
                           <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider">Submitted</span>
                        </div>
                        <div className="p-5 bg-white border border-slate-100 rounded-3xl shadow-[0_2px_8px_rgba(0,0,0,0.015)] text-center space-y-1">
                           <span className="block text-2xl font-black text-rose-600 tracking-tight">
                              {backendMetrics ? backendMetrics.disqualified : sessions.filter(s => s.publicationId === publicationId && s.eligibilityState === 'failed').length}
                           </span>
                           <span className="text-[10px] text-rose-500 font-bold uppercase tracking-wider">Ineligible Gateway</span>
                        </div>
                     </div>

                     {/* Search and Filters Bar */}
                     <div className="flex bg-white p-2 border border-slate-100 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.01)] items-center gap-3">
                        <Search className="w-4 h-4 text-slate-400 ml-2" />
                        <input 
                           type="text" 
                           placeholder="Search by Participant ID, Session ID or Status..." 
                           value={searchFilter || ''}
                           onChange={(e) => setSearchFilter(e.target.value)}
                           className="flex-1 text-xs outline-none bg-transparent font-medium text-slate-700"
                        />
                        {searchFilter && (
                           <button onClick={() => setSearchFilter('')} className="text-xs font-bold text-slate-400 hover:text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-50">
                              Clear
                           </button>
                        )}
                     </div>

                     {/* Table 1: Active Sessions Monitor */}
                     <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] overflow-hidden">
                        <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
                           <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Active Participant Session Monitor</h3>
                           <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Live Telemetry</span>
                        </div>
                        <div className="overflow-x-auto">
                           <table className="w-full text-left text-xs">
                              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                                 <tr>
                                    <th className="p-4 font-bold">Session ID</th>
                                    <th className="p-4 font-bold">Participant ID</th>
                                    <th className="p-4 font-bold">Status</th>
                                    <th className="p-4 font-bold">Last Activity</th>
                                 </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                 {(backendSessions.length > 0 ? backendSessions : sessions.filter(s => s.publicationId === publicationId))
                                    .filter(sess => {
                                       if (!searchFilter) return true;
                                       const term = searchFilter.toLowerCase();
                                       return (sess.id || sess.sessionId || '').toLowerCase().includes(term) ||
                                              (sess.participantId || '').toLowerCase().includes(term) ||
                                              (sess.status || 'submitted').toLowerCase().includes(term);
                                    })
                                    .map(sess => {
                                       const status = (sess.status || 'submitted').toLowerCase();
                                       const lastActive = sess.lastActivityAt || sess.last_activity_at || sess.submittedAt || sess.submitted_at || sess.startedAt || sess.started_at;
                                       return (
                                          <tr key={sess.id || sess.sessionId} className="hover:bg-slate-50/50 transition">
                                             <td className="p-4 font-mono text-slate-500 font-medium">{sess.id || sess.sessionId}</td>
                                             <td className="p-4 font-mono text-slate-500 font-medium">{sess.participantId}</td>
                                             <td className="p-4">
                                                {status === 'submitted' ? (
                                                   <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 border border-emerald-100 text-emerald-700">
                                                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                                                      Submitted
                                                   </span>
                                                ) : status === 'active' || status === 'in_progress' ? (
                                                   <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-50 border border-indigo-100 text-indigo-700">
                                                      <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-pulse" />
                                                      In Progress
                                                   </span>
                                                ) : status === 'disqualified' || status === 'invalidated' ? (
                                                   <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-50 border border-rose-100 text-rose-700">
                                                      <span className="w-1.5 h-1.5 bg-rose-400 rounded-full" />
                                                      Disqualified
                                                   </span>
                                                ) : (
                                                   <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-50 border border-amber-100 text-amber-700">
                                                      <span className="w-1.5 h-1.5 bg-amber-400 rounded-full" />
                                                      {sess.status || 'Awaiting'}
                                                   </span>
                                                )}
                                             </td>
                                             <td className="p-4 text-slate-400 font-medium">{lastActive ? new Date(lastActive).toLocaleString() : 'Recent'}</td>
                                          </tr>
                                       );
                                    })}
                              </tbody>
                           </table>
                        </div>
                     </div>

                     {/* Table 2: Raw Immutable Submissions */}
                     <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.01)] overflow-hidden">
                        <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
                           <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Immutable Raw Submission Snapshots & Auditing</h3>
                        </div>
                        {backendSubmissions.length === 0 && rawSubmissions.filter(s => s.publicationId === publicationId).length === 0 ? (
                           <p className="p-8 text-slate-400 text-center text-xs font-semibold">No completed raw submissions recorded.</p>
                        ) : (
                           <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                 <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                                    <tr>
                                       <th className="p-4 font-bold">Submission ID</th>
                                       <th className="p-4 font-bold">Participant ID</th>
                                       <th className="p-4 font-bold">Timestamp</th>
                                       <th className="p-4 font-bold">Status</th>
                                       <th className="p-4 font-bold">Responses Count</th>
                                       <th className="p-4 font-bold text-right">Actions</th>
                                    </tr>
                                 </thead>
                                 <tbody className="divide-y divide-slate-100">
                                    {(backendSubmissions.length > 0 ? backendSubmissions : rawSubmissions.filter(s => s.publicationId === publicationId))
                                       .filter(sub => {
                                          if (!searchFilter) return true;
                                          const term = searchFilter.toLowerCase();
                                          return (sub.id || '').toLowerCase().includes(term) ||
                                                 (sub.participantId || '').toLowerCase().includes(term);
                                       })
                                       .map(sub => (
                                          <tr key={sub.id} className="hover:bg-slate-50/50 transition">
                                             <td className="p-4 font-mono text-slate-500 font-medium">{sub.id}</td>
                                             <td className="p-4 font-mono text-slate-500 font-medium">{sub.participantId}</td>
                                             <td className="p-4 text-slate-600 font-semibold">{new Date(sub.submittedAt).toLocaleString()}</td>
                                             <td className="p-4">
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-indigo-50 border border-indigo-100 text-indigo-700">
                                                   immutable
                                                </span>
                                             </td>
                                             <td className="p-4 text-slate-500 font-medium">{sub.responses?.length || 0} variables</td>
                                             <td className="p-4 text-right">
                                                <button 
                                                  onClick={() => {
                                                    setAmendingSubmissionId(sub.id);
                                                    setAmendQuestionId(sub.responses?.[0]?.questionId || '');
                                                    setAmendNewValue(sub.responses?.[0]?.value || '');
                                                  }}
                                                  className="ml-auto px-2.5 py-1 text-[10px] font-bold bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl transition flex items-center gap-1.5 cursor-pointer inline-flex shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                                                >
                                                   <Edit3 className="w-3 h-3" /> Amend Entry
                                                </button>
                                             </td>
                                          </tr>
                                       ))}
                                 </tbody>
                              </table>
                           </div>
                        )}
                     </div>

                     <div className="flex justify-end pt-2">
                        <ExportButton 
                           publicationId={publicationId}
                           
                           triggerNotification={triggerNotification}
                        />
                     </div>
                  </div>
               )}
            </motion.div>
         )}

         {tab === 'diagnostics' && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="max-w-4xl mx-auto space-y-6">
               <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                  <div>
                     <h2 className="text-lg font-bold text-slate-900 tracking-tight">Central Collection Diagnostics</h2>
                     <p className="text-xs text-slate-400 font-medium">Verify system configuration and run real-time consistency checks.</p>
                  </div>
                  <button onClick={runDiagnostics} className="px-3.5 py-1.5 bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 shadow-md">
                     <RotateCcw className="w-3.5 h-3.5" /> Run Diagnostics
                  </button>
               </div>

               <div className="bg-slate-950 border border-slate-900 text-slate-200 p-5 rounded-3xl font-mono text-[10px] space-y-1.5 shadow-[inset_0_4px_12px_rgba(0,0,0,0.2)] h-48 overflow-y-auto leading-relaxed relative">
                  <div className="sticky top-0 right-0 flex justify-end">
                     <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                       <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                       Diagnostic Console
                     </span>
                  </div>
                  {diagnosticLogs.map((log, i) => (
                     <div key={i} className="text-slate-300">
                        <span className="text-slate-600 font-bold">[{new Date().toLocaleTimeString()}]</span> {log}
                     </div>
                  ))}
               </div>

               <div className="space-y-4">
                  <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Detected Issues & Integrity Violations</h3>
                  {diagnosticIssues.length === 0 ? (
                     <div className="bg-emerald-50/40 border border-emerald-100 rounded-3xl p-8 text-center text-emerald-800">
                        <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-950">Diagnostics Status: Clean</p>
                        <p className="text-xs text-emerald-600 mt-1 font-medium">No orphaned sessions, duplicate snapshots, or schema-integrity violations found.</p>
                     </div>
                  ) : (
                     <div className="space-y-3">
                        {diagnosticIssues.map(issue => (
                           <div key={issue.id} className={`p-4 border rounded-2xl flex justify-between items-center ${issue.type === 'error' ? 'bg-rose-50/30 border-rose-100 text-rose-900' : 'bg-amber-50/30 border-amber-100 text-amber-900'}`}>
                              <div className="flex gap-3 items-center">
                                 <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
                                 <div className="text-xs font-semibold">
                                    <span className="font-bold uppercase tracking-wider text-[9px] mr-2 bg-white px-2 py-0.5 rounded-lg border border-current">{issue.type}</span>
                                    {issue.msg}
                                 </div>
                              </div>
                              {issue.repairable && issue.repairAction && (
                                 <button onClick={issue.repairAction} className="px-3 py-1 bg-white hover:bg-slate-50 border rounded-xl text-xs font-bold text-slate-700 transition shadow-sm">
                                    Auto Repair
                                 </button>
                              )}
                           </div>
                        ))}
                     </div>
                  )}
               </div>
            </motion.div>
         )}




         {/* RESPONSE AMENDMENT PANEL MODAL */}
         {amendingSubmissionId && (
            <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center z-50 p-4">
               <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-3xl p-6 max-w-md w-full border border-slate-100 shadow-2xl space-y-5 text-left">
                  <div className="space-y-1">
                     <h3 className="text-sm font-bold text-slate-950 uppercase tracking-wider">Amend Recorded Response</h3>
                     <p className="text-xs text-slate-400 font-medium leading-relaxed">
                        Submit an authorized correction to this submission. All changes are securely appended to the central database audit log.
                     </p>
                  </div>
                  
                  <div className="space-y-4">
                     {(() => {
                        const sub = backendSubmissions.find(s => s.id === amendingSubmissionId);
                        let responsesArr: any[] = [];
                        if (Array.isArray(sub?.responses)) {
                           responsesArr = sub.responses;
                        } else if (typeof sub?.responses === 'string') {
                           try {
                              const p = JSON.parse(sub.responses);
                              if (Array.isArray(p)) responsesArr = p;
                           } catch (e) {}
                        }
                        return (
                           <div>
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Select Question Variable</label>
                              <select 
                                 value={amendQuestionId}
                                 onChange={(e) => {
                                    setAmendQuestionId(e.target.value);
                                    const original = responsesArr.find((r: any) => r.questionId === e.target.value)?.value || '';
                                    setAmendNewValue(original);
                                 }}
                                 className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 bg-slate-50 outline-none focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500"
                              >
                                 {responsesArr.map((r: any) => (
                                    <option key={r.questionId || r.id} value={r.questionId || r.id}>{r.variableName || r.questionId || r.id} (Current: "{r.value}")</option>
                                 ))}
                              </select>
                           </div>
                        );
                     })()}

                     <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">New Corrected Value</label>
                        <input 
                           type="text" 
                           value={amendNewValue} 
                           onChange={(e) => setAmendNewValue(e.target.value)}
                           className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 bg-white outline-none focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500"
                           placeholder="Type new corrected response..."
                        />
                     </div>

                     <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Justification / Reason</label>
                        <textarea 
                           value={amendReason} 
                           onChange={(e) => setAmendReason(e.target.value)}
                           className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 bg-white h-20 outline-none resize-none"
                           placeholder="Specify reason for amendment (mandatory audit log)..."
                        />
                     </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                     <button 
                        disabled={isAmending}
                        onClick={() => setAmendingSubmissionId(null)}
                        className="w-1/2 py-2.5 border border-slate-200 hover:bg-slate-50 font-bold text-xs text-slate-600 rounded-xl transition"
                     >
                        Cancel
                     </button>
                     <button 
                        disabled={isAmending}
                        onClick={handleAmendSubmit}
                        className="w-1/2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-indigo-100 flex items-center justify-center gap-1"
                     >
                        {isAmending ? (
                           <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Applying...</span>
                           </>
                        ) : 'Apply Amendment'}
                     </button>
                  </div>
               </motion.div>
            </div>
         )}

      </div>
    </div>
  );
}

// Simple local RotateCcw icon proxy since we already import Lucide icons
function RotateCcw(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}
