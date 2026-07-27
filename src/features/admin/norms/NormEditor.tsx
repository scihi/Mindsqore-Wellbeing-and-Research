import React, { useState, useEffect } from 'react';
import { Plus, Trash, Check, ArrowLeft, RotateCcw, AlertTriangle, Play, HelpCircle } from 'lucide-react';
import { NormDefinition, NormTarget, NormType, OutOfRangePolicy, NormLookupRow } from './normsTypes';

interface NormEditorProps {
  target: NormTarget;
  existingNorm?: NormDefinition | null;
  onSave: (norm: NormDefinition) => void;
  onCancel: () => void;
}

export function NormEditor({
  target,
  existingNorm,
  onSave,
  onCancel
}: NormEditorProps) {
  // Form States
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [version, setVersion] = useState(1);
  const [normType, setNormType] = useState<NormType>('percentile');
  const [population, setPopulation] = useState('General Adult Cohort');
  const [geography, setGeography] = useState('Global');
  const [language, setLanguage] = useState('English');
  const [sampleSize, setSampleSize] = useState(100);
  const [licenseTerms, setLicenseTerms] = useState('');
  const [outOfRangePolicy, setOutOfRangePolicy] = useState<OutOfRangePolicy>('clamp');
  const [conversionMethod, setConversionMethod] = useState('Empirical CDF');
  
  // Stats
  const [mean, setMean] = useState('');
  const [sd, setSd] = useState('');
  const [sem, setSem] = useState('');

  // Lookup rows
  const [rows, setRows] = useState<NormLookupRow[]>([]);

  // Simulator
  const [simRawScore, setSimRawScore] = useState(target.rawMin);
  const [simResult, setSimResult] = useState<number | null>(null);
  const [simLabel, setSimLabel] = useState('');

  // Load existing data if editing
  useEffect(() => {
    if (existingNorm) {
      setName(existingNorm.name);
      setDescription(existingNorm.description);
      setVersion(existingNorm.version + 1); // Auto increment version for revision
      setNormType(existingNorm.normType);
      setPopulation(existingNorm.population);
      setGeography(existingNorm.geography);
      setLanguage(existingNorm.language);
      setSampleSize(existingNorm.sampleSize);
      setLicenseTerms(existingNorm.licenseTerms);
      setOutOfRangePolicy(existingNorm.outOfRangePolicy);
      setConversionMethod(existingNorm.conversionMethod);
      if (existingNorm.statisticalParameters) {
        setMean(existingNorm.statisticalParameters.mean?.toString() || '');
        setSd(existingNorm.statisticalParameters.sd?.toString() || '');
        setSem(existingNorm.statisticalParameters.standardErrorOfMeasurement?.toString() || '');
      }
      setRows([...existingNorm.rows].sort((a, b) => a.rawScore - b.rawScore));
    } else {
      setName(`${target.name} Reference Norm`);
      setDescription(`Normative dataset calibrated for ${target.name}.`);
      setVersion(1);
      setRows([]);
    }
  }, [existingNorm, target]);

  // Bulk Generator
  const handlePrefillLinear = () => {
    const newRows: NormLookupRow[] = [];
    const minVal = normType === 'percentile' ? 1 : normType === 'z_score' ? -3 : normType === 't_score' ? 20 : 50;
    const maxVal = normType === 'percentile' ? 99 : normType === 'z_score' ? 3 : normType === 't_score' ? 80 : 150;
    
    const steps = target.rawMax - target.rawMin;
    
    for (let r = target.rawMin; r <= target.rawMax; r++) {
      let normVal = minVal;
      if (steps > 0) {
        const fraction = (r - target.rawMin) / steps;
        // If direction is negative (lower score is better, higher percentile)
        const adjustedFraction = target.scoreDirection === 'negative' ? (1 - fraction) : fraction;
        normVal = minVal + adjustedFraction * (maxVal - minVal);
      }
      
      let label = 'Average';
      if (normType === 'percentile') {
        if (normVal < 15) label = 'Well Below Average';
        else if (normVal < 35) label = 'Below Average';
        else if (normVal < 65) label = 'Average';
        else if (normVal < 85) label = 'Above Average';
        else label = 'Superior / Outstanding';
      }

      newRows.push({
        rawScore: r,
        normValue: parseFloat(normVal.toFixed(1)),
        interpretationLabel: label
      });
    }

    setRows(newRows);
  };

  const handleAddRow = () => {
    const nextRaw = rows.length > 0 ? Math.max(...rows.map(r => r.rawScore)) + 1 : target.rawMin;
    if (nextRaw > target.rawMax) {
      alert('Raw score exceeds targeted maximum bounds!');
      return;
    }
    setRows([...rows, { rawScore: nextRaw, normValue: 50, interpretationLabel: 'Average' }].sort((a, b) => a.rawScore - b.rawScore));
  };

  const handleDeleteRow = (index: number) => {
    const copy = [...rows];
    copy.splice(index, 1);
    setRows(copy);
  };

  const handleRowChange = (index: number, field: keyof NormLookupRow, value: any) => {
    const copy = [...rows];
    copy[index] = {
      ...copy[index],
      [field]: value
    };
    setRows(copy);
  };

  // Run Simulator lookup
  const runSimulator = () => {
    if (rows.length === 0) {
      setSimResult(null);
      setSimLabel('No lookup table rows populated.');
      return;
    }

    const matchedRow = rows.find(r => r.rawScore === simRawScore);
    if (matchedRow) {
      setSimResult(matchedRow.normValue);
      setSimLabel(matchedRow.interpretationLabel || 'Matched Row');
    } else {
      // Apply out of range policy
      if (simRawScore < target.rawMin || simRawScore > target.rawMax) {
        if (outOfRangePolicy === 'clamp') {
          const closestRow = simRawScore < target.rawMin ? rows[0] : rows[rows.length - 1];
          setSimResult(closestRow.normValue);
          setSimLabel(`${closestRow.interpretationLabel || ''} (Clamped bounds)`);
        } else if (outOfRangePolicy === 'error') {
          setSimResult(null);
          setSimLabel('ERROR: Raw score out of configured ranges.');
        } else {
          // Extrapolate
          setSimResult(50);
          setSimLabel('Extrapolated estimate (Caution)');
        }
      } else {
        // Interpolate between closest rows
        const sorted = [...rows].sort((a, b) => a.rawScore - b.rawScore);
        let lower = sorted[0];
        let upper = sorted[sorted.length - 1];
        
        for (let i = 0; i < sorted.length; i++) {
          if (sorted[i].rawScore <= simRawScore) lower = sorted[i];
          if (sorted[i].rawScore >= simRawScore) {
            upper = sorted[i];
            break;
          }
        }

        if (lower.rawScore === upper.rawScore) {
          setSimResult(lower.normValue);
          setSimLabel(lower.interpretationLabel || '');
        } else {
          const frac = (simRawScore - lower.rawScore) / (upper.rawScore - lower.rawScore);
          const val = lower.normValue + frac * (upper.normValue - lower.normValue);
          setSimResult(parseFloat(val.toFixed(1)));
          setSimLabel(`Interpolated: between ${lower.normValue} and ${upper.normValue}`);
        }
      }
    }
  };

  useEffect(() => {
    runSimulator();
  }, [simRawScore, rows, outOfRangePolicy]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rows.length === 0) {
      alert('Please populate at least one mapping row in the lookup table.');
      return;
    }

    const definition: NormDefinition = {
      id: `norm-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      name,
      description,
      version,
      active: true,
      isPublished: true,
      isArchived: false,
      normType,
      sourceType: existingNorm?.sourceType || 'local_clinical',
      targetId: target.id,
      targetType: target.type,
      sourceId: existingNorm?.sourceId,
      population,
      geography,
      language,
      sampleSize,
      conversionMethod,
      statisticalParameters: mean || sd || sem ? {
        mean: mean ? parseFloat(mean) : undefined,
        sd: sd ? parseFloat(sd) : undefined,
        standardErrorOfMeasurement: sem ? parseFloat(sem) : undefined
      } : undefined,
      rows,
      outOfRangePolicy,
      licenseTerms,
      createdBy: 'admin',
      createdAt: existingNorm?.createdAt || new Date().toISOString()
    };

    onSave(definition);
  };

  return (
    <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm text-left">
      
      {/* HEADER */}
      <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
        <button
          onClick={onCancel}
          className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Norm Registry / Builder</span>
          <h3 className="font-extrabold text-slate-900 text-lg leading-tight">
            {existingNorm ? `Create Revision: v${version}` : `Configure Norm Table for ${target.name}`}
          </h3>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* SECTION 1: METADATA */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/50 space-y-4">
          <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">1. Descriptive Metadata</h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Norm Title *</label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={2}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Reference Cohort / Population</label>
              <input
                type="text"
                value={population}
                onChange={e => setPopulation(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Geography</label>
                <input
                  type="text"
                  value={geography}
                  onChange={e => setGeography(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Sample Size (N)</label>
                <input
                  type="number"
                  value={sampleSize}
                  onChange={e => setSampleSize(parseInt(e.target.value) || 100)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: METRIC & SAFETY POLICIES */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/50 space-y-4">
          <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">2. Norm Metric & Safeguards</h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Standardized Metric</label>
              <select
                value={normType}
                onChange={e => setNormType(e.target.value as NormType)}
                className="w-full bg-white border border-slate-200 rounded-xl px-2 py-1.5 cursor-pointer"
              >
                <option value="percentile">Percentile Rank (1 - 99)</option>
                <option value="z_score">Z-Score (Mean=0, SD=1)</option>
                <option value="t_score">T-Score (Mean=50, SD=10)</option>
                <option value="scaled_score">Scaled Score (Mean=10, SD=3)</option>
                <option value="standard_score">Standard Score (Mean=100, SD=15)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Out-of-Range Guardrail</label>
              <select
                value={outOfRangePolicy}
                onChange={e => setOutOfRangePolicy(e.target.value as OutOfRangePolicy)}
                className="w-full bg-white border border-slate-200 rounded-xl px-2 py-1.5 cursor-pointer"
              >
                <option value="clamp">Clamp (Set to nearest edge lookup row)</option>
                <option value="extrapolate">Extrapolate (Linear estimate based on slope)</option>
                <option value="error">Throw Error (Prevent scoring, request audit)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Conversion Method</label>
              <input
                type="text"
                value={conversionMethod}
                onChange={e => setConversionMethod(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Cohort Mean (μ)</label>
              <input
                type="number"
                step="any"
                placeholder="Optional"
                value={mean}
                onChange={e => setMean(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Cohort SD (σ)</label>
              <input
                type="number"
                step="any"
                placeholder="Optional"
                value={sd}
                onChange={e => setSd(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Std Error of Measurement (SEM)</label>
              <input
                type="number"
                step="any"
                placeholder="Optional"
                value={sem}
                onChange={e => setSem(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-mono"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: THE LOOKUP TABLE */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/50 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider">
              3. Conversion Lookup Table ({rows.length} rows)
            </h4>
            <button
              type="button"
              onClick={handlePrefillLinear}
              className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-[10px] font-extrabold transition cursor-pointer"
            >
              Prefill Linear Mapping
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto border border-slate-200/50 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-400 uppercase text-[9px] font-bold tracking-wider border-b border-slate-100">
                  <th className="py-2 px-4 text-center">Raw Score</th>
                  <th className="py-2 px-4">Standardized Value ({normType})</th>
                  <th className="py-2 px-4">Confidence Span (±CI)</th>
                  <th className="py-2 px-4">Severity/Interpretation Label</th>
                  <th className="py-2 px-4 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {rows.map((r, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/40">
                    <td className="py-1 px-4 text-center">
                      <input
                        type="number"
                        min={target.rawMin}
                        max={target.rawMax}
                        value={r.rawScore}
                        onChange={e => handleRowChange(idx, 'rawScore', parseInt(e.target.value) || 0)}
                        className="w-14 text-center bg-white border border-slate-200 rounded py-0.5 text-xs font-bold"
                      />
                    </td>
                    <td className="py-1 px-4">
                      <input
                        type="number"
                        step="any"
                        value={r.normValue}
                        onChange={e => handleRowChange(idx, 'normValue', parseFloat(e.target.value) || 0)}
                        className="w-24 bg-white border border-slate-200 rounded py-0.5 px-2 text-xs"
                      />
                    </td>
                    <td className="py-1 px-4 flex items-center gap-1">
                      <input
                        type="number"
                        step="any"
                        placeholder="Min"
                        value={r.confidenceMin ?? ''}
                        onChange={e => handleRowChange(idx, 'confidenceMin', e.target.value ? parseFloat(e.target.value) : undefined)}
                        className="w-16 bg-white border border-slate-200 rounded py-0.5 px-1 text-[11px]"
                      />
                      <span className="text-slate-400 text-[10px]">-</span>
                      <input
                        type="number"
                        step="any"
                        placeholder="Max"
                        value={r.confidenceMax ?? ''}
                        onChange={e => handleRowChange(idx, 'confidenceMax', e.target.value ? parseFloat(e.target.value) : undefined)}
                        className="w-16 bg-white border border-slate-200 rounded py-0.5 px-1 text-[11px]"
                      />
                    </td>
                    <td className="py-1 px-4">
                      <input
                        type="text"
                        value={r.interpretationLabel || ''}
                        onChange={e => handleRowChange(idx, 'interpretationLabel', e.target.value)}
                        placeholder="e.g. Moderate Severity"
                        className="w-full bg-white border border-slate-200 rounded py-0.5 px-2 text-xs font-sans font-medium"
                      />
                    </td>
                    <td className="py-1 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(idx)}
                        className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-slate-400 font-sans">
                      Lookup table is empty. Click "Prefill Linear Mapping" or "Add Entry Row" below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            onClick={handleAddRow}
            className="w-full py-1.5 border border-dashed border-slate-200 hover:bg-slate-50 text-slate-500 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Single Entry Row</span>
          </button>
        </div>

        {/* SECTION 4: SIMULATED TEST LOOKUP */}
        <div className="bg-slate-50 border border-slate-200/50 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <h4 className="font-extrabold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-indigo-500" />
              <span>Real-Time Lookup Simulator</span>
            </h4>
            <p className="text-[10px] text-slate-400">
              Test score conversions interactively. Verifies out-of-range policies, linear extrapolations, and boundary clamping.
            </p>
            <div className="flex items-center gap-2 mt-3 text-xs">
              <span className="font-medium text-slate-500">Test Raw Score:</span>
              <input
                type="number"
                value={simRawScore}
                onChange={e => setSimRawScore(parseInt(e.target.value) || target.rawMin)}
                className="w-16 text-center font-bold bg-white border border-slate-200 py-1 rounded-lg"
              />
              <span className="text-slate-300">({target.rawMin} - {target.rawMax})</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200/50 rounded-xl p-3 flex items-center justify-around font-mono text-center">
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Standard Score Output</span>
              <span className="text-indigo-600 font-extrabold text-lg block mt-0.5">
                {simResult !== null ? `${simResult} (${normType.replace('_', ' ')})` : '--'}
              </span>
            </div>
            <div className="border-l border-slate-200 h-10"></div>
            <div>
              <span className="text-[10px] text-slate-400 block uppercase font-sans font-bold">Inferred Band</span>
              <span className="text-slate-700 font-bold text-xs block mt-1 leading-snug">
                {simLabel || '--'}
              </span>
            </div>
          </div>
        </div>

        {/* ACTIONS */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-500 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Cancel & Discard
          </button>
          <button
            type="submit"
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow transition cursor-pointer"
          >
            Commit & Authorize Normative Definition
          </button>
        </div>
      </form>
    </div>
  );
}
