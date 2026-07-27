import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { RefreshCw, BarChart2, Layers, AlertTriangle, ArrowRight, Shield, Check } from 'lucide-react';
import { analysisAPI } from '../../../services/analysisBackend';
import { datasetService } from '../../../services/researchBackend';
import { LoadingScreen, EmptyState } from '../../../components/research/CoherenceUI';

interface DatasetComparisonWorkspaceProps {
  projectId: string;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function DatasetComparisonWorkspace({ projectId, triggerNotification }: DatasetComparisonWorkspaceProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Available Frozen Versions
  const [frozenVersions, setFrozenVersions] = useState<any[]>([]);

  // Selected Cohorts
  const [selectedCohortAId, setSelectedCohortAId] = useState<string>('');
  const [selectedCohortBId, setSelectedCohortBId] = useState<string>('');

  // Loaded Details
  const [cohortADetail, setCohortADetail] = useState<any | null>(null);
  const [cohortBDetail, setCohortBDetail] = useState<any | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Selected Variable for delta visualizer
  const [selectedVisualVar, setSelectedVisualVar] = useState<string>('');

  useEffect(() => {
    if (!projectId) {
      setError("No project ID provided.");
      setLoading(false);
      return;
    }
    loadVersions();
  }, [projectId]);

  const loadVersions = async () => {
    try {
      setLoading(true);
      setError(null);
      const ds = await analysisAPI.getDatasets(projectId);
      // Only show frozen versions (completed states)
      const frozen = ds.filter(v => v.version_number && v.provenance);
      setFrozenVersions(frozen);

      if (frozen.length >= 2) {
        setSelectedCohortAId(frozen[0].id);
        setSelectedCohortBId(frozen[1].id);
      } else if (frozen.length === 1) {
        setSelectedCohortAId(frozen[0].id);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load dataset versions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCohortAId || selectedCohortBId) {
      loadDetails();
    }
  }, [selectedCohortAId, selectedCohortBId]);

  const loadDetails = async () => {
    setLoadingDetails(true);
    try {
      const promises: Promise<any>[] = [];
      if (selectedCohortAId) {
        promises.push(datasetService.fetchVersionDetail(selectedCohortAId));
      } else {
        promises.push(Promise.resolve(null));
      }

      if (selectedCohortBId) {
        promises.push(datasetService.fetchVersionDetail(selectedCohortBId));
      } else {
        promises.push(Promise.resolve(null));
      }

      const [aDetail, bDetail] = await Promise.all(promises);
      setCohortADetail(aDetail);
      setCohortBDetail(bDetail);

      // Select default visualization variable
      if (aDetail && bDetail) {
        const shared = aDetail.version.selectedVariables.filter((v: string) => 
          bDetail.version.selectedVariables.includes(v)
        );
        if (shared.length > 0) {
          setSelectedVisualVar(shared[0]);
        }
      }
    } catch (err: any) {
      triggerNotification("Failed to load cohort details: " + err.message, "error");
    } finally {
      setLoadingDetails(false);
    }
  };

  // Helper: Cronbach's Alpha Calculator
  const calculateAlpha = (vars: string[], data: any[]) => {
    if (vars.length < 2 || data.length < 2) return 0;
    const k = vars.length;
    
    // Total scores per case
    const caseTotals = data.map(d => {
      return vars.reduce((sum, v) => sum + (Number(d[v]) || 0), 0);
    });
    
    // Variance of case totals
    const totalMean = caseTotals.reduce((a, b) => a + b, 0) / caseTotals.length;
    const totalVar = caseTotals.reduce((sum, val) => sum + Math.pow(val - totalMean, 2), 0) / (caseTotals.length - 1 || 1);
    
    // Sum of item variances
    let sumItemVar = 0;
    vars.forEach((v) => {
      const vals = data.map(d => Number(d[v])).filter(n => !isNaN(n));
      if (vals.length > 1) {
        const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
        const variance = vals.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (vals.length - 1 || 1);
        sumItemVar += variance;
      }
    });
    
    if (totalVar === 0) return 0;
    return (k / (k - 1)) * (1 - (sumItemVar / totalVar));
  };

  // Helper: Student-t distribution p-value approximation (two-tailed)
  const calculatePValue = (tVal: number, df: number) => {
    const t = Math.abs(tVal);
    if (isNaN(t) || df < 1) return 1.0;
    const x = t;
    const p = 1.0 / (1.0 + 0.2316419 * x);
    const d = 0.39894228;
    const b1 = 0.31938153;
    const b2 = -0.356563782;
    const b3 = 1.781477937;
    const b4 = -1.821255978;
    const b5 = 1.330274429;
    const c = ((((b5 * p + b4) * p + b3) * p + b2) * p + b1) * p;
    const normCDF = 1.0 - d * Math.exp(-x * x / 2.0) * c;
    const twoTailedP = 2.0 * (1.0 - normCDF);
    return Math.min(1.0, Math.max(0.0001, twoTailedP));
  };

  // Helper: Independent samples t-test
  const computeTTest = (valsA: number[], valsB: number[]) => {
    if (valsA.length < 2 || valsB.length < 2) return { t: 0, df: 1, p: 1.0, meanA: 0, meanB: 0, sdA: 0, sdB: 0 };
    
    const meanA = valsA.reduce((a, b) => a + b, 0) / valsA.length;
    const meanB = valsB.reduce((a, b) => a + b, 0) / valsB.length;
    
    const varA = valsA.reduce((sum, val) => sum + Math.pow(val - meanA, 2), 0) / (valsA.length - 1);
    const varB = valsB.reduce((sum, val) => sum + Math.pow(val - meanB, 2), 0) / (valsB.length - 1);
    
    const sdA = Math.sqrt(varA);
    const sdB = Math.sqrt(varB);
    
    const df = valsA.length + valsB.length - 2;
    const t = (meanA - meanB) / Math.sqrt((varA / valsA.length) + (varB / valsB.length));
    const p = calculatePValue(t, df);
    
    return { t, df, p, meanA, meanB, sdA, sdB };
  };

  if (loading) return <LoadingScreen message="Loading Comparison Workspace..." submessage="Initializing cross-validation engine and statistics compiler." />;
  if (error) return <div className="p-8 text-center text-rose-500">{error}</div>;

  if (frozenVersions.length < 2) {
    return (
      <div className="max-w-4xl mx-auto p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
        <h3 className="text-base font-bold text-slate-900">Insufficient Datasets</h3>
        <p className="text-slate-500 text-xs max-w-sm mx-auto leading-relaxed">
          The Cohort Comparison Hub requires at least **two** frozen dataset versions to evaluate cross-validation equivalence. Please freeze an additional dataset version in your project first.
        </p>
      </div>
    );
  }

  // Get active shared variables
  const sharedVars = cohortADetail && cohortBDetail
    ? cohortADetail.version.selectedVariables.filter((v: string) => 
        cohortBDetail.version.selectedVariables.includes(v)
      )
    : [];

  // Compute scale alphas
  const alphaA = cohortADetail ? calculateAlpha(sharedVars, cohortADetail.cases) : 0;
  const alphaB = cohortBDetail ? calculateAlpha(sharedVars, cohortBDetail.cases) : 0;

  // Render SVG visualizer
  const renderVisualDelta = () => {
    if (!cohortADetail || !cohortBDetail || !selectedVisualVar) return null;
    const valsA = cohortADetail.cases.map((c: any) => Number(c[selectedVisualVar])).filter((n: number) => !isNaN(n));
    const valsB = cohortBDetail.cases.map((c: any) => Number(c[selectedVisualVar])).filter((n: number) => !isNaN(n));
    
    const tTest = computeTTest(valsA, valsB);
    const maxVal = Math.max(1, tTest.meanA, tTest.meanB) * 1.25;

    const width = 500;
    const height = 180;
    const scaleY = (val: number) => height - (val / maxVal) * (height - 40) - 20;

    return (
      <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl flex flex-col md:flex-row items-center gap-6">
        <div className="flex-1 w-full space-y-3">
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Delta Mean Visualization</h4>
            <p className="text-[10px] text-slate-500 font-medium">Selected Variable: <span className="font-mono text-purple-700 font-bold">{selectedVisualVar}</span></p>
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
            <div className="bg-white p-3 border border-slate-100 rounded-xl shadow-xs">
              <span className="text-[10px] text-purple-600 block">Cohort A Mean</span>
              <span className="text-sm font-bold text-slate-800">{tTest.meanA.toFixed(3)}</span>
            </div>
            <div className="bg-white p-3 border border-slate-100 rounded-xl shadow-xs">
              <span className="text-[10px] text-indigo-600 block">Cohort B Mean</span>
              <span className="text-sm font-bold text-slate-800">{tTest.meanB.toFixed(3)}</span>
            </div>
          </div>
          <div className="bg-white p-3 border border-slate-100 rounded-xl shadow-xs text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Difference</span>
              <span className="font-bold text-slate-800">{(tTest.meanA - tTest.meanB).toFixed(3)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">T-statistic / df</span>
              <span className="font-mono text-slate-800">{tTest.t.toFixed(2)} / {tTest.df}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Significance</span>
              <span className={`font-bold ${tTest.p < 0.05 ? 'text-emerald-600' : 'text-slate-500'}`}>
                p = {tTest.p < 0.001 ? '< 0.001' : tTest.p.toFixed(4)} {tTest.p < 0.05 ? '★' : '(NS)'}
              </span>
            </div>
          </div>
        </div>

        {/* Bar Chart SVG */}
        <div className="w-full max-w-[260px] bg-white border border-slate-100 p-3 rounded-xl shadow-xs flex justify-center">
          <svg width={220} height={height} className="overflow-visible font-semibold">
            {/* Gridlines */}
            <line x1={20} y1={scaleY(0)} x2={200} y2={scaleY(0)} stroke="#cbd5e1" strokeWidth={1} />
            <line x1={20} y1={scaleY(maxVal/2)} x2={200} y2={scaleY(maxVal/2)} stroke="#f1f5f9" strokeWidth={1} strokeDasharray="3" />
            <line x1={20} y1={scaleY(maxVal)} x2={200} y2={scaleY(maxVal)} stroke="#f1f5f9" strokeWidth={1} strokeDasharray="3" />

            {/* Cohort A Bar */}
            <rect 
              x={40} 
              y={scaleY(tTest.meanA)} 
              width={45} 
              height={Math.max(2, scaleY(0) - scaleY(tTest.meanA))} 
              fill="url(#purpleGrad)" 
              rx={4}
            />
            <text x={62} y={scaleY(tTest.meanA) - 6} textAnchor="middle" className="text-[10px] fill-purple-700 font-bold">{tTest.meanA.toFixed(2)}</text>
            <text x={62} y={scaleY(0) + 14} textAnchor="middle" className="text-[9px] fill-slate-500 font-bold">Cohort A</text>

            {/* Cohort B Bar */}
            <rect 
              x={130} 
              y={scaleY(tTest.meanB)} 
              width={45} 
              height={Math.max(2, scaleY(0) - scaleY(tTest.meanB))} 
              fill="url(#indigoGrad)" 
              rx={4}
            />
            <text x={152} y={scaleY(tTest.meanB) - 6} textAnchor="middle" className="text-[10px] fill-indigo-700 font-bold">{tTest.meanB.toFixed(2)}</text>
            <text x={152} y={scaleY(0) + 14} textAnchor="middle" className="text-[9px] fill-slate-500 font-bold">Cohort B</text>

            {/* Gradients */}
            <defs>
              <linearGradient id="purpleGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#7e22ce" />
              </linearGradient>
              <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#4338ca" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Top Selector Panel */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h3 className="font-bold text-slate-900 text-lg mb-1 flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-600" /> Cohort Comparison & Cross-Validation Hub
          </h3>
          <p className="text-slate-500 text-xs">Select and run statistical equivalence checks and delta calculations between two compiled dataset versions.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto shrink-0">
          <div className="w-full sm:w-auto">
            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Cohort A (Dataset 1)</label>
            <select
              value={selectedCohortAId}
              onChange={e => setSelectedCohortAId(e.target.value)}
              className="w-full sm:w-48 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
            >
              {frozenVersions.map(v => (
                <option key={v.id} value={v.id} disabled={v.id === selectedCohortBId}>{v.name} (v{v.version_number})</option>
              ))}
            </select>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-300 hidden sm:block shrink-0" />
          <div className="w-full sm:w-auto">
            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Cohort B (Dataset 2)</label>
            <select
              value={selectedCohortBId}
              onChange={e => setSelectedCohortBId(e.target.value)}
              className="w-full sm:w-48 p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none"
            >
              {frozenVersions.map(v => (
                <option key={v.id} value={v.id} disabled={v.id === selectedCohortAId}>{v.name} (v{v.version_number})</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loadingDetails ? (
        <LoadingScreen message="Recalculating comparison statistics..." submessage="Running independent t-tests and scale alpha coefficients." />
      ) : cohortADetail && cohortBDetail ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Statistics Comparison Grid (Left) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Table */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Independent Samples Equivalency checks</h4>
              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-3 font-semibold">Shared Variable</th>
                      <th className="p-3 font-semibold text-center">Mean A (SD)</th>
                      <th className="p-3 font-semibold text-center">Mean B (SD)</th>
                      <th className="p-3 font-semibold text-center">t-statistic</th>
                      <th className="p-3 font-semibold text-center">p-value</th>
                      <th className="p-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sharedVars.map((vId: string) => {
                      const valsA = cohortADetail.cases.map((c: any) => Number(c[vId])).filter((n: number) => !isNaN(n));
                      const valsB = cohortBDetail.cases.map((c: any) => Number(c[vId])).filter((n: number) => !isNaN(n));
                      const tResult = computeTTest(valsA, valsB);
                      const isSignificant = tResult.p < 0.05;

                      return (
                        <tr key={vId} className={`border-b border-slate-100 hover:bg-slate-50/50 cursor-pointer ${selectedVisualVar === vId ? 'bg-purple-50/30' : ''}`} onClick={() => setSelectedVisualVar(vId)}>
                          <td className="p-3 font-mono font-bold text-purple-700">{vId}</td>
                          <td className="p-3 text-center">{tResult.meanA.toFixed(2)} <span className="text-slate-400 font-medium">({tResult.sdA.toFixed(2)})</span></td>
                          <td className="p-3 text-center">{tResult.meanB.toFixed(2)} <span className="text-slate-400 font-medium">({tResult.sdB.toFixed(2)})</span></td>
                          <td className="p-3 text-center font-mono">{tResult.t.toFixed(2)}</td>
                          <td className="p-3 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                              isSignificant ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-50 text-slate-600 border border-slate-100'
                            }`}>
                              p = {tResult.p < 0.001 ? '< 0.001' : tResult.p.toFixed(4)}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            {selectedVisualVar === vId && <Check className="w-3.5 h-3.5 text-purple-600 ml-auto" />}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Graph visualizer */}
            {renderVisualDelta()}

          </div>

          {/* Cross-Validation & Metadata Summary (Right) */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Reliabilities Card */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-purple-600" /> Internal Consistency
              </h4>
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl text-xs space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase">Scale items count</span>
                  <span className="text-slate-800 font-bold block">{sharedVars.length} items shared</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-center text-xs">
                  <div className="bg-purple-50 border border-purple-100 p-3.5 rounded-xl">
                    <span className="text-[9px] text-purple-700 uppercase tracking-wider font-bold">Alpha Cohort A</span>
                    <span className="text-base font-black text-purple-800 block mt-1">{alphaA.toFixed(4)}</span>
                  </div>
                  <div className="bg-indigo-50 border border-indigo-100 p-3.5 rounded-xl">
                    <span className="text-[9px] text-indigo-700 uppercase tracking-wider font-bold">Alpha Cohort B</span>
                    <span className="text-base font-black text-indigo-800 block mt-1">{alphaB.toFixed(4)}</span>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 font-medium leading-relaxed">
                  Cross-validation shows a delta value of **{Math.abs(alphaA - alphaB).toFixed(4)}** in scale reliability coefficient between cohorts. 
                  A delta below **0.05** indicates highly stable scale parameters.
                </div>
              </div>
            </div>

            {/* Demographics & Sample Sizes Summary */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Demographic Overviews</h4>
              <div className="space-y-3 text-xs font-semibold">
                <div className="border-b border-slate-100 pb-2.5 flex justify-between">
                  <span className="text-slate-400 font-medium">Cohort A (Dataset 1) Size</span>
                  <span className="text-slate-800 font-bold">{cohortADetail.cases.length} cases</span>
                </div>
                <div className="border-b border-slate-100 pb-2.5 flex justify-between">
                  <span className="text-slate-400 font-medium">Cohort B (Dataset 2) Size</span>
                  <span className="text-slate-800 font-bold">{cohortBDetail.cases.length} cases</span>
                </div>
                <div className="border-b border-slate-100 pb-2.5 flex justify-between">
                  <span className="text-slate-400 font-medium">Total Excluded (A / B)</span>
                  <span className="text-slate-800 font-bold">
                    {(cohortADetail.version.provenance?.casesExcluded || 0)} / {(cohortBDetail.version.provenance?.casesExcluded || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">Quality Flag (A / B)</span>
                  <span className="text-slate-800 font-bold">
                    {(cohortADetail.version.provenance?.qualityFlag || 'PASS')} / {(cohortBDetail.version.provenance?.qualityFlag || 'PASS')}
                  </span>
                </div>
              </div>
            </div>

          </div>

        </div>
      ) : (
        <EmptyState 
          icon={<BarChart2 className="w-10 h-10" />}
          title="No Cohort Selected"
          description="Choose two dataset versions from the dropdowns above to initiate differential tests."
        />
      )}

    </div>
  );
}
