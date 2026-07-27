import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Activity, 
  TrendingUp, 
  ShieldAlert, 
  CheckCircle, 
  HelpCircle, 
  RefreshCw, 
  Layers, 
  LineChart as LineIcon, 
  Sparkles, 
  AlertTriangle,
  ArrowRight,
  Database,
  Grid,
  BarChart3,
  BookOpen
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell,
  ReferenceLine,
  Legend
} from 'recharts';
import { psychometricAPI } from '../../services/psychometricBackend';
import { efaAPI } from '../../services/efaBackend';
import { modelingAPI } from '../../services/modelingBackend';
import { datasetService } from '../../services/researchBackend';

// ==========================================
// TYPE DEFINITIONS FOR RESULTS
// ==========================================

export interface PipelineLog {
  id: string;
  projectId: string;
  datasetVersionId: string;
  stage: 'pipeline_init' | 'scoring' | 'psychometrics' | 'efa' | 'regression' | 'pipeline_complete';
  status: 'success' | 'failed' | 'warning';
  message: string;
  createdAt: string;
}

export interface DatasetVersion {
  id: string;
  projectId: string;
  name: string;
  description: string;
  versionNumber: number;
  createdAt: string;
}

export interface PsychometricResult {
  id: string;
  projectId: string;
  dataset_version_id: string;
  created_at: string;
  cases_original: number;
  cases_analyzed: number;
  cases_excluded: number;
  results: {
    cronbachAlpha: number;
    standardizedAlpha: number;
    itemsCount: number;
    itemStats: Array<{
      variableName: string;
      validN: number;
      mean: number | null;
      sd: number | null;
      variance: number | null;
    }>;
    itemTotalResults: Array<{
      variableName: string;
      itemMean: number;
      itemVariance: number;
      correctedItemTotalCorrelation: number;
      alphaIfDeleted: number;
      alphaIfDeletedChange: number;
    }>;
    diagnostics: string[];
    warnings: string[];
  };
}

export interface EfaResult {
  id: string;
  projectId: string;
  dataset_version_id: string;
  created_at: string;
  cases_original: number;
  cases_analyzed: number;
  cases_excluded: number;
  results: {
    items: string[];
    rotatedLoadings?: number[][]; // [numItems][numFactors]
    loadings: number[][]; // Unrotated
    factorVariance: Array<{
      factorIndex: number;
      ssLoadings: number;
      varianceProportion: number;
      cumulativeVarianceProportion: number;
    }>;
    kmo: {
      overall: number;
      items: Record<string, number>;
    };
    bartlett: {
      chiSquare: number;
      df: number;
      pValue: number;
    };
    parallelAnalysisRecommended?: number;
    kaiserRecommended?: number;
  };
}

export interface RegressionResult {
  id: string;
  projectId: string;
  dataset_version_id: string;
  created_at: string;
  cases_original: number;
  cases_analyzed: number;
  cases_excluded: number;
  results: {
    N: number;
    dfModel: number;
    dfResidual: number;
    coefficients: Array<{
      term: string;
      estimate: number;
      std_error: number;
      statistic: number;
      p_value: number;
      ci: { lower: number; upper: number; level: number };
    }>;
    r2: number;
    adjR2: number;
    residualStandardError: number;
    fStatistic: number;
    pValue: number;
    diagnostics?: string[];
    error?: string;
  };
}

interface TrendDashboardProps {
  projectId: string;
}

// ==========================================
// CUSTOM FETCHING HOOK
// ==========================================
export function useTrendData(projectId: string) {
  const [datasetVersions, setDatasetVersions] = useState<DatasetVersion[]>([]);
  const [pipelineLogs, setPipelineLogs] = useState<PipelineLog[]>([]);
  const [psychometricResults, setPsychometricResults] = useState<PsychometricResult[]>([]);
  const [efaResults, setEfaResults] = useState<EfaResult[]>([]);
  const [regressionResults, setRegressionResults] = useState<RegressionResult[]>([]);
  
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [versions, logs, psychResults, efaRes, regRes] = await Promise.all([
        datasetService.listVersions(projectId),
        fetch(`/api/research/projects/${projectId}/pipeline-logs`).then(r => r.ok ? r.json() : []),
        psychometricAPI.getResults(projectId).catch(() => []),
        efaAPI.getResults(projectId).catch(() => []),
        modelingAPI.getResults(projectId).catch(() => []),
      ]);

      // Normalize date keys/names
      setDatasetVersions(
        (versions || []).map((v: any) => ({
          id: v.id,
          projectId: v.project_id || projectId,
          name: v.name || `Version ${v.version_number || v.versionNumber}`,
          description: v.description || '',
          versionNumber: v.version_number || v.versionNumber,
          createdAt: v.created_at || v.createdAt
        }))
      );

      setPipelineLogs(logs);
      setPsychometricResults(psychResults);
      setEfaResults(efaRes);
      setRegressionResults(regRes);
    } catch (err: any) {
      console.error("Failed to load pipeline trend dashboard records", err);
      setError(err.message || 'Failed to aggregate research pipeline results.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [projectId]);

  return {
    datasetVersions,
    pipelineLogs,
    psychometricResults,
    efaResults,
    regressionResults,
    loading,
    error,
    refetch: fetchData
  };
}

export function TrendDashboard({ projectId }: TrendDashboardProps) {
  const {
    datasetVersions,
    pipelineLogs,
    psychometricResults,
    efaResults,
    regressionResults,
    loading,
    error,
    refetch
  } = useTrendData(projectId);

  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [showItemTotalDetails, setShowItemTotalDetails] = useState<boolean>(false);
  const [showFullLoadingsMatrix, setShowFullLoadingsMatrix] = useState<boolean>(false);

  // Automatically select the latest dataset version if none is set
  useEffect(() => {
    if (datasetVersions.length > 0 && !selectedVersionId) {
      // Sort by creation date descending
      const sorted = [...datasetVersions].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setSelectedVersionId(sorted[0].id);
    }
  }, [datasetVersions, selectedVersionId]);

  const selectedVersion = useMemo(() => {
    return datasetVersions.find(v => v.id === selectedVersionId);
  }, [datasetVersions, selectedVersionId]);

  // filter logs for selected dataset version
  const selectedVersionLogs = useMemo(() => {
    if (!selectedVersionId) return [];
    return pipelineLogs.filter(l => l.datasetVersionId === selectedVersionId);
  }, [pipelineLogs, selectedVersionId]);

  // Check if pipeline is in progress or failed
  const pipelineStatus = useMemo(() => {
    if (!selectedVersionId) return { state: 'idle', message: 'No dataset version selected' };
    
    const logs = selectedVersionLogs;
    if (logs.length === 0) {
      return { state: 'idle', message: 'No pipeline logs recorded for this version.' };
    }

    const hasInit = logs.some(l => l.stage === 'pipeline_init' && l.status === 'success');
    const hasComplete = logs.some(l => l.stage === 'pipeline_complete' && l.status === 'success');
    const failedLog = logs.find(l => l.status === 'failed');

    if (failedLog) {
      return { 
        state: 'failed', 
        stage: failedLog.stage, 
        message: failedLog.message 
      };
    }

    if (hasInit && !hasComplete) {
      // Check if it's recent (within 5 minutes) to consider it "running"
      const initLog = logs.find(l => l.stage === 'pipeline_init');
      if (initLog) {
        const timeDiff = Date.now() - new Date(initLog.createdAt).getTime();
        if (timeDiff < 5 * 60 * 1000) {
          return { state: 'running', message: 'Automated sequential execution pipeline is running...' };
        }
      }
      return { state: 'warning', message: 'Pipeline started but did not complete successfully.' };
    }

    if (hasComplete) {
      return { state: 'success', message: 'All pipeline analysis steps executed successfully.' };
    }

    return { state: 'partial', message: 'Pipeline executed partially or customized' };
  }, [selectedVersionLogs, selectedVersionId]);

  // Pull active results for this dataset version
  const activePsychometric = useMemo(() => {
    if (!selectedVersionId) return null;
    return psychometricResults.find(r => r.dataset_version_id === selectedVersionId);
  }, [psychometricResults, selectedVersionId]);

  const activeEfa = useMemo(() => {
    if (!selectedVersionId) return null;
    return efaResults.find(r => r.dataset_version_id === selectedVersionId);
  }, [efaResults, selectedVersionId]);

  const activeRegression = useMemo(() => {
    if (!selectedVersionId) return null;
    return regressionResults.find(r => r.dataset_version_id === selectedVersionId);
  }, [regressionResults, selectedVersionId]);

  // Construct Cronbach's Alpha historical data for trend line
  const reliabilityTrendData = useMemo(() => {
    return datasetVersions
      .map(v => {
        const psych = psychometricResults.find(r => r.dataset_version_id === v.id);
        return {
          versionName: v.name,
          versionNumber: `V${v.versionNumber}`,
          alpha: psych ? psych.results.cronbachAlpha : null,
          stdAlpha: psych ? psych.results.standardizedAlpha : null,
          date: new Date(v.createdAt).toLocaleDateString(),
          timestamp: new Date(v.createdAt).getTime()
        };
      })
      .filter(d => d.alpha !== null)
      .sort((a, b) => a.timestamp - b.timestamp);
  }, [datasetVersions, psychometricResults]);

  // Parse EFA factors and group variables by their highest absolute factor loading
  const groupedFactors = useMemo(() => {
    if (!activeEfa || !activeEfa.results.rotatedLoadings || !activeEfa.results.items) return [];

    const loadings = activeEfa.results.rotatedLoadings;
    const items = activeEfa.results.items;
    const numFactors = loadings[0]?.length || 0;

    // Create factor groups
    const factors: Array<{
      index: number;
      name: string;
      items: Array<{
        variable: string;
        loading: number;
        allLoadings: number[];
      }>;
    }> = Array.from({ length: numFactors }, (_, idx) => ({
      index: idx + 1,
      name: `Factor ${idx + 1}`,
      items: []
    }));

    items.forEach((item, itemIdx) => {
      const itemLoadings = loadings[itemIdx] || [];
      let maxAbsLoading = -1;
      let highestFactorIdx = 0;

      itemLoadings.forEach((val, fIdx) => {
        if (Math.abs(val) > maxAbsLoading) {
          maxAbsLoading = Math.abs(val);
          highestFactorIdx = fIdx;
        }
      });

      if (highestFactorIdx < numFactors) {
        factors[highestFactorIdx].items.push({
          variable: item,
          loading: itemLoadings[highestFactorIdx],
          allLoadings: itemLoadings
        });
      }
    });

    // Sort items within each factor by descending absolute loading
    factors.forEach(f => {
      f.items.sort((a, b) => Math.abs(b.loading) - Math.abs(a.loading));
    });

    return factors;
  }, [activeEfa]);

  // Skeletons / Spinners
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-purple-600 animate-spin mb-4" />
        <p className="text-slate-600 font-medium">Aggregating historical analysis results...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 max-w-xl mx-auto bg-rose-50 border border-rose-200 rounded-2xl shadow-sm text-center">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="font-bold text-rose-800 text-lg mb-2">Failed to load Trend Data</h3>
        <p className="text-rose-600 text-sm mb-6">{error}</p>
        <button 
          onClick={refetch}
          className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition shadow-sm text-sm"
        >
          Retry Load
        </button>
      </div>
    );
  }

  if (datasetVersions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto bg-white p-10 rounded-2xl border border-slate-200 shadow-sm text-center mt-6">
        <div className="w-16 h-16 bg-purple-50 rounded-2xl text-purple-600 flex items-center justify-center mx-auto mb-6">
          <Database className="w-8 h-8" />
        </div>
        <h3 className="font-bold text-slate-900 text-xl mb-2">No Frozen Dataset Versions Found</h3>
        <p className="text-slate-500 text-sm mb-6 leading-relaxed">
          The Trend Dashboard displays results generated sequentially by the Automated Analysis Pipeline. 
          To unlock this dashboard, navigate to the <span className="font-semibold text-purple-600">Data Workspace</span> tab, prepare your study data, and select <span className="font-semibold">"Freeze Dataset Version"</span>.
        </p>
        <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-left max-w-md mx-auto space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Automated execution steps:</h4>
          <div className="flex items-center gap-2.5 text-xs text-slate-600">
            <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-[10px]">1</span>
            <span>Freeze new dataset version in Data Workspace</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-600">
            <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-[10px]">2</span>
            <span>Pipeline runs subscale scoring, psychometrics, EFA, & OLS modeling</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-600">
            <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-[10px]">3</span>
            <span>View aggregated validity, reliability, and predictive insights here</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ==========================================
          HEADER PANEL & SELECTOR
         ========================================== */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-500" /> Unified Trend & Analysis Dashboard
          </h3>
          <p className="text-slate-500 text-sm mt-0.5">
            Evaluate scale validity, reliability, and predictive insights generated automatically on dataset freeze.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Selected Version:</label>
            <select 
              value={selectedVersionId || ''} 
              onChange={e => setSelectedVersionId(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 bg-white rounded-lg text-sm text-slate-800 font-semibold focus:border-purple-500 outline-none"
            >
              {[...datasetVersions]
                .sort((a, b) => b.versionNumber - a.versionNumber)
                .map(v => (
                  <option key={v.id} value={v.id}>
                    V{v.versionNumber} - {v.name}
                  </option>
                ))}
            </select>
          </div>

          <button 
            onClick={refetch}
            className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-500 hover:text-slate-700 rounded-lg transition"
            title="Refetch results"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ==========================================
          PIPELINE STATUS BANNER
         ========================================== */}
      <AnimatePresence mode="wait">
        {pipelineStatus.state === 'running' && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-purple-50 border border-purple-200 rounded-xl flex items-center justify-between gap-3 text-sm text-purple-800"
          >
            <div className="flex items-center gap-2.5">
              <RefreshCw className="w-5 h-5 animate-spin text-purple-600 shrink-0" />
              <div>
                <span className="font-bold">Execution Pending:</span> {pipelineStatus.message}
              </div>
            </div>
            <button 
              onClick={refetch}
              className="text-xs font-bold bg-purple-100 hover:bg-purple-200 text-purple-900 px-3 py-1 rounded-md transition"
            >
              Check Status
            </button>
          </motion.div>
        )}

        {pipelineStatus.state === 'failed' && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-sm text-rose-800"
          >
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div>
                <span className="font-bold">Pipeline Stage Failure:</span> EFA execution failed during the automated run.
              </div>
              <p className="text-xs text-rose-600 font-mono mt-1">{pipelineStatus.message}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==========================================
          LOADING SKELETON (IF RUNNING & NO DATA)
         ========================================== */}
      {pipelineStatus.state === 'running' && !activePsychometric && !activeEfa && !activeRegression ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-1/3"></div>
            <div className="h-10 bg-slate-200 rounded w-1/2"></div>
            <div className="h-32 bg-slate-100 rounded"></div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-1/3"></div>
            <div className="h-10 bg-slate-200 rounded w-1/4"></div>
            <div className="h-32 bg-slate-100 rounded"></div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* ==========================================
              SECTION A: DATA QUALITY & RELIABILITY
             ========================================== */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-purple-500" /> Section A: Scale Reliability & Data Quality
                </h4>
                <p className="text-slate-500 text-xs mt-0.5">
                  Evaluates the internal consistency and reliability bounds using Classical Test Theory metrics.
                </p>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
                <span className="bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
                  Original N: <strong className="text-slate-800">{activePsychometric?.cases_original ?? selectedVersionLogs[0]?.message ? 'Computing' : 'N/A'}</strong>
                </span>
                <span className="bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
                  Analyzed N: <strong className="text-slate-800">{activePsychometric?.cases_analyzed ?? 'N/A'}</strong>
                </span>
                <span className="bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
                  Excluded N: <strong className="text-slate-800">{activePsychometric?.cases_excluded ?? 'N/A'}</strong>
                </span>
              </div>
            </div>

            {activePsychometric ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Large Score Indicator */}
                <div className="lg:col-span-4 flex flex-col items-center justify-center p-6 bg-slate-50/50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Cronbach's Alpha</span>
                  <div className={`text-5xl font-extrabold tracking-tight px-6 py-4 rounded-3xl border-2 ${
                    activePsychometric.results.cronbachAlpha >= 0.7 
                      ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
                      : activePsychometric.results.cronbachAlpha >= 0.6 
                      ? 'text-amber-600 bg-amber-50 border-amber-200'
                      : 'text-rose-600 bg-rose-50 border-rose-200'
                  }`}>
                    {activePsychometric.results.cronbachAlpha?.toFixed(3) ?? '0.000'}
                  </div>
                  
                  <div className="mt-4 text-xs font-semibold text-slate-600">
                    {activePsychometric.results.cronbachAlpha >= 0.8 ? (
                      <span className="text-emerald-700">Excellent reliability bounds. Perfect for scientific reporting.</span>
                    ) : activePsychometric.results.cronbachAlpha >= 0.7 ? (
                      <span className="text-emerald-700">Acceptable/good scale internal consistency.</span>
                    ) : activePsychometric.results.cronbachAlpha >= 0.6 ? (
                      <span className="text-amber-700 font-semibold">Questionable reliability. Review problematic items.</span>
                    ) : (
                      <span className="text-rose-700 font-semibold">Poor consistency. Mixed item directions likely.</span>
                    )}
                  </div>
                  
                  {activePsychometric.results.standardizedAlpha && (
                    <div className="text-[11px] text-slate-400 mt-2 font-mono">
                      Standardized Alpha: {activePsychometric.results.standardizedAlpha.toFixed(3)}
                    </div>
                  )}
                </div>

                {/* Reliability Trend Line Chart */}
                <div className="lg:col-span-8 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                      <LineIcon className="w-4 h-4 text-purple-500" /> Historical Reliability Trend
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Across Frozen Dataset Versions</span>
                  </div>

                  <div className="h-44 w-full border border-slate-100 rounded-2xl p-2 bg-slate-50/20">
                    {reliabilityTrendData.length > 1 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={reliabilityTrendData} margin={{ top: 10, right: 30, left: -20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                          <XAxis 
                            dataKey="versionNumber" 
                            tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }} 
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis 
                            domain={[0.4, 1.0]} 
                            tick={{ fill: '#94a3b8', fontSize: 10 }} 
                            tickLine={false}
                            axisLine={false}
                          />
                          <Tooltip 
                            contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                            labelFormatter={(label, items) => {
                              const payload = items[0]?.payload;
                              return payload ? `${payload.versionName} (${payload.date})` : label;
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '5px' }} />
                          <ReferenceLine y={0.7} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Standard Acceptable Bound (0.7)', fill: '#10b981', fontSize: 8, position: 'top' }} />
                          <Line 
                            type="monotone" 
                            dataKey="alpha" 
                            name="Cronbach's Alpha" 
                            stroke="#8b5cf6" 
                            strokeWidth={2.5} 
                            dot={{ r: 4, strokeWidth: 2, fill: '#fff' }} 
                            activeDot={{ r: 6 }} 
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-center p-4">
                        <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                          Reliability trend line chart will populate as you freeze additional dataset versions in future cycles (requires at least 2 versions).
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl text-center text-slate-500 text-sm">
                No psychometric results available. The reliability analysis step may have been skipped or failed.
              </div>
            )}

            {/* Expandable Item-Total Statistics and Descriptive Table */}
            {activePsychometric && activePsychometric.results.itemTotalResults && (
              <div className="border-t border-slate-100 pt-4">
                <button 
                  onClick={() => setShowItemTotalDetails(!showItemTotalDetails)}
                  className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1 transition"
                >
                  {showItemTotalDetails ? 'Collapse' : 'Expand'} Reliability Diagnostics & Item-Total Statistics Table
                  <span className="text-[10px] text-slate-400 font-normal">({activePsychometric.results.itemTotalResults.length} items evaluated)</span>
                </button>

                {showItemTotalDetails && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="overflow-hidden mt-3"
                  >
                    <div className="overflow-x-auto border border-slate-100 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-100">
                          <tr>
                            <th className="p-3">Variable Name</th>
                            <th className="p-3 text-right">Scale Mean If Deleted</th>
                            <th className="p-3 text-right">Corrected Item-Total Corr</th>
                            <th className="p-3 text-right">Alpha If Deleted</th>
                            <th className="p-3 text-center">Diagnostics</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activePsychometric.results.itemTotalResults.map(item => {
                            const stats = activePsychometric.results.itemStats.find(s => s.variableName === item.variableName);
                            const isProblematic = item.correctedItemTotalCorrelation < 0.3;
                            return (
                              <tr key={item.variableName} className="hover:bg-slate-50/50 transition">
                                <td className="p-3 font-semibold text-slate-800">{item.variableName}</td>
                                <td className="p-3 text-right text-slate-600 font-mono">{(item.itemMean ?? stats?.mean ?? 0).toFixed(2)}</td>
                                <td className={`p-3 text-right font-mono font-bold ${isProblematic ? 'text-rose-600' : 'text-slate-700'}`}>
                                  {item.correctedItemTotalCorrelation?.toFixed(3) ?? 'N/A'}
                                </td>
                                <td className="p-3 text-right font-mono text-slate-600">{item.alphaIfDeleted?.toFixed(3) ?? 'N/A'}</td>
                                <td className="p-3 text-center">
                                  {isProblematic ? (
                                    <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold text-[9px] uppercase tracking-wider">
                                      Low Corr (Remove)
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[9px] uppercase tracking-wider">
                                      Consistent
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </div>

          {/* ==========================================
              BOTTOM COLUMN GRID (B & C)
             ========================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* ==========================================
                SECTION B: CONSTRUCT VALIDITY (EFA)
               ========================================== */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-4">
                  <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Layers className="w-5 h-5 text-purple-500" /> Section B: Construct Validity (EFA)
                  </h4>
                  <p className="text-slate-500 text-xs mt-0.5">
                    Evaluates multi-dimensional scale constructs and maps item groupings to latent factors.
                  </p>
                </div>

                {/* Warning / Error fallbacks */}
                {pipelineStatus.state === 'failed' && pipelineStatus.stage === 'efa' && (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                    <span className="font-bold flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-amber-600" /> Graceful Fallback Activations</span>
                    <p className="mt-1">
                      EFA failed on this dataset version (singular covariance matrix). This is common when sample size is low or perfect collinearity exists. Showing placeholder mappings below.
                    </p>
                  </div>
                )}

                {activeEfa ? (
                  <div className="space-y-6">
                    {/* Diagnostic Summary */}
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">KMO Adequacy</span>
                        <span className={`text-lg font-extrabold ${activeEfa.results.kmo.overall >= 0.6 ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {activeEfa.results.kmo.overall?.toFixed(3) ?? 'N/A'}
                        </span>
                        <span className="text-[9px] block text-slate-400 mt-0.5">
                          {activeEfa.results.kmo.overall >= 0.7 ? 'Middling/Good' : 'Remap items'}
                        </span>
                      </div>
                      <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Bartlett's Sphericity</span>
                        <span className="text-lg font-extrabold text-emerald-600">
                          {activeEfa.results.bartlett.pValue < 0.001 ? 'p < .001' : `p = ${activeEfa.results.bartlett.pValue?.toFixed(3)}`}
                        </span>
                        <span className="text-[9px] block text-slate-400 mt-0.5">
                          {activeEfa.results.bartlett.pValue < 0.05 ? 'Significant (Factorable)' : 'Unfactorable'}
                        </span>
                      </div>
                    </div>

                    {/* Grouped Factors Table */}
                    <div className="space-y-4">
                      <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Grouped Factor Loading Maps</h5>
                      {groupedFactors.length === 0 ? (
                        <div className="p-4 bg-slate-50 rounded-xl text-center text-slate-400 text-xs">
                          No rotated loadings available. This occurs if only 1 factor is extracted, as rotation requires at least 2 factors.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {groupedFactors.map(factor => (
                            <div key={factor.index} className="border border-slate-100 rounded-xl p-3 bg-slate-50/30">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
                                <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                                  <Grid className="w-3.5 h-3.5 text-purple-500" /> {factor.name}
                                </span>
                                <span className="text-[10px] text-slate-400 font-semibold">{factor.items.length} items loaded</span>
                              </div>
                              {factor.items.length === 0 ? (
                                <p className="text-[11px] text-slate-400 italic">No variables loaded highest onto this factor.</p>
                              ) : (
                                <div className="space-y-1">
                                  {factor.items.map(item => (
                                    <div key={item.variable} className="flex items-center justify-between text-xs py-0.5">
                                      <span className="font-semibold text-slate-700">{item.variable}</span>
                                      <div className="flex items-center gap-2">
                                        <span className={`font-mono font-bold ${Math.abs(item.loading) >= 0.4 ? 'text-purple-700' : 'text-slate-400'}`}>
                                          {item.loading >= 0 ? '+' : ''}{item.loading.toFixed(3)}
                                        </span>
                                        {Math.abs(item.loading) >= 0.5 ? (
                                          <span className="px-1.5 py-0.2 rounded bg-purple-50 text-purple-700 text-[9px] font-bold">Strong</span>
                                        ) : Math.abs(item.loading) >= 0.3 ? (
                                          <span className="px-1.5 py-0.2 rounded bg-slate-50 text-slate-500 text-[9px]">Moderate</span>
                                        ) : null}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Variance Explained Bar Chart */}
                    {activeEfa.results.factorVariance && (
                      <div className="space-y-2 pt-2">
                        <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                          <BarChart3 className="w-4 h-4 text-purple-500" /> Latent Factors Variance Explained
                        </span>
                        <div className="h-32 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={activeEfa.results.factorVariance} margin={{ top: 5, right: 10, left: -25, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                              <XAxis 
                                dataKey="factorIndex" 
                                tickFormatter={(val) => `Factor ${val}`}
                                tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                                tickLine={false}
                                axisLine={false}
                              />
                              <YAxis 
                                tick={{ fill: '#94a3b8', fontSize: 10 }}
                                tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                                tickLine={false}
                                axisLine={false}
                              />
                              <Tooltip 
                                formatter={(value: any) => [`${(Number(value) * 100).toFixed(1)}%`, 'Proportion Explained']}
                                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                              />
                              <Bar dataKey="varianceProportion" fill="#a78bfa" radius={[4, 4, 0, 0]}>
                                {activeEfa.results.factorVariance.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={index === 0 ? '#8b5cf6' : '#c084fc'} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl text-center text-slate-500 text-sm">
                    No active EFA results found. This step may have been skipped due to empty or unconfigured draft.
                  </div>
                )}
              </div>

              {/* Full Loadings Matrix Toggle */}
              {activeEfa && activeEfa.results.rotatedLoadings && (
                <div className="border-t border-slate-100 pt-4 mt-6">
                  <button 
                    onClick={() => setShowFullLoadingsMatrix(!showFullLoadingsMatrix)}
                    className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1 transition"
                  >
                    {showFullLoadingsMatrix ? 'Collapse' : 'Expand'} Full Rotated Pattern Matrix
                  </button>

                  {showFullLoadingsMatrix && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="overflow-hidden mt-3"
                    >
                      <div className="overflow-x-auto border border-slate-100 rounded-xl">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-100">
                            <tr>
                              <th className="p-3">Item</th>
                              {Array.from({ length: activeEfa.results.rotatedLoadings[0]?.length || 0 }).map((_, fIdx) => (
                                <th key={fIdx} className="p-3 text-right">Factor {fIdx + 1}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono">
                            {activeEfa.results.items.map((item, itemIdx) => (
                              <tr key={item} className="hover:bg-slate-50/50 transition">
                                <td className="p-3 font-semibold text-slate-800 font-sans">{item}</td>
                                {(activeEfa.results.rotatedLoadings?.[itemIdx] || []).map((val, fIdx) => (
                                  <td key={fIdx} className={`p-3 text-right ${Math.abs(val) >= 0.4 ? 'text-purple-700 font-extrabold' : 'text-slate-500'}`}>
                                    {val.toFixed(3)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </div>

            {/* ==========================================
                SECTION C: PREDICTIVE INSIGHTS (REGRESSION)
               ========================================== */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="border-b border-slate-100 pb-4">
                  <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-500" /> Section C: Predictive Insights (OLS Model)
                  </h4>
                  <p className="text-slate-500 text-xs mt-0.5">
                    Evaluates predictor variables against outcomes, determining variance explained (R²) and significance.
                  </p>
                </div>

                {activeRegression ? (
                  activeRegression.results.error ? (
                    <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-center text-rose-600 text-xs">
                      Model error during pipeline run: {activeRegression.results.error}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Overall R2 and model summary */}
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="p-3 bg-purple-50/40 border border-purple-100 rounded-xl">
                          <span className="text-[10px] font-bold text-purple-500 uppercase tracking-wider block mb-1">R-Squared (R²)</span>
                          <span className="text-lg font-extrabold text-purple-800">
                            {((activeRegression.results.r2 || 0) * 100).toFixed(1)}%
                          </span>
                          <span className="text-[9px] block text-purple-400 mt-0.5">Total variance</span>
                        </div>
                        <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Adjusted R²</span>
                          <span className="text-lg font-extrabold text-slate-700">
                            {((activeRegression.results.adjR2 || 0) * 100).toFixed(1)}%
                          </span>
                          <span className="text-[9px] block text-slate-400 mt-0.5">Degrees free adj</span>
                        </div>
                        <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Model Sig. (F)</span>
                          <span className={`text-lg font-extrabold ${activeRegression.results.pValue < 0.05 ? 'text-emerald-600' : 'text-slate-700'}`}>
                            {activeRegression.results.pValue < 0.001 ? 'p < .001' : `p = ${activeRegression.results.pValue?.toFixed(3)}`}
                          </span>
                          <span className="text-[9px] block text-slate-400 mt-0.5">
                            {activeRegression.results.pValue < 0.05 ? 'Statistically Sig.' : 'Not Significant'}
                          </span>
                        </div>
                      </div>

                      {/* Coefficients List */}
                      <div className="space-y-3">
                        <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Independent Predictor Coefficients</h5>
                        <div className="overflow-x-auto border border-slate-100 rounded-xl">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-100">
                              <tr>
                                <th className="p-2.5">Term</th>
                                <th className="p-2.5 text-right">Beta</th>
                                <th className="p-2.5 text-right">p-value</th>
                                <th className="p-2.5 text-center">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {activeRegression.results.coefficients.map(coef => {
                                const isSig = coef.p_value < 0.05;
                                const isIntercept = coef.term === '(Intercept)';
                                return (
                                  <tr key={coef.term} className="hover:bg-slate-50/50 transition">
                                    <td className="p-2.5 font-semibold text-slate-800">{coef.term}</td>
                                    <td className="p-2.5 text-right font-mono text-slate-700">
                                      {coef.estimate >= 0 ? '+' : ''}{coef.estimate.toFixed(3)}
                                    </td>
                                    <td className="p-2.5 text-right font-mono text-slate-500">
                                      {coef.p_value < 0.001 ? '<0.001' : coef.p_value.toFixed(3)}
                                    </td>
                                    <td className="p-2.5 text-center">
                                      {isIntercept ? (
                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-medium text-[9px] uppercase tracking-wider">
                                          Baseline
                                        </span>
                                      ) : isSig ? (
                                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold text-[9px] uppercase tracking-wider flex items-center justify-center gap-0.5 w-max mx-auto border border-emerald-100">
                                          ★ Sig
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-400 text-[9px] uppercase tracking-wider flex items-center justify-center w-max mx-auto">
                                          NS
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Visual Coefficients Chart */}
                      <div className="space-y-2 pt-2">
                        <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                          <BarChart3 className="w-4 h-4 text-purple-500" /> Relative Predictor Estimate Strengths
                        </span>
                        <div className="h-32 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart 
                              data={activeRegression.results.coefficients.filter(c => c.term !== '(Intercept)')} 
                              layout="vertical"
                              margin={{ top: 5, right: 10, left: -10, bottom: 5 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                              <XAxis 
                                type="number" 
                                tick={{ fill: '#94a3b8', fontSize: 10 }}
                                tickLine={false}
                                axisLine={false}
                              />
                              <YAxis 
                                type="category" 
                                dataKey="term" 
                                tick={{ fill: '#475569', fontSize: 10, fontWeight: 500 }}
                                tickLine={false}
                                axisLine={false}
                                width={100}
                              />
                              <Tooltip 
                                formatter={(value: any) => [Number(value).toFixed(3), 'Estimate (Beta)']}
                                contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '11px' }}
                              />
                              <ReferenceLine x={0} stroke="#cbd5e1" strokeWidth={1} />
                              <Bar dataKey="estimate" radius={[0, 4, 4, 0]}>
                                {activeRegression.results.coefficients
                                  .filter(c => c.term !== '(Intercept)')
                                  .map((entry, index) => (
                                    <Cell 
                                      key={`cell-${index}`} 
                                      fill={entry.p_value < 0.05 ? '#8b5cf6' : '#94a3b8'} 
                                    />
                                  ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                    </div>
                  )
                ) : (
                  <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl text-center text-slate-500 text-sm">
                    No OLS regression models computed for this version. The modeling step may have been skipped or failed.
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
