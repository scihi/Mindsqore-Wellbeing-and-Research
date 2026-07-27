import React, { useState, useEffect } from 'react';
import { Play, Sparkles, AlertTriangle, CheckCircle, ShieldAlert, Sliders, Info, Layers } from 'lucide-react';
import { NormTarget, NormDefinition, CrowdReferenceVersion } from './normsTypes';
import { CrowdReferenceEngine } from './CrowdReferenceEngine';

interface NormComparisonSandboxProps {
  target: NormTarget;
  definitions: NormDefinition[];
  crowdVersions: CrowdReferenceVersion[];
}

export function NormComparisonSandbox({
  target,
  definitions,
  crowdVersions
}: NormComparisonSandboxProps) {
  const [testScore, setTestScore] = useState(target.rawMin);
  const [sandboxResults, setSandboxResults] = useState<{
    id: string;
    name: string;
    sourceType: string;
    convertedValue: number | string;
    label: string;
    confidenceInterval?: string;
  }[]>([]);

  // Find all active norms for this target
  const activeDefinitions = definitions.filter(d => d.targetId === target.id && d.active);
  const activeCrowd = crowdVersions.filter(v => v.targetId === target.id && v.status === 'Published Crowd Reference');

  const executeSandboxRuns = () => {
    const results: typeof sandboxResults = [];

    // 1. Evaluate External / Approved Norm Definitions
    activeDefinitions.forEach(norm => {
      let matchedValue: number | null = null;
      let label = 'Unknown';
      let confidenceInterval = 'N/A';

      const matchedRow = norm.rows.find(r => r.rawScore === testScore);
      
      if (matchedRow) {
        matchedValue = matchedRow.normValue;
        label = matchedRow.interpretationLabel || 'Matched Row';
        if (matchedRow.confidenceMin !== undefined && matchedRow.confidenceMax !== undefined) {
          confidenceInterval = `${matchedRow.confidenceMin} - ${matchedRow.confidenceMax}`;
        } else if (norm.statisticalParameters?.standardErrorOfMeasurement) {
          const sem = norm.statisticalParameters.standardErrorOfMeasurement;
          const lower = Math.max(0, matchedValue - 1.96 * sem);
          const upper = Math.min(100, matchedValue + 1.96 * sem);
          confidenceInterval = `${lower.toFixed(1)} - ${upper.toFixed(1)} (95% CI)`;
        }
      } else {
        // Out of range handling
        if (testScore < target.rawMin || testScore > target.rawMax) {
          if (norm.outOfRangePolicy === 'clamp') {
            const edge = testScore < target.rawMin ? norm.rows[0] : norm.rows[norm.rows.length - 1];
            matchedValue = edge.normValue;
            label = `${edge.interpretationLabel || ''} (Clamped Boundary)`;
          } else if (norm.outOfRangePolicy === 'error') {
            matchedValue = 0;
            label = 'ERROR: SCORE OUT OF LIMITS';
          } else {
            // Extrapolate
            matchedValue = testScore < target.rawMin ? 1 : 99;
            label = 'Extrapolated Estimate';
          }
        } else {
          // Interpolate
          const sorted = [...norm.rows].sort((a, b) => a.rawScore - b.rawScore);
          let lower = sorted[0];
          let upper = sorted[sorted.length - 1];
          for (let i = 0; i < sorted.length; i++) {
            if (sorted[i].rawScore <= testScore) lower = sorted[i];
            if (sorted[i].rawScore >= testScore) {
              upper = sorted[i];
              break;
            }
          }
          if (lower.rawScore === upper.rawScore) {
            matchedValue = lower.normValue;
            label = lower.interpretationLabel || '';
          } else {
            const frac = (testScore - lower.rawScore) / (upper.rawScore - lower.rawScore);
            matchedValue = lower.normValue + frac * (upper.normValue - lower.normValue);
            label = `Interpolated Level`;
          }
        }
      }

      results.push({
        id: norm.id,
        name: norm.name,
        sourceType: 'Approved Norm Definition',
        convertedValue: matchedValue !== null ? parseFloat(matchedValue.toString()).toFixed(1) : 'Error',
        label,
        confidenceInterval
      });
    });

    // 2. Evaluate Crowd References
    activeCrowd.forEach(crowd => {
      // Gather raw distributions from percentiles
      const dist = crowd.percentiles.map(p => p.rawScore);
      const percentile = CrowdReferenceEngine.calculatePercentileRank(testScore, dist);
      
      let label = 'Average';
      if (percentile < 15) label = 'Well Below Average';
      else if (percentile < 35) label = 'Below Average';
      else if (percentile < 65) label = 'Average';
      else if (percentile < 85) label = 'Above Average';
      else label = 'Superior / Outstanding';

      results.push({
        id: crowd.id,
        name: `MindScore Crowd Ref v${crowd.versionNumber}`,
        sourceType: 'Crowd-Sourced reference',
        convertedValue: `${percentile}%ile`,
        label,
        confidenceInterval: 'N/A'
      });
    });

    setSandboxResults(results);
  };

  useEffect(() => {
    executeSandboxRuns();
  }, [testScore, target, definitions, crowdVersions]);

  // Automated quality audits
  const audits = React.useMemo(() => {
    const findings: { type: 'success' | 'warn' | 'error'; text: string }[] = [];
    
    if (activeDefinitions.length === 0) {
      findings.push({ type: 'error', text: 'No approved external research norm definitions are currently active for this target.' });
    } else {
      findings.push({ type: 'success', text: `Found ${activeDefinitions.length} active standardization norm definitions.` });
    }

    if (activeCrowd.length === 0) {
      findings.push({ type: 'warn', text: 'No live published Crowd Reference dataset has been compiled yet. Fallbacks will bypass crowd ranking.' });
    } else {
      findings.push({ type: 'success', text: 'Crowd-sourced percentile engine is published and active.' });
    }

    // Check boundary sizes
    activeDefinitions.forEach(n => {
      if (n.rows.length < (target.rawMax - target.rawMin + 1)) {
        findings.push({ type: 'warn', text: `Norm [${n.name}] has only ${n.rows.length} mapping rows for ${target.rawMax - target.rawMin + 1} possible raw scores. Interpolation is active.` });
      }
    });

    return findings;
  }, [activeDefinitions, activeCrowd, target]);

  return (
    <div className="space-y-6 text-left">
      
      {/* HEADER */}
      <div>
        <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
          Psychometric Sandbox & Verification
        </span>
        <h3 className="font-extrabold text-slate-900 text-lg tracking-tight mt-3">
          Reference Comparison Playground
        </h3>
        <p className="text-xs text-slate-500 mt-1 leading-normal">
          Simulate score translations side-by-side. Administrators can enter any hypothetical raw score, inspect standard error curves, and run automated diagnostics before locking selection policies.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* INPUT PANEL */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/50 space-y-4 shadow-sm">
            <span className="font-bold text-slate-800 text-xs uppercase tracking-wider block">1. Sandbox Simulator Inputs</span>
            
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                  Target Assessment
                </label>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-bold text-slate-700">
                  {target.name}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                  Target Score Ceiling
                </label>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-mono text-slate-500 flex justify-between">
                  <span>Bounds: {target.rawMin} to {target.rawMax}</span>
                  <span className="text-indigo-600 font-bold">Direction: {target.scoreDirection === 'positive' ? 'Positive (↑ Better)' : 'Negative (↓ Better)'}</span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                  Input Hypothetical Score
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={target.rawMin - 5}
                    max={target.rawMax + 5}
                    value={testScore}
                    onChange={e => setTestScore(parseInt(e.target.value) || target.rawMin)}
                    className="flex-1 cursor-pointer accent-indigo-600"
                  />
                  <input
                    type="number"
                    value={testScore}
                    onChange={e => setTestScore(parseInt(e.target.value) || target.rawMin)}
                    className="w-16 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-center text-slate-800"
                  />
                </div>
                { (testScore < target.rawMin || testScore > target.rawMax) && (
                  <div className="mt-2.5 p-2 bg-amber-50 rounded-lg border border-amber-100 text-[10px] text-amber-700 font-medium leading-relaxed flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Score out of standard bounds! Evaluates extrapolation/clamp logic.</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* DIAGNOSTIC AUDITS PANEL */}
          <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 space-y-3.5">
            <span className="font-bold text-indigo-300 text-xs uppercase tracking-wider block">System Health Diagnostics</span>
            <div className="space-y-2.5 text-xs">
              {audits.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 leading-relaxed">
                  {item.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : item.type === 'warn' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <span className={item.type === 'error' ? 'text-rose-200' : item.type === 'warn' ? 'text-amber-100' : 'text-slate-300'}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COMPARATIVE SANDBOX MATRIX */}
        <div className="lg:col-span-2 space-y-4 bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Layers className="w-4.5 h-4.5 text-indigo-500" />
            <h4 className="font-extrabold text-slate-900 text-sm">Convertive Outcomes Matrix</h4>
          </div>

          <div className="space-y-3">
            {sandboxResults.map((res, idx) => (
              <div 
                key={idx} 
                className="p-4 bg-white border border-slate-200/60 hover:border-indigo-100 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition shadow-sm"
              >
                <div className="space-y-1 text-left">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    {res.sourceType}
                  </span>
                  <h5 className="font-bold text-slate-800 text-sm">{res.name}</h5>
                  <p className="text-[10px] text-slate-400">
                    Confidence Range (95% CI): <span className="font-mono text-slate-600 font-bold">{res.confidenceInterval}</span>
                  </p>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 text-center shrink-0 min-w-[160px] justify-around font-mono">
                  <div>
                    <span className="text-[9px] font-sans text-slate-400 block font-bold uppercase">Norm Value</span>
                    <span className="text-base font-extrabold text-indigo-600 block mt-0.5">{res.convertedValue}</span>
                  </div>
                  <div className="border-l border-slate-200 h-6"></div>
                  <div>
                    <span className="text-[9px] font-sans text-slate-400 block font-bold uppercase">Diagnosis</span>
                    <span className="text-slate-700 font-bold text-xs block mt-1 leading-none font-sans whitespace-nowrap">{res.label}</span>
                  </div>
                </div>
              </div>
            ))}
            {sandboxResults.length === 0 && (
              <div className="py-10 text-center text-slate-400 text-xs">
                No active Reference Norms or Crowd References available to evaluate for this assessment output.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
