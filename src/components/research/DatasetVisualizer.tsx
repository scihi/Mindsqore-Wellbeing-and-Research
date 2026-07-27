import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, 
  ResponsiveContainer, Cell, ReferenceLine
} from 'recharts';
import { 
  BarChart3, Grid, Box, HelpCircle, ChevronDown, Filter, AlertCircle, Sparkles
} from 'lucide-react';

interface DatasetVisualizerProps {
  cases: any[];
  selectedVariables: string[];
  transformations?: any[];
  allVariablesMetadata?: any[]; // dictionary variables
}

export function DatasetVisualizer({
  cases,
  selectedVariables,
  transformations = [],
  allVariablesMetadata = []
}: DatasetVisualizerProps) {
  const [activeTab, setActiveTab] = useState<'histogram' | 'matrix' | 'boxplot'>('histogram');

  // Combined active variables (base + derived/transformations)
  const activeVariablesList = useMemo(() => {
    const list = [...selectedVariables];
    transformations.forEach(t => {
      if (!list.includes(t.id)) {
        list.push(t.id);
      }
    });
    return list;
  }, [selectedVariables, transformations]);

  // Create helper dictionary for easy label lookups
  const metaMap = useMemo(() => {
    const map = new Map<string, any>();
    allVariablesMetadata.forEach(v => map.set(v.id, v));
    transformations.forEach(t => map.set(t.id, { id: t.id, label: t.label, dataType: 'numeric' }));
    return map;
  }, [allVariablesMetadata, transformations]);

  // Selected variable for Histogram & Boxplot
  const [selVar, setSelVar] = useState<string>(activeVariablesList[0] || '');
  // Selected grouping variable for Boxplot
  const [groupVar, setGroupVar] = useState<string>('');

  // Fallback if selVar is not in activeVariablesList
  const activeVarsJoined = activeVariablesList.join(',');
  React.useEffect(() => {
    if (activeVariablesList.length > 0 && !activeVariablesList.includes(selVar)) {
      setSelVar(activeVariablesList[0]);
    }
  }, [activeVarsJoined, selVar]);

  // ---------------------------------------------------------------------------
  // UTILS: Parse numeric array safely
  // ---------------------------------------------------------------------------
  const getRawValues = (vId: string, customCases: any[] = cases) => {
    return customCases.map(c => {
      const val = c.values?.[vId];
      if (val === undefined || val === null || val === '' || val === '-999') {
        return null;
      }
      return val;
    });
  };

  const getNumericValues = (vId: string, customCases: any[] = cases) => {
    return getRawValues(vId, customCases)
      .map(v => (v !== null ? Number(v) : null))
      .filter((v): v is number => v !== null && !isNaN(v));
  };

  // ---------------------------------------------------------------------------
  // A1. Histogram Data Computation
  // ---------------------------------------------------------------------------
  const histogramData = useMemo(() => {
    if (!selVar) return [];
    const rawVals = getRawValues(selVar);
    const validVals = rawVals.filter(v => v !== null);

    if (validVals.length === 0) return [];

    // Check if the variable is numeric
    const numericVals = validVals.map(v => Number(v)).filter(v => !isNaN(v));
    const isNumeric = numericVals.length === validVals.length;

    // Get unique values to see if it is discrete/Likert or continuous
    const uniqueVals = Array.from(new Set(validVals));

    if (!isNumeric || uniqueVals.length <= 12) {
      // Discrete or categorical counting
      const counts: Record<string, number> = {};
      uniqueVals.forEach(uv => { counts[String(uv)] = 0; });
      validVals.forEach(vv => { counts[String(vv)] += 1; });

      // Sort keys (numerically if possible, otherwise string)
      const sortedKeys = Object.keys(counts).sort((a, b) => {
        const numA = Number(a);
        const numB = Number(b);
        if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
        return a.localeCompare(b);
      });

      return sortedKeys.map(key => ({
        binLabel: key,
        count: counts[key],
        percentage: (counts[key] / validVals.length) * 100
      }));
    } else {
      // Continuous numeric variable: Bin into 10 intervals
      const min = Math.min(...numericVals);
      const max = Math.max(...numericVals);
      const range = max - min;

      if (range === 0) {
        return [{ binLabel: `${min}`, count: numericVals.length, percentage: 100 }];
      }

      const binCount = 10;
      const binWidth = range / binCount;
      const bins = Array.from({ length: binCount }, (_, idx) => {
        const start = min + idx * binWidth;
        const end = start + binWidth;
        return {
          start,
          end,
          count: 0,
          binLabel: `${start.toFixed(1)} - ${end.toFixed(1)}`
        };
      });

      numericVals.forEach(v => {
        // Find correct bin
        let binIdx = Math.floor((v - min) / binWidth);
        if (binIdx >= binCount) binIdx = binCount - 1; // Bound check
        if (binIdx < 0) binIdx = 0;
        bins[binIdx].count += 1;
      });

      return bins.map(b => ({
        binLabel: b.binLabel,
        count: b.count,
        percentage: (b.count / numericVals.length) * 100
      }));
    }
  }, [selVar, cases]);

  // ---------------------------------------------------------------------------
  // A2. Missing-Data Pattern Matrix Computation
  // ---------------------------------------------------------------------------
  const missingnessStats = useMemo(() => {
    if (cases.length === 0 || activeVariablesList.length === 0) return { variableStats: [], caseMatrix: [] };

    // 1. Calculate missingness % per variable
    const variableStats = activeVariablesList.map(vId => {
      const raw = getRawValues(vId);
      const missingCount = raw.filter(r => r === null).length;
      const pct = (missingCount / cases.length) * 100;
      return {
        vId,
        label: metaMap.get(vId)?.label || vId,
        missingCount,
        presentCount: cases.length - missingCount,
        missingPct: pct
      };
    });

    // 2. Build case presence matrix (rows = cases, cols = variable presence)
    const caseMatrix = cases.map((c, cIdx) => {
      const varsStatus = activeVariablesList.map(vId => {
        const val = c.values?.[vId];
        const isMissing = val === undefined || val === null || val === '' || val === '-999';
        return {
          vId,
          isMissing,
          value: isMissing ? 'Missing' : String(val)
        };
      });

      const missingCountInCase = varsStatus.filter(s => s.isMissing).length;
      return {
        caseIndex: cIdx + 1,
        participantId: c.participantId || `Case ${cIdx + 1}`,
        varsStatus,
        missingCount: missingCountInCase,
        missingPct: (missingCountInCase / activeVariablesList.length) * 100
      };
    });

    return { variableStats, caseMatrix };
  }, [cases, activeVariablesList, metaMap]);

  // ---------------------------------------------------------------------------
  // A3. Box Plot Computations
  // ---------------------------------------------------------------------------
  const computeFiveNumberSummary = (numericVals: number[]) => {
    if (numericVals.length === 0) return null;
    const sorted = [...numericVals].sort((a, b) => a - b);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];

    const getPercentile = (arr: number[], p: number) => {
      const index = (arr.length - 1) * p;
      const lower = Math.floor(index);
      const upper = Math.ceil(index);
      const weight = index - lower;
      return arr[lower] * (1 - weight) + arr[upper] * weight;
    };

    const q1 = getPercentile(sorted, 0.25);
    const q3 = getPercentile(sorted, 0.75);
    
    // Median
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

    const iqr = q3 - q1;
    const lowerLimit = q1 - 1.5 * iqr;
    const upperLimit = q3 + 1.5 * iqr;

    const minWhisker = sorted.find(v => v >= lowerLimit) ?? min;
    const maxWhisker = [...sorted].reverse().find(v => v <= upperLimit) ?? max;

    const outliers = sorted.filter(v => v < lowerLimit || v > upperLimit);

    return { min, q1, median, q3, max, minWhisker, maxWhisker, outliers };
  };

  const boxplotData = useMemo(() => {
    if (!selVar) return [];

    // Case 1: Simple single boxplot (no grouping)
    if (!groupVar) {
      const vals = getNumericValues(selVar);
      const summary = computeFiveNumberSummary(vals);
      if (!summary) return [];
      return [{
        groupName: 'All Cases',
        summary,
        n: vals.length
      }];
    }

    // Case 2: Grouped boxplots
    const groupRawVals = getRawValues(groupVar);
    const uniqueGroups = Array.from(new Set(groupRawVals.filter(g => g !== null))).sort();

    const results: any[] = [];
    uniqueGroups.forEach(gName => {
      const groupedCases = cases.filter(c => String(c.values?.[groupVar]) === String(gName));
      const vals = getNumericValues(selVar, groupedCases);
      const summary = computeFiveNumberSummary(vals);
      if (summary) {
        results.push({
          groupName: String(gName),
          summary,
          n: vals.length
        });
      }
    });

    return results;
  }, [selVar, groupVar, cases]);

  // Overall min/max across all boxplot groups to scale the SVG axes identically
  const boxplotScaleBounds = useMemo(() => {
    if (boxplotData.length === 0) return { min: 0, max: 100 };
    const mins = boxplotData.map(d => d.summary.min);
    const maxs = boxplotData.map(d => d.summary.max);
    const absoluteMin = Math.min(...mins);
    const absoluteMax = Math.max(...maxs);
    const buffer = (absoluteMax - absoluteMin) * 0.08 || 5;
    return {
      min: absoluteMin - buffer,
      max: absoluteMax + buffer
    };
  }, [boxplotData]);

  // Custom Horizontal SVG BoxPlot Component
  const SVGBoxPlotRow = ({ groupName, summary, n, bounds }: { groupName: string, summary: any, n: number, bounds: { min: number, max: number } }) => {
    const { min, q1, median, q3, max, minWhisker, maxWhisker, outliers } = summary;
    const { min: bMin, max: bMax } = bounds;
    
    const range = bMax - bMin;
    const padding = 40; // horizontal padding in pixels
    const width = 450;  // box plot width
    const height = 70;  // height of row

    const scale = (val: number) => {
      if (range === 0) return padding + width / 2;
      return padding + ((val - bMin) / range) * (width - 2 * padding);
    };

    const yMid = height / 2;

    return (
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-100 py-4 last:border-0">
        <div className="w-full md:w-1/4 pr-4">
          <div className="font-extrabold text-slate-800 text-xs truncate">{groupName}</div>
          <div className="text-[10px] text-slate-400 font-medium">N = {n} valid responses</div>
        </div>

        <div className="w-full md:w-3/4 flex items-center justify-center">
          <svg width={width} height={height} className="overflow-visible">
            {/* Background axis gridline */}
            <line x1={padding} y1={yMid} x2={width - padding} y2={yMid} stroke="#e2e8f0" strokeDasharray="3 3" strokeWidth={1} />

            {/* Left Whisker Line */}
            <line 
              x1={scale(minWhisker)} 
              y1={yMid} 
              x2={scale(q1)} 
              y2={yMid} 
              stroke="#6366f1" 
              strokeWidth={1.5} 
            />

            {/* Right Whisker Line */}
            <line 
              x1={scale(q3)} 
              y1={yMid} 
              x2={scale(maxWhisker)} 
              y2={yMid} 
              stroke="#6366f1" 
              strokeWidth={1.5} 
            />

            {/* Left Whisker End Cap */}
            <line 
              x1={scale(minWhisker)} 
              y1={yMid - 8} 
              x2={scale(minWhisker)} 
              y2={yMid + 8} 
              stroke="#6366f1" 
              strokeWidth={1.5} 
            />

            {/* Right Whisker End Cap */}
            <line 
              x1={scale(maxWhisker)} 
              y1={yMid - 8} 
              x2={scale(maxWhisker)} 
              y2={yMid + 8} 
              stroke="#6366f1" 
              strokeWidth={1.5} 
            />

            {/* The IQR Box */}
            <rect 
              x={scale(q1)} 
              y={yMid - 16} 
              width={Math.max(1, scale(q3) - scale(q1))} 
              height={32} 
              fill="#e0e7ff" 
              stroke="#4f46e5" 
              strokeWidth={1.5}
              rx={1.5}
            />

            {/* Median Line */}
            <line 
              x1={scale(median)} 
              y1={yMid - 16} 
              x2={scale(median)} 
              y2={yMid + 16} 
              stroke="#4f46e5" 
              strokeWidth={2.5} 
            />

            {/* Outlier Dots */}
            {outliers.map((o: number, idx: number) => (
              <circle 
                key={idx} 
                cx={scale(o)} 
                cy={yMid} 
                r={3} 
                fill="#f43f5e" 
                stroke="#fda4af" 
                strokeWidth={1}
              />
            ))}

            {/* Text details beneath whisker limits */}
            <text x={scale(minWhisker)} y={yMid + 26} fontSize="8" fill="#94a3b8" textAnchor="middle" fontFamily="monospace">
              {minWhisker.toFixed(1)}
            </text>
            <text x={scale(q1)} y={yMid - 22} fontSize="8" fill="#64748b" textAnchor="middle" fontFamily="monospace">
              Q1:{q1.toFixed(1)}
            </text>
            <text x={scale(median)} y={yMid - 22} fontSize="9" fill="#4f46e5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
              M:{median.toFixed(1)}
            </text>
            <text x={scale(q3)} y={yMid - 22} fontSize="8" fill="#64748b" textAnchor="middle" fontFamily="monospace">
              Q3:{q3.toFixed(1)}
            </text>
            <text x={scale(maxWhisker)} y={yMid + 26} fontSize="8" fill="#94a3b8" textAnchor="middle" fontFamily="monospace">
              {maxWhisker.toFixed(1)}
            </text>

            {/* Outliers Label if any exist */}
            {outliers.length > 0 && (
              <text x={scale(outliers[0])} y={yMid - 22} fontSize="7" fill="#f43f5e" fontWeight="bold" textAnchor="middle">
                outlier
              </text>
            )}
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-6 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            Exploratory Data Visualization
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            Statistically audit data distributions, detect skews, floor/ceiling effects, and scan missingness arrays before locking down analysis models.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/50 self-start">
          <button 
            onClick={() => setActiveTab('histogram')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1 ${activeTab === 'histogram' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <BarChart3 className="w-3.5 h-3.5" /> Histogram
          </button>
          <button 
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1 ${activeTab === 'matrix' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Grid className="w-3.5 h-3.5" /> Missing Matrix
          </button>
          <button 
            onClick={() => setActiveTab('boxplot')}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1 ${activeTab === 'boxplot' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
          >
            <Box className="w-3.5 h-3.5" /> Box Plot
          </button>
        </div>
      </div>

      {/* Tab 1: Histogram */}
      {activeTab === 'histogram' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <label className="text-xs font-bold text-slate-500 flex items-center gap-1">
              Select Variable:
            </label>
            <div className="relative">
              <select 
                value={selVar} 
                onChange={(e) => setSelVar(e.target.value)}
                className="pl-3 pr-8 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold rounded-lg text-xs transition appearance-none cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
              >
                {activeVariablesList.map(v => (
                  <option key={v} value={v}>
                    {v} ({metaMap.get(v)?.label || 'Derived variable'})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-500 pointer-events-none" />
            </div>
          </div>

          {histogramData.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-1.5">
              <AlertCircle className="w-5 h-5 text-slate-300" />
              No non-missing case values found for variable: <span className="font-mono font-bold text-slate-600">{selVar}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-2 bg-slate-50/50 p-4 border border-slate-100 rounded-2xl h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histogramData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="binLabel" fontSize={9} stroke="#94a3b8" />
                    <YAxis fontSize={9} stroke="#94a3b8" />
                    <ChartTooltip 
                      contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '10px' }}
                      formatter={(value: any) => [`${value} cases`, 'Count']}
                    />
                    <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]}>
                      {histogramData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4f46e5' : '#6366f1'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Variable info checklist stats */}
              <div className="bg-slate-50/75 p-4 rounded-2xl border border-slate-100 space-y-3 h-64 overflow-y-auto">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest pb-1.5 border-b border-slate-200">
                  Distribution Summary Table
                </h4>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-100/50">
                    <span className="text-slate-500">Total Sample Count:</span>
                    <span className="font-extrabold text-slate-700 font-mono">{cases.length}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100/50">
                    <span className="text-slate-500">Valid Responses (Non-missing):</span>
                    <span className="font-extrabold text-emerald-700 font-mono">
                      {cases.filter(c => c.values?.[selVar] !== undefined && c.values?.[selVar] !== null && c.values?.[selVar] !== '' && c.values?.[selVar] !== '-999').length}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Missing Ratio:</span>
                    <span className="font-extrabold text-rose-600 font-mono">
                      {((cases.filter(c => c.values?.[selVar] === undefined || c.values?.[selVar] === null || c.values?.[selVar] === '' || c.values?.[selVar] === '-999').length / cases.length) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Interactive Bin Frequencies:</div>
                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {histogramData.map((d, i) => (
                      <div key={i} className="flex justify-between text-[10px] text-slate-600 font-mono">
                        <span className="truncate max-w-[120px] font-semibold">{d.binLabel}:</span>
                        <span>{d.count} ({d.percentage.toFixed(1)}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Missing Pattern Matrix */}
      {activeTab === 'matrix' && (
        <div className="space-y-5">
          <div className="bg-amber-50/50 border border-amber-200/50 rounded-xl p-3 flex gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-[10px] text-amber-900 leading-relaxed">
              <strong>Missing-data Audit Matrix:</strong> Columns map to variables, rows map to case rows. Shaded cells (<span className="text-rose-600 font-black">rose</span>) represent empty, null, or out-of-bounds sentinel values (e.g., -999). Light slate cells are present values. Helps spot structural block/item omissions or participants who abandoned surveys.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left side: variable missing percentages */}
            <div className="lg:col-span-1 bg-slate-50 p-4 border border-slate-100 rounded-2xl space-y-3 max-h-[350px] overflow-y-auto">
              <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest pb-1 border-b border-slate-200">
                Missing By Variable
              </h4>
              <div className="space-y-2">
                {missingnessStats.variableStats.map(v => (
                  <div key={v.vId} className="space-y-0.5">
                    <div className="flex justify-between text-[10px] text-slate-700 font-semibold">
                      <span className="truncate font-mono">{v.vId}</span>
                      <span className={v.missingPct > 10 ? 'text-amber-600 font-bold' : 'text-slate-500'}>
                        {v.missingPct.toFixed(1)}%
                      </span>
                    </div>
                    {/* Visual bar */}
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${v.missingPct > 20 ? 'bg-rose-500' : v.missingPct > 5 ? 'bg-amber-400' : 'bg-emerald-500'}`}
                        style={{ width: `${Math.min(100, v.missingPct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right side: Case matrix grid */}
            <div className="lg:col-span-3 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold">Case Presence Heatmap ({cases.length} cases)</span>
                <span className="font-mono text-[10px]">Columns: {activeVariablesList.length} variables</span>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50 p-3 max-h-[295px] overflow-y-auto">
                {missingnessStats.caseMatrix.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 italic">No cases found to render grid.</div>
                ) : (
                  <div className="space-y-2">
                    {/* Header showing columns */}
                    <div className="flex gap-1.5 items-center pb-1 border-b border-slate-200">
                      <div className="w-20 shrink-0 font-bold text-[9px] text-slate-400 uppercase tracking-widest">Case Code</div>
                      <div className="flex flex-1 gap-1 flex-wrap overflow-hidden">
                        {activeVariablesList.map((vId, idx) => (
                          <div 
                            key={vId} 
                            className="w-5 h-5 text-[8px] font-mono text-slate-400 font-bold flex items-center justify-center rounded bg-white border border-slate-200"
                            title={metaMap.get(vId)?.label || vId}
                          >
                            {idx + 1}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Matrix Rows */}
                    <div className="space-y-1">
                      {missingnessStats.caseMatrix.map(c => (
                        <div key={c.caseIndex} className="flex gap-1.5 items-center py-0.5 border-b border-slate-100/40 last:border-0 hover:bg-slate-200/30">
                          <div className="w-20 shrink-0 font-semibold text-[10px] text-slate-600 truncate font-mono" title={c.participantId}>
                            {c.participantId}
                          </div>
                          <div className="flex flex-1 gap-1 flex-wrap">
                            {c.varsStatus.map((s, sIdx) => (
                              <div 
                                key={sIdx}
                                className={`w-5 h-5 rounded flex items-center justify-center transition border ${
                                  s.isMissing 
                                    ? 'bg-rose-100 border-rose-200 text-rose-700 font-bold' 
                                    : 'bg-indigo-50 border-indigo-100/50 text-indigo-800'
                                }`}
                                title={`${c.participantId} -> ${s.vId}: ${s.value}`}
                              >
                                <span className="text-[7px] font-mono leading-none">
                                  {s.isMissing ? 'M' : s.value.substring(0, 1)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="text-[9px] text-slate-400 italic font-medium">Hover over any square in the matrix to inspect the participant ID, variable name, and raw entry.</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Box Plots */}
      {activeTab === 'boxplot' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 p-4 border border-slate-100 rounded-2xl">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500">Dependent Variable:</label>
                <div className="relative">
                  <select 
                    value={selVar} 
                    onChange={(e) => setSelVar(e.target.value)}
                    className="pl-3 pr-8 py-1.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-lg text-xs appearance-none cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  >
                    {activeVariablesList.map(v => (
                      <option key={v} value={v}>
                        {v} ({metaMap.get(v)?.label || 'Derived'})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-500 pointer-events-none" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500">Group By (Categorical):</label>
                <div className="relative">
                  <select 
                    value={groupVar} 
                    onChange={(e) => setGroupVar(e.target.value)}
                    className="pl-3 pr-8 py-1.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-lg text-xs appearance-none cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">-- No Grouping (Overall Summary) --</option>
                    {activeVariablesList.filter(v => v !== selVar).map(v => (
                      <option key={v} value={v}>
                        {v} ({metaMap.get(v)?.label || 'Categorical'})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-500 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {boxplotData.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-1.5">
              <AlertCircle className="w-5 h-5 text-slate-300" />
              Unable to compute numeric boxplot for variable: <span className="font-mono font-bold text-slate-600">{selVar}</span>. Verify that values are numeric and not fully missing.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <h4 className="text-xs font-extrabold text-slate-800">
                  Box-and-Whisker Distribution Plot {groupVar && `by Group [${groupVar}]`}
                </h4>
                <div className="text-[10px] text-slate-400 italic">Whiskers extend to 1.5 &times; IQR. Outliers colored in <span className="text-rose-500 font-bold">rose</span>.</div>
              </div>

              <div className="space-y-2">
                {boxplotData.map(group => (
                  <SVGBoxPlotRow 
                    key={group.groupName} 
                    groupName={group.groupName} 
                    summary={group.summary} 
                    n={group.n}
                    bounds={boxplotScaleBounds}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
