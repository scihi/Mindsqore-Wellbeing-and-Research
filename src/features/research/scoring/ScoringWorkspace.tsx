import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Play, CheckCircle, Database, FileSpreadsheet, Lock, Beaker, FileCode, Plus, Search, Trash2, Edit3, Settings, AlertCircle } from 'lucide-react';
import { scoringService } from '../../../services/scoringService';
import { datasetService } from '../../../services/researchBackend';
import { apiCall } from '../../../services/researchBackend';
import { LoadingScreen, EmptyState, ConfirmDialog, PromptDialog } from '../../../components/research/CoherenceUI';
import { ScoringVisualizer } from '../../../components/research/ScoringVisualizer';

interface ScoringWorkspaceProps {
  projectId: string;
  onBack: () => void;
  currentUser: any;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ScoringWorkspace({ projectId, onBack, currentUser, triggerNotification }: ScoringWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<'drafts' | 'versions' | 'results'>('drafts');
  
  const [drafts, setDrafts] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [datasetVersions, setDatasetVersions] = useState<any[]>([]);
  const [instrumentVersions, setInstrumentVersions] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  
  const [editingDraft, setEditingDraft] = useState<any>(null);
  const [instrumentDict, setInstrumentDict] = useState<any[]>([]);
  
  const [testCases, setTestCases] = useState<any[]>([]);
  const [testResults, setTestResults] = useState<any>(null);
  
  const [selectedVersion, setSelectedVersion] = useState<any>(null);
  const [selectedResult, setSelectedResult] = useState<any>(null);
  const [datasetCases, setDatasetCases] = useState<any[]>([]);
  
  const [computeDatasetId, setComputeDatasetId] = useState('');
  
  // Dialog States
  const [showCreatePrompt, setShowCreatePrompt] = useState(false);
  const [showAddOutputPrompt, setShowAddOutputPrompt] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [newDraftName, setNewDraftName] = useState('');
  const [selectedIvId, setSelectedIvId] = useState('');
  
  useEffect(() => {
    loadInitialData();
  }, [projectId]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [d, v, r, dv, pubs] = await Promise.all([
        scoringService.listDrafts(projectId),
        scoringService.listVersions(projectId),
        scoringService.listResults(projectId),
        datasetService.listVersions(projectId),
        apiCall<any[]>(`/api/research/publications?projectId=${projectId}`)
      ]);
      setDrafts(d);
      setVersions(v);
      setResults(r);
      setDatasetVersions(dv);
      
      // Fetch instruments and then their versions
      const insts = await apiCall<any[]>(`/api/research/instruments?projectId=${projectId}`);
      const instVersions: any[] = [];
      for (const inst of insts) {
        try {
          const vers = await apiCall<any[]>(`/api/research/instruments/${inst.id}/versions`);
          instVersions.push(...vers);
        } catch (err) {
          console.error("Failed to load versions for instrument", inst.id, err);
        }
      }
      setInstrumentVersions(instVersions);
    } catch (err: any) {
      triggerNotification(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };
  
  const fetchVariablesForInstrumentVersion = async (ivId: string) => {
    try {
      const vData = await apiCall<any>(`/api/research/instruments/versions/${ivId}`);
      if (vData && vData.schema) {
        setInstrumentDict(vData.schema.questions || []);
      }
    } catch (err: any) {
      triggerNotification("Could not load instrument variables", 'error');
    }
  };

  const handleConfirmPublish = async () => {
    try {
      await scoringService.publishDraft(editingDraft.id);
      triggerNotification("Published successfully", 'success');
      setEditingDraft(null);
      loadInitialData();
      setActiveTab('versions');
    } catch (err: any) {
      triggerNotification(err.message, 'error');
    }
  };

  const handleOpenDraft = async (d: any) => {
    try {
      const draft = await scoringService.getDraft(d.id);
      setEditingDraft(draft);
      fetchVariablesForInstrumentVersion(draft.instrument_version_id);
    } catch (err: any) {
      triggerNotification(err.message, 'error');
    }
  };

  const handleSaveDraft = async () => {
    try {
      await scoringService.updateDraft(editingDraft.id, editingDraft);
      triggerNotification("Draft saved", 'success');
      loadInitialData();
    } catch (err: any) {
      triggerNotification(err.message, 'error');
    }
  };

  const handleAddOutput = (id: string) => {
    if (editingDraft.outputs.some((o: any) => o.id === id)) {
      triggerNotification("Output ID already exists", 'error');
      return;
    }
    setEditingDraft({
      ...editingDraft,
      outputs: [...editingDraft.outputs, { id, name: id, label: id, description: '' }]
    });
  };

  const handleRunTest = async () => {
    // Generate synthetic test cases based on selected variables
    const cases = [
      {
        submissionId: 'test-1',
        values: instrumentDict.reduce((acc, v) => ({ ...acc, [v.id]: 0 }), {})
      },
      {
        submissionId: 'test-2',
        values: instrumentDict.reduce((acc, v) => ({ ...acc, [v.id]: 3 }), {})
      },
      {
        submissionId: 'test-missing',
        values: instrumentDict.reduce((acc, v) => ({ ...acc, [v.id]: null }), {})
      }
    ];
    
    try {
      const res = await scoringService.testDraft(editingDraft.id, cases);
      setTestResults(res.results);
      triggerNotification("Test run complete", 'success');
    } catch (err: any) {
      triggerNotification(err.message, 'error');
    }
  };

  const handlePublish = () => {
    setShowPublishConfirm(true);
  };

  const handleCompute = async (versionId: string) => {
    if (!computeDatasetId) {
      triggerNotification("Please select a Frozen Dataset Version first", 'error');
      return;
    }
    try {
      const res = await scoringService.computeRun(versionId, computeDatasetId);
      triggerNotification("Computation Run complete!", 'success');
      setComputeDatasetId('');
      setSelectedVersion(null);
      loadInitialData();
      setActiveTab('results');
    } catch (err: any) {
      triggerNotification(err.message, 'error');
    }
  };

  const loadResultDetail = async (resultId: string) => {
    setLoading(true);
    try {
      const res = await scoringService.getResult(resultId);
      setSelectedResult(res);
      
      if (res.dataset_version_id) {
        const dsDetail = await datasetService.fetchVersionDetail(res.dataset_version_id);
        if (dsDetail && dsDetail.cases) {
          setDatasetCases(dsDetail.cases);
        }
      } else {
        setDatasetCases([]);
      }
    } catch (err: any) {
      triggerNotification("Failed to load details: " + err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingScreen message="Loading Scoring Workspace..." submessage="Fetching drafts, versions, and computation history." />;

  return (
    <div className="flex-1 bg-slate-50 min-h-0 flex flex-col">
      {/* Dialogs */}
      {showCreatePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-md w-full overflow-hidden">
            <div className="p-6">
              <h3 className="text-xl font-black text-slate-900 mb-2 font-sans tracking-tight">New Scoring Draft</h3>
              <p className="text-slate-600 text-sm mb-4">Configure a new scoring rules draft for your project.</p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1">Draft Name</label>
                  <input
                    type="text"
                    className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition font-medium text-sm"
                    placeholder="e.g. Cognitive Baseline Scoring"
                    value={newDraftName}
                    onChange={(e) => setNewDraftName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-500 uppercase tracking-wider mb-1">Instrument Version</label>
                  <select
                    className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition font-medium text-sm bg-white"
                    value={selectedIvId}
                    onChange={(e) => setSelectedIvId(e.target.value)}
                  >
                    <option value="">-- Select Instrument Version --</option>
                    {instrumentVersions.map(iv => (
                      <option key={iv.id} value={iv.id}>
                        {iv.titleSnapshot} (v{iv.versionNumber}) - {iv.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 flex justify-end gap-3">
              <button 
                onClick={() => {
                  setShowCreatePrompt(false);
                  setNewDraftName('');
                  setSelectedIvId('');
                }}
                className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200 rounded-lg transition"
              >
                Cancel
              </button>
              <button 
                onClick={async () => {
                  if (!newDraftName.trim()) {
                    triggerNotification("Please enter a draft name.", "error");
                    return;
                  }
                  if (!selectedIvId) {
                    triggerNotification("Please select an instrument version.", "error");
                    return;
                  }
                  
                  try {
                    await scoringService.createDraft(projectId, newDraftName.trim(), "New scoring draft", selectedIvId);
                    triggerNotification("Draft created", 'success');
                    setShowCreatePrompt(false);
                    setNewDraftName('');
                    setSelectedIvId('');
                    loadInitialData();
                  } catch (err: any) {
                    triggerNotification(err.message, 'error');
                  }
                }}
                className="px-4 py-2 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition shadow-sm"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      <PromptDialog
        isOpen={showAddOutputPrompt}
        onClose={() => setShowAddOutputPrompt(false)}
        onSubmit={handleAddOutput}
        title="Add Scoring Output"
        message="Enter a unique ID for this output (e.g. total_score)."
        confirmLabel="Add"
      />

      <ConfirmDialog
        isOpen={showPublishConfirm}
        onClose={() => setShowPublishConfirm(false)}
        onConfirm={handleConfirmPublish}
        title="Publish Scoring Version"
        message="Are you sure you want to publish this scoring configuration? This will create an immutable version that cannot be edited."
        confirmLabel="Publish"
      />
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Scoring & Computation</h2>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Project Workspace</p>
          </div>
        </div>
        {!editingDraft && !selectedVersion && !selectedResult && (
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button 
              onClick={() => setActiveTab('drafts')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'drafts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Drafts ({drafts.length})
            </button>
            <button 
              onClick={() => setActiveTab('versions')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'versions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Published ({versions.length})
            </button>
            <button 
              onClick={() => setActiveTab('results')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'results' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              Computations ({results.length})
            </button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {editingDraft ? (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-lg font-black text-slate-900">{editingDraft.name}</h3>
                  <p className="text-sm text-slate-500">Instrument Version: {editingDraft.instrument_version_id}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setEditingDraft(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-bold transition">Close</button>
                  <button onClick={handleRunTest} className="px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-sm font-bold transition flex items-center gap-2"><Play className="w-4 h-4"/> Test</button>
                  <button onClick={handleSaveDraft} className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-lg text-sm font-bold transition flex items-center gap-2"><Save className="w-4 h-4"/> Save</button>
                  <button onClick={handlePublish} className="px-4 py-2 bg-purple-600 text-white hover:bg-purple-700 rounded-lg text-sm font-bold transition flex items-center gap-2"><Lock className="w-4 h-4"/> Publish</button>
                </div>
              </div>
              
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-slate-800">Scoring Outputs</h4>
                  <button onClick={() => setShowAddOutputPrompt(true)} className="text-xs bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg font-bold flex items-center gap-1"><Plus className="w-3.5 h-3.5"/> Add Output</button>
                </div>
                
                {editingDraft.outputs.length === 0 && (
                  <div className="text-center p-8 border border-dashed border-slate-300 rounded-xl text-slate-500 text-sm">
                    No outputs defined. Add an output like "total_score" to begin.
                  </div>
                )}
                
                {editingDraft.outputs.map((out: any, idx: number) => (
                  <div key={idx} className="border border-slate-200 p-4 rounded-xl bg-slate-50 space-y-4">
                    <div className="flex justify-between items-center">
                      <h5 className="font-bold text-indigo-700 font-mono text-sm">{out.id}</h5>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 mb-1">Items</label>
                        <select 
                          multiple 
                          className="w-full text-xs border border-slate-200 rounded p-2 h-32"
                          value={editingDraft.itemMemberships[out.id] || []}
                          onChange={(e) => {
                            const selected = Array.from(e.target.selectedOptions, (option: any) => option.value);
                            setEditingDraft({
                              ...editingDraft,
                              itemMemberships: { ...editingDraft.itemMemberships, [out.id]: selected }
                            });
                          }}
                        >
                          {instrumentDict.map(v => (
                            <option key={v.id} value={v.id}>{v.id} ({v.type})</option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-500 mb-1">Formula</label>
                          <select 
                            className="w-full text-xs border border-slate-200 rounded p-2"
                            value={editingDraft.formulas[out.id]?.type || 'sum'}
                            onChange={(e) => {
                              setEditingDraft({
                                ...editingDraft,
                                formulas: { ...editingDraft.formulas, [out.id]: { type: e.target.value } }
                              });
                            }}
                          >
                            <option value="sum">Sum</option>
                            <option value="mean">Mean</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-500 mb-1">Missing Item Policy</label>
                          <select 
                            className="w-full text-xs border border-slate-200 rounded p-2"
                            value={editingDraft.missingItemPolicies[out.id]?.type || 'require_complete'}
                            onChange={(e) => {
                              setEditingDraft({
                                ...editingDraft,
                                missingItemPolicies: { ...editingDraft.missingItemPolicies, [out.id]: { type: e.target.value, prorate: false } }
                              });
                            }}
                          >
                            <option value="require_complete">Require Complete Data</option>
                            <option value="min_count">Minimum Valid Count (e.g. N-1)</option>
                            <option value="min_proportion">Minimum Proportion (e.g. 80%)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            {testResults && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl text-slate-300">
                <h4 className="font-bold text-white flex items-center gap-2 mb-4"><Beaker className="w-4 h-4"/> Test Runner Results</h4>
                <div className="space-y-2 font-mono text-xs">
                  {testResults.map((r: any, idx: number) => (
                    <div key={idx} className="bg-slate-800 p-3 rounded-lg">
                      <div className="text-slate-400 mb-1">Case: {r.submissionId}</div>
                      <div className="text-emerald-400">Outputs: {JSON.stringify(r.outputs)}</div>
                      <div className="text-amber-400">Missing: {JSON.stringify(r.missing)}</div>
                      {r.warnings.length > 0 && <div className="text-rose-400">Warnings: {JSON.stringify(r.warnings)}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : selectedVersion ? (
          <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-lg font-black text-slate-900">{selectedVersion.name}</h3>
                <p className="text-sm text-slate-500">Version {selectedVersion.version_number} • Published {new Date(selectedVersion.created_at).toLocaleDateString()}</p>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-mono font-bold uppercase tracking-wider">
                  <Lock className="w-3 h-3" /> Immutable Configuration
                </div>
              </div>
              <button onClick={() => setSelectedVersion(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-bold transition">Close</button>
            </div>
            
            <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 mb-6 space-y-4">
              <h4 className="font-bold text-slate-800">Execute Computation Run</h4>
              <p className="text-sm text-slate-600 mb-4">Select a Frozen Dataset Version to score using this configuration.</p>
              
              <div className="flex gap-4">
                <select 
                  className="flex-1 p-2 border border-slate-300 rounded-lg text-sm outline-none"
                  value={computeDatasetId}
                  onChange={e => setComputeDatasetId(e.target.value)}
                >
                  <option value="">-- Select Frozen Dataset --</option>
                  {datasetVersions.map(dv => (
                    <option key={dv.id} value={dv.id}>{dv.name} (v{dv.version_number}) - {dv.casesCount} cases</option>
                  ))}
                </select>
                <button 
                  onClick={() => handleCompute(selectedVersion.id)}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 transition"
                >
                  Run Computation
                </button>
              </div>
            </div>
            
            <div className="space-y-4">
              <h4 className="font-bold text-slate-800">Defined Outputs</h4>
              {selectedVersion.outputs.map((out: any, idx: number) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-100 rounded-lg">
                  <span className="font-mono font-bold text-indigo-700">{out.id}</span>
                  <div className="text-xs text-slate-500 mt-1">
                    Items: {(selectedVersion.itemMemberships[out.id] || []).join(', ')} <br/>
                    Formula: {selectedVersion.formulas[out.id]?.type || 'sum'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : selectedResult ? (
          <div className="max-w-5xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-lg font-black text-slate-900">Computation Result Set</h3>
                <p className="text-sm text-slate-500">Run ID: {selectedResult.id}</p>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 bg-slate-100 text-slate-600 rounded text-[10px] font-mono font-bold uppercase tracking-wider">
                  <Lock className="w-3 h-3" /> Immutable Result Set
                </div>
              </div>
              <button onClick={() => setSelectedResult(null)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-bold transition">Close</button>
            </div>
            
            <div className="bg-slate-900 rounded-xl p-4 overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead>
                  <tr className="border-b border-slate-700">
                    <th className="p-2 font-bold text-slate-400">Submission ID</th>
                    <th className="p-2 font-bold text-slate-400">Computed Outputs</th>
                    <th className="p-2 font-bold text-slate-400">Missing</th>
                    <th className="p-2 font-bold text-slate-400">Warnings</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedResult.results.map((r: any, idx: number) => (
                    <tr key={idx} className="border-b border-slate-800/50">
                      <td className="p-2 font-mono text-slate-400">{r.submissionId}</td>
                      <td className="p-2 font-mono text-emerald-400">{JSON.stringify(r.outputs)}</td>
                      <td className="p-2 font-mono text-amber-400">{Object.keys(r.missing).length > 0 ? JSON.stringify(r.missing) : '-'}</td>
                      <td className="p-2 font-mono text-rose-400">{r.warnings.length > 0 ? JSON.stringify(r.warnings) : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ScoringVisualizer 
              computationResult={selectedResult}
              datasetCases={datasetCases}
            />
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            {activeTab === 'drafts' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-black text-slate-900">Scoring Drafts</h3>
                  <button onClick={() => setShowCreatePrompt(true)} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-slate-800 transition flex items-center gap-2">
                    <Plus className="w-4 h-4"/> New Draft
                  </button>
                </div>
                {drafts.length === 0 ? (
                  <EmptyState 
                    icon={<Edit3 className="w-8 h-8" />}
                    title="No Scoring Drafts"
                    description="You haven't created any scoring configurations for this project yet. Create a draft to define how participant responses should be scored."
                    action={{
                      label: "Create First Draft",
                      onClick: () => setShowCreatePrompt(true),
                      icon: <Plus className="w-4 h-4" />
                    }}
                  />
                ) : drafts.map(d => (
                  <div key={d.id} className="bg-white border border-slate-200 p-5 rounded-2xl flex justify-between items-center hover:shadow-md transition cursor-pointer" onClick={() => handleOpenDraft(d)}>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base">{d.name}</h4>
                      <p className="text-xs text-slate-500 mt-1">Instrument: {d.instrument_version_id}</p>
                    </div>
                    <ArrowLeft className="w-5 h-5 text-slate-400 rotate-180" />
                  </div>
                ))}
              </div>
            )}
            
            {activeTab === 'versions' && (
              <div className="space-y-4">
                <div className="mb-6">
                  <h3 className="text-lg font-black text-slate-900">Published Scoring Configurations</h3>
                  <p className="text-sm text-slate-500">Immutable scoring definitions.</p>
                </div>
                {versions.length === 0 ? (
                  <EmptyState 
                    icon={<Lock className="w-8 h-8" />}
                    title="No Published Versions"
                    description="When you publish a scoring draft, it becomes an immutable version that can be used to compute scores across datasets."
                  />
                ) : versions.map(v => (
                  <div key={v.id} className="bg-white border border-slate-200 p-5 rounded-2xl flex justify-between items-center hover:shadow-md transition cursor-pointer" onClick={() => setSelectedVersion(v)}>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base">{v.name} <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded text-xs ml-2">v{v.version_number}</span></h4>
                      <p className="text-xs text-slate-500 mt-1">Instrument: {v.instrument_version_id} • {new Date(v.created_at).toLocaleDateString()}</p>
                    </div>
                    <ArrowLeft className="w-5 h-5 text-slate-400 rotate-180" />
                  </div>
                ))}
              </div>
            )}
            
            {activeTab === 'results' && (
              <div className="space-y-4">
                <div className="mb-6">
                  <h3 className="text-lg font-black text-slate-900">Computation Result Sets</h3>
                  <p className="text-sm text-slate-500">Immutable results of running scoring versions against frozen datasets.</p>
                </div>
                {results.length === 0 ? (
                  <EmptyState 
                    icon={<Database className="w-8 h-8" />}
                    title="No Computations Run"
                    description="Run a published scoring configuration against a frozen dataset to generate result sets."
                  />
                ) : results.map(r => (
                  <div key={r.id} className="bg-white border border-slate-200 p-5 rounded-2xl flex justify-between items-center hover:shadow-md transition cursor-pointer" onClick={() => loadResultDetail(r.id)}>
                    <div>
                      <h4 className="font-bold text-slate-900 text-base">Run: {r.id}</h4>
                      <p className="text-xs text-slate-500 mt-1">
                        Scoring: {r.scoring_name} (v{r.scoring_version}) • 
                        Dataset: {r.dataset_name} (v{r.dataset_version}) • 
                        Cases: {r.cases_count}
                      </p>
                    </div>
                    <ArrowLeft className="w-5 h-5 text-slate-400 rotate-180" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
