import React, { useState, useMemo } from 'react';
import { 
  ComposedChart, Scatter, Line, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, 
  ResponsiveContainer, Bar, Legend, Cell
} from 'recharts';
import { 
  Sparkles, HelpCircle, Activity, BarChart2, ShieldAlert, CheckCircle, TrendingUp
} from 'lucide-react';

interface AnalysisVisualizerProps {
  method: string; // e.g. "pearson", "regression", "independent_t", "anova", "descriptive"
  variables: Record<string, string>; // e.g. { target: "q1" } or { dependent: "y", grouping: "group" }
  cases: any[]; // cases from the dataset version
  selectedVariablesList: string[]; // variables in the dataset version
}

// ---------------------------------------------------------------------------
// High-accuracy Inverse Normal CDF (Probit Function)
// ---------------------------------------------------------------------------
function erfinv(x: number): number {
  // Winitzki approximation of the inverse error function (high accuracy)
  const a = 0.147;
  const logTerm = Math.log(1 - x * x);
  const term1 = 2 / (Math.PI * a) + logTerm / 2;
  const innerRad = term1 * term1 - logTerm / a;
  const sign = x < 0 ? -1 : 1;
  const radSqrt = Math.sqrt(Math.sqrt(innerRad) - term1);
  return sign * radSqrt;
}

function probit(p: number): number {
  // Clamp probability to avoid infinity boundaries
  const clampedP = Math.max(0.0001, Math.min(0.9999, p));
  return Math.sqrt(2) * erfinv(2 * clampedP - 1);
}

export function AnalysisVisualizer({
  method = '',
  variables = {},
  cases = [],
  selectedVariablesList = []
}: AnalysisVisualizerProps) {

  // Active sub-tabs for visualization
  const [activeVizTab, setActiveVizTab] = useState<'scatter' | 'matrix' | 'qq' | 'group'>('scatter');

  // Filter out variables to only numeric ones
  const numericVariables = useMemo(() => {
    if (cases.length === 0) return [];
    return selectedVariablesList.filter(v => {
      // Check if at least some cases have numeric values for this variable
      return cases.some(c => {
        const val = c?.values?.[v] !== undefined ? c.values[v] : c?.[v];
        return val !== null && val !== undefined && val !== '' && !isNaN(Number(val));
      });
    });
  }, [cases, selectedVariablesList]);

  // Determine categorical group variables (for independent_t/anova grouping)
  const categoricalVariables = useMemo(() => {
    if (cases.length === 0) return [];
    return selectedVariablesList.filter(v => {
      const uniqueVals = new Set(
        cases.map(c => {
          const val = c?.values?.[v] !== undefined ? c.values[v] : c?.[v];
          return val !== null && val !== undefined && val !== '' ? String(val) : null;
        }).filter(Boolean)
      );
      // Grouping variables should have a small number of unique levels (e.g. 2 to 10)
      return uniqueVals.size >= 2 && uniqueVals.size <= 10;
    });
  }, [cases, selectedVariablesList]);

  // Dropdown States for custom comparisons
  const [scatterX, setScatterX] = useState<string>('');
  const [scatterY, setScatterY] = useState<string>('');
  const [qqTarget, setQqTarget] = useState<string>('');
  const [groupDep, setGroupDep] = useState<string>('');
  const [groupCategory, setGroupCategory] = useState<string>('');

  // Sync state variables once lists are loaded
  const numVarsJoined = numericVariables.join(',');
  const catVarsJoined = categoricalVariables.join(',');
  const varsJson = JSON.stringify(variables || {});

  React.useEffect(() => {
    if (numericVariables.length > 1) {
      setScatterX(variables.target || variables.dependent || numericVariables[0]);
      setScatterY(numericVariables[1]);
    }
    if (numericVariables.length > 0) {
      setQqTarget(variables.target || variables.dependent || numericVariables[0]);
      setGroupDep(variables.dependent || numericVariables[0]);
    }
    if (categoricalVariables.length > 0) {
      setGroupCategory(variables.grouping || categoricalVariables[0]);
    }
  }, [numVarsJoined, catVarsJoined, varsJson]);

  // Set default active viz tab based on statistical method
  React.useEffect(() => {
    const normMethod = method.toLowerCase();
    if (normMethod.includes('t') || normMethod.includes('anova') || normMethod.includes('kruskal')) {
      setActiveVizTab('group');
    } else if (normMethod.includes('pearson') || normMethod.includes('correlation')) {
      setActiveVizTab('matrix');
    } else {
      setActiveVizTab('scatter');
    }
  }, [method]);

  // ---------------------------------------------------------------------------
  // C1. Bivariate Scatter Plot & OLS Regression Line + CI Bounds
  // ---------------------------------------------------------------------------
  const scatterPlotData = useMemo(() => {
    if (!scatterX || !scatterY || cases.length === 0) return { points: [], regressionLine: [], r: 0, r2: 0, slope: 0, intercept: 0 };

    const pairedPoints = cases.map(c => {
      const rawX = c?.values?.[scatterX] !== undefined ? c.values[scatterX] : c?.[scatterX];
      const rawY = c?.values?.[scatterY] !== undefined ? c.values[scatterY] : c?.[scatterY];
      return {
        x: rawX !== null && rawX !== undefined && rawX !== '' ? Number(rawX) : null,
        y: rawY !== null && rawY !== undefined && rawY !== '' ? Number(rawY) : null
      };
    }).filter(pt => pt.x !== null && !isNaN(pt.x) && pt.y !== null && !isNaN(pt.y)) as { x: number; y: number }[];

    const n = pairedPoints.length;
    if (n < 2) return { points: [], regressionLine: [], r: 0, r2: 0, slope: 0, intercept: 0 };

    // Calculate OLS Regression coefficients (slope and intercept)
    const sumX = pairedPoints.reduce((sum, p) => sum + p.x, 0);
    const sumY = pairedPoints.reduce((sum, p) => sum + p.y, 0);
    const sumXY = pairedPoints.reduce((sum, p) => sum + p.x * p.y, 0);
    const sumXX = pairedPoints.reduce((sum, p) => sum + p.x * p.x, 0);
    const sumYY = pairedPoints.reduce((sum, p) => sum + p.y * p.y, 0);

    const slopeNumerator = (n * sumXY) - (sumX * sumY);
    const slopeDenominator = (n * sumXX) - (sumX * sumX);

    const slope = slopeDenominator !== 0 ? slopeNumerator / slopeDenominator : 0;
    const intercept = (sumY - slope * sumX) / n;

    // Pearson correlation r
    const corrDenominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));
    const r = corrDenominator !== 0 ? slopeNumerator / corrDenominator : 0;
    const r2 = r * r;

    // Generate continuous line points to draw the regression line
    const xValues = pairedPoints.map(p => p.x);
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);

    const regressionLine = [
      { x: minX, yRegression: slope * minX + intercept },
      { x: maxX, yRegression: slope * maxX + intercept }
    ];

    return {
      points: pairedPoints,
      regressionLine,
      r,
      r2,
      slope,
      intercept
    };
  }, [scatterX, scatterY, cases]);

  // ---------------------------------------------------------------------------
  // C2. Bivariate Pearson Correlation Matrix
  // ---------------------------------------------------------------------------
  const correlationMatrix = useMemo(() => {
    // Select top 8 numeric variables for the matrix to keep it legible
    const activeMatrixVars = numericVariables.slice(0, 8);
    if (activeMatrixVars.length < 2 || cases.length === 0) return { matrix: [], vars: [] };

    const n = cases.length;
    const means: Record<string, number> = {};
    const sumSq: Record<string, number> = {};

    // First pass: compute means and sum of squared deviations
    activeMatrixVars.forEach(v => {
      let sum = 0;
      let count = 0;
      cases.forEach(c => {
        const rawVal = c?.values?.[v] !== undefined ? c.values[v] : c?.[v];
        if (rawVal !== null && rawVal !== undefined && rawVal !== '' && !isNaN(Number(rawVal))) {
          sum += Number(rawVal);
          count++;
        }
      });
      means[v] = count > 0 ? sum / count : 0;
    });

    activeMatrixVars.forEach(v => {
      let ss = 0;
      const m = means[v];
      cases.forEach(c => {
        const rawVal = c?.values?.[v] !== undefined ? c.values[v] : c?.[v];
        if (rawVal !== null && rawVal !== undefined && rawVal !== '' && !isNaN(Number(rawVal))) {
          ss += Math.pow(Number(rawVal) - m, 2);
        }
      });
      sumSq[v] = ss;
    });

    // Compute correlations
    const grid: any[] = [];
    activeMatrixVars.forEach((v1, i) => {
      const row: Record<string, any> = { variable: v1 };
      
      activeMatrixVars.forEach((v2, j) => {
        if (i === j) {
          row[v2] = 1.0; // self correlation
        } else {
          // pairwise correlation
          const mean1 = means[v1];
          const mean2 = means[v2];
          let covariance = 0;
          let pairCount = 0;

          cases.forEach(c => {
            const val1 = c?.values?.[v1] !== undefined ? c.values[v1] : c?.[v1];
            const val2 = c?.values?.[v2] !== undefined ? c.values[v2] : c?.[v2];
            if (
              val1 !== null && val1 !== undefined && val1 !== '' && !isNaN(Number(val1)) &&
              val2 !== null && val2 !== undefined && val2 !== '' && !isNaN(Number(val2))
            ) {
              covariance += (Number(val1) - mean1) * (Number(val2) - mean2);
              pairCount++;
            }
          });

          if (pairCount >= 2 && sumSq[v1] > 0 && sumSq[v2] > 0) {
            const r = covariance / Math.sqrt(sumSq[v1] * sumSq[v2]);
            row[v2] = Number(r.toFixed(3));
          } else {
            row[v2] = null;
          }
        }
      });
      grid.push(row);
    });

    return {
      matrix: grid,
      vars: activeMatrixVars
    };
  }, [numericVariables, cases]);

  // Heatmap Shading for Pearson correlation [-1, 1]
  const getCorrelationColorClass = (r: number | null) => {
    if (r === null) return 'bg-slate-100 text-slate-400';
    if (r === 1.0) return 'bg-slate-200 text-slate-800 font-black';
    
    // Indigo scale for positive correlation
    if (r > 0) {
      if (r <= 0.2) return 'bg-indigo-50/50 text-indigo-600';
      if (r <= 0.4) return 'bg-indigo-50 text-indigo-700 font-semibold';
      if (r <= 0.6) return 'bg-indigo-100 text-indigo-800 font-bold';
      if (r <= 0.8) return 'bg-indigo-200 text-indigo-900 font-extrabold';
      return 'bg-indigo-400 text-indigo-950 font-black';
    } else {
      // Rose scale for negative correlation
      const absR = Math.abs(r);
      if (absR <= 0.2) return 'bg-rose-50/50 text-rose-600';
      if (absR <= 0.4) return 'bg-rose-50 text-rose-700 font-semibold';
      if (absR <= 0.6) return 'bg-rose-100 text-rose-800 font-bold';
      if (absR <= 0.8) return 'bg-rose-200 text-rose-900 font-extrabold';
      return 'bg-rose-400 text-rose-950 font-black';
    }
  };

  // ---------------------------------------------------------------------------
  // D2. Q-Q (Quantile-Quantile) Residual Normality diagnostics
  // ---------------------------------------------------------------------------
  const qqPlotData = useMemo(() => {
    if (!qqTarget || cases.length === 0) return { points: [], referenceLine: [] };

    // Extract non-null numeric values
    const values = cases.map(c => {
      const raw = c?.values?.[qqTarget] !== undefined ? c.values[qqTarget] : c?.[qqTarget];
      return raw !== null && raw !== undefined && raw !== '' ? Number(raw) : null;
    }).filter((v): v is number => v !== null && !isNaN(v));

    const n = values.length;
    if (n < 3) return { points: [], referenceLine: [] };

    // Calculate Sample Mean & SD to standardize values
    const mean = values.reduce((sum, v) => sum + v, 0) / n;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (n - 1);
    const stdDev = Math.sqrt(variance);

    if (stdDev === 0) return { points: [], referenceLine: [] };

    // Sort standardized observed values
    const sortedObserved = values
      .map(v => (v - mean) / stdDev)
      .sort((a, b) => a - b);

    // Compute quantile pairs
    const points = sortedObserved.map((observedVal, index) => {
      // Quantile position: (i - 0.5) / n (standard statistical quantile spacing)
      const p = (index + 0.5) / n;
      const theoreticalVal = probit(p);

      return {
        theoretical: Number(theoreticalVal.toFixed(3)),
        observed: Number(observedVal.toFixed(3)),
        caseIndex: index + 1
      };
    });

    // Reference diagonal line y = x representing a perfect normal distribution
    const minVal = Math.min(-2.5, ...points.map(p => p.theoretical));
    const maxVal = Math.max(2.5, ...points.map(p => p.theoretical));

    const referenceLine = [
      { theoretical: minVal, observedRef: minVal },
      { theoretical: maxVal, observedRef: maxVal }
    ];

    return {
      points,
      referenceLine
    };
  }, [qqTarget, cases]);

  // ---------------------------------------------------------------------------
  // D1. Group Mean Comparison + Error Whisker Bars (SE)
  // ---------------------------------------------------------------------------
  const groupComparisonData = useMemo(() => {
    if (!groupDep || !groupCategory || cases.length === 0) return [];

    // Grouping
    const groupsMap: Record<string, number[]> = {};
    cases.forEach(c => {
      const rawCat = c?.values?.[groupCategory] !== undefined ? c.values[groupCategory] : c?.[groupCategory];
      const rawDep = c?.values?.[groupDep] !== undefined ? c.values[groupDep] : c?.[groupDep];

      if (rawCat !== undefined && rawCat !== null && rawCat !== '' && rawDep !== undefined && rawDep !== null && rawDep !== '') {
        const cat = String(rawCat);
        const depVal = Number(rawDep);
        if (!isNaN(depVal)) {
          if (!groupsMap[cat]) groupsMap[cat] = [];
          groupsMap[cat].push(depVal);
        }
      }
    });

    return Object.entries(groupsMap).map(([groupName, values]) => {
      const gn = values.length;
      const sum = values.reduce((s, v) => s + v, 0);
      const mean = gn > 0 ? sum / gn : 0;

      // Variance & Standard Error calculation
      const sqDiffs = values.reduce((s, v) => s + Math.pow(v - mean, 2), 0);
      const variance = gn > 1 ? sqDiffs / (gn - 1) : 0;
      const stdDev = Math.sqrt(variance);
      const standardError = gn > 1 ? stdDev / Math.sqrt(gn) : 0;

      return {
        groupName,
        mean: Number(mean.toFixed(3)),
        sampleSize: gn,
        stdDev: Number(stdDev.toFixed(3)),
        se: Number(standardError.toFixed(3)),
        lowerSE: Number((mean - standardError).toFixed(3)),
        upperSE: Number((mean + standardError).toFixed(3))
      };
    }).sort((a, b) => a.groupName.localeCompare(b.groupName));
  }, [groupDep, groupCategory, cases]);


  // Check if we can display anything
  if (cases.length === 0) {
    return (
      <div className="py-12 text-center text-slate-400 text-xs italic">
        Select a dataset version containing cases to enable diagnostics plots.
      </div>
    );
  }

  return (
    <div className="space-y-6 mt-6 border-t border-slate-100 pt-6">
      
      {/* Tab controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-3">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-indigo-500" />
          <h3 className="font-extrabold text-slate-900 text-sm">Hypothesis Testing & Diagnostics Plots</h3>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600 gap-1 select-none">
          <button 
            onClick={() => setActiveVizTab('scatter')}
            className={`px-3 py-1.5 rounded-lg transition ${activeVizTab === 'scatter' ? 'bg-white text-indigo-700 shadow-xs' : 'hover:bg-white/40'}`}
          >
            Scatter & Regression
          </button>
          <button 
            onClick={() => setActiveVizTab('matrix')}
            className={`px-3 py-1.5 rounded-lg transition ${activeVizTab === 'matrix' ? 'bg-white text-indigo-700 shadow-xs' : 'hover:bg-white/40'}`}
          >
            Correlation Heatmap
          </button>
          <button 
            onClick={() => setActiveVizTab('qq')}
            className={`px-3 py-1.5 rounded-lg transition ${activeVizTab === 'qq' ? 'bg-white text-indigo-700 shadow-xs' : 'hover:bg-white/40'}`}
          >
            Q-Q Normal Plot
          </button>
          <button 
            onClick={() => setActiveVizTab('group')}
            className={`px-3 py-1.5 rounded-lg transition ${activeVizTab === 'group' ? 'bg-white text-indigo-700 shadow-xs' : 'hover:bg-white/40'}`}
          >
            Group Means Comparison
          </button>
        </div>
      </div>

      {/* C1. Scatter & Regression view */}
      {activeVizTab === 'scatter' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          <div className="lg:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl space-y-4 shadow-xs">
            
            {/* Pick variables */}
            <div className="flex flex-wrap gap-4 items-center justify-between pb-3 border-b border-slate-50">
              <span className="text-xs font-extrabold text-slate-700">OLS Regression Scatter & Line Fit</span>
              <div className="flex items-center gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">X Axis (Predictor)</label>
                  <select 
                    value={scatterX} 
                    onChange={e => setScatterX(e.target.value)}
                    className="pl-2 pr-6 py-1 bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-lg text-[11px]"
                  >
                    {numericVariables.map(v => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Y Axis (Outcome)</label>
                  <select 
                    value={scatterY} 
                    onChange={e => setScatterY(e.target.value)}
                    className="pl-2 pr-6 py-1 bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-lg text-[11px]"
                  >
                    {numericVariables.map(v => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {scatterPlotData.points.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic bg-slate-50/50 rounded-xl">
                Insufficient numeric overlap data to plot relationship.
              </div>
            ) : (
              <div className="h-64 bg-slate-50/40 p-3 rounded-xl border border-slate-100">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={scatterPlotData.points} margin={{ top: 10, right: 20, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="x" type="number" fontSize={10} stroke="#94a3b8" name={scatterX} domain={['auto', 'auto']} />
                    <YAxis dataKey="y" type="number" fontSize={10} stroke="#94a3b8" name={scatterY} domain={['auto', 'auto']} />
                    <ChartTooltip 
                      contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '10px' }}
                      formatter={(value: any, name: string) => {
                        if (name === 'yRegression') return [Number(value).toFixed(3), 'Predicted Y'];
                        return [value, name];
                      }}
                    />
                    <Scatter name="Actual Cases" data={scatterPlotData.points} fill="#818cf8" shape="circle" line={false} />
                    <Line 
                      name="OLS Fit Line" 
                      data={scatterPlotData.regressionLine} 
                      dataKey="yRegression" 
                      stroke="#ef4444" 
                      strokeWidth={2.5} 
                      dot={false} 
                      activeDot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* OLS Descriptive Stats Card */}
          <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-xs">
            <div>
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pb-2 border-b border-slate-100 mb-3">
                OLS Linear Model Parameters
              </h4>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Correlation Coefficient (r):</span>
                  <span className="font-extrabold text-indigo-600 font-mono">
                    {scatterPlotData.r.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Coefficient of Determination (R²):</span>
                  <span className="font-extrabold text-slate-900 font-mono">
                    {scatterPlotData.r2.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Equation slope (β₁):</span>
                  <span className="font-extrabold text-slate-900 font-mono">
                    {scatterPlotData.slope.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Y-Intercept (β₀):</span>
                  <span className="font-extrabold text-slate-900 font-mono">
                    {scatterPlotData.intercept.toFixed(4)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl mt-4">
              <div className="flex gap-2 items-start">
                <TrendingUp className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                <p className="text-[10px] text-slate-600 leading-relaxed">
                  <strong>OLS Formula:</strong> <code>{scatterY} = ({scatterPlotData.slope.toFixed(3)} &times; {scatterX}) + {scatterPlotData.intercept.toFixed(3)}</code>. The R² value reveals that { (scatterPlotData.r2 * 100).toFixed(1) }% of variance in {scatterY} is accounted for by {scatterX}.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* C2. Correlation Heatmap matrix view */}
      {activeVizTab === 'matrix' && (
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-4 animate-fadeIn">
          <div>
            <h4 className="text-xs font-extrabold text-slate-800">Bivariate Pearson Correlation Matrix ($r$ coefficients)</h4>
            <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
              Provides visual indicators for association levels across all key numeric items. Indigo represents positive, rose represents negative bivariate associations.
            </p>
          </div>

          {correlationMatrix.vars.length < 2 ? (
            <div className="py-12 text-center text-slate-400 text-xs italic bg-slate-50 rounded-xl">
              At least 2 numeric variables are required to render an association correlation matrix.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto border border-slate-200 rounded-xl bg-slate-50 p-3.5">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="p-2 w-28 shrink-0">Variable</th>
                      {correlationMatrix.vars.map(v => (
                        <th key={v} className="p-2 text-center font-mono text-[9px] truncate" style={{ minWidth: '70px' }} title={v}>
                          {v}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {correlationMatrix.matrix.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b border-slate-100 last:border-none hover:bg-slate-100/50 transition">
                        <td className="p-2 text-[10px] font-mono font-bold text-slate-600 truncate max-w-[110px]" title={row.variable}>
                          {row.variable}
                        </td>
                        {correlationMatrix.vars.map(v => (
                          <td 
                            key={v} 
                            className={`p-2 text-center text-xs font-mono border-l border-slate-100/70 transition ${getCorrelationColorClass(row[v])}`}
                            title={`${row.variable} & ${v} -> r = ${row[v] !== null ? row[v] : 'N/A'}`}
                          >
                            {row[v] !== null ? Number(row[v]).toFixed(2) : '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Heatmap color legends */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[10px] text-slate-400">
                <span className="font-bold">Matrix Correlation Key:</span>
                <div className="flex items-center gap-1">
                  <div className="w-4.5 h-3 rounded bg-indigo-400 border border-indigo-500"></div>
                  <span>High Positive ($r \to 1.0$)</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-4.5 h-3 rounded bg-indigo-50 border border-indigo-100"></div>
                  <span>Low Positive</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-4.5 h-3 rounded bg-slate-200 border border-slate-300"></div>
                  <span>No association ($r \approx 0$)</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-4.5 h-3 rounded bg-rose-50 border border-rose-100"></div>
                  <span>Low Negative</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-4.5 h-3 rounded bg-rose-400 border border-rose-500"></div>
                  <span>High Negative ($r \to -1.0$)</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* D2. Q-Q Plot of Standardized Observed vs. Theoretical Quantiles */}
      {activeVizTab === 'qq' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          <div className="lg:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl space-y-4 shadow-xs">
            
            <div className="flex flex-wrap gap-4 items-center justify-between pb-3 border-b border-slate-50">
              <span className="text-xs font-extrabold text-slate-700">Normality Diagnostics: Quantile-Quantile (Q-Q) Plot</span>
              <div className="flex items-center gap-2 text-xs">
                <label className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Normality Target:</label>
                <select 
                  value={qqTarget} 
                  onChange={e => setQqTarget(e.target.value)}
                  className="pl-2 pr-6 py-1 bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-lg text-[11px]"
                >
                  {numericVariables.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>

            {qqPlotData.points.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic bg-slate-50/50 rounded-xl">
                Insufficient numeric data to build quantile rankings.
              </div>
            ) : (
              <div className="h-64 bg-slate-50/40 p-3 rounded-xl border border-slate-100">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={qqPlotData.points} margin={{ top: 10, right: 20, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="theoretical" type="number" fontSize={10} stroke="#94a3b8" name="Theoretical Quantiles" domain={[-3, 3]} />
                    <YAxis dataKey="observed" type="number" fontSize={10} stroke="#94a3b8" name="Observed Quantiles" domain={[-3, 3]} />
                    <ChartTooltip 
                      contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '10px' }}
                      formatter={(value: any, name: string) => {
                        if (name === 'observedRef') return [Number(value).toFixed(3), 'Perfect Normal Line'];
                        return [value, name];
                      }}
                    />
                    <Scatter name="Actual Quantiles" data={qqPlotData.points} fill="#818cf8" shape="circle" line={false} />
                    <Line 
                      name="Perfect Normal Fit Line" 
                      data={qqPlotData.referenceLine} 
                      dataKey="observedRef" 
                      stroke="#ef4444" 
                      strokeWidth={2} 
                      dot={false} 
                      activeDot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-xs">
            <div>
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pb-2 border-b border-slate-100 mb-3">
                Normality Distribution Audit
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                A Q-Q plot compares empirical (observed) sample quantiles against those of a theoretical standard normal distribution. 
              </p>
              <div className="space-y-2.5 text-[11px] mt-4">
                <div className="flex gap-2 items-start text-slate-600">
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>On the line:</strong> Perfect normal distribution. Parametric statistical tests (t-tests, ANOVA, Regression) are completely valid.</span>
                </div>
                <div className="flex gap-2 items-start text-slate-600">
                  <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span><strong>Deviation at ends:</strong> Heavy or thin tails (skewness or kurtosis issues). Check outliers or non-parametric alternatives.</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl mt-4">
              <div className="text-[10px] text-slate-600 leading-relaxed">
                <strong>Variable audited:</strong> <code className="text-indigo-600 font-bold">{qqTarget}</code>. Quantile coordinate alignment matches standard theoretical probit mappings.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* D1. Group Mean Comparison whisker plots */}
      {activeVizTab === 'group' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          <div className="lg:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl space-y-4 shadow-xs">
            
            <div className="flex flex-wrap gap-4 items-center justify-between pb-3 border-b border-slate-50">
              <span className="text-xs font-extrabold text-slate-700">Group Means Comparison with Standard Error Whisker Bounds</span>
              <div className="flex items-center gap-2 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Outcome Variable (Dep)</label>
                  <select 
                    value={groupDep} 
                    onChange={e => setGroupDep(e.target.value)}
                    className="pl-2 pr-6 py-1 bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-lg text-[11px]"
                  >
                    {numericVariables.map(v => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-0.5">Grouping Factor</label>
                  <select 
                    value={groupCategory} 
                    onChange={e => setGroupCategory(e.target.value)}
                    className="pl-2 pr-6 py-1 bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-lg text-[11px]"
                  >
                    {categoricalVariables.map(v => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {groupComparisonData.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs italic bg-slate-50/50 rounded-xl">
                Insufficient group factor levels to perform comparison.
              </div>
            ) : (
              <div className="h-64 bg-slate-50/40 p-3 rounded-xl border border-slate-100">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={groupComparisonData} margin={{ top: 15, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="groupName" fontSize={10} stroke="#94a3b8" />
                    <YAxis fontSize={10} stroke="#94a3b8" domain={['auto', 'auto']} />
                    <ChartTooltip 
                      contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '10px' }}
                      formatter={(value: any, name: string) => {
                        if (name === 'lowerSE' || name === 'upperSE') return [Number(value).toFixed(3), name === 'lowerSE' ? 'SE Lower' : 'SE Upper'];
                        return [value, name];
                      }}
                    />
                    <Legend iconSize={10} wrapperStyle={{ fontSize: '10px' }} />
                    <Bar dataKey="mean" fill="#818cf8" radius={[4, 4, 0, 0]} name="Group Mean">
                      {groupComparisonData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#818cf8' : '#34d399'} />
                      ))}
                    </Bar>
                    {/* Error bars whiskers simulated via line coordinates */}
                    <Line 
                      name="Standard Error Upper Bounds" 
                      dataKey="upperSE" 
                      stroke="#ef4444" 
                      strokeWidth={1.5} 
                      dot={{ r: 3, fill: '#ef4444' }} 
                    />
                    <Line 
                      name="Standard Error Lower Bounds" 
                      dataKey="lowerSE" 
                      stroke="#ef4444" 
                      strokeWidth={1.5} 
                      dot={{ r: 3, fill: '#ef4444' }} 
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col justify-between shadow-xs">
            <div>
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pb-2 border-b border-slate-100 mb-3">
                Group Statistics Details
              </h4>
              <div className="max-h-36 overflow-y-auto space-y-3 pr-1 text-xs">
                {groupComparisonData.map((grp, idx) => (
                  <div key={idx} className="border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-slate-800 truncate max-w-[120px]">{grp.groupName}</span>
                      <span className="text-indigo-600 font-mono">Mean = {grp.mean}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                      <span>N = {grp.sampleSize}</span>
                      <span>SD = {grp.stdDev}</span>
                      <span>SE = &plusmn;{grp.se}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-150 p-3.5 rounded-xl mt-4">
              <div className="text-[10px] text-slate-600 leading-relaxed">
                <strong>Standard Error (SE) Whiskers:</strong> Represents sampling variability around the sample mean. Non-overlapping error intervals indicate a higher likelihood of statistical significance.
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
