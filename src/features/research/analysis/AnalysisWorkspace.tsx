import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, RefreshCw, BarChart2, CheckCircle, AlertTriangle, Play, Save, Plus, Trash2 } from 'lucide-react';
import { analysisAPI } from '../../../services/analysisBackend';
import { datasetService } from '../../../services/researchBackend';
import { LoadingScreen, EmptyState, ConfirmDialog } from '../../../components/research/CoherenceUI';
import { ExportButton } from '../ExportButton';
import { AnalysisVisualizer } from '../../../components/research/AnalysisVisualizer';

interface AnalysisWorkspaceProps {
  projectId?: string;
  publicationId?: string;
  datasetVersionId?: string;  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AnalysisWorkspace({ projectId, publicationId, datasetVersionId, onBack, triggerNotification }: AnalysisWorkspaceProps) {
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

  const [resultCases, setResultCases] = useState<any[]>([]);
  const [selectedVariablesList, setSelectedVariablesList] = useState<string[]>([]);
  const [loadingResultDetail, setLoadingResultDetail] = useState(false);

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
        analysisAPI.getDrafts(projectId!),
        analysisAPI.getVersions(projectId!),
        analysisAPI.getResults(projectId!),
        analysisAPI.getDatasets(projectId!),
        analysisAPI.getComputationResults(projectId!).catch(() => []) // Handle if not implemented fully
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
      const targetDatasetId = datasetVersionId || (datasets.length > 0 ? datasets[0].id : null);
      const res = await analysisAPI.createDraft(projectId!, {
         name: "New Analysis Draft",
         datasetVersionId: targetDatasetId
      });
      await loadData();
      const newDraft = await analysisAPI.getDraft((res as any).id);
      setCurrentDraft(newDraft);
      setView('draft');
      triggerNotification("Analysis draft created", 'success');
      if (!targetDatasetId) {
         triggerNotification("Please select a Dataset Version to begin analysis.", 'info');
      }
    } catch (e: any) {
      triggerNotification(e.message, 'error');
    }
  };

  const updateDraftField = (field: string, value: any) => {
    setCurrentDraft((prev: any) => ({ ...prev, [field]: value }));
  };
  
  const updateDraftVariables = (field: string, value: any) => {
    setCurrentDraft((prev: any) => ({ ...prev, variables: { ...prev.variables, [field]: value } }));
  };

  const saveDraft = async () => {
    try {
      await analysisAPI.updateDraft(currentDraft.id, {
        name: currentDraft.name,
        description: currentDraft.description,
        method: currentDraft.method,
        variables: currentDraft.variables,
        options: currentDraft.options,
        missingDataPolicy: currentDraft.missingDataPolicy,
        datasetVersionId: currentDraft.dataset_version_id
      });
      triggerNotification("Saved successfully", 'success');
      loadData();
    } catch (e: any) {
      triggerNotification(e.message, 'error');
    }
  };

  const handleConfirmPublish = async () => {
    try {
      await saveDraft();
      const res = await analysisAPI.publishDraft(currentDraft.id);
      triggerNotification("Published as Version: " + (res as any).id, 'success');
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
      await analysisAPI.deleteDraft(showDeleteConfirm.id);
      triggerNotification("Draft deleted", 'info');
      await loadData();
    } catch (e: any) {
      triggerNotification(e.message || "Failed to delete draft.", 'error');
    }
  };

  const testDraft = async () => {
    try {
      setTestResult(null);
      await saveDraft();
      const res = await analysisAPI.testDraft(currentDraft.id);
      setTestResult((res as any).result);
      triggerNotification("Test run complete", 'success');
    } catch (e: any) {
      triggerNotification(e.message, 'error');
    }
  };

  const publishDraft = () => {
    setShowPublishConfirm(true);
  };
  
  const runVersion = async (versionId: string) => {
    try {
      const res = await analysisAPI.runVersion(versionId);
      triggerNotification("Analysis Run completed: " + (res as any).id, 'success');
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
        setSelectedVariablesList(detail.version?.selectedVariables || []);
      } else {
        setResultCases([]);
        setSelectedVariablesList([]);
      }
      setView('result');
    } catch (err: any) {
      triggerNotification("Could not load associated cases: " + err.message, 'error');
      // Still let the user view what results exist
      setResultCases([]);
      setSelectedVariablesList([]);
      setView('result');
    } finally {
      setLoadingResultDetail(false);
    }
  };

  if (loading) return <LoadingScreen message="Loading Analysis Workspace..." submessage="Preparing statistical drafting and execution engine." />;
  if (error) return <div className="p-10 text-center text-rose-500">{error}</div>;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <ConfirmDialog
        isOpen={showPublishConfirm}
        onClose={() => setShowPublishConfirm(false)}
        onConfirm={handleConfirmPublish}
        title="Publish Analysis Version"
        message="Finalize this analysis configuration as an immutable version. You will no longer be able to edit this specific draft once published."
        confirmLabel="Publish"
      />
      <ConfirmDialog
        isOpen={showDeleteConfirm.isOpen}
        onClose={() => setShowDeleteConfirm({ isOpen: false, id: '' })}
        onConfirm={handleConfirmDelete}
        title="Delete Analysis Draft"
        message="Are you sure you want to delete this analysis configuration draft? This action is irreversible."
        confirmLabel="Delete"
        variant="danger"
      />
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => view === 'list' ? onBack() : setView('list')} className="p-2 hover:bg-slate-100 rounded-full transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-purple-600" /> 
            {view === 'list' ? 'Analysis Workspace' : view === 'draft' ? 'Edit Analysis Draft' : 'Analysis Result'}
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
          
          <div className="md:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-800 text-lg mb-4">Drafts</h2>
              <button onClick={handleCreateDraft} className="w-full py-2 mb-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition text-sm flex items-center justify-center gap-2">
                Create New Draft
              </button>
              <div className="space-y-2">
                {drafts.length === 0 ? (
                  <EmptyState 
                    icon={<BarChart2 className="w-8 h-8" />}
                    title="No Analysis Drafts"
                    description="Create a statistical analysis draft to define methods, variables, and hypothesis testing configurations."
                    action={{
                      label: "Create Draft",
                      onClick: handleCreateDraft,
                      icon: <Plus className="w-4 h-4" />
                    }}
                  />
                ) : drafts.map(d => (
                  <div key={d.id} className="p-3 border border-slate-200 rounded-lg hover:border-purple-300 cursor-pointer transition relative group" onClick={() => { setCurrentDraft(d); setView('draft'); }}>
                    <div className="flex justify-between items-start">
                      <div className="font-bold text-slate-800 truncate pr-6">{d.name}</div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDraft(d.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition opacity-0 group-hover:opacity-100"
                        title="Delete Analysis Draft"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs text-slate-500">Method: {d.method || 'Not set'}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-800 text-lg mb-4">Published Versions</h2>
              <div className="space-y-2">
                {versions.length === 0 ? (
                  <EmptyState 
                    icon={<CheckCircle className="w-8 h-8" />}
                    title="No Published Versions"
                    description="When you publish an analysis draft, it appears here as an executable version."
                  />
                ) : versions.map(v => (
                  <div key={v.id} className="p-3 border border-slate-200 rounded-lg">
                    <div className="font-bold text-slate-800">{v.name} (v{v.version_number})</div>
                    <div className="text-xs text-slate-500 mb-2">Method: {v.method}</div>
                    <button onClick={() => runVersion(v.id)} className="w-full py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-md transition text-xs flex items-center justify-center gap-1.5">
                      <Play className="w-3 h-3" /> Run Analysis
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <h2 className="font-bold text-slate-800 text-lg mb-4">Results</h2>
              <div className="space-y-2">
                {results.length === 0 ? (
                  <EmptyState 
                    icon={<Play className="w-8 h-8" />}
                    title="No Results Yet"
                    description="Run a published analysis version to see the statistical outputs and reports here."
                  />
                ) : results.map(r => (
                  <div key={r.id} className="p-3 border border-emerald-200 bg-emerald-50 rounded-lg cursor-pointer hover:border-emerald-400 transition" onClick={() => viewResult(r)}>
                    <div className="font-bold text-emerald-900">Result: {r.id.substring(0,8)}</div>
                    <div className="text-xs text-emerald-700">Analyzed Cases: {r.cases_analyzed}</div>
                    <div className="text-xs text-emerald-600 mt-1">{new Date(r.created_at).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      )}

      {view === 'draft' && currentDraft && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Draft Name</label>
                <input type="text" className="w-full p-2 border rounded-lg" value={currentDraft.name} onChange={e => updateDraftField('name', e.target.value)} />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Dataset Version</label>
                <select className="w-full p-2 border rounded-lg" value={currentDraft.dataset_version_id || ''} onChange={e => updateDraftField('dataset_version_id', e.target.value)}>
                  <option value="">-- Select a Dataset Version --</option>
                  {datasets.map(d => (
                    <option key={d.id} value={d.id}>{d.name} (v{d.version_number})</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Statistical Method</label>
                <select className="w-full p-2 border rounded-lg" value={currentDraft.method} onChange={e => updateDraftField('method', e.target.value)}>
                  <option value="">Select Method</option>
                  <option value="descriptive">Descriptive Summary</option>
                  <option value="pearson">Pearson Correlation</option>
                  <option value="spearman">Spearman Rank Correlation</option>
                  <option value="independent_t">Independent-Samples T-Test (Welch)</option>
                  <option value="paired_t">Paired-Samples T-Test</option>
                  <option value="anova">One-Way ANOVA</option>
                  <option value="mann_whitney">Mann-Whitney U</option>
                  <option value="wilcoxon">Wilcoxon Signed-Rank</option>
                  <option value="kruskal_wallis">Kruskal-Wallis</option>
                  <option value="chi_square">Chi-Square Test of Independence</option>
                </select>
              </div>

              {currentDraft.method && (
                <div className="space-y-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
                   <h3 className="font-bold text-sm text-slate-800">Variable Roles</h3>
                   {['descriptive'].includes(currentDraft.method) && (
                     <div>
                       <label className="block text-xs font-bold text-slate-600 mb-1">Target Variable</label>
                       <input type="text" placeholder="Variable ID (e.g. gad-q1)" className="w-full p-2 text-sm border rounded-lg" value={currentDraft.variables?.target || ''} onChange={e => updateDraftVariables('target', e.target.value)} />
                     </div>
                   )}
                   {['pearson', 'spearman', 'paired_t', 'wilcoxon', 'chi_square'].includes(currentDraft.method) && (
                     <>
                       <div>
                         <label className="block text-xs font-bold text-slate-600 mb-1">Variable 1</label>
                         <input type="text" placeholder="Variable ID" className="w-full p-2 text-sm border rounded-lg" value={currentDraft.variables?.var1 || ''} onChange={e => updateDraftVariables('var1', e.target.value)} />
                       </div>
                       <div>
                         <label className="block text-xs font-bold text-slate-600 mb-1">Variable 2</label>
                         <input type="text" placeholder="Variable ID" className="w-full p-2 text-sm border rounded-lg" value={currentDraft.variables?.var2 || ''} onChange={e => updateDraftVariables('var2', e.target.value)} />
                       </div>
                     </>
                   )}
                   {['independent_t', 'anova', 'mann_whitney', 'kruskal_wallis'].includes(currentDraft.method) && (
                     <>
                       <div>
                         <label className="block text-xs font-bold text-slate-600 mb-1">Dependent Variable (Numeric)</label>
                         <input type="text" placeholder="Variable ID" className="w-full p-2 text-sm border rounded-lg" value={currentDraft.variables?.dependent || ''} onChange={e => updateDraftVariables('dependent', e.target.value)} />
                       </div>
                       <div>
                         <label className="block text-xs font-bold text-slate-600 mb-1">Grouping Variable (Categorical)</label>
                         <input type="text" placeholder="Variable ID" className="w-full p-2 text-sm border rounded-lg" value={currentDraft.variables?.grouping || ''} onChange={e => updateDraftVariables('grouping', e.target.value)} />
                       </div>
                     </>
                   )}
                </div>
              )}

              <div className="pt-4 space-y-2 border-t border-slate-100">
                <button onClick={saveDraft} className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition text-sm flex items-center justify-center gap-2">
                  <Save className="w-4 h-4" /> Save Configuration
                </button>
                <button onClick={testDraft} className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg transition text-sm flex items-center justify-center gap-2">
                  <Play className="w-4 h-4" /> Preview / Test Runner
                </button>
                <button onClick={publishDraft} className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition text-sm flex items-center justify-center gap-2 mt-4">
                  <CheckCircle className="w-4 h-4" /> Publish Configuration Version
                </button>
              </div>
            </div>
          </div>
          <div className="lg:col-span-2">
             <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm h-full">
                <h2 className="font-bold text-slate-800 text-lg mb-4 flex items-center gap-2">Test Runner Output</h2>
                {testResult ? (
                  <div className="bg-slate-900 p-4 rounded-xl overflow-auto text-emerald-400 font-mono text-sm max-h-[600px]">
                     {testResult.error ? (
                        <div className="text-rose-400">Error: {testResult.error}</div>
                     ) : (
                        <pre>{JSON.stringify(testResult, null, 2)}</pre>
                     )}
                  </div>
                ) : (
                  <div className="text-center p-10 text-slate-400 italic">
                     Click "Preview / Test Runner" to execute the analysis configuration against the dataset.
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {view === 'result' && currentResult && (
        <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm">
           <div className="flex items-center justify-between mb-6">
              <h2 className="font-bold text-emerald-900 text-xl">Analysis Result Set</h2>
              <div className="text-sm font-mono bg-slate-100 px-3 py-1 rounded-full text-slate-600">ID: {currentResult.id}</div>
           </div>
           
           <div className="grid grid-cols-3 gap-6 mb-8">
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                 <div className="text-xs font-bold text-emerald-600 uppercase mb-1">Analyzed Cases</div>
                 <div className="text-2xl font-black text-emerald-900">{currentResult.cases_analyzed}</div>
              </div>
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                 <div className="text-xs font-bold text-emerald-600 uppercase mb-1">Excluded Cases</div>
                 <div className="text-2xl font-black text-emerald-900">{currentResult.cases_excluded}</div>
              </div>
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                 <div className="text-xs font-bold text-emerald-600 uppercase mb-1">Execution Time</div>
                 <div className="text-sm font-bold text-emerald-900">{new Date(currentResult.created_at).toLocaleString()}</div>
              </div>
           </div>

           <h3 className="font-bold text-slate-800 text-lg mb-3 border-b pb-2 border-slate-100">Statistical Outputs</h3>
           <div className="bg-slate-900 p-6 rounded-xl overflow-auto text-emerald-400 font-mono text-sm mb-6">
               <pre>{JSON.stringify(currentResult.results, null, 2)}</pre>
           </div>

           {loadingResultDetail ? (
              <div className="py-12 text-center text-slate-400 text-xs italic animate-pulse">
                 Loading diagnostics and hypothesis test plots...
              </div>
           ) : (
              <AnalysisVisualizer 
                 method={currentResult.method || ""}
                 variables={currentResult.variables || {}}
                 cases={resultCases}
                 selectedVariablesList={selectedVariablesList}
              />
           )}
           
           <div className="mt-6 p-4 bg-amber-50 rounded-xl border border-amber-200 text-sm text-amber-800 flex gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                 <strong>Interpretation Note:</strong> Do not automatically claim statistical significance or causation based solely on test results. Ensure assumption diagnostics are reviewed and effect sizes are appropriately contextualized.
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
