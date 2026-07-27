import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowLeft, RefreshCw, CheckCircle, AlertTriangle, Play, Save, 
  Plus, Trash2, BookOpen, Shield, Clipboard, Cpu, Layers, HelpCircle, FileText, ChevronRight, BarChart2
} from 'lucide-react';
import { efaAPI } from '../../../services/efaBackend';
import { LoadingScreen, EmptyState, ConfirmDialog, PromptDialog } from '../../../components/research/CoherenceUI';
import { apiCall } from '../../../services/researchBackend';

import { ExportButton } from '../ExportButton';

interface EfaWorkspaceProps {
  projectId?: string;
  datasetVersionId?: string;  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
  rawSubmissions?: any[];
}

export function EfaWorkspace({ projectId, datasetVersionId, onBack, triggerNotification, rawSubmissions }: EfaWorkspaceProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Lists
  const [drafts, setDrafts] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  
  // Reference data
  const [datasets, setDatasets] = useState<any[]>([]);
  const [compResults, setCompResults] = useState<any[]>([]);
  
  // Current view states
  const [view, setView] = useState<'list' | 'draft' | 'result' | 'version'>('list');
  const [currentDraft, setCurrentDraft] = useState<any>(null);
  const [currentVersion, setCurrentVersion] = useState<any>(null);
  const [currentResult, setCurrentResult] = useState<any>(null);
  
  // Modals & sub-state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newDraftName, setNewDraftName] = useState('New Exploratory Factor Analysis');
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [selectedCompResultId, setSelectedCompResultId] = useState('');
  
  // Item entry state
  const [newItemVar, setNewItemVar] = useState('');
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemReverse, setNewItemReverse] = useState(false);
  const [newItemMin, setNewItemMin] = useState<number | ''>('');
  const [newItemMax, setNewItemMax] = useState<number | ''>('');
  
  // Scoring subscales import
  const [selectedScoringVerId, setSelectedScoringVerId] = useState('');
  const [selectedScoringSubscale, setSelectedScoringSubscale] = useState('');
  const [scoringVersions, setScoringVersions] = useState<any[]>([]);
  const [scoringVerDetail, setScoringVerDetail] = useState<any>(null);
  const [showImportSection, setShowImportSection] = useState(false);
  
  // Analysis test state
  const [testResult, setTestResult] = useState<any>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [tab, setTab] = useState<'details' | 'items' | 'preview'>('details');

  // Dialog States
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{ isOpen: boolean; id: string }>({ isOpen: false, id: '' });
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [showImportConfirm, setShowImportConfirm] = useState(false);

  useEffect(() => {
    if (!projectId) {
      setError("No project ID provided.");
      setLoading(false);
      return;
    }
    loadData();
  }, [projectId]);

  useEffect(() => {
    if (selectedScoringVerId) {
      fetchScoringVersionDetail(selectedScoringVerId);
    } else {
      setScoringVerDetail(null);
      setSelectedScoringSubscale('');
    }
  }, [selectedScoringVerId]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [d, v, r, ds, cr, sv] = await Promise.all([
        efaAPI.getDrafts(projectId!),
        efaAPI.getVersions(projectId!),
        efaAPI.getResults(projectId!),
        efaAPI.getDatasets(projectId!),
        efaAPI.getComputationResults(projectId!).catch(() => []),
        apiCall<any[]>(`/api/research/projects/${projectId}/scoring-versions`)
          .catch(() => [])
      ]);
      
      setDrafts(d);
      setVersions(v);
      setResults(r);
      setDatasets(ds);
      setCompResults(cr);
      setScoringVersions(sv);
      
      if (ds.length > 0) {
        setSelectedDatasetId(datasetVersionId || ds[0].id);
      }
    } catch (e: any) {
      setError(e.message || "Failed to load project workspaces.");
    } finally {
      setLoading(false);
    }
  };

  const fetchScoringVersionDetail = async (verId: string) => {
    try {
      const detail = await apiCall<any>(`/api/research/scoring-versions/${verId}`);
      setScoringVerDetail(detail);
      const subscales = Object.keys(detail.itemMemberships || {});
      if (subscales.length > 0) {
        setSelectedScoringSubscale(subscales[0]);
      }
    } catch (err) {
      console.error("Failed to load scoring version detail", err);
    }
  };

  const handleCreateDraft = async () => {
    try {
      if (!selectedDatasetId) {
        triggerNotification("Please select a Dataset Version to create a draft.", 'error');
        return;
      }
      const res = await efaAPI.createDraft(projectId!, {
        name: newDraftName,
        datasetVersionId: selectedDatasetId,
        computationResultSetId: selectedCompResultId || null
      });
      
      await loadData();
      const newDraft = await efaAPI.getDraft(res.id);
      setCurrentDraft(newDraft);
      setTestResult(null);
      setTestError(null);
      setView('draft');
      setTab('items');
      setShowCreateModal(false);
      triggerNotification("EFA draft created", 'success');
    } catch (e: any) {
      triggerNotification(e.message || "Failed to create draft.", 'error');
    }
  };

  const updateDraftOnBackend = async (updatedDraft: any) => {
    try {
      await efaAPI.updateDraft(updatedDraft.id, {
        name: updatedDraft.name,
        description: updatedDraft.description,
        items: updatedDraft.items,
        missingDataPolicy: updatedDraft.missing_data_policy,
        extractionMethod: updatedDraft.extraction_method,
        factorRetentionConfig: updatedDraft.factor_retention_config,
        factorCount: updatedDraft.factor_count,
        rotationMethod: updatedDraft.rotation_method,
        rotationParameters: updatedDraft.rotation_parameters,
        convergenceControls: updatedDraft.convergence_controls,
        researcherNotes: updatedDraft.researcher_notes
      });
    } catch (e) {
      console.error("Auto-save failed:", e);
    }
  };

  const updateDraftField = (field: string, value: any) => {
    setCurrentDraft((prev: any) => {
      const updated = {
        ...prev,
        [field]: value
      };
      updateDraftOnBackend(updated);
      return updated;
    });
  };

  const handleAddItem = () => {
    if (!newItemVar.trim()) {
      triggerNotification("Please provide a valid variable name.", 'error');
      return;
    }
    const varName = newItemVar.trim();
    
    if (currentDraft.items.some((it: any) => it.variableName === varName)) {
      triggerNotification("Variable already exists in draft.", 'error');
      return;
    }

    if (newItemReverse) {
      if (newItemMin === '' || newItemMax === '' || isNaN(Number(newItemMin)) || isNaN(Number(newItemMax))) {
        triggerNotification("Min and Max bounds are required for reverse scoring.", 'error');
        return;
      }
      if (Number(newItemMin) >= Number(newItemMax)) {
        triggerNotification("Minimum bound must be strictly less than maximum bound.", 'error');
        return;
      }
    }

    const newItem = {
      variableName: varName,
      itemLabel: newItemLabel.trim() || varName,
      reverse: newItemReverse,
      min: newItemReverse ? Number(newItemMin) : undefined,
      max: newItemReverse ? Number(newItemMax) : undefined,
      confirmed: true // Manual map implies explicit confirmation
    };

    const updatedItems = [...currentDraft.items, newItem];
    updateDraftField('items', updatedItems);

    setNewItemVar('');
    setNewItemLabel('');
    setNewItemReverse(false);
    setNewItemMin('');
    setNewItemMax('');
  };

  const handleConfirmItem = (index: number) => {
    const updatedItems = currentDraft.items.map((it: any, i: number) => {
      if (i === index) {
        return { ...it, confirmed: true };
      }
      return it;
    });
    updateDraftField('items', updatedItems);
  };

  const handleConfirmAllItems = () => {
    const updatedItems = currentDraft.items.map((it: any) => ({ ...it, confirmed: true }));
    updateDraftField('items', updatedItems);
  };

  const handleRemoveItem = (index: number) => {
    const updatedItems = currentDraft.items.filter((_: any, i: number) => i !== index);
    updateDraftField('items', updatedItems);
  };

  const handleImportFromSubscale = () => {
    if (!selectedScoringVerId || !selectedScoringSubscale || !scoringVerDetail) return;
    
    const scaleItems = scoringVerDetail.itemMemberships?.[selectedScoringSubscale] || [];
    if (scaleItems.length === 0) {
      triggerNotification("This subscale contains no items.", 'error');
      return;
    }

    setShowImportConfirm(true);
  };

  const handleConfirmImport = () => {
    const scaleItems = scoringVerDetail.itemMemberships?.[selectedScoringSubscale] || [];
    const currentVars = currentDraft.items.map((it: any) => it.variableName);
    const imported: any[] = [];
    
    scaleItems.forEach((variableName: string) => {
      if (!currentVars.includes(variableName)) {
        imported.push({
          variableName,
          itemLabel: variableName,
          reverse: false,
          confirmed: false, // Must be explicitly confirmed
          sourceSubscale: selectedScoringSubscale,
          sourceVersionId: selectedScoringVerId,
          importedAt: new Date().toISOString()
        });
      }
    });

    if (imported.length === 0) {
      triggerNotification("All items from this subscale are already added.", 'info');
      return;
    }

    const updatedItems = [...currentDraft.items, ...imported];
    updateDraftField('items', updatedItems);
    triggerNotification(`Successfully imported ${imported.length} items. Please review and confirm them.`, 'success');
    setShowImportSection(false);
  };

  const handleRunTest = async () => {
    try {
      setTestError(null);
      setTestResult(null);
      if (currentDraft.items.length < 3) {
        setTestError("EFA requires at least 3 mapped variables to perform mathematical factorization.");
        return;
      }
      if (currentDraft.items.some((it: any) => it.confirmed === false)) {
        setTestError("Calculation Halted: There are unconfirmed imported variables in your scale map. Please review and confirm them before running the factor analysis.");
        return;
      }
      const res = await efaAPI.testDraft(currentDraft.id);
      setTestResult(res.result);
    } catch (e: any) {
      setTestError(e.message || "Failed to execute EFA test computation.");
    }
  };

  const handlePublish = () => {
    if (currentDraft.items.length < 3) {
      triggerNotification("Cannot publish: EFA draft must contain at least 3 mapped items.", 'error');
      return;
    }
    if (currentDraft.items.some((it: any) => it.confirmed === false)) {
      triggerNotification("Cannot publish: All imported items must be explicitly reviewed and confirmed.", 'error');
      return;
    }
    setShowPublishConfirm(true);
  };

  const handleConfirmPublish = async () => {
    try {
      const res = await efaAPI.publishDraft(currentDraft.id);
      triggerNotification("Configuration published successfully!", 'success');
      await loadData();
      
      const v = await efaAPI.getVersion(res.id);
      setCurrentVersion(v);
      setView('version');
    } catch (e: any) {
      triggerNotification(e.message || "Failed to publish.", 'error');
    }
  };

  const handleRunVersion = async (vId: string) => {
    try {
      const res = await efaAPI.runVersion(vId);
      triggerNotification("EFA execution finished!", 'success');
      await loadData();
      
      const r = await efaAPI.getResult(res.id);
      setCurrentResult(r);
      setView('result');
    } catch (e: any) {
      triggerNotification(e.message || "Failed to execute EFA run.", 'error');
    }
  };

  const handleDeleteDraft = (dId: string) => {
    setShowDeleteConfirm({ isOpen: true, id: dId });
  };

  const handleConfirmDelete = async () => {
    try {
      await efaAPI.deleteDraft(showDeleteConfirm.id);
      triggerNotification("Draft deleted", 'info');
      await loadData();
    } catch (e: any) {
      triggerNotification(e.message || "Failed to delete draft.", 'error');
    }
  };

  if (loading) return <LoadingScreen message="Loading EFA Workspace..." submessage="Preparing exploratory factor analysis suites and mathematical factorization engines." />;

  if (error) {
    return (
      <div className="p-8 max-w-2xl mx-auto mt-12 bg-white border border-red-200 rounded-2xl shadow-sm text-center">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-lg font-bold text-slate-900 mb-2">Workspace Loading Error</h2>
        <p className="text-slate-600 mb-6">{error}</p>
        <button onClick={onBack} className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 transition">
          Return to Project Dashboard
        </button>
      </div>
    );
  }

  // ----------------- VIEW 1: HOME LIST VIEW -----------------
  if (view === 'list') {
    return (
      <div className="flex-1 bg-slate-50 p-8">
        {/* Dialogs */}
        <ConfirmDialog
          isOpen={showDeleteConfirm.isOpen}
          onClose={() => setShowDeleteConfirm({ isOpen: false, id: '' })}
          onConfirm={handleConfirmDelete}
          title="Delete EFA Draft"
          message="Are you sure you want to delete this EFA draft? This action is irreversible."
          confirmLabel="Delete"
          variant="danger"
        />

        <ConfirmDialog
          isOpen={showPublishConfirm}
          onClose={() => setShowPublishConfirm(false)}
          onConfirm={handleConfirmPublish}
          title="Publish EFA Version"
          message="Are you sure you want to FREEZE and PUBLISH this EFA Configuration? It will become immutable and can never be modified."
          confirmLabel="Publish"
        />

        <ConfirmDialog
          isOpen={showImportConfirm}
          onClose={() => setShowImportConfirm(false)}
          onConfirm={handleConfirmImport}
          title="Import Scale Items"
          message={`Proceed with importing items from Scoring Configuration? They will be added as unconfirmed imports and require explicit review.`}
          confirmLabel="Import"
        />

        <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-3">
              <button onClick={onBack} className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-600 transition">
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Exploratory Factor Analysis (EFA) Workspace</h1>
                <p className="text-slate-500 text-sm">Analyze scale dimensionality, compute eigenvalues, check sampling adequacy, and run rotations on latent structures.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {datasetVersionId && (
                <ExportButton 
                  datasetVersionId={datasetVersionId}
                  triggerNotification={triggerNotification}
                />
              )}
              <button 
                onClick={() => setShowCreateModal(true)} 
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-md text-sm transition flex items-center gap-1.5 self-start md:self-auto"
              >
                <Plus className="w-4 h-4" /> Create EFA Draft
              </button>
            </div>
          </div>

          {/* Grid of Workspaces */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Drafts */}
            <div className="lg:col-span-1 space-y-4">
              <h3 className="font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-200 pb-2">
                <FileText className="w-4 h-4 text-purple-600" /> Active Drafts ({drafts.length})
              </h3>
              {drafts.length === 0 ? (
                <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-slate-400 text-xs font-semibold">
                  No EFA drafts in progress
                </div>
              ) : (
                <div className="space-y-3">
                  {drafts.map(d => (
                    <div key={d.id} className="bg-white p-4 border border-slate-200 hover:border-purple-300 rounded-xl shadow-sm transition flex items-start justify-between gap-3">
                      <div className="cursor-pointer flex-1" onClick={() => {
                        setCurrentDraft(d);
                        setTestResult(null);
                        setTestError(null);
                        setView('draft');
                        setTab('items');
                      }}>
                        <h4 className="font-bold text-slate-900 hover:text-purple-700 transition leading-tight">{d.name}</h4>
                        <p className="text-[10px] text-slate-400 font-mono mt-1">{d.id} • {d.items.length} items</p>
                        <span className="inline-block px-2 py-0.5 mt-2 bg-purple-50 text-purple-700 text-[9px] font-bold uppercase rounded-md border border-purple-100">
                          {d.extraction_method?.toUpperCase()} • {d.rotation_method?.toUpperCase()}
                        </span>
                      </div>
                      <button 
                        onClick={() => handleDeleteDraft(d.id)} 
                        className="p-1 text-slate-300 hover:text-red-500 rounded hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Frozen Versions & Result Sets */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* Frozen Configurations */}
              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <Shield className="w-4 h-4 text-emerald-600" /> Freeze-Published Configs ({versions.length})
                </h3>
                {versions.length === 0 ? (
                  <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-slate-400 text-xs font-semibold">
                    No configurations published yet
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {versions.map(v => (
                      <div 
                        key={v.id} 
                        onClick={() => {
                          setCurrentVersion(v);
                          setView('version');
                        }}
                        className="bg-white p-4 border border-slate-200 hover:border-emerald-300 rounded-xl shadow-sm transition cursor-pointer group"
                      >
                        <div className="flex justify-between items-start mb-1.5">
                          <h4 className="font-bold text-slate-900 group-hover:text-emerald-700 transition leading-tight">{v.name}</h4>
                          <span className="text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold border border-emerald-100 uppercase">V{v.version_number}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono mb-2">Fingerprint: {v.fingerprint}</p>
                        <div className="flex items-center justify-between text-xs font-bold text-slate-500 mt-3 pt-3 border-t border-slate-100">
                          <span>{v.items.length} Items</span>
                          <span className="text-purple-600 flex items-center gap-1">Execute &rarr;</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Saved Result Sets */}
              <div className="space-y-4">
                <h3 className="font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-200 pb-2">
                  <Layers className="w-4 h-4 text-blue-600" /> Immutable EFA Result Sets ({results.length})
                </h3>
                {results.length === 0 ? (
                  <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center text-slate-400 text-xs font-semibold">
                    No EFA result sets recorded yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {results.map(r => (
                      <div 
                        key={r.id} 
                        onClick={() => {
                          setCurrentResult(r);
                          setView('result');
                        }}
                        className="bg-white p-4 border border-slate-200 hover:border-blue-300 rounded-xl shadow-sm transition cursor-pointer flex items-center justify-between group"
                      >
                        <div>
                          <h4 className="font-bold text-slate-900 group-hover:text-blue-700 transition leading-tight">
                            Result Suite: {r.id}
                          </h4>
                          <p className="text-[10px] text-slate-400 font-mono mt-1">
                            Analyzed Cases: N = {r.cases_analyzed} • Excluded: {r.cases_excluded} • Run on: {new Date(r.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-full bg-slate-50 group-hover:bg-blue-50 text-slate-400 group-hover:text-blue-600 flex items-center justify-center transition">
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Creation Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Initialize EFA Core Draft</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Analysis Name</label>
                    <input 
                      type="text" 
                      value={newDraftName} 
                      onChange={e => setNewDraftName(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Target Dataset Version</label>
                    <select 
                      value={selectedDatasetId} 
                      onChange={e => setSelectedDatasetId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    >
                      <option value="">-- Select Dataset --</option>
                      {datasets.map(d => (
                        <option key={d.id} value={d.id}>{d.name || d.id} ({d.format})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Target Computation Results (Optional)</label>
                    <select 
                      value={selectedCompResultId} 
                      onChange={e => setSelectedCompResultId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    >
                      <option value="">None (Use raw dataset only)</option>
                      {compResults.map(cr => (
                        <option key={cr.id} value={cr.id}>Results {cr.id} ({cr.scoring_version_id})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
                  <button 
                    onClick={() => setShowCreateModal(false)} 
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-sm transition"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleCreateDraft}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-sm transition shadow-sm"
                  >
                    Initialize Draft
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    );
  }

  // ----------------- VIEW 2: ACTIVE DRAFT EDITOR -----------------
  if (view === 'draft' && currentDraft) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50">
        
        {/* Header */}
        <header className="bg-slate-900 text-white sticky top-0 z-10 px-8 py-4 flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 gap-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                setView('list');
                setCurrentDraft(null);
                setTestResult(null);
                setTestError(null);
              }} 
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                <span className="text-xs text-purple-400 uppercase tracking-wider font-bold">Drafting Suite</span>
              </div>
              <h1 className="text-xl font-bold text-slate-100">{currentDraft.name}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handlePublish}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm shadow-md transition flex items-center gap-2"
            >
              <Shield className="w-4 h-4" /> Freeze & Publish Config
            </button>
          </div>
        </header>

        {/* Workspace Body */}
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 overflow-hidden">
          
          {/* Left Panel: Settings and Items */}
          <div className="xl:col-span-5 border-r border-slate-200 bg-white flex flex-col h-[calc(100vh-73px)]">
            <div className="flex border-b border-slate-200 bg-slate-50 shrink-0">
              <button onClick={() => setTab('details')} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition ${tab === 'details' ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}>Parameters</button>
              <button onClick={() => setTab('items')} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider border-b-2 text-center transition ${tab === 'items' ? 'border-purple-600 text-purple-700 bg-white' : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}>Mapped Items ({currentDraft.items.length})</button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* DETAILS & SPEC PANEL */}
              {tab === 'details' && (
                <div className="space-y-6 animate-fade-in">
                  <div>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">Draft Name</label>
                    <input 
                      type="text" 
                      value={currentDraft.name} 
                      onChange={e => updateDraftField('name', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">Description / Research Memo</label>
                    <textarea 
                      value={currentDraft.description || ''} 
                      onChange={e => updateDraftField('description', e.target.value)}
                      rows={3}
                      placeholder="Specify theoretical framework and hypothesized latent factors..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                    />
                  </div>

                  <hr className="border-slate-100" />

                  {/* Extraction Algorithm */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">Extraction Method</label>
                      <select 
                        value={currentDraft.extraction_method || 'pa'} 
                        onChange={e => updateDraftField('extraction_method', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm font-semibold"
                      >
                        <option value="pa">Principal Axis Factoring</option>
                        <option value="pca">Principal Components (PCA)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">Missing Data Policy</label>
                      <select 
                        value={currentDraft.missing_data_policy || 'listwise'} 
                        onChange={e => updateDraftField('missing_data_policy', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm font-semibold"
                      >
                        <option value="listwise">Listwise Deletion</option>
                        <option value="pairwise">Pairwise Deletion</option>
                      </select>
                    </div>
                  </div>

                  {/* Factor Retention Config */}
                  <div className="space-y-3">
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-wider">Factor Retention Decision Policy</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => {
                          const conf = currentDraft.factor_retention_config || {};
                          updateDraftField('factor_count', 0);
                        }}
                        className={`py-2 px-3 border text-xs font-bold rounded-lg transition ${currentDraft.factor_count === 0 ? 'bg-purple-50 border-purple-300 text-purple-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                      >
                        Auto (Parallel Analysis)
                      </button>
                      <button 
                        onClick={() => {
                          updateDraftField('factor_count', 2);
                        }}
                        className={`py-2 px-3 border text-xs font-bold rounded-lg transition ${currentDraft.factor_count > 0 ? 'bg-purple-50 border-purple-300 text-purple-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                      >
                        Manual Factor Count
                      </button>
                    </div>

                    {currentDraft.factor_count > 0 && (
                      <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <label className="block text-[11px] font-bold text-slate-500 mb-1">Target Number of Latent Factors</label>
                        <input 
                          type="number" 
                          min={1} 
                          max={Math.max(1, currentDraft.items.length - 1)}
                          value={currentDraft.factor_count} 
                          onChange={e => updateDraftField('factor_count', Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-sm"
                        />
                      </motion.div>
                    )}
                  </div>

                  {/* Rotation Method */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">Rotation Method</label>
                        <select 
                          value={currentDraft.rotation_method || 'varimax'} 
                          onChange={e => updateDraftField('rotation_method', e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm font-semibold"
                        >
                          <option value="none">None (Unrotated)</option>
                          <option value="varimax">Varimax (Orthogonal)</option>
                          <option value="promax">Promax (Oblique)</option>
                        </select>
                      </div>

                      {currentDraft.rotation_method === 'promax' && (
                        <div>
                          <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5">Promax Power (Kappa)</label>
                          <input 
                            type="number" 
                            min={2} 
                            max={6}
                            value={currentDraft.rotation_parameters?.power || 4} 
                            onChange={e => {
                              const p = currentDraft.rotation_parameters || {};
                              updateDraftField('rotation_parameters', { ...p, power: Number(e.target.value) });
                            }}
                            className="w-full px-3 py-2 border border-slate-200 bg-white rounded-lg text-sm"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Researcher notes */}
                  <div>
                    <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1.5 font-bold">Internal Researcher Notes</label>
                    <textarea 
                      value={currentDraft.researcher_notes || ''} 
                      onChange={e => updateDraftField('researcher_notes', e.target.value)}
                      rows={2}
                      placeholder="E.g. Expecting 3 distinct subscales..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              {/* ITEMS CONFIGURATION PANEL */}
              {tab === 'items' && (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Subscale importing tool */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <button 
                      onClick={() => setShowImportSection(!showImportSection)} 
                      className="w-full text-left flex items-center justify-between text-xs font-black uppercase text-purple-700 hover:text-purple-900 transition"
                    >
                      <span>⚡ Import from Computational Subscales</span>
                      <span className="text-[10px]">{showImportSection ? 'Hide' : 'Show'}</span>
                    </button>

                    {showImportSection && (
                      <div className="space-y-3 pt-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Scoring Configuration Version</label>
                          <select 
                            value={selectedScoringVerId} 
                            onChange={e => setSelectedScoringVerId(e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                          >
                            <option value="">-- Choose scoring config --</option>
                            {scoringVersions.map(sv => (
                              <option key={sv.id} value={sv.id}>{sv.name} (V{sv.version_number})</option>
                            ))}
                          </select>
                        </div>

                        {scoringVerDetail && (
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Target Subscale</label>
                            <select 
                              value={selectedScoringSubscale} 
                              onChange={e => setSelectedScoringSubscale(e.target.value)}
                              className="w-full px-2 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                            >
                              {Object.keys(scoringVerDetail.itemMemberships || {}).map(sub => (
                                <option key={sub} value={sub}>{sub} ({scoringVerDetail.itemMemberships[sub]?.length} items)</option>
                              ))}
                            </select>
                          </div>
                        )}

                        <button 
                          onClick={handleImportFromSubscale}
                          disabled={!selectedScoringSubscale}
                          className="w-full py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-lg transition disabled:bg-slate-200 disabled:text-slate-400"
                        >
                          Import Subscale Items
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Added Items List */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider">Mapped Items ({currentDraft.items.length})</h3>
                      {currentDraft.items.some((it: any) => it.confirmed === false) && (
                        <button
                          onClick={handleConfirmAllItems}
                          className="text-[10px] font-black uppercase text-amber-700 hover:text-amber-900 bg-amber-50 px-2 py-1 rounded border border-amber-200 transition"
                        >
                          Confirm All Imports
                        </button>
                      )}
                    </div>
                    {currentDraft.items.length === 0 ? (
                      <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center text-slate-400 text-xs">
                        No variables added yet. Map variables below or import from subscales.
                      </div>
                    ) : (
                      <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-64 overflow-y-auto bg-slate-50">
                        {currentDraft.items.map((item: any, idx: number) => {
                          const isConfirmed = item.confirmed !== false;
                          return (
                            <div key={item.variableName} className={`p-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-4 hover:bg-slate-50 ${!isConfirmed ? 'border-l-4 border-amber-500 bg-amber-50/20' : ''}`}>
                              <div className="flex-1 min-w-0">
                                <span className="font-mono text-purple-700 font-bold block truncate">{item.variableName}</span>
                                <span className="text-slate-500 truncate block">{item.itemLabel}</span>
                                {!isConfirmed && (
                                  <span className="text-[10px] text-amber-800 font-semibold block mt-0.5">
                                    ⚠️ Imported from subscale: <strong className="font-bold">{item.sourceSubscale}</strong>. Requires review.
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center justify-end gap-2.5 shrink-0">
                                {!isConfirmed && (
                                  <button
                                    onClick={() => handleConfirmItem(idx)}
                                    className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] rounded transition shadow-sm"
                                  >
                                    Confirm
                                  </button>
                                )}
                                {item.reverse ? (
                                  <span className="bg-orange-50 text-orange-700 border border-orange-100 px-2 py-0.5 rounded-full font-bold text-[10px]">R: {item.min}-{item.max}</span>
                                ) : (
                                  <span className="bg-slate-50 text-slate-600 border border-slate-100 px-2 py-0.5 rounded-full font-bold text-[10px]">Standard</span>
                                )}
                                <button 
                                  onClick={() => handleRemoveItem(idx)} 
                                  className="p-1 text-slate-300 hover:text-red-600 rounded hover:bg-slate-100 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Add Variable Map Form */}
                  <div className="bg-slate-50 p-4 border border-slate-200 rounded-xl space-y-3">
                    <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Map New Dataset Variable</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Variable Name (exact raw key)</label>
                        <input 
                          type="text" 
                          placeholder="e.g. openness_item1" 
                          value={newItemVar} 
                          onChange={e => setNewItemVar(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Variable Display Label</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Q1: Enjoys abstract thinking" 
                          value={newItemLabel} 
                          onChange={e => setNewItemLabel(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs"
                        />
                      </div>

                      <div className="flex items-center gap-2 py-1">
                        <input 
                          type="checkbox" 
                          id="reverse-check"
                          checked={newItemReverse} 
                          onChange={e => setNewItemReverse(e.target.checked)}
                          className="w-3.5 h-3.5 text-purple-600 border-slate-300 rounded"
                        />
                        <label htmlFor="reverse-check" className="text-xs font-bold text-slate-700 select-none cursor-pointer">Reverse Code Variable</label>
                      </div>

                      {newItemReverse && (
                        <div className="grid grid-cols-2 gap-2 p-2.5 bg-orange-50 border border-orange-100 rounded-lg">
                          <div>
                            <label className="block text-[9px] font-bold text-orange-800 mb-0.5">Scale Min</label>
                            <input 
                              type="number" 
                              value={newItemMin} 
                              placeholder="1"
                              onChange={e => setNewItemMin(e.target.value === '' ? '' : Number(e.target.value))}
                              className="w-full px-2 py-1 bg-white border border-orange-200 text-xs rounded"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-orange-800 mb-0.5">Scale Max</label>
                            <input 
                              type="number" 
                              value={newItemMax} 
                              placeholder="5"
                              onChange={e => setNewItemMax(e.target.value === '' ? '' : Number(e.target.value))}
                              className="w-full px-2 py-1 bg-white border border-orange-200 text-xs rounded"
                            />
                          </div>
                        </div>
                      )}

                      <button 
                        onClick={handleAddItem}
                        className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-lg transition"
                      >
                        Add Variable to Scale
                      </button>
                    </div>
                  </div>

                </div>
              )}

            </div>
          </div>

          {/* Right Panel: Computation, Preview, & Tables */}
          <div className="xl:col-span-7 bg-slate-100 flex flex-col h-[calc(100vh-73px)]">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Dev notice */}
              <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-2.5 rounded-xl flex items-center gap-2 text-xs font-semibold shrink-0">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>Sandbox Active: Test calculations execute on synthetic research datasets.</span>
              </div>

              {/* Calc execution bar */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="font-bold text-slate-900">Mathematical EFA Core Engine</h3>
                  <p className="text-xs text-slate-500">Recalculate sampling adequacy, eigenvalues, Scree plots, and factor loadings.</p>
                </div>
                <button 
                  onClick={handleRunTest}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm rounded-xl shadow-sm transition flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" /> Run Factor Analysis
                </button>
              </div>

              {/* Errors */}
              {testError && (
                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 rounded-2xl flex gap-3 text-sm animate-fade-in shadow-sm">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                  <div>
                    <span className="font-black block">Calculation Halted</span>
                    <p className="text-rose-700 text-xs mt-0.5">{testError}</p>
                  </div>
                </div>
              )}

              {/* REPORT PREVIEW */}
              {testResult ? (
                <EfaReportView result={testResult} />
              ) : (
                !testError && (
                  <div className="p-12 border-2 border-dashed border-slate-300 rounded-2xl text-center bg-white/50 text-slate-500 max-w-md mx-auto">
                    <BarChart2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <h4 className="font-bold text-slate-700 mb-1">No Active Calculation</h4>
                    <p className="text-xs text-slate-500">Configure parameters on the left and click "Run Factor Analysis" to generate the exploratory psychometric matrix.</p>
                  </div>
                )
              )}

            </div>
          </div>

        </div>

      </div>
    );
  }

  // ----------------- VIEW 3: PUBLISHED VERSION -----------------
  if (view === 'version' && currentVersion) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50">
        <header className="bg-slate-900 text-white sticky top-0 z-10 px-8 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                setView('list');
                setCurrentVersion(null);
              }} 
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span className="text-xs text-emerald-400 uppercase tracking-wider font-bold">Published Version (Immutable)</span>
              </div>
              <h1 className="text-xl font-bold text-slate-100">{currentVersion.name}</h1>
            </div>
          </div>

          <button
            onClick={() => handleRunVersion(currentVersion.id)}
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-sm shadow-md transition flex items-center gap-2"
          >
            <Play className="w-4 h-4" /> Run Factor Analysis on Dataset
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-8 max-w-6xl mx-auto w-full space-y-6">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>Synthetic Development Data — Not Real Participant Data</span>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3">Lineage, Cryptography & Provenance</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div className="space-y-3">
                <div>
                  <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">Unique Version ID</span>
                  <span className="font-mono text-slate-800 font-bold">{currentVersion.id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">SHA-256 Fingerprint</span>
                  <span className="font-mono text-slate-800 break-all font-bold text-emerald-700">{currentVersion.fingerprint}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">Published By</span>
                  <span className="text-slate-800 font-semibold">{(currentVersion.provenance_manifest as any)?.publishedBy || 'System Administrator'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">Published At</span>
                  <span className="text-slate-800 font-semibold">{new Date(currentVersion.created_at).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3">Mathematical Configuration Preserved</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-xs block font-bold">Extraction</span>
                <span className="text-slate-800 font-bold uppercase">{currentVersion.extraction_method || 'PAF'}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-xs block font-bold">Rotation</span>
                <span className="text-slate-800 font-bold uppercase">{currentVersion.rotation_method || 'Varimax'}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-xs block font-bold">Factor Policy</span>
                <span className="text-slate-800 font-bold">
                  {currentVersion.factor_count === 0 ? 'Parallel Analysis' : `${currentVersion.factor_count} Factors`}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <span className="text-slate-400 text-xs block font-bold">Missing Policy</span>
                <span className="text-slate-800 font-bold capitalize">{currentVersion.missing_data_policy || 'Listwise'}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3">Frozen Mapped Variables ({currentVersion.items.length})</h3>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50">
              {currentVersion.items.map((item: any) => (
                <div key={item.variableName} className="p-3 bg-white flex justify-between items-center text-xs gap-4">
                  <div>
                    <span className="font-mono text-slate-800 font-bold block">{item.variableName}</span>
                    <span className="text-slate-500 block">{item.itemLabel}</span>
                  </div>
                  <div>
                    {item.reverse ? (
                      <span className="bg-orange-50 text-orange-700 border border-orange-100 px-2.5 py-0.5 rounded-full font-bold text-[10px]">Reversed (min: {item.min}, max: {item.max})</span>
                    ) : (
                      <span className="bg-slate-50 text-slate-600 border border-slate-100 px-2.5 py-0.5 rounded-full font-bold text-[10px]">Standard</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ----------------- VIEW 4: COMPLETED IMMUTABLE RESULT SET -----------------
  if (view === 'result' && currentResult) {
    const prov = currentResult.provenance_manifest || {};
    return (
      <div className="flex flex-col min-h-screen bg-slate-50">
        <header className="bg-slate-900 text-white sticky top-0 z-10 px-8 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                setView('list');
                setCurrentResult(null);
              }} 
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-400" />
                <span className="text-xs text-blue-400 uppercase tracking-wider font-bold">Immutable Result Set</span>
              </div>
              <h1 className="text-xl font-bold text-slate-100">Suite ID: {currentResult.id}</h1>
            </div>
          </div>
          <span className="text-xs bg-slate-800 text-slate-300 font-mono px-3 py-1.5 rounded-lg border border-slate-700">
            SHA256 Root Conf: {prov.fingerprint || 'Locked'}
          </span>
        </header>

        <div className="flex-1 overflow-y-auto p-8 max-w-6xl mx-auto w-full space-y-6">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>Synthetic Development Data — Not Real Participant Data</span>
          </div>

          {/* Lineage */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3">Lineage & Dataset Context</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
              <div>
                <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">Executed By</span>
                <span className="text-slate-800 font-bold">{prov.creator || 'Researcher'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">Execution Date</span>
                <span className="text-slate-800 font-bold">{new Date(currentResult.created_at).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">Target Dataset ID</span>
                <span className="font-mono text-slate-800 font-bold">{prov.datasetVersionId || 'Default Dataset'}</span>
              </div>
            </div>
          </div>

          {/* Core metrics */}
          <EfaReportView result={currentResult.results} />
        </div>
      </div>
    );
  }

  return null;
}

// ----------------- SUBCOMPONENT: INTERACTIVE SCREE & GRAPHICAL LOADINGS REPORT -----------------
function EfaReportView({ result }: { result: any }) {
  if (!result) return null;

  // Render a beautifully crafted interactive SVG Scree plot
  const eigenvalues = result.eigenvalues || [];
  const simulated = result.parallelAnalysis?.randomEigenvalues || [];
  
  // Plot parameters
  const width = 600;
  const height = 240;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const maxVal = Math.max(1.5, ...eigenvalues, ...simulated);
  
  const getX = (index: number) => {
    if (eigenvalues.length <= 1) return paddingLeft;
    const step = (width - paddingLeft - paddingRight) / (eigenvalues.length - 1);
    return paddingLeft + index * step;
  };

  const getY = (value: number) => {
    const scaleY = (height - paddingTop - paddingBottom) / maxVal;
    return height - paddingBottom - value * scaleY;
  };

  // Build SVG Paths
  const realPoints = eigenvalues.map((val: number, i: number) => `${getX(i)},${getY(val)}`).join(' ');
  const simulatedPoints = simulated.map((val: number, i: number) => `${getX(i)},${getY(val)}`).join(' ');

  const warnings = result.warnings || [];
  const diagnostics = result.diagnostics || [];

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Diagnostics / Warnings Banner */}
      {(warnings.length > 0 || diagnostics.length > 0) && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <Clipboard className="w-4 h-4 text-purple-600" /> Research Warnings & Diagnostics
          </h4>
          
          <div className="space-y-2">
            {warnings.map((w: string, i: number) => (
              <div key={i} className="text-xs bg-orange-50 border border-orange-100 text-orange-800 px-3 py-2 rounded-lg flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-orange-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
            {diagnostics.map((d: string, i: number) => (
              <div key={i} className="text-xs bg-purple-50 border border-purple-100 text-purple-800 px-3 py-2 rounded-lg flex items-start gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                <span>{d}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Primary stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Sample context */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Sample Statistics</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{result.analyzedN}</span>
            <span className="text-xs text-slate-500 font-bold">Cases Analyzed</span>
          </div>
          <p className="text-[10px] text-slate-400 font-semibold leading-normal">
            Original: {result.originalN} rows. Excluded: {result.excludedN} rows containing missing variables.
          </p>
        </div>

        {/* KMO Sampling Adequacy */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">KMO sampling adequacy</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {result.kmo?.overall !== null ? result.kmo.overall.toFixed(3) : 'N/A'}
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              result.kmo?.overall >= 0.8 ? 'bg-emerald-50 text-emerald-700' :
              result.kmo?.overall >= 0.6 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
            }`}>
              {result.kmo?.overall >= 0.8 ? 'Excellent' :
               result.kmo?.overall >= 0.6 ? 'Acceptable' : 'Unsuitable'}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-semibold leading-normal">
            Measures the degree of common variance among variables. Value &gt; 0.6 is acceptable.
          </p>
        </div>

        {/* Bartlett Sphericity */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Bartlett Sphericity</span>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-black text-slate-900">
              &chi;² = {result.bartlett?.chiSquare !== null ? result.bartlett.chiSquare.toFixed(2) : 'N/A'}
            </span>
            <span className="text-xs text-slate-500 font-bold">(df = {result.bartlett?.df})</span>
          </div>
          <p className="text-[10px] text-slate-400 font-semibold leading-normal">
            p-value: <span className="font-bold text-purple-700">{
              result.bartlett?.pValue === null ? 'N/A' :
              result.bartlett.pValue < 0.001 ? '< 0.001' : result.bartlett.pValue.toFixed(4)
            }</span>. Confirms correlations are significantly different from identity.
          </p>
        </div>

      </div>

      {/* Factor Retention Decision & Scree Plot */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h4 className="font-black text-slate-900 text-sm flex items-center gap-1.5 uppercase tracking-wide">
            <Cpu className="w-4 h-4 text-purple-600" /> Latent Factor Retention Plot
          </h4>
          <p className="text-slate-500 text-xs mt-0.5">
            Comparison of actual sample eigenvalues against simulated randomly generated eigenvalues (Horn's Parallel Analysis).
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Plot SVG Pane */}
          <div className="lg:col-span-7 flex justify-center">
            <div className="w-full max-w-[600px] overflow-x-auto bg-slate-50 p-4 rounded-xl border border-slate-200">
              <svg viewBox={`0 0 ${width} ${height}`} className="mx-auto w-full h-auto">
                {/* Horizontal grid lines */}
                {Array.from({ length: 5 }).map((_, i) => {
                  const val = (maxVal / 4) * i;
                  return (
                    <g key={i}>
                      <line 
                        x1={paddingLeft} 
                        y1={getY(val)} 
                        x2={width - paddingRight} 
                        y2={getY(val)} 
                        stroke="#e2e8f0" 
                        strokeWidth="1" 
                        strokeDasharray="4,4" 
                      />
                      <text 
                        x={paddingLeft - 8} 
                        y={getY(val) + 4} 
                        textAnchor="end" 
                        fontSize="10" 
                        fill="#94a3b8" 
                        fontFamily="monospace"
                      >
                        {val.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* Kaiser Limit (y = 1) */}
                <line 
                  x1={paddingLeft} 
                  y1={getY(1.0)} 
                  x2={width - paddingRight} 
                  y2={getY(1.0)} 
                  stroke="#ef4444" 
                  strokeWidth="1.5" 
                  strokeDasharray="2,2" 
                />
                <text 
                  x={width - paddingRight - 4} 
                  y={getY(1.0) - 4} 
                  textAnchor="end" 
                  fontSize="9" 
                  fill="#ef4444" 
                  fontWeight="bold"
                >
                  Kaiser Limit (&lambda;=1)
                </text>

                {/* Lines */}
                {eigenvalues.length > 1 && (
                  <>
                    <polyline points={simulatedPoints} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="5,5" />
                    <polyline points={realPoints} fill="none" stroke="#7c3aed" strokeWidth="3" />
                  </>
                )}

                {/* Points */}
                {eigenvalues.map((val: number, i: number) => (
                  <g key={i} className="group cursor-pointer">
                    <circle cx={getX(i)} cy={getY(val)} r="4.5" fill="#7c3aed" stroke="#fff" strokeWidth="1.5" />
                    {i < simulated.length && (
                      <circle cx={getX(i)} cy={getY(simulated[i])} r="3.5" fill="#94a3b8" />
                    )}
                    <text x={getX(i)} y={height - 8} textAnchor="middle" fontSize="10" fill="#64748b" fontWeight="bold">
                      F{i + 1}
                    </text>
                  </g>
                ))}
              </svg>
              
              <div className="flex justify-center gap-6 text-[10px] font-bold mt-2">
                <span className="flex items-center gap-1.5 text-purple-700">
                  <span className="w-3 h-1.5 bg-purple-600 rounded"></span> Actual Sample Eigenvalues
                </span>
                <span className="flex items-center gap-1.5 text-slate-500">
                  <span className="w-3 h-1.5 border-t-2 border-dashed border-slate-400"></span> Simulated PA Eigenvalues (30 reps)
                </span>
              </div>
            </div>
          </div>

          {/* Retention Stats Text Panel */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 bg-purple-50 rounded-xl border border-purple-100">
              <span className="text-[10px] font-black text-purple-500 uppercase tracking-wider block">Mathematical Consensus</span>
              <div className="mt-2 space-y-2 text-xs">
                <div className="flex justify-between font-bold">
                  <span className="text-slate-600">Parallel Analysis Suggests:</span>
                  <span className="text-purple-700">{result.parallelAnalysisRecommended} Factors</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span className="text-slate-600">Kaiser Rule (Eigenvalue &gt; 1):</span>
                  <span className="text-slate-700">{result.kaiserRecommended} Factors</span>
                </div>
              </div>
              <p className="text-[10px] text-purple-600 font-semibold leading-normal mt-3">
                Modern consensus heavily favors Horn's Parallel Analysis over the Kaiser Criterion, which frequently over-extracts factors.
              </p>
            </div>

            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-slate-50 text-[11px]">
              <div className="p-2.5 flex justify-between font-bold text-slate-400 uppercase tracking-wider text-[9px]">
                <span>Factor</span>
                <span>Actual &lambda;</span>
                <span>Simulated &lambda;</span>
                <span>Decision</span>
              </div>
              {eigenvalues.map((val: number, i: number) => {
                const simVal = simulated[i] || 0;
                const retain = val > simVal;
                return (
                  <div key={i} className="p-2.5 flex justify-between font-medium">
                    <span className="font-bold text-slate-700">Factor {i + 1}</span>
                    <span className="font-mono">{val.toFixed(3)}</span>
                    <span className="font-mono text-slate-400">{simVal.toFixed(3)}</span>
                    <span>
                      {retain ? (
                        <span className="bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded text-[9px] uppercase">Retain</span>
                      ) : (
                        <span className="bg-slate-200 text-slate-500 font-bold px-1.5 py-0.5 rounded text-[9px] uppercase">Discard</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* Factor Loadings Table Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="border-b border-slate-100 pb-4">
          <h4 className="font-black text-slate-900 text-sm flex items-center gap-1.5 uppercase tracking-wide">
            <Layers className="w-4 h-4 text-purple-600" /> Mapped Factor Loadings Matrix
          </h4>
          <p className="text-slate-500 text-xs mt-0.5">
            Displays factor loadings for each item. Absolute loadings &ge; 0.4 are highlighted as significant relationships.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <th className="px-4 py-3">Variable Identifier</th>
                <th className="px-4 py-3">Item Label</th>
                {result.factorVariance?.map((fv: any) => (
                  <th key={fv.factorIndex} className="px-4 py-3 text-center">Factor {fv.factorIndex}</th>
                ))}
                <th className="px-4 py-3 text-center">Communalities (h²)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.items?.map((varName: string, itemIdx: number) => {
                const rotatedLoadings = result.rotatedLoadings || [];
                const itemLoadings = rotatedLoadings[itemIdx] || [];
                const h2 = result.communalities?.[varName] || 0;

                return (
                  <tr key={varName} className="hover:bg-slate-50 text-slate-700">
                    <td className="px-4 py-3 font-mono text-xs text-slate-900 font-bold">{varName}</td>
                    <td className="px-4 py-3 truncate max-w-xs">{varName}</td>
                    {itemLoadings.map((loading: number, factorIdx: number) => {
                      const isSignificant = Math.abs(loading) >= 0.4;
                      return (
                        <td 
                          key={factorIdx} 
                          className={`px-4 py-3 text-center font-mono font-semibold text-sm ${
                            isSignificant ? 'text-purple-700 font-black bg-purple-50/50' : 'text-slate-400'
                          }`}
                        >
                          {loading >= 0 ? ` ${loading.toFixed(3)}` : loading.toFixed(3)}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-center font-mono text-slate-500 font-bold">{h2.toFixed(3)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Factor variance explained table */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* SS Loadings & Variance */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider border-b border-slate-100 pb-2">Variance Explained Statistics</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] font-medium text-slate-600">
              <thead>
                <tr className="text-slate-400 border-b border-slate-100">
                  <th className="pb-2">Factor</th>
                  <th className="pb-2 text-center">SS Loadings</th>
                  <th className="pb-2 text-center">% of Var</th>
                  <th className="pb-2 text-center">Cumulative %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.factorVariance?.map((fv: any) => (
                  <tr key={fv.factorIndex}>
                    <td className="py-2.5 font-bold">Factor {fv.factorIndex}</td>
                    <td className="py-2.5 text-center font-mono">{fv.ssLoadings.toFixed(3)}</td>
                    <td className="py-2.5 text-center font-mono">{(fv.varianceProportion * 100).toFixed(1)}%</td>
                    <td className="py-2.5 text-center font-mono">{(fv.cumulativeVarianceProportion * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Factor Correlations (If Oblimin/Promax Oblique chosen) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider border-b border-slate-100 pb-2">Factor Inter-Correlation Matrix</h4>
          {result.factorCorrelations && result.factorCorrelations.length > 1 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-medium text-slate-600">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100">
                    <th className="pb-2">Factor</th>
                    {result.factorVariance?.map((fv: any) => (
                      <th key={fv.factorIndex} className="pb-2 text-center">F{fv.factorIndex}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.factorCorrelations.map((row: number[], i: number) => (
                    <tr key={i}>
                      <td className="py-2.5 font-bold">Factor {i + 1}</td>
                      {row.map((val: number, j: number) => (
                        <td 
                          key={j} 
                          className={`py-2.5 text-center font-mono ${
                            i === j ? 'text-slate-400 font-semibold' : 'text-slate-900 font-bold'
                          }`}
                        >
                          {val.toFixed(3)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic pt-4">No inter-correlations. Orthogonal rotation assumes independent, uncorrelated factors.</p>
          )}
        </div>

      </div>

    </div>
  );
}
