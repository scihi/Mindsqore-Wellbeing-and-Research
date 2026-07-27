import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowLeft, RefreshCw, CheckCircle, AlertTriangle, Play, Save, 
  Plus, Trash2, BookOpen, Shield, Clipboard, Cpu, Layers, HelpCircle, FileText, ChevronRight
} from 'lucide-react';
import { psychometricAPI } from '../../../services/psychometricBackend';
import { LoadingScreen, EmptyState, ConfirmDialog, PromptDialog } from '../../../components/research/CoherenceUI';
import { apiCall } from '../../../services/researchBackend';

import { ExportButton } from '../ExportButton';

interface PsychometricsWorkspaceProps {
  projectId?: string;
  datasetVersionId?: string;  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success'|'error'|'info') => void;
}

export function PsychometricsWorkspace({ projectId, datasetVersionId, onBack, triggerNotification }: PsychometricsWorkspaceProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Lists
  const [drafts, setDrafts] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  
  // Reference data
  const [datasets, setDatasets] = useState<any[]>([]);
  const [compResults, setCompResults] = useState<any[]>([]);
  const [scoringVersions, setScoringVersions] = useState<any[]>([]);
  
  // Current view states
  const [view, setView] = useState<'list' | 'draft' | 'result' | 'version'>('list');
  const [currentDraft, setCurrentDraft] = useState<any>(null);
  const [currentVersion, setCurrentVersion] = useState<any>(null);
  const [currentResult, setCurrentResult] = useState<any>(null);
  
  // Modals & sub-state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newDraftName, setNewDraftName] = useState('New Psychometric Analysis');
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [selectedCompResultId, setSelectedCompResultId] = useState('');
  
  // Item entry state
  const [newItemVar, setNewItemVar] = useState('');
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemReverse, setNewItemReverse] = useState(false);
  const [newItemMin, setNewItemMin] = useState<number | ''>('');
  const [newItemMax, setNewItemMax] = useState<number | ''>('');
  
  // Import from Scoring state
  const [selectedScoringVerId, setSelectedScoringVerId] = useState('');
  const [selectedScoringSubscale, setSelectedScoringSubscale] = useState('');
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

  // Load scoring version details when selected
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
        psychometricAPI.getDrafts(projectId!),
        psychometricAPI.getVersions(projectId!),
        psychometricAPI.getResults(projectId!),
        psychometricAPI.getDatasets(projectId!),
        psychometricAPI.getComputationResults(projectId!).catch(() => []),
        // Try fetching scoring versions for the project to support item imports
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
      const res = await psychometricAPI.createDraft(projectId!, {
        name: newDraftName,
        datasetVersionId: selectedDatasetId,
        computationResultSetId: selectedCompResultId || null
      });
      
      await loadData();
      const newDraft = await psychometricAPI.getDraft(res.id);
      setCurrentDraft(newDraft);
      setTestResult(null);
      setTestError(null);
      setView('draft');
      setTab('items');
      setShowCreateModal(false);
      triggerNotification("Psychometric draft created", 'success');
    } catch (e: any) {
      triggerNotification(e.message || "Failed to create draft.", 'error');
    }
  };

  const updateDraftOnBackend = async (updatedDraft: any) => {
    try {
      await psychometricAPI.updateDraft(updatedDraft.id, {
        name: updatedDraft.name,
        description: updatedDraft.description,
        items: updatedDraft.items,
        missingDataPolicy: updatedDraft.missing_data_policy,
        reliabilityOptions: updatedDraft.reliability_options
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
      triggerNotification("Variable already exists in scale.", 'error');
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
      max: newItemReverse ? Number(newItemMax) : undefined
    };

    const updatedItems = [...currentDraft.items, newItem];
    updateDraftField('items', updatedItems);
    
    // Reset entry fields
    setNewItemVar('');
    setNewItemLabel('');
    setNewItemReverse(false);
    setNewItemMin('');
    setNewItemMax('');
  };

  const handleRemoveItem = (idx: number) => {
    const updated = currentDraft.items.filter((_: any, i: number) => i !== idx);
    updateDraftField('items', updated);
  };

  const handleImportScoringItems = () => {
    if (!scoringVerDetail || !selectedScoringSubscale) return;
    
    const itemsList = scoringVerDetail.itemMemberships[selectedScoringSubscale] || [];
    if (itemsList.length === 0) {
      triggerNotification("No items found in selected subscale.", 'error');
      return;
    }

    setShowImportConfirm(true);
  };

  const handleConfirmImport = () => {
    const itemsList = scoringVerDetail.itemMemberships[selectedScoringSubscale] || [];
    const imported = itemsList.map((varName: string) => {
      // Look up if reverse coded in scoring configuration
      const isReverse = !!scoringVerDetail.reverseCoding?.[varName];
      const bounds = scoringVerDetail.reverseCoding?.[varName];
      return {
        variableName: varName,
        itemLabel: varName,
        reverse: isReverse,
        min: isReverse && bounds ? bounds.min : undefined,
        max: isReverse && bounds ? bounds.max : undefined
      };
    });

    // Merge without duplicates
    const existingVars = new Set(currentDraft.items.map((it: any) => it.variableName));
    const merged = [...currentDraft.items];
    
    imported.forEach((it: any) => {
      if (!existingVars.has(it.variableName)) {
        merged.push(it);
      }
    });

    updateDraftField('items', merged);
    setShowImportSection(false);
    triggerNotification(`Imported ${imported.length} items`, 'success');
  };

  const handleDeleteDraft = (draftId: string) => {
    setShowDeleteConfirm({ isOpen: true, id: draftId });
  };

  const handleConfirmDelete = async () => {
    try {
      await psychometricAPI.deleteDraft(showDeleteConfirm.id);
      triggerNotification("Draft deleted", 'info');
      await loadData();
    } catch (e: any) {
      triggerNotification(e.message || "Failed to delete draft.", 'error');
    }
  };

  const handleRunTest = async () => {
    try {
      setTestError(null);
      setTestResult(null);
      
      if (currentDraft.items.length < 2) {
        setTestError("Classical Test Theory requires at least two items to perform scale and reliability analyses.");
        return;
      }

      const res = await psychometricAPI.testDraft(currentDraft.id);
      setTestResult(res.result);
    } catch (e: any) {
      setTestError(e.message || "Analysis preview failed due to validation or data compatibility errors.");
    }
  };

  const handlePublish = () => {
    setShowPublishConfirm(true);
  };

  const handleConfirmPublish = async () => {
    try {
      setLoading(true);
      await psychometricAPI.publishDraft(currentDraft.id);
      triggerNotification("Published successfully", 'success');
      await loadData();
      setView('list');
      setCurrentDraft(null);
    } catch (e: any) {
      triggerNotification(e.message || "Failed to publish version.", 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRunVersion = async (versionId: string) => {
    try {
      setLoading(true);
      const res = await psychometricAPI.runVersion(versionId);
      triggerNotification("Execution completed", 'success');
      await loadData();
      const resultObj = await psychometricAPI.getResult(res.id);
      setCurrentResult(resultObj);
      setView('result');
    } catch (e: any) {
      triggerNotification(e.message || "Execution run failed.", 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleViewVersion = (version: any) => {
    setCurrentVersion(version);
    setView('version');
  };

  const handleViewResult = (result: any) => {
    setCurrentResult(result);
    setView('result');
  };

  const getDatasetName = (id: string) => {
    const ds = datasets.find(d => d.id === id);
    return ds ? ds.name : id;
  };

  const getCompResultsName = (id: string) => {
    const cr = compResults.find(c => c.id === id);
    return cr ? cr.name : id;
  };

  if (loading && view === 'list') {
    return <LoadingScreen message="Loading Psychometric Workspace..." submessage="Preparing Classical Test Theory engines and scale diagnostics." />;
  }

  if (error) {
    return (
      <div className="p-8 max-w-4xl mx-auto bg-red-50 border border-red-200 rounded-2xl flex items-start gap-4">
        <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
        <div>
          <h3 className="font-bold text-red-900 mb-1">Failed to Load Psychometrics Workspace</h3>
          <p className="text-red-700 text-sm mb-4">{error}</p>
          <button onClick={onBack} className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold text-sm hover:bg-red-700">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // ----------------- VIEW 1: DRAFT EDIT OR PREVIEW -----------------
  if (view === 'draft' && currentDraft) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50">
        <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-10 px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={async () => {
                await loadData();
                setView('list');
                setCurrentDraft(null);
              }} 
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-400" />
                <span className="text-xs text-purple-400 uppercase tracking-wider font-bold">Configuring Psychometric Scale</span>
              </div>
              <h1 className="text-xl font-bold text-slate-100">{currentDraft.name}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRunTest}
              className="px-4 py-2 bg-slate-800 text-slate-200 rounded-lg font-bold text-sm hover:bg-slate-700 hover:text-white transition flex items-center gap-2"
            >
              <Play className="w-4 h-4 text-green-400" /> Run Scale Test
            </button>

            <button
              onClick={handlePublish}
              disabled={currentDraft.items.length < 2}
              className={`px-5 py-2 rounded-lg font-bold text-sm transition flex items-center gap-2 shadow-sm ${
                currentDraft.items.length < 2 
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                  : 'bg-purple-600 hover:bg-purple-700 text-white'
              }`}
            >
              <Save className="w-4 h-4" /> Publish Configuration Version
            </button>
          </div>
        </header>

        <div className="bg-white border-b border-slate-200 px-8 flex gap-8">
          <button 
            onClick={() => setTab('details')} 
            className={`py-4 text-sm font-bold border-b-2 transition ${tab === 'details' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            1. Basic Settings
          </button>
          <button 
            onClick={() => setTab('items')} 
            className={`py-4 text-sm font-bold border-b-2 transition ${tab === 'items' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            2. Scale Items ({currentDraft.items?.length || 0})
          </button>
          <button 
            onClick={() => {
              setTab('preview');
              handleRunTest();
            }} 
            className={`py-4 text-sm font-bold border-b-2 transition ${tab === 'preview' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            3. Preview & Diagnostics
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 max-w-6xl mx-auto w-full space-y-6">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>Synthetic Development Data — Not Real Participant Data</span>
          </div>

          {tab === 'details' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3">Scale Configuration Info</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Analysis Name</label>
                    <input 
                      type="text" 
                      value={currentDraft.name} 
                      onChange={e => updateDraftField('name', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500" 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Missing Data Policy</label>
                    <select 
                      value={currentDraft.missing_data_policy || 'listwise'}
                      onChange={e => updateDraftField('missing_data_policy', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    >
                      <option value="listwise">Listwise Deletion (Standard CTT)</option>
                      <option value="pairwise">Pairwise Deletion (Inter-item Matrices only)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Description</label>
                  <textarea 
                    value={currentDraft.description || ''} 
                    onChange={e => updateDraftField('description', e.target.value)}
                    rows={3}
                    placeholder="Provide a research description detailing the purpose, scale components, and theoretical motivation..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm" 
                  />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3">Source Dataset bindings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div>
                    <span className="text-slate-400 block mb-1">Dataset Version Selected:</span>
                    <strong className="text-slate-800 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 block truncate">
                      {getDatasetName(currentDraft.dataset_version_id)}
                    </strong>
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-1">Computation Result Set (Optional):</span>
                    <strong className="text-slate-800 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 block truncate">
                      {currentDraft.computation_result_set_id ? getCompResultsName(currentDraft.computation_result_set_id) : "None Bound"}
                    </strong>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-2 italic">
                  Note: Source bindings are frozen upon publishing configuration versions to ensure fully reproducible computation pipelines.
                </p>
              </div>
            </motion.div>
          )}

          {tab === 'items' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              {/* Scale Items List */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900">Configured Scale Items ({currentDraft.items?.length || 0})</h3>
                  <button 
                    onClick={() => setShowImportSection(!showImportSection)}
                    className="text-xs text-purple-600 hover:text-purple-800 font-bold flex items-center gap-1.5 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition"
                  >
                    <Layers className="w-3.5 h-3.5" /> Import Items from Scoring Configuration
                  </button>
                </div>

                {/* Import section */}
                {showImportSection && (
                  <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-xl space-y-4">
                    <h4 className="font-bold text-purple-900 text-sm flex items-center gap-1.5">
                      <Layers className="w-4 h-4" /> Import from Scoring Configuration
                    </h4>
                    <p className="text-xs text-purple-700">
                      Import scale items directly from an existing subscale inside a published Scoring Configuration Version.
                    </p>
                    <div className="bg-purple-100 border-l-4 border-purple-500 text-purple-900 p-2.5 rounded-r-lg text-xs font-semibold">
                      Imported item membership must be reviewed and confirmed before psychometric analysis. This action copies items into draft configurations and does not establish a pre-validated subscale.
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-purple-700 mb-1">1. Scoring Configuration Version</label>
                        <select
                          value={selectedScoringVerId}
                          onChange={e => setSelectedScoringVerId(e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-sm focus:outline-none"
                        >
                          <option value="">-- Select published scoring config --</option>
                          {scoringVersions.map(sv => (
                            <option key={sv.id} value={sv.id}>{sv.name} (v{sv.version_number})</option>
                          ))}
                        </select>
                      </div>

                      {scoringVerDetail && (
                        <div>
                          <label className="block text-xs font-bold text-purple-700 mb-1">2. Select Scale/Subscale</label>
                          <select
                            value={selectedScoringSubscale}
                            onChange={e => setSelectedScoringSubscale(e.target.value)}
                            className="w-full px-3 py-1.5 bg-white border border-purple-200 rounded-lg text-sm focus:outline-none"
                          >
                            {Object.keys(scoringVerDetail.itemMemberships || {}).map(sub => (
                              <option key={sub} value={sub}>{sub} ({scoringVerDetail.itemMemberships[sub]?.length || 0} items)</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 justify-end mt-2">
                      <button 
                        onClick={() => setShowImportSection(false)}
                        className="px-3 py-1.5 text-xs font-bold text-purple-700 hover:bg-purple-100 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={handleImportScoringItems}
                        disabled={!selectedScoringSubscale}
                        className="px-4 py-1.5 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white rounded-lg shadow-sm disabled:opacity-50"
                      >
                        Confirm Import
                      </button>
                    </div>
                  </div>
                )}

                {currentDraft.items?.length === 0 ? (
                  <div className="text-center p-8 border border-dashed border-slate-200 rounded-xl">
                    <p className="text-slate-400 text-sm mb-1">No variables have been mapped to this scale configuration yet.</p>
                    <p className="text-slate-400 text-xs">Add variables manually below or import from an existing Scoring Configuration.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs uppercase tracking-wider">
                          <th className="px-4 py-2.5">Variable Name</th>
                          <th className="px-4 py-2.5">Item/Scale Label</th>
                          <th className="px-4 py-2.5 text-center">Direction</th>
                          <th className="px-4 py-2.5 text-center">Reverse Bounds</th>
                          <th className="px-4 py-2.5 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {currentDraft.items.map((item: any, idx: number) => (
                          <tr key={item.variableName} className="hover:bg-slate-50 text-slate-700">
                            <td className="px-4 py-2.5 font-mono text-xs text-slate-800">{item.variableName}</td>
                            <td className="px-4 py-2.5 font-medium">{item.itemLabel}</td>
                            <td className="px-4 py-2.5 text-center">
                              {item.reverse ? (
                                <span className="bg-orange-50 text-orange-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-orange-200">Reversed</span>
                              ) : (
                                <span className="bg-slate-50 text-slate-600 px-2.5 py-0.5 rounded-full text-xs font-bold border border-slate-200">Standard</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 text-center text-xs font-semibold text-slate-500">
                              {item.reverse ? `[${item.min}, ${item.max}]` : "—"}
                            </td>
                            <td className="px-4 py-2.5 text-center">
                              <button 
                                onClick={() => handleRemoveItem(idx)} 
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Add New Item Entry */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-1.5">
                  <Plus className="w-5 h-5 text-purple-600" /> Map New Variable
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Variable Identifier</label>
                    <input 
                      type="text" 
                      placeholder="e.g. q1_workplace_satisfaction" 
                      value={newItemVar} 
                      onChange={e => setNewItemVar(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm" 
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Aesthetic Item Label</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Q1: I feel satisfied at work" 
                      value={newItemLabel} 
                      onChange={e => setNewItemLabel(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm" 
                    />
                  </div>

                  <div className="flex flex-col justify-center">
                    <label className="flex items-center gap-2 cursor-pointer mt-5">
                      <input 
                        type="checkbox" 
                        checked={newItemReverse} 
                        onChange={e => setNewItemReverse(e.target.checked)}
                        className="w-4 h-4 text-purple-600 border-slate-300 rounded focus:ring-purple-500" 
                      />
                      <span className="text-sm font-semibold text-slate-700 select-none">Reverse Code Item</span>
                    </label>
                  </div>
                </div>

                {newItemReverse && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }} 
                    animate={{ opacity: 1, height: 'auto' }} 
                    className="p-4 bg-orange-50 border border-orange-200 rounded-xl grid grid-cols-2 gap-4"
                  >
                    <div>
                      <label className="block text-xs font-bold text-orange-700 mb-1">Theoretical Minimum Score</label>
                      <input 
                        type="number" 
                        placeholder="e.g. 1" 
                        value={newItemMin} 
                        onChange={e => setNewItemMin(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-3 py-1.5 bg-white border border-orange-300 text-orange-900 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-orange-700 mb-1">Theoretical Maximum Score</label>
                      <input 
                        type="number" 
                        placeholder="e.g. 5" 
                        value={newItemMax} 
                        onChange={e => setNewItemMax(e.target.value === '' ? '' : Number(e.target.value))}
                        className="w-full px-3 py-1.5 bg-white border border-orange-300 text-orange-900 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500" 
                      />
                    </div>
                  </motion.div>
                )}

                <div className="flex justify-end pt-2">
                  <button 
                    onClick={handleAddItem}
                    className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-sm shadow transition"
                  >
                    Add Variable to Scale
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {tab === 'preview' && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div>
                  <h3 className="font-bold text-slate-900">Psychometric Preview & Diagnostics</h3>
                  <p className="text-slate-500 text-sm">Review item distributions and reliability statistics prior to freeze publishing.</p>
                </div>
                <button 
                  onClick={handleRunTest}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm rounded-lg shadow-sm transition flex items-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" /> Recalculate Statistics
                </button>
              </div>

              {testError && (
                <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm flex gap-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0 text-red-600" />
                  <div>
                    <span className="font-bold">Test Run Refused: </span>
                    {testError}
                  </div>
                </div>
              )}

              {testResult && <PsychometricReportView result={testResult} />}
            </motion.div>
          )}
        </div>
      </div>
    );
  }

  // ----------------- VIEW 2: IMMUTABLE VERSION DETAILED SPEC -----------------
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
                <Shield className="w-4 h-4 text-green-400" />
                <span className="text-xs text-green-400 uppercase tracking-wider font-bold">Published Version</span>
              </div>
              <h1 className="text-xl font-bold text-slate-100">{currentVersion.name}</h1>
            </div>
          </div>

          <button
            onClick={() => handleRunVersion(currentVersion.id)}
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-sm shadow-md transition flex items-center gap-2"
          >
            <Play className="w-4 h-4" /> Execute Run Report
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
                  <span className="font-mono text-slate-800">{currentVersion.id}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">SHA-256 Fingerprint</span>
                  <span className="font-mono text-slate-800 break-all">{currentVersion.fingerprint}</span>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">Published By</span>
                  <span className="font-medium text-slate-800">{currentVersion.provenance_manifest?.publishedBy || "System Admin"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-xs uppercase tracking-wider font-bold">Published At</span>
                  <span className="text-slate-800">{new Date(currentVersion.created_at).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3">Immutable Configuration Scope</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
              <div>
                <span className="text-slate-400 block text-xs font-semibold mb-0.5">Dataset Bound:</span>
                <span className="font-bold text-slate-800">{getDatasetName(currentVersion.dataset_version_id)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-xs font-semibold mb-0.5">Computation Bound:</span>
                <span className="font-bold text-slate-800">{currentVersion.computation_result_set_id ? getCompResultsName(currentVersion.computation_result_set_id) : "None Bound"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-xs font-semibold mb-0.5">Missing Data Policy:</span>
                <span className="font-bold text-slate-800 uppercase">{currentVersion.missing_data_policy}</span>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-xs uppercase">
                    <th className="px-4 py-2">Variable Name</th>
                    <th className="px-4 py-2">Label</th>
                    <th className="px-4 py-2 text-center">Direction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150">
                  {currentVersion.items?.map((item: any) => (
                    <tr key={item.variableName} className="text-slate-700">
                      <td className="px-4 py-2.5 font-mono text-xs">{item.variableName}</td>
                      <td className="px-4 py-2.5 font-medium">{item.itemLabel}</td>
                      <td className="px-4 py-2.5 text-center">
                        {item.reverse ? (
                          <span className="bg-orange-50 text-orange-700 text-xs px-2.5 py-0.5 rounded-full font-bold border border-orange-200">Reversed [{item.min}, {item.max}]</span>
                        ) : (
                          <span className="bg-slate-50 text-slate-600 text-xs px-2.5 py-0.5 rounded-full font-bold border border-slate-200">Standard</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ----------------- VIEW 3: IMMUTABLE STATISTICAL RUN REPORT -----------------
  if (view === 'result' && currentResult) {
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
                <Clipboard className="w-4 h-4 text-purple-400" />
                <span className="text-xs text-purple-400 uppercase tracking-wider font-bold">Immutable Statistical Run Report</span>
              </div>
              <h1 className="text-xl font-bold text-slate-100">Report ID: {currentResult.id}</h1>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold text-slate-400 bg-slate-850 px-4 py-2 rounded-xl">
            <div>
              <span className="block text-slate-500">EXECUTED BY</span>
              <span className="text-slate-200">{currentResult.provenance_manifest?.creator || "Researcher"}</span>
            </div>
            <div className="w-px h-6 bg-slate-700" />
            <div>
              <span className="block text-slate-500">RUN DATE</span>
              <span className="text-slate-200">{new Date(currentResult.created_at).toLocaleString()}</span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 max-w-6xl mx-auto w-full space-y-6">
          <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>Synthetic Development Data — Not Real Participant Data</span>
          </div>

          {/* Provenance Banner */}
          <div className="p-4 bg-slate-800 text-slate-300 rounded-2xl border border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-4 text-sm shadow">
            <div className="flex items-center gap-2.5">
              <Shield className="w-5 h-5 text-green-400" />
              <div>
                <span className="text-white font-bold block">Provenance Lineage Guaranteed</span>
                <span className="text-xs text-slate-400">Cryptographic hash: <span className="font-mono text-slate-300">{currentResult.provenance_manifest?.fingerprint || "None"}</span></span>
              </div>
            </div>

            <div className="text-xs text-slate-400 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700 space-y-0.5">
              <div>Dataset bind ID: <span className="font-mono text-slate-200">{currentResult.dataset_version_id}</span></div>
              {currentResult.computation_result_set_id && (
                <div>Computation bind ID: <span className="font-mono text-slate-200">{currentResult.computation_result_set_id}</span></div>
              )}
            </div>
          </div>

          <PsychometricReportView result={currentResult.results} />
        </div>
      </div>
    );
  }

  // ----------------- VIEW 4: MAIN DASHBOARD LISTS -----------------
  return (
    <div className="max-w-6xl mx-auto space-y-8 p-6">
      {/* Dialogs */}
      <ConfirmDialog
        isOpen={showDeleteConfirm.isOpen}
        onClose={() => setShowDeleteConfirm({ isOpen: false, id: '' })}
        onConfirm={handleConfirmDelete}
        title="Delete Psychometric Draft"
        message="Are you sure you want to delete this psychometric draft? This action is irreversible."
        confirmLabel="Delete"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={showPublishConfirm}
        onClose={() => setShowPublishConfirm(false)}
        onConfirm={handleConfirmPublish}
        title="Publish Psychometric Version"
        message="Finalize this draft into an immutable psychometric configuration version. You will no longer be able to edit this specific draft once published."
        confirmLabel="Publish"
      />

      <ConfirmDialog
        isOpen={showImportConfirm}
        onClose={() => setShowImportConfirm(false)}
        onConfirm={handleConfirmImport}
        title="Import Scale Items"
        message={`Imported item membership must be reviewed and confirmed before psychometric analysis. Proceed with importing items from Scoring Configuration?`}
        confirmLabel="Import"
      />

      {/* Head banner */}
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-purple-600" />
            <span className="text-purple-600 text-xs font-extrabold uppercase tracking-widest">Psychometric Engine • Stage 8A</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Psychometrics, Reliability & Classical Test Theory</h2>
          <div className="my-2.5 inline-flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-full text-xs font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
            <span>Synthetic Development Data — Not Real Participant Data</span>
          </div>
          <p className="text-slate-500 text-sm max-w-2xl">
            Evaluate scale item quality using classical indicators. Map items explicitly, detect reverse scoring bounds, configure missing data policies, and export immutable reports with guaranteed lineage.
          </p>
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
            className="px-5 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-sm transition shadow-sm flex items-center gap-2 self-start md:self-auto"
          >
            <Plus className="w-4 h-4" /> Create Psychometric Scale
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Draft Configurations */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileText className="w-5 h-5 text-orange-500" /> Active Draft Configurations
            </h3>

            {drafts.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm italic">
                No active draft configurations. Create one above to get started.
              </div>
            ) : (
              <div className="space-y-3">
                {drafts.map(d => (
                  <div key={d.id} className="p-4 border border-slate-200 hover:border-purple-300 hover:bg-purple-50/20 rounded-xl transition flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-900 text-sm">{d.name}</h4>
                      <p className="text-slate-400 text-xs truncate max-w-md">Mapped Dataset: {getDatasetName(d.dataset_version_id)}</p>
                      <span className="text-slate-400 text-xs block">Items mapped: {d.items?.length || 0}</span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button 
                        onClick={() => {
                          setCurrentDraft(d);
                          setTestResult(null);
                          setTestError(null);
                          setView('draft');
                          setTab('items');
                        }}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition"
                      >
                        Edit / Configuration
                      </button>
                      <button 
                        onClick={() => handleDeleteDraft(d.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Immutable Published Versions */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Shield className="w-5 h-5 text-green-500" /> Immutable Configurations Versions
            </h3>

            {versions.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm italic">
                No published configurations versions exist. Finalize a draft to freeze it as a version.
              </div>
            ) : (
              <div className="space-y-3">
                {versions.map(v => (
                  <div key={v.id} className="p-4 border border-slate-200 hover:border-green-300 hover:bg-green-50/20 rounded-xl transition flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-green-50 text-green-700 border border-green-200 text-[10px] font-bold px-1.5 py-0.5 rounded-full">v{v.version_number}</span>
                        <h4 className="font-bold text-slate-900 text-sm">{v.name}</h4>
                      </div>
                      <p className="text-slate-400 text-xs">Fingerprint: <span className="font-mono">{v.fingerprint}</span></p>
                      <span className="text-slate-400 text-xs block">Items count: {v.items?.length || 0} • Policy: <span className="uppercase">{v.missing_data_policy}</span></span>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button 
                        onClick={() => handleViewVersion(v)}
                        className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs rounded-lg transition"
                      >
                        View Spec
                      </button>
                      <button 
                        onClick={() => handleRunVersion(v.id)}
                        className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" /> Execute Run
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Analysis Saved Reports */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm self-start">
          <h3 className="font-bold text-slate-900 text-lg mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Clipboard className="w-5 h-5 text-purple-500" /> Saved Report History
          </h3>

          {results.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-sm italic">
              No analyses executed yet. Select a version and run it to produce static mathematical reports.
            </div>
          ) : (
            <div className="space-y-3">
              {results.map(r => (
                <div key={r.id} className="p-3.5 border border-slate-100 hover:bg-slate-50 rounded-xl transition space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded font-mono font-bold block mb-1 w-fit">{r.id}</span>
                      <strong className="text-xs text-slate-800 font-bold block truncate max-w-[140px]">{r.results?.itemsCount} Scale Items</strong>
                    </div>

                    <button 
                      onClick={() => handleViewResult(r)}
                      className="text-purple-600 hover:text-purple-800 font-bold text-xs flex items-center gap-1"
                    >
                      Report <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-[10px] text-slate-400">
                    <span>N = {r.cases_analyzed}</span>
                    <span>•</span>
                    <span>α = {r.results?.cronbachAlpha !== null ? r.results?.cronbachAlpha?.toFixed(3) : "—"}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal - Create Psychometric Configuration Draft */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-xl overflow-hidden p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2 border-b border-slate-100 pb-3">
              <Plus className="w-5 h-5 text-purple-600" /> Build Psychometric Scale
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Configuration Name</label>
                <input 
                  type="text" 
                  value={newDraftName} 
                  onChange={e => setNewDraftName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Source Dataset Version</label>
                <select 
                  value={selectedDatasetId} 
                  onChange={e => setSelectedDatasetId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                >
                  <option value="">-- Choose Frozen Dataset --</option>
                  {datasets.map(ds => (
                    <option key={ds.id} value={ds.id}>{ds.name} (v{ds.version_number})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Computation Result Set (Optional)</label>
                <select 
                  value={selectedCompResultId} 
                  onChange={e => setSelectedCompResultId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                >
                  <option value="">-- No computation results bound --</option>
                  {compResults.map(cr => (
                    <option key={cr.id} value={cr.id}>{cr.name} ({new Date(cr.created_at).toLocaleDateString()})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button 
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-slate-500 hover:text-slate-700 text-sm font-bold"
              >
                Cancel
              </button>
              <button 
                onClick={handleCreateDraft}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm rounded-lg shadow-sm"
              >
                Initialize Draft Configuration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Renders the detailed psychometric analysis results in a polished, highly readable statistical dashboard.
 */
function PsychometricReportView({ result }: { result: any }) {
  if (!result) return null;

  return (
    <div className="space-y-6">
      {/* Overview badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-sm text-center">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">Cronbach's Alpha</span>
          <span className="text-3xl font-extrabold text-slate-800 block">
            {result.cronbachAlpha !== null ? result.cronbachAlpha.toFixed(3) : "—"}
          </span>
          <span className="text-[10px] text-slate-500 font-semibold block mt-1">
            {result.cronbachAlpha !== null ? "Point Estimate Available" : "Insufficient Data"}
          </span>
        </div>

        <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-sm text-center">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">Standardized Alpha</span>
          <span className="text-3xl font-extrabold text-slate-800 block">
            {result.standardizedAlpha !== null ? result.standardizedAlpha.toFixed(3) : "N/A"}
          </span>
          <span className="text-[10px] text-slate-400 font-semibold block mt-1">Based on correlation matrix</span>
        </div>

        <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-sm text-center">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">McDonald's Omega (ω)</span>
          <span className="text-sm font-bold text-slate-400 block mt-2 mb-1">Deferred to Stage 8B</span>
          <span className="text-[9px] text-slate-400 leading-tight block">
            McDonald's omega deferred to Stage 8B because a defensible implementation depends on factor-model architecture not yet implemented.
          </span>
        </div>

        <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-sm text-center">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">Mapped Items Count</span>
          <span className="text-3xl font-extrabold text-purple-600 block">{result.itemsCount}</span>
          <span className="text-[10px] text-slate-400 font-semibold block mt-1">Explicitly mapped variables</span>
        </div>

        <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-sm text-center">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block mb-1">Analyzed Cases</span>
          <span className="text-3xl font-extrabold text-slate-800 block">{result.analyzedN}</span>
          <span className="text-[10px] text-slate-400 font-semibold block mt-1">Excluded listwise: {result.excludedN} cases</span>
        </div>
      </div>

      {/* Warnings & Diagnostics */}
      {result.warnings?.length > 0 || result.diagnostics?.length > 0 ? (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2.5 flex items-center gap-1.5">
            <AlertTriangle className="w-5 h-5 text-amber-500" /> Psychometric Diagnostics & Warnings
          </h4>

          <div className="space-y-2 text-sm">
            {result.warnings?.map((warn: string, idx: number) => (
              <div key={idx} className="p-2.5 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
                <span>{warn}</span>
              </div>
            ))}
            {result.diagnostics?.map((diag: string, idx: number) => (
              <div key={idx} className="p-2.5 bg-blue-50 border border-blue-200 text-blue-800 rounded-lg flex items-start gap-2 font-medium">
                <CheckCircle className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                <span>{diag}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Item Descriptives */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2.5">Item Descriptive Statistics</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-xs uppercase tracking-wider">
                <th className="px-4 py-2.5">Variable</th>
                <th className="px-4 py-2.5 text-center">N (Valid)</th>
                <th className="px-4 py-2.5 text-center">N (Miss)</th>
                <th className="px-4 py-2.5 text-center">Mean</th>
                <th className="px-4 py-2.5 text-center">Median</th>
                <th className="px-4 py-2.5 text-center">SD</th>
                <th className="px-4 py-2.5 text-center">Variance</th>
                <th className="px-4 py-2.5 text-center">Floor Concentration</th>
                <th className="px-4 py-2.5 text-center">Ceiling Concentration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150">
              {result.itemStats?.map((s: any) => (
                <tr key={s.variableName} className="hover:bg-slate-50 text-slate-700">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-950 font-bold">{s.variableName}</td>
                  <td className="px-4 py-2.5 text-center">{s.validN}</td>
                  <td className="px-4 py-2.5 text-center">{s.missingN}</td>
                  <td className="px-4 py-2.5 text-center font-semibold">{s.mean !== null ? s.mean.toFixed(3) : "—"}</td>
                  <td className="px-4 py-2.5 text-center">{s.median !== null ? s.median.toFixed(1) : "—"}</td>
                  <td className="px-4 py-2.5 text-center">{s.sd !== null ? s.sd.toFixed(3) : "—"}</td>
                  <td className="px-4 py-2.5 text-center">{s.variance !== null ? s.variance.toFixed(3) : "—"}</td>
                  <td className="px-4 py-2.5 text-center text-xs">
                    {s.floorProportion !== null ? `${(s.floorProportion * 100).toFixed(1)}%` : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-center text-xs">
                    {s.ceilingProportion !== null ? `${(s.ceilingProportion * 100).toFixed(1)}%` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Item-Total Statistics & Cronbach if deleted */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2.5">Item-Total Reliability Statistics</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-xs uppercase tracking-wider">
                <th className="px-4 py-2.5">Variable Identifier</th>
                <th className="px-4 py-2.5 text-center">Raw Item-Total Correlation</th>
                <th className="px-4 py-2.5 text-center">Corrected Item-Total Correlation</th>
                <th className="px-4 py-2.5 text-center">Cronbach's Alpha if Item Deleted</th>
                <th className="px-4 py-2.5 text-center">Alpha Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150">
              {result.itemTotalResults?.map((r: any) => (
                <tr key={r.variableName} className="hover:bg-slate-50 text-slate-700">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-950 font-bold">{r.variableName}</td>
                  <td className="px-4 py-2.5 text-center font-medium">
                    {r.rawCorrelation !== null ? r.rawCorrelation.toFixed(3) : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-center font-bold text-purple-700">
                    {r.correctedCorrelation !== null ? r.correctedCorrelation.toFixed(3) : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-center font-semibold">
                    {r.alphaIfDeleted !== null ? r.alphaIfDeleted.toFixed(3) : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    {r.alphaIfDeletedChange !== null ? (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full border bg-slate-50 text-slate-700 border-slate-200">
                        {r.alphaIfDeletedChange > 0 ? '+' : ''}{r.alphaIfDeletedChange.toFixed(3)}
                      </span>
                    ) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inter-Item Correlation Matrix */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h4 className="font-bold text-slate-900 border-b border-slate-100 pb-2.5">Inter-Item Pearson Correlation Matrix</h4>
        <div className="overflow-x-auto">
          <table className="text-left text-sm border-collapse border border-slate-200">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold text-xs uppercase">
                <th className="px-3 py-2 border border-slate-200">Item</th>
                {result.itemStats?.map((s: any) => (
                  <th key={s.variableName} className="px-3 py-2 border border-slate-200 font-mono text-xs">{s.variableName}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150">
              {result.correlationMatrix?.map((row: any[], rIdx: number) => (
                <tr key={rIdx}>
                  <td className="px-3 py-2 bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 font-bold">
                    {result.itemStats?.[rIdx]?.variableName}
                  </td>
                  {row.map((val: any, cIdx: number) => {
                    const isSelf = rIdx === cIdx;
                    let bgColor = "bg-white";
                    let textColor = "text-slate-800";
                    
                    if (isSelf) {
                      bgColor = "bg-slate-100";
                      textColor = "text-slate-400";
                    } else if (val !== null) {
                      const abs = Math.abs(val);
                      if (abs > 0.6) {
                        bgColor = "bg-purple-50";
                        textColor = "text-purple-800 font-semibold";
                      } else if (abs > 0.4) {
                        bgColor = "bg-purple-50/40";
                        textColor = "text-purple-700";
                      } else if (abs < 0.2) {
                        bgColor = "bg-slate-50/40";
                        textColor = "text-slate-500";
                      }
                    }

                    return (
                      <td key={cIdx} className={`px-3 py-2 border border-slate-200 text-center ${bgColor} ${textColor}`}>
                        {val !== null ? val.toFixed(3) : "—"}
                        {result.pairwiseNMatrix && !isSelf && (
                          <span className="block text-[9px] text-slate-400">n={result.pairwiseNMatrix[rIdx][cIdx]}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
