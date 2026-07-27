import React, { useState, useEffect } from 'react';
import { TestBattery } from '../../../types';
import { Play, Activity, Target } from 'lucide-react';
import { normsDb } from '../../admin/norms/normsDatabase';
import { NormDefinition } from '../../admin/norms/normsTypes';
import { NormProfileGraph } from './NormProfileGraph';

interface InterpretationSandboxProps {
  battery: TestBattery;
}

export function InterpretationSandbox({ battery }: InterpretationSandboxProps) {
  const [inputScore, setInputScore] = useState<number>(0);
  const [targetId, setTargetId] = useState<string>('');
  const [selectedNormId, setSelectedNormId] = useState<string>('');
  
  // Results
  const [matchedNorm, setMatchedNorm] = useState<NormDefinition | null>(null);
  const [normResult, setNormResult] = useState<any>(null);
  const [matchedRules, setMatchedRules] = useState<any[]>([]);

  // Available norms to select from (only those assigned to battery)
  const availableNorms = normsDb.getDefinitions().filter(n => 
    (battery.normTableIds || []).includes(n.id)
  );

  const handleSimulate = () => {
    // 1. Find the selected norm
    const norm = availableNorms.find(n => n.id === selectedNormId);
    setMatchedNorm(norm || null);

    let currentScore = inputScore;
    let computedResult: any = { rawScore: inputScore };

    // 2. Perform Norm Conversion if norm is selected
    if (norm && norm.rows) {
      // Very basic linear interpolation or exact match based on NormType
      const exactRow = norm.rows.find(r => r.rawScore === inputScore);
      if (exactRow) {
        computedResult = { ...computedResult, ...exactRow };
      } else {
        // Find closest rows for demo purposes
        const sorted = [...norm.rows].sort((a, b) => a.rawScore - b.rawScore);
        const lower = sorted.filter(r => r.rawScore <= inputScore).pop();
        const upper = sorted.filter(r => r.rawScore >= inputScore).shift();
        
        if (lower && upper && lower !== upper) {
          const ratio = (inputScore - lower.rawScore) / (upper.rawScore - lower.rawScore);
          computedResult.normValue = lower.normValue + ratio * (upper.normValue - lower.normValue);
        } else if (lower) {
          computedResult.normValue = lower.normValue;
        } else if (upper) {
          computedResult.normValue = upper.normValue;
        }
      }
      setNormResult(computedResult);
    } else {
      setNormResult(null);
    }

    // 3. Match Interpretation Rules
    const rules = (battery.interpretationRules || []).filter(r => r.targetId === targetId || (!r.targetId && !targetId));
    
    const matched = rules.filter(r => {
      const scoreToCompare = r.scoreType === 'raw' ? inputScore : (computedResult.normValue || inputScore);
      return scoreToCompare >= r.minScore && scoreToCompare <= r.maxScore;
    });

    setMatchedRules(matched);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-extrabold text-slate-800 text-lg">Norm Conversion & Interpretation Sandbox</h3>
          <p className="text-slate-400 text-sm">Test how raw scores are converted and interpreted.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
          <h4 className="font-bold text-slate-700 text-sm">Input Parameters</h4>
          
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500">Target Output</label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none text-sm"
            >
              <option value="">Overall Battery Raw Score</option>
              {(battery.compositeCalculations || []).map(c => (
                <option key={c.id} value={c.id}>Composite: {c.name}</option>
              ))}
              {(battery.domains || []).map(d => (
                <option key={d.id} value={d.id}>Domain: {d.name}</option>
              ))}
              {(battery.components || []).map(c => (
                <option key={c.id} value={c.id}>Component: {c.title}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500">Apply Norm Table</label>
            <select
              value={selectedNormId}
              onChange={(e) => setSelectedNormId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none text-sm"
            >
              <option value="">None (Raw Score Only)</option>
              {availableNorms.map(n => (
                <option key={n.id} value={n.id}>{n.name} - {n.population}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500">Input Raw Score</label>
            <input
              type="number"
              value={inputScore}
              onChange={(e) => setInputScore(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none text-sm"
            />
          </div>

          <button
            onClick={handleSimulate}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" /> Simulate Pipeline
          </button>
        </div>

        <div className="col-span-2 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Input</span>
              <div className="text-3xl font-extrabold text-slate-800 mt-1">{inputScore}</div>
              <div className="text-xs text-slate-500 mt-1">Raw Score</div>
            </div>
            
            {matchedNorm ? (
              <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5 shadow-sm">
                <span className="text-[10px] text-indigo-400 uppercase font-bold tracking-widest">Converted Output</span>
                <div className="text-3xl font-extrabold text-indigo-700 mt-1">
                  {normResult?.normValue !== undefined ? normResult.normValue.toFixed(1) : '--'}
                </div>
                <div className="text-xs text-indigo-600 mt-1">{matchedNorm.normType} ({matchedNorm.population})</div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-center">
                <p className="text-xs text-slate-400 font-medium">No norm conversion applied</p>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm min-h-[200px]">
            <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-500" /> Matched Interpretations
            </h4>
            
            {matchedNorm && normResult && (
              <div className="mb-6 border-b border-slate-100 pb-6">
                <h5 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Normative Profile Distribution</h5>
                <NormProfileGraph 
                  norm={matchedNorm}
                  userScore={inputScore}
                  userNormValue={normResult.normValue}
                />
              </div>
            )}

            {matchedRules.length === 0 ? (
              <div className="text-center py-8">
                <Target className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-500">No Rules Matched</p>
                <p className="text-xs text-slate-400 mt-1">The current score does not fall within any configured interpretation rule ranges.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {matchedRules.map(rule => (
                  <div key={rule.id} className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-2">
                    <div className="flex justify-between items-start">
                      <h5 className="font-bold text-emerald-800">{rule.title}</h5>
                      <span className="px-2 py-0.5 bg-white text-emerald-600 rounded text-[10px] font-bold border border-emerald-200">
                        {rule.minScore} - {rule.maxScore} ({rule.scoreType})
                      </span>
                    </div>
                    {rule.summary && <p className="text-sm font-medium text-emerald-700">{rule.summary}</p>}
                    {rule.message && <p className="text-xs text-emerald-600/80">{rule.message}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}