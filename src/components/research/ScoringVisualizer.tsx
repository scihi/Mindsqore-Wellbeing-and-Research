import React, { useState, useMemo } from 'react';
import { 
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip, 
  ResponsiveContainer, Cell, Legend
} from 'recharts';
import { 
  BarChart3, Grid, AlertCircle, Sparkles, ChevronDown, CheckCircle, HelpCircle
} from 'lucide-react';

interface ScoringVisualizerProps {
  computationResult: any; // selectedResult
  datasetCases: any[]; // cases from the dataset version
}

export function ScoringVisualizer({
  computationResult,
  datasetCases = []
}: ScoringVisualizerProps) {
  // If no results, we can't render
  const resultsList = computationResult?.results || [];
  if (resultsList.length === 0) {
    return (
      <div className="py-12 text-center text-slate-400 text-xs italic">
        No computed results available to visualize.
      </div>
    );
  }

  // Get list of scoring outputs available (e.g. "total_score", etc.)
  const availableOutputs = useMemo(() => {
    const firstCase = resultsList[0];
    if (!firstCase?.outputs) return [];
    return Object.keys(firstCase.outputs);
  }, [resultsList]);

  const [selectedOutput, setSelectedOutput] = useState<string>(availableOutputs[0] || '');

  // Keep state sync'd if outputs change
  React.useEffect(() => {
    if (availableOutputs.length > 0 && !availableOutputs.includes(selectedOutput)) {
      setSelectedOutput(availableOutputs[0]);
    }
  }, [availableOutputs, selectedOutput]);

  // Extract values of the selected output across all cases
  const outputValues = useMemo(() => {
    if (!selectedOutput) return [];
    return resultsList
      .map((r: any) => {
        const val = r.outputs?.[selectedOutput];
        return val !== undefined && val !== null ? Number(val) : null;
      })
      .filter((v: number | null): v is number => v !== null && !isNaN(v));
  }, [selectedOutput, resultsList]);

  // ---------------------------------------------------------------------------
  // B1. Compute Mean, StdDev, Bins and Normal Curve Estimation
  // ---------------------------------------------------------------------------
  const distributionData = useMemo(() => {
    if (outputValues.length === 0) return { binData: [], stats: null };

    const n = outputValues.length;
    const sum = outputValues.reduce((a, b) => a + b, 0);
    const mean = sum / n;

    const sqDiffSum = outputValues.reduce((a, b) => a + Math.pow(b - mean, 2), 0);
    const variance = n > 1 ? sqDiffSum / (n - 1) : 0;
    const stdDev = Math.sqrt(variance);

    const min = Math.min(...outputValues);
    const max = Math.max(...outputValues);
    const range = max - min;

    // Determine bins
    let binData: any[] = [];
    const uniqueValues = (Array.from(new Set(outputValues)) as number[]).sort((a, b) => a - b);

    // If it's highly discrete/Likert-like scale (e.g. range is small <= 15), we use exact discrete values as bins
    const useDiscrete = range <= 15;

    if (useDiscrete) {
      const counts: Record<number, number> = {};
      uniqueValues.forEach(uv => { counts[uv] = 0; });
      outputValues.forEach(val => { counts[val] += 1; });

      // Generate normal probability density function for each discrete point
      binData = uniqueValues.map(val => {
        let normalDensity = 0;
        if (stdDev > 0) {
          const exponent = -0.5 * Math.pow((val - mean) / stdDev, 2);
          const pdf = (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);
          // Scale density to count scale: pdf * total * bin_width (bin_width = 1)
          normalDensity = pdf * n;
        }

        return {
          scoreLabel: String(val),
          scoreVal: val,
          actualCount: counts[val],
          normalCurve: Number(normalDensity.toFixed(2))
        };
      });
    } else {
      // Continuous: divide into 10 equal bins
      const binCount = 10;
      const binWidth = range / binCount;
      const bins = Array.from({ length: binCount }, (_, idx) => {
        const start = min + idx * binWidth;
        const end = start + binWidth;
        return {
          start,
          end,
          count: 0,
          mid: (start + end) / 2
        };
      });

      outputValues.forEach(val => {
        let binIdx = Math.floor((val - min) / binWidth);
        if (binIdx >= binCount) binIdx = binCount - 1;
        if (binIdx < 0) binIdx = 0;
        bins[binIdx].count += 1;
      });

      binData = bins.map(b => {
        let normalDensity = 0;
        if (stdDev > 0) {
          const exponent = -0.5 * Math.pow((b.mid - mean) / stdDev, 2);
          const pdf = (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(exponent);
          // Scale density: pdf * total * bin_width
          normalDensity = pdf * n * binWidth;
        }

        return {
          scoreLabel: `${b.start.toFixed(1)} - ${b.end.toFixed(1)}`,
          scoreVal: b.mid,
          actualCount: b.count,
          normalCurve: Number(normalDensity.toFixed(2))
        };
      });
    }

    return {
      binData,
      stats: { n, mean, stdDev, min, max }
    };
  }, [outputValues]);

  // ---------------------------------------------------------------------------
  // B2. Item-Response Heatmap data computation
  // ---------------------------------------------------------------------------
  // Get items configured for the selected subscale/scoring output
  const scaleItems = useMemo(() => {
    if (!selectedOutput || !computationResult) return [];
    
    // Look inside selectedResult's itemMemberships mapping
    // e.g. computationResult.itemMemberships = { total_score: ["q1", "q2", "q3"] }
    const memberships = computationResult.itemMemberships || {};
    return memberships[selectedOutput] || [];
  }, [selectedOutput, computationResult]);

  // Build the grid rows (cases) by columns (scaleItems responses)
  const heatmapGrid = useMemo(() => {
    if (scaleItems.length === 0 || datasetCases.length === 0) return [];

    // Create rapid index lookup for datasetCases
    const casesMap = new Map<string, any>();
    datasetCases.forEach(c => {
      // support both participantId and submissionId
      const key = c.participantId || c.submissionId;
      if (key) casesMap.set(String(key).toLowerCase(), c);
    });

    return resultsList.map((resRow: any) => {
      const sId = resRow.submissionId;
      const rawCase = casesMap.get(String(sId).toLowerCase());

      const itemResponses = scaleItems.map((itemKey: string) => {
        const rawVal = rawCase?.values?.[itemKey];
        const isMissing = rawVal === undefined || rawVal === null || rawVal === '' || rawVal === '-999';
        
        return {
          itemKey,
          value: isMissing ? null : Number(rawVal),
          rawString: isMissing ? 'Missing' : String(rawVal)
        };
      });

      return {
        submissionId: sId,
        participantId: rawCase?.participantId || sId,
        itemResponses,
        outputs: resRow.outputs
      };
    });
  }, [resultsList, scaleItems, datasetCases]);

  // Get max item response score to determine color scale boundaries
  const maxHeatmapScore = useMemo(() => {
    let currentMax = 1;
    heatmapGrid.forEach(row => {
      row.itemResponses.forEach((resp: any) => {
        if (resp.value !== null && resp.value > currentMax) {
          currentMax = resp.value;
        }
      });
    });
    return currentMax;
  }, [heatmapGrid]);

  // Heatmap Shading Helper
  const getHeatmapColorClass = (val: number | null) => {
    if (val === null) return 'bg-rose-100 border-rose-200 text-rose-700 font-bold'; // Missing
    
    // Normalize color intensity based on value relative to max score
    const ratio = maxHeatmapScore > 0 ? val / maxHeatmapScore : 0.5;
    if (ratio <= 0.2) return 'bg-indigo-50 text-indigo-700 border-indigo-100';
    if (ratio <= 0.4) return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    if (ratio <= 0.6) return 'bg-indigo-200 text-indigo-900 border-indigo-300';
    if (ratio <= 0.8) return 'bg-indigo-300 text-indigo-950 border-indigo-400';
    return 'bg-indigo-500 text-white border-indigo-600';
  };

  return (
    <div className="space-y-8 mt-6">
      {/* Selector Card */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            Composite Scoring Diagnostics
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            Audit computation results, verify normal scale distribution curves, and diagnose item-response variance structures.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-500">Active Output Scale:</label>
          <div className="relative">
            <select 
              value={selectedOutput} 
              onChange={(e) => setSelectedOutput(e.target.value)}
              className="pl-3 pr-8 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold rounded-lg text-xs appearance-none cursor-pointer focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            >
              {availableOutputs.map(out => (
                <option key={out} value={out}>{out}</option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-500 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Distribution Curve overlay */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl space-y-4 shadow-xs">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <h4 className="text-xs font-extrabold text-slate-800">
              Scale Distribution Overlay (Normal Curve vs. Actual Count)
            </h4>
            <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
              {selectedOutput} Histogram
            </div>
          </div>

          {outputValues.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs italic">
              No computed output data for {selectedOutput}.
            </div>
          ) : (
            <div className="h-64 bg-slate-50/50 p-4 rounded-xl border border-slate-100/50">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={distributionData.binData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="scoreLabel" fontSize={9} stroke="#94a3b8" />
                  <YAxis fontSize={9} stroke="#94a3b8" />
                  <ChartTooltip 
                    contentStyle={{ background: '#0f172a', border: 'none', borderRadius: '12px', color: '#fff', fontSize: '10px' }}
                    formatter={(value: any, name: string) => {
                      if (name === 'actualCount') return [`${value} cases`, 'Actual Count'];
                      return [`${value}`, 'Normal Estimate'];
                    }}
                  />
                  <Legend verticalAlign="top" height={36} iconSize={10} wrapperStyle={{ fontSize: '10px' }} />
                  <Bar dataKey="actualCount" fill="#818cf8" radius={[4, 4, 0, 0]} name="Actual Count" />
                  <Line type="monotone" dataKey="normalCurve" stroke="#ef4444" strokeWidth={2.5} dot={false} name="Normal Distribution (Theoretical)" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Descriptive Stats Summary */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest pb-2 border-b border-slate-100 mb-3">
              Normality & Descriptive Stats
            </h4>
            
            {distributionData.stats ? (
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Valid Sample Size (N):</span>
                  <span className="font-extrabold text-slate-700 font-mono">{distributionData.stats.n}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Sample Mean (μ):</span>
                  <span className="font-extrabold text-slate-900 font-mono">{distributionData.stats.mean.toFixed(3)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Standard Deviation (σ):</span>
                  <span className="font-extrabold text-slate-900 font-mono">{distributionData.stats.stdDev.toFixed(3)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Observed Range:</span>
                  <span className="font-extrabold text-indigo-600 font-mono">
                    [{distributionData.stats.min.toFixed(1)} - {distributionData.stats.max.toFixed(1)}]
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-slate-400 italic">No Stats available</div>
            )}
          </div>

          <div className="mt-4 p-3.5 bg-slate-50 border border-slate-150 rounded-xl">
            <div className="flex gap-2 items-start">
              <AlertCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <div className="text-[10px] text-slate-600 leading-relaxed">
                <strong>Interpretation:</strong> If actual frequency bars align closely with the red curve, scale outputs satisfy regression normality assumptions. Severe mismatch implies flooring, ceiling skewness, or extreme outlier sub-arrays.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Item response heatmap */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-2 border-b border-slate-100 gap-2">
          <div>
            <h4 className="text-xs font-extrabold text-slate-800">
              Item-Response Diagnostics Heatmap for: <span className="font-mono text-indigo-600">{selectedOutput}</span>
            </h4>
            <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
              A Case &times; Item cell grid showing answers of items composing this scale. Darker cells represent higher item values.
            </p>
          </div>
          <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> scale holds {scaleItems.length} items
          </div>
        </div>

        {scaleItems.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs italic bg-slate-50 rounded-xl border border-slate-100">
            No base items are associated/mapped with {selectedOutput} in this scoring configuration.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="border border-slate-200 rounded-2xl bg-slate-50 p-3 max-h-[350px] overflow-y-auto">
              <div className="space-y-2">
                {/* Headers */}
                <div className="flex gap-1.5 items-center pb-1.5 border-b border-slate-200">
                  <div className="w-24 shrink-0 font-bold text-[9px] text-slate-400 uppercase tracking-widest">Participant</div>
                  <div className="flex flex-1 gap-1 flex-wrap">
                    {scaleItems.map((itemKey, index) => (
                      <div 
                        key={itemKey} 
                        className="w-8 h-6 text-[8px] font-mono text-slate-500 font-bold flex items-center justify-center rounded bg-white border border-slate-200"
                        title={itemKey}
                      >
                        {index + 1}
                      </div>
                    ))}
                  </div>
                  <div className="w-20 shrink-0 font-bold text-[9px] text-slate-400 uppercase tracking-widest text-right">Scale Score</div>
                </div>

                {/* Grid cases rows */}
                <div className="space-y-1">
                  {heatmapGrid.map((row, rIdx) => (
                    <div key={rIdx} className="flex gap-1.5 items-center py-0.5 border-b border-slate-100/45 last:border-0 hover:bg-slate-100 transition">
                      <div className="w-24 shrink-0 font-semibold text-[10px] text-slate-600 truncate font-mono" title={row.participantId}>
                        {row.participantId}
                      </div>
                      <div className="flex flex-1 gap-1 flex-wrap">
                        {row.itemResponses.map((itemResp: any, cIdx: number) => (
                          <div 
                            key={cIdx}
                            className={`w-8 h-6 rounded flex items-center justify-center transition border text-[9px] font-mono leading-none ${getHeatmapColorClass(itemResp.value)}`}
                            title={`${row.participantId} -> ${itemResp.itemKey}: ${itemResp.rawString}`}
                          >
                            {itemResp.value !== null ? itemResp.value : 'M'}
                          </div>
                        ))}
                      </div>
                      <div className="w-20 shrink-0 font-bold font-mono text-[10px] text-indigo-700 text-right">
                        {row.outputs?.[selectedOutput] !== undefined ? row.outputs[selectedOutput].toFixed(1) : '-'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Grid legend help */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-[10px] text-slate-400">
              <span className="font-bold">Item Mappings Key:</span>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-3 rounded bg-indigo-50 border border-indigo-100"></div>
                <span>Low item score (e.g. 0)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-3 rounded bg-indigo-200 border border-indigo-300"></div>
                <span>Medium item score</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-3 rounded bg-indigo-500 border border-indigo-600"></div>
                <span>High item score (e.g. 5)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-4 h-3 rounded bg-rose-100 border border-rose-200"></div>
                <span>Missing (M)</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl space-y-1">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Variable Check Index</div>
              <div className="flex flex-wrap gap-2">
                {scaleItems.map((itemKey, index) => (
                  <span key={itemKey} className="text-[9px] font-mono text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                    <strong>{index + 1}:</strong> {itemKey}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
