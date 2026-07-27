import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, RefreshCw, CheckCircle, AlertTriangle, Play, Save, 
  Plus, ChevronDown, ChevronUp, Sparkles, Activity, Layers, Shield, 
  BarChart2, Calculator, Database, HelpCircle
} from 'lucide-react';
import { analysisAPI } from '../../../services/analysisBackend';
import { datasetService } from '../../../services/researchBackend';
import { LoadingScreen, EmptyState } from '../../../components/research/CoherenceUI';
import { useNavigate } from 'react-router-dom';
import { AnalysisVisualizer } from '../../../components/research/AnalysisVisualizer';

interface AnalyzeWorkspaceProps {
  projectId?: string;
  datasetVersionId?: string;  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function AnalyzeWorkspace({ 
  projectId, 
  datasetVersionId, 
  onBack, 
  triggerNotification 
}: AnalyzeWorkspaceProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mode state: basic or advanced (persisted in localStorage)
  const [mode, setMode] = useState<'basic' | 'advanced'>(() => {
    const saved = localStorage.getItem('ms_analyze_mode');
    return (saved === 'advanced' ? 'advanced' : 'basic');
  });

  // State to control collapsed advanced section when in basic mode
  const [isAdvancedSectionExpanded, setIsAdvancedSectionExpanded] = useState(false);

  // Data references
  const [datasets, setDatasets] = useState<any[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [datasetDetail, setDatasetDetail] = useState<any>(null);
  const [variables, setVariables] = useState<string[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Basic Mode - Describe My Data states
  const [descriptiveVar, setDescriptiveVar] = useState<string>('');
  const [descriptiveLoading, setDescriptiveLoading] = useState(false);
  const [descriptiveProgress, setDescriptiveProgress] = useState<string>('');
  const [descriptiveResult, setDescriptiveResult] = useState<any>(null);

  // Basic Mode - Compare Groups states
  const [dependentVar, setDependentVar] = useState<string>('');
  const [groupingVar, setGroupingVar] = useState<string>('');
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareProgress, setCompareProgress] = useState<string>('');
  const [compareResult, setCompareResult] = useState<any>(null);
  const [compareTestType, setCompareTestType] = useState<string>('auto');

  // Sync mode changes to localStorage
  const handleModeChange = (newMode: 'basic' | 'advanced') => {
    setMode(newMode);
    localStorage.setItem('ms_analyze_mode', newMode);
    triggerNotification(`Switched to ${newMode === 'basic' ? 'Basic' : 'Advanced'} Analysis mode`, 'info');
  };

  useEffect(() => {
    if (!projectId) {
      setError("No project ID provided.");
      setLoading(false);
      return;
    }
    initWorkspace();
  }, [projectId]);

  const initWorkspace = async () => {
    try {
      setLoading(true);
      setError(null);
      const ds = await analysisAPI.getDatasets(projectId!);
      setDatasets(ds);

      if (ds.length > 0) {
        // Resolve chosen dataset ID
        const targetId = (datasetVersionId && datasetVersionId !== 'active') 
          ? datasetVersionId 
          : ds[0].id;
        setSelectedDatasetId(targetId);
      } else {
        setLoading(false);
      }
    } catch (err: any) {
      setError(err.message || "Failed to initialize workspace.");
      setLoading(false);
    }
  };

  // Fetch detailed dataset version (contains variables and cases) when selection changes
  useEffect(() => {
    if (selectedDatasetId) {
      loadDatasetDetails(selectedDatasetId);
    }
  }, [selectedDatasetId]);

  const loadDatasetDetails = async (versionId: string) => {
    try {
      setLoadingDetail(true);
      const detail = await datasetService.fetchVersionDetail(versionId);
      setDatasetDetail(detail.version);
      
      // Load variable definitions
      const vars = detail.version?.selectedVariables || [];
      setVariables(vars);
      setCases(detail.cases || []);

      // Reset card states
      setDescriptiveVar(vars[0] || '');
      setDependentVar(vars[0] || '');
      setGroupingVar(vars[1] || vars[0] || '');
      setDescriptiveResult(null);
      setCompareResult(null);
    } catch (err: any) {
      triggerNotification("Failed to fetch dataset version variables", 'error');
    } finally {
      setLoadingDetail(false);
      setLoading(false);
    }
  };

  // Run Descriptives pipeline
  const runDescriptives = async () => {
    if (!descriptiveVar) {
      triggerNotification("Please select a target variable first", 'error');
      return;
    }

    try {
      setDescriptiveLoading(true);
      setDescriptiveResult(null);
      
      setDescriptiveProgress("Initializing Descriptives draft...");
      const draft = await analysisAPI.createDraft(projectId!, {
        name: `Descriptive Summary: ${descriptiveVar}`,
        datasetVersionId: selectedDatasetId,
        method: 'descriptive',
        variables: { target: descriptiveVar },
        options: {},
        missingDataPolicy: 'pairwise'
      });

      setDescriptiveProgress("Executing test-run simulations...");
      await analysisAPI.testDraft(draft.id);

      setDescriptiveProgress("Publishing statistical version...");
      const published = await analysisAPI.publishDraft(draft.id);

      setDescriptiveProgress("Generating result summaries...");
      const run = await analysisAPI.runVersion(published.id);

      setDescriptiveProgress("Fetching outputs...");
      const finalResult = await analysisAPI.getResult(run.id);

      setDescriptiveResult(finalResult.results?.[descriptiveVar] || null);
      triggerNotification("Descriptives analysis complete!", "success");
    } catch (err: any) {
      triggerNotification(err.message || "Descriptives run failed.", 'error');
    } finally {
      setDescriptiveLoading(false);
      setDescriptiveProgress("");
    }
  };

  // Run Group Comparisons pipeline
  const runComparison = async () => {
    if (!dependentVar || !groupingVar) {
      triggerNotification("Please select both dependent and grouping variables", 'error');
      return;
    }

    if (dependentVar === groupingVar) {
      triggerNotification("Dependent and Grouping variables must be distinct", 'error');
      return;
    }

    try {
      setCompareLoading(true);
      setCompareResult(null);
      setCompareTestType(null);

      // Determine grouping levels count from dataset cases
      setCompareProgress("Assessing grouping levels...");
      const uniqueLevels = new Set(
        cases.map(c => c?.values?.[groupingVar] !== undefined ? c?.values?.[groupingVar] : c?.[groupingVar])
             .filter(v => v !== undefined && v !== null && v !== "")
      );
      
      const levelCount = uniqueLevels.size;
      if (levelCount < 2) {
        throw new Error(`Grouping variable '${groupingVar}' must have at least 2 distinct levels in your dataset. Detected levels: ${Array.from(uniqueLevels).join(', ') || 'none'}`);
      }

      // Auto-select test type if not explicitly set
      let finalTestType = compareTestType;
      if (!finalTestType || finalTestType === 'auto') {
        finalTestType = levelCount === 2 ? 'independent_t' : 'anova';
      }
      setCompareTestType(finalTestType);

      setCompareProgress(`Initializing ${finalTestType === 'independent_t' ? 'Independent T-Test' : finalTestType === 'anova' ? 'One-Way ANOVA' : finalTestType === 'mann_whitney' ? 'Mann-Whitney U' : finalTestType === 'kruskal_wallis' ? 'Kruskal-Wallis' : 'Analysis'}...`);
      const draft = await analysisAPI.createDraft(projectId!, {
        name: `Group Comparison: ${dependentVar} by ${groupingVar}`,
        datasetVersionId: selectedDatasetId,
        method: finalTestType,
        variables: { dependent: dependentVar, grouping: groupingVar },
        options: {},
        missingDataPolicy: 'pairwise'
      });

      setCompareProgress("Simulating cell distributions...");
      await analysisAPI.testDraft(draft.id);

      setCompareProgress("Publishing comparison version...");
      const published = await analysisAPI.publishDraft(draft.id);

      setCompareProgress("Executing hypothesis test algorithms...");
      const run = await analysisAPI.runVersion(published.id);

      setCompareProgress("Retrieving hypothesis report...");
      const finalResult = await analysisAPI.getResult(run.id);

      setCompareResult(finalResult.results || null);
      triggerNotification("Group comparison complete!", "success");
    } catch (err: any) {
      triggerNotification(err.message || "Group comparison failed.", 'error');
    } finally {
      setCompareLoading(false);
      setCompareProgress("");
    }
  };

  if (loading) {
    return <LoadingScreen message="Loading Statistical Workspaces..." submessage="Preparing unified analysis dashboard." />;
  }

  if (error) {
    return (
      <div className="p-12 text-center max-w-xl mx-auto space-y-4">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Workspace Load Error</h2>
        <p className="text-slate-600 text-sm">{error}</p>
        <button onClick={onBack} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition">
          Return to Project Dashboard
        </button>
      </div>
    );
  }

  if (datasets.length === 0) {
    return (
      <div className="max-w-xl mx-auto mt-20 p-8 border border-dashed border-slate-200 bg-white rounded-2xl text-center space-y-4">
        <Database className="w-12 h-12 text-slate-300 mx-auto" />
        <h3 className="text-lg font-bold text-slate-900">No Frozen Datasets Found</h3>
        <p className="text-sm text-slate-500 max-w-sm mx-auto">
          Statistical analysis runs on frozen dataset versions. Please freeze a dataset in the Data Workspace to begin.
        </p>
        <div className="flex justify-center gap-3">
          <button onClick={onBack} className="px-4 py-2 border rounded-lg text-slate-600 hover:bg-slate-50 transition text-sm font-semibold">
            Back
          </button>
          <button onClick={() => navigate(`/research/projects/${projectId}?tab=data_workspace`)} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition text-sm font-bold shadow-sm">
            Go to Data Workspace
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full transition">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
              <Calculator className="w-6 h-6 text-purple-600" />
              Statistical Analysis
            </h1>
            <p className="text-slate-500 text-xs font-medium">
              Run descriptive statistics, group comparisons, and advanced factor analysis on frozen datasets.
            </p>
          </div>
        </div>

        {/* DATASET VERSION & MODE CONTROLS */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-100 border p-1 rounded-xl">
            <button
              onClick={() => handleModeChange('basic')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === 'basic' ? 'bg-white text-purple-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Basic
            </button>
            <button
              onClick={() => handleModeChange('advanced')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode === 'advanced' ? 'bg-white text-purple-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Advanced
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 uppercase">Dataset:</span>
            <select
              value={selectedDatasetId || ''}
              onChange={e => setSelectedDatasetId(e.target.value)}
              className="p-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-purple-100 focus:border-purple-500"
            >
              {datasets.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name} (v{d.versionNumber || d.version_number})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loadingDetail ? (
        <div className="p-16 text-center space-y-2">
          <RefreshCw className="w-6 h-6 text-purple-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">Analyzing dataset variables...</p>
        </div>
      ) : (
        <div className="space-y-8">
          
          {/* BASIC MODE VIEWS */}
          {mode === 'basic' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* CARD 1: DESCRIBE MY DATA */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                      <BarChart2 className="w-5 h-5 text-purple-500" />
                      Describe My Data
                    </h3>
                    <span className="px-2 py-0.5 bg-purple-50 text-[10px] font-bold text-purple-700 uppercase rounded-md">Descriptive Summary</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Examine distribution metrics, central tendency, dispersion, and simple diagnostics for target survey variables.
                  </p>
                  
                  {/* VARIABLE SELECTOR */}
                  <div className="mt-4">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Target Variable</label>
                    <select
                      value={descriptiveVar}
                      onChange={e => setDescriptiveVar(e.target.value)}
                      className="w-full p-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-slate-55 focus:border-purple-400 outline-none"
                    >
                      {variables.map(v => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={runDescriptives}
                    disabled={descriptiveLoading || variables.length === 0}
                    className="w-full py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold rounded-xl transition text-xs flex items-center justify-center gap-2 shadow-sm"
                  >
                    {descriptiveLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>{descriptiveProgress}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Run Descriptives</span>
                      </>
                    )}
                  </button>
                </div>

                {/* RESULTS OUTPUT */}
                {descriptiveResult && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between border-b pb-1.5 border-slate-200">
                      <span className="text-xs font-bold text-slate-800">Result Metrics ({descriptiveVar})</span>
                      <span className="text-[10px] font-semibold text-slate-500">N = {descriptiveResult.N}</span>
                    </div>
                    {descriptiveResult.error ? (
                      <div className="text-xs text-rose-500 font-mono flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4" /> {descriptiveResult.error}
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3 font-mono text-xs text-slate-700">
                          <div className="p-2.5 bg-white border border-slate-100 rounded-lg shadow-sm">
                            <div className="text-[10px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">Mean</div>
                            <div className="text-base font-bold text-slate-800">{Number(descriptiveResult.mean).toFixed(4)}</div>
                          </div>
                          <div className="p-2.5 bg-white border border-slate-100 rounded-lg shadow-sm">
                            <div className="text-[10px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">Std Dev</div>
                            <div className="text-base font-bold text-slate-800">{Number(descriptiveResult.sd).toFixed(4)}</div>
                          </div>
                          <div className="p-2.5 bg-white border border-slate-100 rounded-lg shadow-sm">
                            <div className="text-[10px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">Median</div>
                            <div className="text-base font-bold text-slate-800">{Number(descriptiveResult.median).toFixed(1)}</div>
                          </div>
                          <div className="p-2.5 bg-white border border-slate-100 rounded-lg shadow-sm">
                            <div className="text-[10px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">Range (Min - Max)</div>
                            <div className="text-sm font-bold text-slate-800">{descriptiveResult.min} to {descriptiveResult.max}</div>
                          </div>
                        </div>

                        <AnalysisVisualizer 
                          method="descriptive"
                          variables={{ target: descriptiveVar }}
                          cases={cases}
                          selectedVariablesList={variables}
                        />
                      </>
                    )}
                  </motion.div>
                )}
              </div>

              {/* CARD 2: COMPARE GROUPS */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                      <Layers className="w-5 h-5 text-purple-500" />
                      Compare Groups
                    </h3>
                    <span className="px-2 py-0.5 bg-purple-50 text-[10px] font-bold text-purple-700 uppercase rounded-md">Hypothesis Testing</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Test differences between cells. Autodetects Welch's T-Test for 2 levels, or One-Way ANOVA for 3+ grouping levels.
                  </p>
                  
                  <div className="grid grid-cols-3 gap-3 mt-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Dependent (Numeric)</label>
                      <select
                        value={dependentVar}
                        onChange={e => setDependentVar(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 focus:border-purple-400 outline-none"
                      >
                        {variables.map(v => (
                          <option key={v} value={v}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Grouping (Categorical)</label>
                      <select
                        value={groupingVar}
                        onChange={e => setGroupingVar(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 focus:border-purple-400 outline-none"
                      >
                        {variables.map(v => (
                          <option key={v} value={v}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Test Type</label>
                      <select
                        value={compareTestType}
                        onChange={e => setCompareTestType(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-slate-50 focus:border-purple-400 outline-none"
                      >
                        <option value="auto">Auto-detect</option>
                        <option value="independent_t">Independent T-Test</option>
                        <option value="anova">One-Way ANOVA</option>
                        <option value="mann_whitney">Mann-Whitney U</option>
                        <option value="kruskal_wallis">Kruskal-Wallis</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={runComparison}
                    disabled={compareLoading || variables.length < 2}
                    className="w-full py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-100 disabled:text-slate-400 text-white font-bold rounded-xl transition text-xs flex items-center justify-center gap-2 shadow-sm"
                  >
                    {compareLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>{compareProgress}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Run Group Comparison</span>
                      </>
                    )}
                  </button>
                </div>

                {/* RESULTS OUTPUT */}
                {compareResult && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    {compareResult.error ? (
                      <div className="text-xs text-rose-500 font-mono flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                        <span>{compareResult.error}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between border-b pb-1.5 border-slate-200">
                          <span className="text-xs font-bold text-slate-800">
                            {compareTestType === 'independent_t' ? "Welch T-Test Result" : 
                             compareTestType === 'anova' ? "One-Way ANOVA Result" : 
                             compareTestType === 'mann_whitney' ? "Mann-Whitney U Result" :
                             compareTestType === 'kruskal_wallis' ? "Kruskal-Wallis Result" :
                             "Test Result"}
                          </span>
                          <span className={`px-2 py-0.5 text-[9px] font-black uppercase rounded-md ${
                            Number(compareResult.p_value) < 0.05 ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {Number(compareResult.p_value) < 0.05 ? 'Significant (p < 0.05)' : 'Not Significant'}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3 font-mono text-xs text-slate-700">
                          <div className="p-2 bg-white border border-slate-100 rounded-lg">
                            <div className="text-[9px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">
                              {compareTestType === 'independent_t' ? 't-statistic' : 
                               compareTestType === 'anova' ? 'F-statistic' : 
                               compareTestType === 'mann_whitney' ? 'U-statistic' : 
                               compareTestType === 'kruskal_wallis' ? 'H-statistic' : 
                               'Statistic'}
                            </div>
                            <div className="text-sm font-bold text-slate-800">{Number(compareResult.statistic).toFixed(4)}</div>
                          </div>
                          
                          <div className="p-2 bg-white border border-slate-100 rounded-lg">
                            <div className="text-[9px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">p-value</div>
                            <div className="text-sm font-bold text-slate-800">
                              {Number(compareResult.p_value) < 0.001 ? '< 0.001' : Number(compareResult.p_value).toFixed(4)}
                            </div>
                          </div>

                          <div className="p-2 bg-white border border-slate-100 rounded-lg">
                            <div className="text-[9px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">Degrees of Freedom</div>
                            <div className="text-xs font-bold text-slate-800">
                              {compareResult.df2 !== undefined && compareResult.df2 !== null
                                ? `df = (${compareResult.df}, ${compareResult.df2})`
                                : compareResult.df !== undefined && compareResult.df !== null
                                ? `df = ${Number(compareResult.df).toFixed(1)}`
                                : 'N/A'
                              }
                            </div>
                          </div>

                          <div className="p-2 bg-white border border-slate-100 rounded-lg">
                            <div className="text-[9px] font-bold text-slate-400 mb-0.5 uppercase tracking-wider">Effect Size ({compareResult.effect_size_type})</div>
                            <div className="text-sm font-bold text-slate-800">{Number(compareResult.effect_size).toFixed(4)}</div>
                          </div>
                        </div>

                        {compareResult.diagnostics && compareResult.diagnostics.length > 0 && (
                          <div className="mt-2 p-2 bg-amber-50 border border-amber-100 text-[10px] text-amber-700 rounded-lg flex gap-1.5 items-start">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold">Diagnostics:</span> {compareResult.diagnostics.join("; ")}
                            </div>
                          </div>
                        )}

                        {compareResult.assumptionChecks && (
                          <div className="mt-3 space-y-2 border-t pt-3 border-slate-200">
                            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Statistical Assumptions Validation</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {/* Normality Check */}
                              {compareResult.assumptionChecks.normality && (
                                <div className="p-2.5 bg-white rounded-xl border border-slate-200/60 flex flex-col justify-between">
                                  <div className="text-[10px] font-bold text-slate-500 flex items-center justify-between pb-1 border-b border-slate-100 mb-1.5">
                                    <span>Normality (Shapiro-Francia)</span>
                                    {Object.values(compareResult.assumptionChecks.normality).every((n: any) => n.normal) ? (
                                      <span className="text-[8px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1 rounded uppercase font-black">Passed</span>
                                    ) : (
                                      <span className="text-[8px] bg-amber-50 text-amber-700 border border-amber-100 px-1 rounded uppercase font-black">Warning</span>
                                    )}
                                  </div>
                                  <div className="space-y-1">
                                    {Object.entries(compareResult.assumptionChecks.normality).map(([group, val]: [string, any]) => (
                                      <div key={group} className="text-[10px] font-mono text-slate-600 flex justify-between items-center">
                                        <span className="truncate max-w-[100px] font-semibold text-slate-700">{group}:</span>
                                        <span className="text-[9px]">W={val.statistic.toFixed(3)} p={val.p_value >= 0.001 ? val.p_value.toFixed(3) : "<0.001"}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Homogeneity Check */}
                              {compareResult.assumptionChecks.homogeneity && (
                                <div className="p-2.5 bg-white rounded-xl border border-slate-200/60 flex flex-col justify-between">
                                  <div className="text-[10px] font-bold text-slate-500 flex items-center justify-between pb-1 border-b border-slate-100 mb-1.5">
                                    <span>Homogeneity (Levene's)</span>
                                    {compareResult.assumptionChecks.homogeneity.equalVar ? (
                                      <span className="text-[8px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1 rounded uppercase font-black">Passed</span>
                                    ) : (
                                      <span className="text-[8px] bg-amber-50 text-amber-700 border border-amber-100 px-1 rounded uppercase font-black">Warning</span>
                                    )}
                                  </div>
                                  <div className="space-y-1 flex flex-col justify-center h-full">
                                    <div className="text-[10px] font-mono text-slate-600 flex justify-between items-center">
                                      <span className="font-semibold text-slate-700">F-Statistic:</span>
                                      <span className="text-[9px]">{compareResult.assumptionChecks.homogeneity.statistic.toFixed(3)}</span>
                                    </div>
                                    <div className="text-[10px] font-mono text-slate-600 flex justify-between items-center">
                                      <span className="font-semibold text-slate-700">p-value:</span>
                                      <span className="text-[9px]">
                                        {compareResult.assumptionChecks.homogeneity.p_value >= 0.001 
                                          ? compareResult.assumptionChecks.homogeneity.p_value.toFixed(3) 
                                          : "<0.001"
                                        }
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <AnalysisVisualizer 
                          method={compareTestType || 'independent_t'}
                          variables={{ dependent: dependentVar, grouping: groupingVar }}
                          cases={cases}
                          selectedVariablesList={variables}
                        />
                      </>
                    )}
                  </motion.div>
                )}
              </div>

              {/* CARD 3: CHECK RELIABILITY */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 lg:col-span-2">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                      <Shield className="w-5 h-5 text-purple-500" />
                      Check Reliability & Consistency
                    </h3>
                    <span className="px-2 py-0.5 bg-purple-50 text-[10px] font-bold text-purple-700 uppercase rounded-md">Scale Psychometrics</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Evaluate test scale item coherence via Cronbach's Alpha, McDonald's Omega coefficient, inter-item covariances, and item-rest correlation summaries. Generates full immutable records.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pt-2 gap-3 border-t border-slate-100">
                  <div className="text-xs text-slate-500 font-medium">
                    Provides rigorous validation of classical psychometric constraints.
                  </div>
                  <button
                    onClick={() => navigate(`/research/projects/${projectId}/datasets/${selectedDatasetId}/psychometrics`)}
                    className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition text-xs flex items-center justify-center gap-2 shadow-sm shrink-0"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Open Psychometrics Workspace</span>
                  </button>
                </div>
              </div>

            </div>
          )}

          {/* ADVANCED SECTION */}
          <div>
            {mode === 'advanced' ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b pb-2 border-slate-200">
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Advanced Analytics Suites</h2>
                  <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-[10px] font-black text-indigo-700 rounded-md">Full Control</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* ADVANCED CARD 1: EFA */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-purple-300 transition">
                    <div>
                      <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <BarChart2 className="w-5 h-5 text-purple-500" />
                        Exploratory Factor Analysis (EFA)
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Assess dimensionality, evaluate common variance diagnostics via Bartlett's and KMO, run principal component extraction and Varimax or Promax Oblique rotations.
                      </p>
                    </div>
                    <button 
                      onClick={() => navigate(`/research/projects/${projectId}/datasets/${selectedDatasetId}/efa`)}
                      className="w-full py-2 bg-slate-50 hover:bg-purple-50 hover:text-purple-700 text-slate-700 border border-slate-200 hover:border-purple-200 font-bold rounded-xl text-xs transition"
                    >
                      Launch EFA Workspace &rarr;
                    </button>
                  </div>

                  {/* ADVANCED CARD 2: REGRESSION */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-purple-300 transition">
                    <div>
                      <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <Activity className="w-5 h-5 text-purple-500" />
                        Regression & modeling
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Formulate predictive equations. Supports Simple Linear, Multiple Linear, and Binary Logistic models with robust multivariate regression diagnostic metrics.
                      </p>
                    </div>
                    <button 
                      onClick={() => navigate(`/research/projects/${projectId}/datasets/${selectedDatasetId}/modeling`)}
                      className="w-full py-2 bg-slate-50 hover:bg-purple-50 hover:text-purple-700 text-slate-700 border border-slate-200 hover:border-purple-200 font-bold rounded-xl text-xs transition"
                    >
                      Launch Modeling Workspace &rarr;
                    </button>
                  </div>

                  {/* ADVANCED CARD 3: DATA EXPLORER */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-purple-300 transition">
                    <div>
                      <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <Database className="w-5 h-5 text-purple-500" />
                        Data Explorer & Custom Drafting
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Design custom statistical pipelines, execute multi-test matrices (Chi-Square, Spearman, Mann-Whitney), and inspect raw test output models directly.
                      </p>
                    </div>
                    <button 
                      onClick={() => navigate(`/research/projects/${projectId}/datasets/${selectedDatasetId}/explore`)}
                      className="w-full py-2 bg-slate-50 hover:bg-purple-50 hover:text-purple-700 text-slate-700 border border-slate-200 hover:border-purple-200 font-bold rounded-xl text-xs transition"
                    >
                      Launch Data Explorer &rarr;
                    </button>
                  </div>

                  {/* ADVANCED CARD 4: AI REPORTS */}
                  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-purple-300 transition">
                    <div>
                      <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-purple-500" />
                        AI Analysis & Report Synthesis
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Employ Gemini AI model synthesis to automatically analyze dataset results, summarize insights, and produce production-ready research drafts.
                      </p>
                    </div>
                    <button 
                      onClick={() => navigate(`/research/projects/${projectId}?tab=ai_analysis`)}
                      className="w-full py-2 bg-slate-50 hover:bg-purple-50 hover:text-purple-700 text-slate-700 border border-slate-200 hover:border-purple-200 font-bold rounded-xl text-xs transition"
                    >
                      Launch AI Report Suite &rarr;
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* COLLAPSED ADVANCED SECTION IN BASIC MODE */
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <button
                  onClick={() => setIsAdvancedSectionExpanded(!isAdvancedSectionExpanded)}
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-5 h-5 text-slate-400" />
                    <div>
                      <h3 className="font-bold text-slate-700 text-sm">Advanced Statistical Workspaces</h3>
                      <p className="text-xs text-slate-400">Factor analysis, multivariable linear modeling, drafting pipeline, and AI reports.</p>
                    </div>
                  </div>
                  {isAdvancedSectionExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-500" />
                  )}
                </button>

                <AnimatePresence>
                  {isAdvancedSectionExpanded && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: "auto" }}
                      exit={{ height: 0 }}
                      className="overflow-hidden border-t border-slate-100 bg-slate-50/50"
                    >
                      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 bg-white border rounded-xl flex items-center justify-between shadow-sm">
                          <div>
                            <h4 className="font-bold text-xs text-slate-800">Factor Analysis (EFA)</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">Scale validation & dimensions</p>
                          </div>
                          <button
                            onClick={() => handleModeChange('advanced')}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-purple-50 hover:text-purple-700 text-[10px] font-bold rounded-lg transition"
                          >
                            Explore
                          </button>
                        </div>

                        <div className="p-4 bg-white border rounded-xl flex items-center justify-between shadow-sm">
                          <div>
                            <h4 className="font-bold text-xs text-slate-800">Regression Modeling</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">Linear & logistic predictive models</p>
                          </div>
                          <button
                            onClick={() => handleModeChange('advanced')}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-purple-50 hover:text-purple-700 text-[10px] font-bold rounded-lg transition"
                          >
                            Explore
                          </button>
                        </div>

                        <div className="p-4 bg-white border rounded-xl flex items-center justify-between shadow-sm">
                          <div>
                            <h4 className="font-bold text-xs text-slate-800">Data Explorer</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">Manual pipeline drafting & matrix runs</p>
                          </div>
                          <button
                            onClick={() => handleModeChange('advanced')}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-purple-50 hover:text-purple-700 text-[10px] font-bold rounded-lg transition"
                          >
                            Explore
                          </button>
                        </div>

                        <div className="p-4 bg-white border rounded-xl flex items-center justify-between shadow-sm">
                          <div>
                            <h4 className="font-bold text-xs text-slate-800">AI Report Synthesis</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">Automated research report drafts</p>
                          </div>
                          <button
                            onClick={() => handleModeChange('advanced')}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-purple-50 hover:text-purple-700 text-[10px] font-bold rounded-lg transition"
                          >
                            Explore
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
