import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, RefreshCw, CheckCircle, AlertTriangle, Play, Save, Plus, Trash2, Brain } from 'lucide-react';
import { modelingAPI } from '../../../services/modelingBackend';
import { datasetService } from '../../../services/researchBackend';
import { LoadingScreen, EmptyState, ConfirmDialog } from '../../../components/research/CoherenceUI';
import { ModelingVisualizer } from '../../../components/research/ModelingVisualizer';

import { ExportButton } from '../ExportButton';

interface ModelingWorkspaceProps {
  projectId?: string;
  datasetVersionId?: string;  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ModelingWorkspace({ projectId, datasetVersionId, onBack, triggerNotification }: ModelingWorkspaceProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [drafts, setDrafts] = useState<any[]>([]);
  const [versions, setVersions] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  
  const [datasets, setDatasets] = useState<any[]>([]);
  const [compResults, setCompResults] = useState<any[]>([]);
  
  const [view, setView] = useState<'list' | 'draft' | 'result'>('list');
  const [currentDraft, setCurrentDraft] = useState<any>(null);
  const [currentResult, setCurrentResult] = useState<any>(null);
  
  const [testResult, setTestResult] = useState<any>(null);
  const [newPredictorInput, setNewPredictorInput] = useState('');

  const [resultCases, setResultCases] = useState<any[]>([]);
  const [loadingResultDetail, setLoadingResultDetail] = useState(false);

  // Local helper state for adding categorical reference categories
  const [tempRefVar, setTempRefVar] = useState('');
  const [tempRefVal, setTempRefVal] = useState('');
  
  // Dialog States
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{isOpen: boolean, id: string}>({isOpen: false, id: ''});

  useEffect(() => {
    if (!projectId) {
      setError("No project ID provided.");
      setLoading(false);
      return;
    }
    loadData();
  }, [projectId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [d, v, r, ds, cr] = await Promise.all([
        modelingAPI.getDrafts(projectId!),
        modelingAPI.getVersions(projectId!),
        modelingAPI.getResults(projectId!),
        modelingAPI.getDatasets(projectId!),
        modelingAPI.getComputationResults(projectId!).catch(() => [])
      ]);
      setDrafts(d);
      setVersions(v);
      setResults(r);
      setDatasets(ds);
      setCompResults(cr);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDraft = async () => {
    try {
      if (datasets.length === 0) {
        triggerNotification("No dataset versions available in this project.", 'error');
        return;
      }
      const res = await modelingAPI.createDraft(projectId!, {
         name: "New Regression Model",
         datasetVersionId: datasetVersionId || datasets[0].id
      });
      await loadData();
      const newDraft = await modelingAPI.getDraft((res as any).id);
      setCurrentDraft(newDraft);
      setTestResult(null);
      setView('draft');
      triggerNotification("Draft created", 'success');
    } catch (e: any) {
      triggerNotification(e.message, 'error');
    }
  };

  const updateDraftField = (field: string, value: any) => {
    setCurrentDraft((prev: any) => {
      // If changing model family to simple-linear, clamp predictors to max 1
      let updatedPredictors = prev.predictor_variables || [];
      if (field === 'model_family' && value === 'simple-linear' && updatedPredictors.length > 1) {
        updatedPredictors = [updatedPredictors[0]];
      }
      return {
        ...prev,
        [field]: value,
        predictor_variables: updatedPredictors
      };
    });
  };

  const handleAddPredictor = () => {
    if (!newPredictorInput.trim()) return;
    const cleanVal = newPredictorInput.trim();
    
    if (currentDraft.predictor_variables.includes(cleanVal)) {
      triggerNotification("Predictor already exists in configuration.", 'error');
      return;
    }

    if (currentDraft.model_family === 'simple-linear' && currentDraft.predictor_variables.length >= 1) {
      triggerNotification("Simple Linear Regression can only have a single predictor variable.", 'error');
      return;
    }

    const updated = [...currentDraft.predictor_variables, cleanVal];
    updateDraftField('predictor_variables', updated);
    setNewPredictorInput('');
  };

  const handleRemovePredictor = (idx: number) => {
    const varName = currentDraft.predictor_variables[idx];
    const updated = currentDraft.predictor_variables.filter((_: any, i: number) => i !== idx);
    
    // Also remove categorical coding for this variable if it exists
    const updatedCodings = { ...currentDraft.categorical_coding };
    delete updatedCodings[varName];
    
    setCurrentDraft((prev: any) => ({
      ...prev,
      predictor_variables: updated,
      categorical_coding: updatedCodings
    }));
  };

  const handleAddCategoricalCoding = () => {
    if (!tempRefVar || !tempRefVal.trim()) {
      triggerNotification("Please select a variable and input its reference category.", 'error');
      return;
    }
    const updated = {
      ...currentDraft.categorical_coding,
      [tempRefVar]: tempRefVal.trim()
    };
    updateDraftField('categorical_coding', updated);
    setTempRefVar('');
    setTempRefVal('');
  };

  const handleRemoveCategoricalCoding = (varName: string) => {
    const updated = { ...currentDraft.categorical_coding };
    delete updated[varName];
    updateDraftField('categorical_coding', updated);
  };

  const saveDraft = async () => {
    try {
      await modelingAPI.updateDraft(currentDraft.id, {
        name: currentDraft.name,
        description: currentDraft.description,
        model_family: currentDraft.model_family,
        outcome_variable: currentDraft.outcome_variable,
        predictor_variables: currentDraft.predictor_variables,
        categorical_coding: currentDraft.categorical_coding,
        logistic_event_coding: currentDraft.logistic_event_coding,
        missing_data_policy: currentDraft.missing_data_policy,
        confidence_level: currentDraft.confidence_level,
        model_options: currentDraft.model_options
      });
      loadData();
      triggerNotification("Draft saved", 'success');
    } catch (e: any) {
      triggerNotification(e.message, 'error');
    }
  };

  const testDraft = async () => {
    try {
      setTestResult(null);
      await saveDraft();
      const res = await modelingAPI.testDraft(currentDraft.id);
      setTestResult((res as any).result);
      triggerNotification("Test run complete", 'success');
    } catch (e: any) {
      triggerNotification(e.message, 'error');
    }
  };

  const publishDraft = () => {
    setShowPublishConfirm(true);
  };
  
  const handleConfirmPublish = async () => {
    try {
      await saveDraft();
      const res = await modelingAPI.publishDraft(currentDraft.id);
      triggerNotification("Model successfully published as Version: " + (res as any).id, 'success');
      setView('list');
      loadData();
    } catch (e: any) {
      triggerNotification(e.message, 'error');
    }
  };

  const handleDeleteDraft = (draftId: string) => {
    setShowDeleteConfirm({ isOpen: true, id: draftId });
  };

  const handleConfirmDelete = async () => {
    try {
      await modelingAPI.deleteDraft(showDeleteConfirm.id);
      triggerNotification("Draft deleted", 'info');
      await loadData();
    } catch (e: any) {
      triggerNotification(e.message || "Failed to delete draft.", 'error');
    }
  };
  
  const runVersion = async (versionId: string) => {
    try {
      const res = await modelingAPI.runVersion(versionId);
      triggerNotification("Immutable Model Run completed! Result set ID: " + (res as any).id, 'success');
      loadData();
    } catch (e: any) {
      triggerNotification(e.message, 'error');
    }
  };
  
  const viewResult = async (r: any) => {
    setLoadingResultDetail(true);
    try {
      setCurrentResult(r);
      const dsId = r.dataset_version_id || r.datasetVersionId;
      if (dsId) {
        const detail = await datasetService.fetchVersionDetail(dsId);
        setResultCases(detail.cases || []);
      } else {
        setResultCases([]);
      }
      setView('result');
    } catch (err: any) {
      triggerNotification("Could not load associated cases: " + err.message, 'error');
      setResultCases([]);
      setView('result');
    } finally {
      setLoadingResultDetail(false);
    }
  };

  if (loading) return <LoadingScreen message="Loading Modeling Workspace..." submessage="Preparing regression matrices and modeling tools." />;
  if (error) return <div className="p-10 text-center text-rose-500">{error}</div>;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Dialogs */}
      <ConfirmDialog
        isOpen={showPublishConfirm}
        onClose={() => setShowPublishConfirm(false)}
        onConfirm={handleConfirmPublish}
        title="Publish Model Configuration"
        message="Finalize this regression configuration as an immutable version. You will no longer be able to edit this specific draft once published."
        confirmLabel="Publish"
      />
      <ConfirmDialog
        isOpen={showDeleteConfirm.isOpen}
        onClose={() => setShowDeleteConfirm({ isOpen: false, id: '' })}
        onConfirm={handleConfirmDelete}
        title="Delete Model Draft"
        message="Are you sure you want to delete this regression model configuration draft? This action is irreversible."
        confirmLabel="Delete"
        variant="danger"
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => view === 'list' ? onBack() : setView('list')} className="p-2 hover:bg-slate-100 rounded-full transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Brain className="w-6 h-6 text-purple-600" /> 
            {view === 'list' ? 'Regression & Predictive Modeling' : view === 'draft' ? 'Design Modeling Draft' : 'Immutable Run Results'}
          </h1>
        </div>

        {datasetVersionId && (
          <ExportButton 
            datasetVersionId={datasetVersionId}
            triggerNotification={triggerNotification}
          />
        )}
      </div>

      {view === 'list' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Models Draft Column */}
          <div className="md:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-800 text-lg mb-4">Model Drafts</h2>
              <button onClick={handleCreateDraft} className="w-full py-2.5 mb-4 bg-slate-900 hover:bg-slate-850 text-white font-bold rounded-lg transition text-sm flex items-center justify-center gap-2">
                + Design New Model
              </button>
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {drafts.map(d => (
                  <div key={d.id} className="p-3.5 border border-slate-200 rounded-xl hover:border-purple-300 cursor-pointer transition bg-slate-50 hover:bg-white relative group" onClick={() => { setCurrentDraft(d); setTestResult(null); setView('draft'); }}>
                    <div className="flex justify-between items-start">
                      <div className="font-bold text-slate-800 text-sm truncate pr-6">{d.name}</div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDraft(d.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition opacity-0 group-hover:opacity-100"
                        title="Delete Model Draft"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Outcome: <span className="font-semibold text-slate-700">{d.outcome_variable || 'Not configured'}</span></div>
                    <div className="text-xs text-slate-500">Predictors: <span className="font-semibold text-slate-700">{(d.predictor_variables || []).length} vars</span></div>
                    <div className="text-xs font-semibold text-purple-600 capitalize mt-2 bg-purple-50 px-2 py-0.5 rounded-md inline-block">
                      {d.model_family === 'simple-linear' ? 'Simple Linear' : d.model_family === 'multiple-linear' ? 'Multiple Linear' : 'Binary Logistic'}
                    </div>
                  </div>
                ))}
                {drafts.length === 0 && <div className="text-sm text-slate-400 italic p-4 text-center">No model configurations are drafted.</div>}
              </div>
            </div>
          </div>

          {/* Published/Active Runs Column */}
          <div className="md:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-800 text-lg mb-4">Published Models</h2>
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {versions.map(v => (
                  <div key={v.id} className="p-3.5 border border-slate-200 rounded-xl bg-slate-50">
                    <div className="font-bold text-slate-800 text-sm">{v.name} (v{v.version_number})</div>
                    <div className="text-xs text-slate-500 mt-1">Outcome: <span className="font-semibold text-slate-700">{v.outcome_variable}</span></div>
                    <div className="text-xs text-slate-500 mb-3 capitalize font-medium text-slate-600">Family: {v.model_family.replace('-', ' ')}</div>
                    
                    <button onClick={() => runVersion(v.id)} className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition text-xs flex items-center justify-center gap-1.5 shadow-sm">
                      <Play className="w-3.5 h-3.5" /> Execute Model Run
                    </button>
                  </div>
                ))}
                {versions.length === 0 && <div className="text-sm text-slate-400 italic p-4 text-center">No published model configurations.</div>}
              </div>
            </div>
          </div>

          {/* Result Sets Column */}
          <div className="md:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-800 text-lg mb-4">Run Historical Results</h2>
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {results.map(r => (
                  <div key={r.id} className="p-3.5 border border-emerald-200 bg-emerald-50/50 rounded-xl cursor-pointer hover:border-emerald-400 transition" onClick={() => viewResult(r)}>
                    <div className="font-bold text-emerald-950 text-sm">Run: {r.id.substring(4).toUpperCase()}</div>
                    <div className="text-xs text-emerald-700 mt-1">Analyzed: <span className="font-semibold">{r.cases_analyzed} cases</span> (Excluded: {r.cases_excluded})</div>
                    <div className="text-xs text-emerald-600 mt-1.5 font-mono">{new Date(r.created_at).toLocaleString()}</div>
                  </div>
                ))}
                {results.length === 0 && <div className="text-sm text-slate-400 italic p-4 text-center">No execution result sets generated yet.</div>}
              </div>
            </div>
          </div>

        </div>
      )}

      {view === 'draft' && currentDraft && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Settings Left Pane */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
              
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">Model Name</label>
                <input type="text" className="w-full p-2 border border-slate-350 rounded-lg text-sm font-medium" value={currentDraft.name} onChange={e => updateDraftField('name', e.target.value)} />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">Model Description</label>
                <textarea className="w-full p-2 border border-slate-350 rounded-lg text-xs" rows={2} value={currentDraft.description} onChange={e => updateDraftField('description', e.target.value)} placeholder="Provide modeling notes..." />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">Model Family</label>
                <select className="w-full p-2 border border-slate-350 rounded-lg text-sm bg-white font-medium" value={currentDraft.model_family} onChange={e => updateDraftField('model_family', e.target.value)}>
                  <option value="simple-linear">Simple Linear Regression (OLS)</option>
                  <option value="multiple-linear">Multiple Linear Regression (OLS)</option>
                  <option value="binary-logistic">Binary Logistic Regression (IRLS)</option>
                </select>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                <h3 className="font-bold text-sm text-slate-800 border-b pb-1.5 border-slate-200">Variable Assignments</h3>
                
                {/* Outcome variable input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dependent Variable (Outcome $Y$)</label>
                  <input type="text" placeholder="Variable key (e.g. gad_q1)" className="w-full p-2 text-xs border border-slate-350 rounded-lg bg-white" value={currentDraft.outcome_variable || ''} onChange={e => updateDraftField('outcome_variable', e.target.value)} />
                </div>

                {/* Binary outcome event coding if logistic */}
                {currentDraft.model_family === 'binary-logistic' && (
                  <div>
                    <label className="block text-xs font-bold text-rose-700 mb-1">Outcome Event Value (to be coded as 1)</label>
                    <input type="text" placeholder="Value (e.g. 1, 'Yes' or 'Succeed')" className="w-full p-2 text-xs border border-rose-200 bg-rose-50/20 text-rose-900 placeholder-rose-400 font-bold rounded-lg" value={currentDraft.logistic_event_coding || ''} onChange={e => updateDraftField('logistic_event_coding', e.target.value)} />
                  </div>
                )}

                {/* Predictor inputs */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Predictor Variables (Independent $X$)
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input type="text" placeholder="Add predictor key..." className="flex-1 p-2 text-xs border border-slate-350 rounded-lg" value={newPredictorInput} onChange={e => setNewPredictorInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddPredictor()} />
                    <button onClick={handleAddPredictor} className="px-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-lg transition">
                      Add
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-[160px] overflow-y-auto mt-2">
                    {currentDraft.predictor_variables.map((pv: string, idx: number) => (
                      <div key={pv} className="flex items-center justify-between p-1.5 bg-white border rounded-lg text-xs font-mono px-3">
                        <span className="text-slate-800 font-bold">{pv}</span>
                        <button onClick={() => handleRemovePredictor(idx)} className="text-slate-400 hover:text-rose-600 transition">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {currentDraft.predictor_variables.length === 0 && (
                      <div className="text-center text-xs italic text-slate-400 p-2">No predictors added.</div>
                    )}
                  </div>
                </div>

                {/* Explicit Categorical dummy coding mappings */}
                <div className="border-t border-slate-200 pt-3 space-y-3">
                  <label className="block text-xs font-bold text-slate-700">Explicit Categorical Predictor Mappings</label>
                  <div className="space-y-1 bg-white p-2.5 border rounded-lg">
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <select className="p-1 border text-[10px] rounded" value={tempRefVar} onChange={e => setTempRefVar(e.target.value)}>
                        <option value="">Select Predictor</option>
                        {currentDraft.predictor_variables.map((p: string) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                      <input type="text" placeholder="Reference Group" className="p-1 border text-[10px] rounded" value={tempRefVal} onChange={e => setTempRefVal(e.target.value)} />
                    </div>
                    <button onClick={handleAddCategoricalCoding} className="w-full py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold transition">
                      + Add Coding Reference Map
                    </button>
                  </div>
                  
                  <div className="space-y-1.5">
                    {Object.entries(currentDraft.categorical_coding || {}).map(([v, r]: any) => (
                      <div key={v} className="flex items-center justify-between p-1.5 bg-white border border-purple-100 rounded-lg text-[11px]">
                        <span className="font-mono text-purple-900"><strong>{v}</strong> (Ref: "{r}")</span>
                        <button onClick={() => handleRemoveCategoricalCoding(v)} className="text-slate-400 hover:text-rose-600 transition">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1">Confidence Level ($\alpha$ equivalent)</label>
                <select className="w-full p-2 border border-slate-350 rounded-lg text-sm bg-white" value={currentDraft.confidence_level} onChange={e => updateDraftField('confidence_level', Number(e.target.value))}>
                  <option value={0.90}>90% (alpha = 0.10)</option>
                  <option value={0.95}>95% (alpha = 0.05)</option>
                  <option value={0.99}>99% (alpha = 0.01)</option>
                </select>
              </div>

              <div className="pt-4 space-y-2.5 border-t border-slate-100">
                <button onClick={saveDraft} className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition text-sm flex items-center justify-center gap-2">
                  <Save className="w-4 h-4" /> Save Configuration Draft
                </button>
                <button onClick={testDraft} className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg transition text-sm flex items-center justify-center gap-2">
                  <Play className="w-4 h-4" /> Run Preview / Test Engine
                </button>
                <button onClick={publishDraft} className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition text-sm flex items-center justify-center gap-2 mt-4 shadow-md">
                  <CheckCircle className="w-4 h-4" /> Publish Configuration Version
                </button>
              </div>

            </div>
          </div>

          {/* Settings Right Output Pane */}
          <div className="lg:col-span-7">
             <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-full flex flex-col">
                <h2 className="font-bold text-slate-800 text-lg mb-4 flex items-center gap-2">Test Runner Diagnostics Terminal</h2>
                {testResult ? (
                  <div className="flex-1 bg-slate-900 p-5 rounded-xl overflow-auto text-emerald-400 font-mono text-xs max-h-[600px] min-h-[300px] space-y-4">
                     {testResult.error ? (
                        <div className="text-rose-400 font-bold">Error executing model: {testResult.error}</div>
                     ) : (
                        <div className="space-y-4 text-slate-200">
                          <div>
                            <span className="text-yellow-400 font-bold">=== DRAFT EXECUTION SUCCESSFUL ===</span>
                            <br />Model N: {testResult.analyzed_N} | Excluded: {testResult.excluded_N} cases
                          </div>
                          
                          {/* Diagnostic warnings */}
                          <div className="p-3 bg-slate-800 rounded-lg border border-slate-700 space-y-1">
                            <div className="text-yellow-500 font-bold flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Assumed Diagnostics:</div>
                            {testResult.diagnostics?.map((d: string, i: number) => (
                              <div key={i} className="text-slate-300 text-xs">• {d}</div>
                            ))}
                          </div>

                          <pre className="text-emerald-400 text-xs leading-relaxed">{JSON.stringify(testResult, null, 2)}</pre>
                        </div>
                     )}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-10 border border-dashed rounded-xl text-slate-400 bg-slate-50 italic">
                     <Brain className="w-12 h-12 text-slate-300 mb-3" />
                     Click "Run Preview / Test Engine" to verify code mathematics and check convergence status on current draft.
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {view === 'result' && currentResult && (
        <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm space-y-6">
           <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="font-black text-slate-900 text-xl flex items-center gap-1.5">
                  <Brain className="w-5 h-5 text-emerald-600" /> Immutable Model Results
                </h2>
                <div className="text-xs text-slate-500 mt-1">Provenance Model Version ID: <span className="font-mono">{currentResult.model_version_id}</span></div>
              </div>
              <div className="text-xs font-mono bg-slate-100 px-3.5 py-1.5 rounded-full text-slate-600 font-bold">ID: {currentResult.id.toUpperCase()}</div>
           </div>
           
           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100">
                 <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Analyzed Cases</div>
                 <div className="text-2xl font-black text-emerald-950">{currentResult.cases_analyzed}</div>
              </div>
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100">
                 <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Excluded Cases</div>
                 <div className="text-2xl font-black text-emerald-950">{currentResult.cases_excluded}</div>
              </div>
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100">
                 <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Total Original</div>
                 <div className="text-2xl font-black text-emerald-950">{currentResult.cases_original}</div>
              </div>
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-100">
                 <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Run Date / Timestamp</div>
                 <div className="text-xs font-bold text-emerald-950 mt-1.5">{new Date(currentResult.created_at).toLocaleString()}</div>
              </div>
           </div>

           {/* FIT METRICS SUMMARY */}
           <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
             <h3 className="font-black text-slate-800 text-sm mb-3 uppercase tracking-wider">Overall Fit Summary Statistics</h3>
             
             {currentResult.results?.r2 !== undefined ? (
               // Linear fit summary
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                 <div className="bg-white p-3.5 border rounded-xl shadow-sm text-center">
                   <div className="text-xs text-slate-500 font-bold">R-Squared ($R^2$)</div>
                   <div className="text-xl font-extrabold text-slate-800 mt-1">{(currentResult.results.r2).toFixed(5)}</div>
                 </div>
                 <div className="bg-white p-3.5 border rounded-xl shadow-sm text-center">
                   <div className="text-xs text-slate-500 font-bold">Adjusted R-Squared</div>
                   <div className="text-xl font-extrabold text-slate-800 mt-1">{(currentResult.results.adjR2).toFixed(5)}</div>
                 </div>
                 <div className="bg-white p-3.5 border rounded-xl shadow-sm text-center">
                   <div className="text-xs text-slate-500 font-bold">Residual Standard Error</div>
                   <div className="text-xl font-extrabold text-slate-800 mt-1">{(currentResult.results.residualStandardError).toFixed(5)}</div>
                 </div>
                 <div className="bg-white p-3.5 border rounded-xl shadow-sm text-center">
                   <div className="text-xs text-slate-500 font-bold">Model F-Statistic (p-value)</div>
                   <div className="text-sm font-black text-slate-800 mt-2">
                     F = {currentResult.results.fStatistic?.toFixed(3)}
                     <br />
                     <span className="text-[11px] text-purple-600">(p = {currentResult.results.pValue?.toExponential(3)})</span>
                   </div>
                 </div>
               </div>
             ) : (
               // Logistic fit summary
               <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                 <div className="bg-white p-3.5 border rounded-xl shadow-sm text-center">
                   <div className="text-xs text-slate-500 font-bold">Log Likelihood</div>
                   <div className="text-lg font-extrabold text-slate-800 mt-1">{(currentResult.results.logLikelihood)?.toFixed(4)}</div>
                 </div>
                 <div className="bg-white p-3.5 border rounded-xl shadow-sm text-center">
                   <div className="text-xs text-slate-500 font-bold">Likelihood Ratio Stat (df)</div>
                   <div className="text-sm font-extrabold text-slate-800 mt-1">
                     LRT = {currentResult.results.likelihoodRatioStatistic?.toFixed(3)}
                     <br />
                     <span className="text-slate-400">(df = {currentResult.results.dfModel})</span>
                   </div>
                 </div>
                 <div className="bg-white p-3.5 border rounded-xl shadow-sm text-center">
                   <div className="text-xs text-slate-500 font-bold">AIC Metric</div>
                   <div className="text-lg font-extrabold text-slate-800 mt-1">{(currentResult.results.aic)?.toFixed(2)}</div>
                 </div>
                 <div className="bg-white p-3.5 border rounded-xl shadow-sm text-center">
                   <div className="text-xs text-slate-500 font-bold">Overall Model p-value</div>
                   <div className="text-sm font-black text-purple-600 mt-2">
                     p = {currentResult.results.pValue?.toExponential(3)}
                   </div>
                 </div>
               </div>
             )}
           </div>

           {/* COEFFICIENTS TABLE */}
           <div>
             <h3 className="font-bold text-slate-800 text-lg mb-3 pb-1 border-b">Parameter Coefficient Estimates</h3>
             <div className="overflow-x-auto border rounded-xl">
               <table className="w-full text-sm text-left">
                 <thead className="text-xs uppercase bg-slate-100 text-slate-700">
                   <tr>
                     <th className="px-4 py-2.5">Term Parameter</th>
                     <th className="px-4 py-2.5">Estimate ($\beta$)</th>
                     <th className="px-4 py-2.5">Std Error</th>
                     <th className="px-4 py-2.5">Statistic ($t$ / $z$)</th>
                     <th className="px-4 py-2.5">p-value</th>
                     <th className="px-4 py-2.5">95% Confidence Interval</th>
                     {currentResult.results?.coefficients?.[0]?.odds_ratio !== undefined && (
                       <>
                         <th className="px-4 py-2.5">Odds Ratio (OR)</th>
                         <th className="px-4 py-2.5">OR Confidence Interval</th>
                       </>
                     )}
                   </tr>
                 </thead>
                 <tbody className="divide-y text-xs font-medium text-slate-800">
                   {currentResult.results?.coefficients?.map((c: any) => (
                     <tr key={c.term} className="hover:bg-slate-50">
                       <td className="px-4 py-3 font-mono font-bold text-slate-900">{c.term}</td>
                       <td className="px-4 py-3">{c.estimate.toFixed(5)}</td>
                       <td className="px-4 py-3 text-slate-600">{c.std_error.toFixed(5)}</td>
                       <td className="px-4 py-3 text-slate-600">{c.statistic.toFixed(4)}</td>
                       <td className="px-4 py-3">
                         {c.p_value < 0.001 ? (
                           <span className="text-purple-600 font-bold">&lt; 0.001</span>
                         ) : (
                           c.p_value.toFixed(4)
                         )}
                       </td>
                       <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                         [{c.ci.lower.toFixed(4)}, {c.ci.upper.toFixed(4)}]
                       </td>
                       {c.odds_ratio !== undefined && (
                         <>
                           <td className="px-4 py-3 font-bold text-indigo-700">{c.odds_ratio.toFixed(4)}</td>
                           <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                             [{c.ci_odds_ratio.lower.toFixed(4)}, {c.ci_odds_ratio.upper.toFixed(4)}]
                           </td>
                         </>
                       )}
                     </tr>
                   ))}
                 </tbody>
               </table>
             </div>
           </div>

           {/* DIAGNOSTICS & MULTICOLLINEARITY SECTION */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
             <div className="p-5 border rounded-2xl bg-amber-50/50 border-amber-200">
               <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-1 text-amber-950">
                 <AlertTriangle className="w-4 h-4 text-amber-600" /> Assumed Diagnostics & Model Checks
               </h3>
               <div className="space-y-1.5 mb-4">
                 {currentResult.diagnostics?.map((diag: string, idx: number) => (
                   <div key={idx} className="text-xs text-amber-900 leading-relaxed">• {diag}</div>
                 ))}
                 {(!currentResult.diagnostics || currentResult.diagnostics.length === 0) && (
                   <div className="text-xs text-slate-400 italic">No warnings or concerns identified.</div>
                 )}
               </div>

               {currentResult.results?.assumptionChecks?.normalityOfResiduals && (
                 <div className="border-t pt-3 border-amber-200/55">
                   <h4 className="text-[10px] font-black text-amber-950 uppercase tracking-widest mb-2">Normality of Residuals (Shapiro-Francia)</h4>
                   <div className="p-3 bg-white rounded-xl border border-amber-200/40 flex items-center justify-between">
                     <div className="space-y-0.5 text-xs text-slate-700 font-mono">
                       <div>W-Statistic: {currentResult.results.assumptionChecks.normalityOfResiduals.statistic.toFixed(4)}</div>
                       <div>p-value: {currentResult.results.assumptionChecks.normalityOfResiduals.p_value.toFixed(4)}</div>
                     </div>
                     <div>
                       {currentResult.results.assumptionChecks.normalityOfResiduals.normal ? (
                         <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full uppercase font-black">Passed</span>
                       ) : (
                         <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full uppercase font-black">Violation Warning</span>
                       )}
                     </div>
                   </div>
                 </div>
               )}
             </div>

             <div className="p-5 border rounded-2xl bg-slate-50 border-slate-200">
               <h3 className="font-bold text-slate-800 text-sm mb-3">Multicollinearity Diagnostics (Variance Inflation Factor)</h3>
               <div className="space-y-2">
                 {currentResult.results?.vif && Object.entries(currentResult.results.vif).map(([k, v]: any) => (
                   <div key={k} className="flex justify-between items-center text-xs border-b pb-1">
                     <span className="font-mono font-bold text-slate-700">{k}</span>
                     <span className={`font-mono font-black ${v > 5 ? 'text-rose-600 font-bold' : 'text-slate-800'}`}>
                       VIF = {v === Infinity ? 'Infinity' : v.toFixed(3)}
                     </span>
                   </div>
                 ))}
                 {(!currentResult.results?.vif || Object.keys(currentResult.results.vif).length === 0) && (
                   <div className="text-xs text-slate-400 italic">Not applicable. Single predictor or binary logistic configuration.</div>
                 )}
               </div>
             </div>
           </div>

           {loadingResultDetail ? (
              <div className="py-12 text-center text-slate-400 text-xs italic animate-pulse">
                 Loading model visualization diagnostics and plots...
              </div>
           ) : (
              <ModelingVisualizer 
                 currentResult={currentResult}
                 cases={resultCases}
              />
           )}

           {/* RAW RESULT PAYLOAD FOR DEBUGGING / COMPREHENSIVE RECORDS */}
           <div className="pt-4">
              <h3 className="font-bold text-slate-800 text-lg mb-3">JSON Diagnostic Payload Manifest</h3>
              <div className="bg-slate-900 p-6 rounded-xl overflow-auto text-emerald-400 font-mono text-xs max-h-[300px]">
                  <pre>{JSON.stringify(currentResult, null, 2)}</pre>
              </div>
           </div>
           
        </div>
      )}
    </div>
  );
}
