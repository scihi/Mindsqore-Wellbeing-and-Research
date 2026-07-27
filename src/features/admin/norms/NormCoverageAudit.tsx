import React, { useState, useMemo } from 'react';
import { Search, AlertCircle, CheckCircle, HelpCircle, ArrowUpRight, ShieldAlert, SlidersHorizontal, BookOpen, Layers } from 'lucide-react';
import { NormTarget, NormDefinition, NormSelectionPolicy } from './normsTypes';

interface NormCoverageAuditProps {
  targets: NormTarget[];
  definitions: NormDefinition[];
  policies: NormSelectionPolicy[];
  onSelectTarget: (target: NormTarget) => void;
}

export function NormCoverageAudit({
  targets,
  definitions,
  policies,
  onSelectTarget
}: NormCoverageAuditProps) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterCoverage, setFilterCoverage] = useState<string>('all');

  // Filtered targets
  const filteredTargets = useMemo(() => {
    return targets.filter(t => {
      // 1. Search filter
      const matchesSearch = t.name.toLowerCase().includes(search.toLowerCase()) || 
        (t.parentName && t.parentName.toLowerCase().includes(search.toLowerCase())) ||
        t.id.toLowerCase().includes(search.toLowerCase());
      
      // 2. Type filter
      const matchesType = filterType === 'all' || t.type === filterType;

      // 3. Coverage filter
      const hasNorms = definitions.some(d => d.targetId === t.id && d.active && d.isPublished);
      const matchesCoverage = 
        filterCoverage === 'all' ||
        (filterCoverage === 'covered' && hasNorms) ||
        (filterCoverage === 'uncovered' && !hasNorms);

      return matchesSearch && matchesType && matchesCoverage;
    });
  }, [targets, search, filterType, filterCoverage, definitions]);

  // Statistics
  const stats = useMemo(() => {
    const total = targets.length;
    const coveredCount = targets.filter(t => 
      definitions.some(d => d.targetId === t.id && d.active && d.isPublished)
    ).length;
    const uncoveredCount = total - coveredCount;
    const percentage = total > 0 ? Math.round((coveredCount / total) * 100) : 0;

    return { total, coveredCount, uncoveredCount, percentage };
  }, [targets, definitions]);

  return (
    <div className="space-y-6">
      
      {/* EXPLANATORY HERO BANNER */}
      <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-[60px] rounded-full pointer-events-none" />
        <div className="max-w-3xl relative z-10">
          <span className="text-xs font-bold text-indigo-300 uppercase tracking-widest bg-indigo-500/20 px-3 py-1 rounded-full">
            Standardization & Calibration
          </span>
          <h3 className="text-2xl font-extrabold mt-3 tracking-tight">Norm Coverage Audit</h3>
          <p className="text-slate-300 text-xs mt-2 leading-relaxed">
            Every clinical instrument, cognitive subtest, and composite profile must be mapped to a statistically valid normative reference group. This screen inspects the current coverage across the repository, highlighting gaps that lack peer-reviewed external norms or crowd-sourced reference distributions.
          </p>
        </div>
      </div>

      {/* METRIC SCORE CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-2xl p-4 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Outputs Audited</span>
          <h4 className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</h4>
          <span className="text-[9px] text-slate-400 font-mono">Scales, subtests & domains</span>
        </div>
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-2xl p-4 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reference-Covered Outputs</span>
          <h4 className="text-2xl font-extrabold text-emerald-600 mt-1 flex items-center gap-1.5">
            {stats.coveredCount}
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </h4>
          <span className="text-[9px] text-slate-400 font-mono">Approved norm assigned</span>
        </div>
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-2xl p-4 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Unstandardized Gaps</span>
          <h4 className="text-2xl font-extrabold text-amber-500 mt-1 flex items-center gap-1.5">
            {stats.uncoveredCount}
            {stats.uncoveredCount > 0 && <AlertCircle className="w-4 h-4 text-amber-400 animate-pulse" />}
          </h4>
          <span className="text-[9px] text-slate-400 font-mono">Requires research/crowd reference</span>
        </div>
        <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-2xl p-4 shadow-sm flex flex-col justify-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Aggregate Coverage Ratio</span>
          <div className="flex items-center gap-2 mt-1">
            <h4 className="text-2xl font-extrabold text-indigo-600">{stats.percentage}%</h4>
            <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/50">
              <div 
                className="bg-indigo-600 h-full rounded-full transition-all duration-500" 
                style={{ width: `${stats.percentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/40 p-4 rounded-2xl border border-slate-200/50">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search outputs, parent scales, subtests..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition shadow-inner"
          />
        </div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="text-slate-400 w-3.5 h-3.5" />
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-600 cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="scale">Full Scales</option>
            <option value="subscale">Subscales</option>
            <option value="composite">Composites</option>
            <option value="composite_domain">Composite Domains</option>
            <option value="battery">Test Batteries</option>
            <option value="battery_subtest">Battery Subtests</option>
          </select>
          <select
            value={filterCoverage}
            onChange={e => setFilterCoverage(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-600 cursor-pointer"
          >
            <option value="all">All Coverage</option>
            <option value="covered">Covered Only</option>
            <option value="uncovered">Gaps (Uncovered)</option>
          </select>
        </div>
      </div>

      {/* COVERAGE LIST TABLE */}
      <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                <th className="py-3 px-6">Assessment Output</th>
                <th className="py-3 px-6">Type</th>
                <th className="py-3 px-6 text-center">Score Range</th>
                <th className="py-3 px-6">Scoring Methodology</th>
                <th className="py-3 px-6">Intended Cohort</th>
                <th className="py-3 px-6">Current Reference Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTargets.map(t => {
                // Find matching active published norms
                const matchingNorms = definitions.filter(d => d.targetId === t.id && d.isPublished && !d.isArchived);
                const hasActiveNorm = matchingNorms.some(d => d.active);
                
                // Find matching policy fallback
                const policy = policies.find(p => p.targetId === t.id);

                return (
                  <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800 text-sm leading-tight">{t.name}</span>
                        {t.parentName ? (
                          <span className="text-[10px] text-slate-400 font-mono mt-0.5">Parent: {t.parentName}</span>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono mt-0.5">ID: {t.id}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        t.type === 'scale' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' :
                        t.type === 'subscale' ? 'bg-purple-50 text-purple-600 border border-purple-100' :
                        t.type === 'composite' ? 'bg-sky-50 text-sky-600 border border-sky-100' :
                        t.type === 'composite_domain' ? 'bg-cyan-50 text-cyan-600 border border-cyan-100' :
                        t.type === 'battery' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                        'bg-teal-50 text-teal-600 border border-teal-100'
                      }`}>
                        {t.type.toUpperCase().replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center whitespace-nowrap">
                      <div className="flex flex-col items-center">
                        <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200/40">
                          {t.rawMin} - {t.rawMax}
                        </span>
                        <span className={`text-[9px] mt-0.5 font-bold uppercase tracking-widest ${
                          t.scoreDirection === 'positive' ? 'text-emerald-500' : 'text-rose-400'
                        }`}>
                          {t.scoreDirection === 'positive' ? '↑ Better' : '↓ Better'}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 max-w-[200px] truncate" title={t.scoringMethodology}>
                      <span className="text-slate-500 font-medium">{t.scoringMethodology}</span>
                    </td>
                    <td className="py-4 px-6 text-slate-500 whitespace-nowrap font-medium">
                      {t.intendedPopulation}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex flex-col gap-1">
                        {matchingNorms.length > 0 ? (
                          matchingNorms.map(n => (
                            <span key={n.id} className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                              n.active ? 'text-emerald-600' : 'text-slate-400'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${n.active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                              {n.name}
                            </span>
                          ))
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-500 font-extrabold text-[10px] bg-amber-50 border border-amber-100 px-2 py-0.5 rounded">
                            <AlertCircle className="w-3.5 h-3.5" />
                            No External Norms
                          </span>
                        )}
                        {policy && (
                          <span className="text-[9px] text-slate-400 font-mono mt-0.5">
                            Priority: {policy.priorityOrder.join(' → ')}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button
                        onClick={() => onSelectTarget(t)}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ml-auto"
                      >
                        <span>Configure</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredTargets.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    No audited outputs found matching filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
