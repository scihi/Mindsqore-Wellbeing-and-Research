import React, { useState, useMemo } from 'react';
import { 
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, ReferenceLine, Label 
} from 'recharts';
import { Eye, Layers, TrendingUp, HelpCircle } from 'lucide-react';

interface ModelingVisualizerProps {
  currentResult: any;
  cases: any[];
}

export function ModelingVisualizer({ currentResult, cases }: ModelingVisualizerProps) {
  const [activeTab, setActiveTab] = useState<'forest' | 'residual'>('forest');

  const coefficients = currentResult?.results?.coefficients || [];
  const outcomeVar = currentResult?.outcome_variable || currentResult?.draft?.outcome_variable || 'y';

  // 1. Forest Plot Data Setup
  const forestData = useMemo(() => {
    return coefficients.map((c: any) => ({
      term: c.term,
      estimate: c.estimate,
      lower: c.ci?.lower !== undefined ? c.ci.lower : c.estimate - 1.96 * c.std_error,
      upper: c.ci?.upper !== undefined ? c.ci.upper : c.estimate + 1.96 * c.std_error,
      pValue: c.p_value,
      stdError: c.std_error,
      // For drawing confidence interval range bars, we can pass CI width or use a custom shape.
      // Recharts Scatter can render standard dots, and we can overlay lines or draw them dynamically.
    }));
  }, [coefficients]);

  // 2. Residual Data Setup
  const residualData = useMemo(() => {
    if (!cases || cases.length === 0 || coefficients.length === 0) return [];

    const computed = cases.map((row: any, index: number) => {
      // Find outcome actual value
      const yVal = Number(row[outcomeVar]);
      if (isNaN(yVal)) return null;

      // Calculate fitted yHat
      let yHat = 0;
      const interceptCoeff = coefficients.find((c: any) => c.term === '(Intercept)');
      if (interceptCoeff) {
        yHat += interceptCoeff.estimate;
      }

      for (const coeff of coefficients) {
        if (coeff.term === '(Intercept)') continue;

        if (row[coeff.term] !== undefined) {
          const val = Number(row[coeff.term]);
          if (!isNaN(val)) {
            yHat += coeff.estimate * val;
          }
        } else {
          // Check for dummified categorical terms e.g. gender[Male] or diagnostic[Clinical]
          const match = coeff.term.match(/^([^\[]+)\[([^\]]+)\]$/);
          if (match) {
            const [_, varName, level] = match;
            if (row[varName] !== undefined && String(row[varName]) === level) {
              yHat += coeff.estimate * 1;
            }
          }
        }
      }

      const residual = yVal - yHat;
      return {
        id: index + 1,
        fitted: Number(yHat.toFixed(4)),
        residual: Number(residual.toFixed(4)),
        actual: yVal
      };
    }).filter(Boolean) as any[];

    return computed;
  }, [cases, coefficients, outcomeVar]);

  // Check significance for visual styling
  const getSigColor = (pValue: number) => {
    if (pValue < 0.001) return 'text-purple-600';
    if (pValue < 0.05) return 'text-emerald-600';
    return 'text-slate-500';
  };

  // Custom tooltips
  const ForestTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3.5 rounded-xl text-xs border border-slate-700 shadow-xl space-y-1 font-sans">
          <p className="font-bold font-mono text-emerald-400">{data.term}</p>
          <p><span className="text-slate-400">Estimate (Beta):</span> <span className="font-bold">{data.estimate.toFixed(5)}</span></p>
          <p><span className="text-slate-400">Std Error:</span> {data.stdError.toFixed(5)}</p>
          <p><span className="text-slate-400">95% CI:</span> [{data.lower.toFixed(4)}, {data.upper.toFixed(4)}]</p>
          <p><span className="text-slate-400">p-value:</span> <span className="font-semibold">{data.pValue < 0.001 ? '<0.001' : data.pValue.toFixed(4)}</span></p>
        </div>
      );
    }
    return null;
  };

  const ResidualTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3.5 rounded-xl text-xs border border-slate-700 shadow-xl space-y-1 font-sans">
          <p className="font-semibold text-slate-400">Case Identifier: #{data.id}</p>
          <p><span className="text-slate-400">Fitted Value (yHat):</span> <span className="font-bold text-emerald-400">{data.fitted}</span></p>
          <p><span className="text-slate-400">Residual error (e):</span> <span className="font-bold text-rose-400">{data.residual}</span></p>
          <p><span className="text-slate-400">Actual Outcome (y):</span> {data.actual}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-6 shadow-sm">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
        <div>
          <h3 className="font-black text-slate-800 text-base flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-500" /> Model Visual Diagnostics & Inference
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Explore parameter estimates and residual fit assumptions interactive plots.</p>
        </div>
        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('forest')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 ${
              activeTab === 'forest' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Coefficients Forest Plot
          </button>
          <button
            onClick={() => setActiveTab('residual')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 ${
              activeTab === 'residual' 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Residual vs Fitted
          </button>
        </div>
      </div>

      {activeTab === 'forest' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl flex gap-3 text-xs text-slate-600 leading-relaxed">
            <HelpCircle className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <strong>Forest Plot Interpretation:</strong> Displays estimated parameters ($\beta$) along with their 95% confidence interval bounds. The vertical line at zero represents the null hypothesis. Terms whose intervals **do not overlap 0** are statistically significant predictors of the outcome variable <span className="font-mono bg-slate-200 px-1 py-0.5 rounded text-slate-800">{outcomeVar}</span>.
            </div>
          </div>

          <div className="h-[320px] w-full border rounded-xl p-4 bg-slate-50/50">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart
                margin={{ top: 10, right: 30, left: 80, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis 
                  type="number" 
                  dataKey="estimate" 
                  domain={['auto', 'auto']}
                  stroke="#64748b"
                  fontSize={11}
                  tickFormatter={(v) => v.toFixed(2)}
                >
                  <Label value="Parameter Estimate (Beta)" offset={-10} position="insideBottom" fill="#475569" className="text-[11px] font-bold" />
                </XAxis>
                <YAxis 
                  type="category" 
                  dataKey="term" 
                  stroke="#64748b"
                  fontSize={11}
                  width={100}
                  tickLine={false}
                />
                <Tooltip content={<ForestTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                <ReferenceLine x={0} stroke="#ef4444" strokeWidth={1.5} strokeDasharray="4 4">
                  <Label value="Null (0)" position="top" fill="#ef4444" className="text-[10px] font-black" />
                </ReferenceLine>
                {/* Custom rendering of horizontal ranges as Scatter items */}
                <Scatter data={forestData} fill="#4f46e5">
                  {/* Custom horizontal Error bars representing 95% Confidence Intervals */}
                  {forestData.map((entry: any, index: number) => {
                    return (
                      <ReferenceLine 
                        key={index}
                        y={entry.term}
                        segment={[
                          { x: entry.lower, y: entry.term },
                          { x: entry.upper, y: entry.term }
                        ]}
                        stroke={entry.pValue < 0.05 ? '#10b981' : '#64748b'}
                        strokeWidth={2}
                      />
                    );
                  })}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {forestData.map((item: any) => {
              const sig = item.pValue < 0.05;
              return (
                <div key={item.term} className="p-3 border rounded-xl bg-white space-y-1">
                  <div className="text-[11px] font-mono font-bold text-slate-800 truncate">{item.term}</div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs text-slate-500">Beta Estimate</span>
                    <span className="text-sm font-black text-slate-900">{item.estimate.toFixed(4)}</span>
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400">p-value</span>
                    <span className={`font-bold ${getSigColor(item.pValue)}`}>
                      {item.pValue < 0.001 ? '< 0.001' : item.pValue.toFixed(4)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'residual' && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-50 border border-slate-150 rounded-xl flex gap-3 text-xs text-slate-600 leading-relaxed">
            <HelpCircle className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <strong>Residual Analysis Interpretation:</strong> Diagnostic plots of predicted values (y-hat) on the X-axis vs residual error (e = y - y-hat) on the Y-axis. Look for a random scatter around 0. Any systematic funneling shape indicates heteroscedasticity, while a curved shape implies non-linear relationship.
            </div>
          </div>

          {residualData.length === 0 ? (
            <div className="py-12 border-2 border-dashed rounded-xl text-center text-slate-400 italic text-xs">
              No matching dataset cases loaded. Open this model execution from the list to populate diagnostic scatterplots.
            </div>
          ) : (
            <div className="h-[320px] w-full border rounded-xl p-4 bg-slate-50/50">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart
                  margin={{ top: 20, right: 30, left: 30, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    type="number" 
                    dataKey="fitted" 
                    name="Fitted Values" 
                    stroke="#64748b"
                    fontSize={11}
                    tickFormatter={(v) => v.toFixed(2)}
                  >
                    <Label value="Fitted Values (yHat Predicted)" offset={-10} position="insideBottom" fill="#475569" className="text-[11px] font-bold" />
                  </XAxis>
                  <YAxis 
                    type="number" 
                    dataKey="residual" 
                    name="Residuals" 
                    stroke="#64748b"
                    fontSize={11}
                  >
                    <Label value="Residual Error (e = y - yHat)" angle={-90} position="insideLeft" offset={0} fill="#475569" className="text-[11px] font-bold" />
                  </YAxis>
                  <Tooltip content={<ResidualTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                  <ReferenceLine y={0} stroke="#ef4444" strokeWidth={1.5} />
                  <Scatter name="Residuals Scatter" data={residualData} fill="#3b82f6" opacity={0.7} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
