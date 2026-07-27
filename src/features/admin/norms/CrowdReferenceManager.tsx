import React, { useState, useMemo } from 'react';
import { Users, AlertCircle, ShieldCheck, Check, Play, FileUp, Sliders, HelpCircle, BarChart3, TrendingUp } from 'lucide-react';
import { CrowdEligibilityRules, CrowdReferenceVersion, NormTarget, CrowdReferenceStatus } from './normsTypes';
import { SessionResult, BatterySession } from '../../../types';
import { CrowdReferenceEngine } from './CrowdReferenceEngine';

interface CrowdReferenceManagerProps {
  target: NormTarget;
  existingRules?: CrowdEligibilityRules | null;
  existingVersions: CrowdReferenceVersion[];
  allQuestionnaireSessions: SessionResult[];
  allBatterySessions: BatterySession[];
  onSaveRules: (rules: CrowdEligibilityRules) => void;
  onPublishVersion: (version: CrowdReferenceVersion) => void;
}

export function CrowdReferenceManager({
  target,
  existingRules,
  existingVersions,
  allQuestionnaireSessions,
  allBatterySessions,
  onSaveRules,
  onPublishVersion
}: CrowdReferenceManagerProps) {
  // Eligibility criteria states
  const [minSampleSize, setMinSampleSize] = useState(existingRules?.minSampleSize ?? 5);
  const [excludeAdmins, setExcludeAdmins] = useState(existingRules?.excludeAdmins ?? true);
  const [excludeSandbox, setExcludeSandbox] = useState(existingRules?.excludeSandbox ?? true);
  const [excludeIncomplete, setExcludeIncomplete] = useState(existingRules?.excludeIncomplete ?? true);
  const [excludeManuallyFlagged, setExcludeManuallyFlagged] = useState(existingRules?.excludeManuallyFlagged ?? true);
  const [enablePrivacy, setEnablePrivacy] = useState(existingRules?.enablePrivacyControls ?? true);
  
  // Local Calculated State
  const [calculatedVersion, setCalculatedVersion] = useState<CrowdReferenceVersion | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Active published crowd reference for this target
  const activePublishedVersion = useMemo(() => {
    return existingVersions.find(v => v.targetId === target.id && v.status === 'Published Crowd Reference');
  }, [existingVersions, target]);

  // Temporary compiled rules object
  const compiledRules: CrowdEligibilityRules = useMemo(() => {
    return {
      id: existingRules?.id || `rule-${target.id}-${Date.now()}`,
      targetId: target.id,
      targetType: target.type,
      minSampleSize,
      excludeAdmins,
      excludeSandbox,
      excludeIncomplete,
      excludeManuallyFlagged,
      allowedVersions: [1],
      minSubgroupSize: 2,
      enablePrivacyControls: enablePrivacy
    };
  }, [existingRules, target, minSampleSize, excludeAdmins, excludeSandbox, excludeIncomplete, excludeManuallyFlagged, enablePrivacy]);

  // Run dynamic calculation
  const handleCalculate = () => {
    setIsCalculating(true);
    
    setTimeout(() => {
      // Gather raw scores
      const eligibleItems = CrowdReferenceEngine.getEligibleScores(
        target.id,
        target.type,
        allQuestionnaireSessions,
        allBatterySessions,
        compiledRules
      );

      const rawScores = eligibleItems.map(item => item.score);

      if (rawScores.length < minSampleSize) {
        setIsCalculating(false);
        setCalculatedVersion(null);
        alert(`Insufficient data pool! Found ${rawScores.length} eligible sessions, but your eligibility rules require a minimum sample threshold of ${minSampleSize}.`);
        return;
      }

      // Calculate stats
      const stats = CrowdReferenceEngine.calculateStats(rawScores);
      const percentileDistribution = CrowdReferenceEngine.calculatePercentileDistribution(rawScores);

      const nextVerNumber = existingVersions.filter(v => v.targetId === target.id).length + 1;

      const newVersion: CrowdReferenceVersion = {
        id: `crowd-${target.id}-v${nextVerNumber}-${Date.now()}`,
        targetId: target.id,
        targetType: target.type,
        versionNumber: nextVerNumber,
        status: 'Draft Reference',
        eligibleSampleSize: rawScores.length,
        calculatedAt: new Date().toISOString(),
        stats,
        percentiles: percentileDistribution,
        rulesApplied: compiledRules
      };

      setCalculatedVersion(newVersion);
      setIsCalculating(false);
    }, 400);
  };

  const handlePublish = () => {
    if (!calculatedVersion) return;
    
    // Commit rules first
    onSaveRules(compiledRules);

    const published: CrowdReferenceVersion = {
      ...calculatedVersion,
      status: 'Published Crowd Reference',
      publishedAt: new Date().toISOString(),
      publishedBy: 'admin'
    };

    onPublishVersion(published);
    setCalculatedVersion(null);
    alert(`Successfully published Crowd Reference v${published.versionNumber} for ${target.name}!`);
  };

  // Compile raw scores count for visual display before calculation
  const statsOverview = useMemo(() => {
    const rawItems = CrowdReferenceEngine.getEligibleScores(
      target.id,
      target.type,
      allQuestionnaireSessions,
      allBatterySessions,
      compiledRules
    );
    return {
      eligibleCount: rawItems.length,
      isEligible: rawItems.length >= minSampleSize
    };
  }, [target, allQuestionnaireSessions, allBatterySessions, compiledRules, minSampleSize]);

  // Render score histogram
  const histogramData = useMemo(() => {
    const rawItems = CrowdReferenceEngine.getEligibleScores(
      target.id,
      target.type,
      allQuestionnaireSessions,
      allBatterySessions,
      compiledRules
    );
    const rawScores = rawItems.map(item => item.score);
    if (rawScores.length === 0) return [];

    // Group scores into buckets
    const bucketCount = Math.min(10, target.rawMax - target.rawMin + 1);
    const bucketSize = Math.max(1, (target.rawMax - target.rawMin) / bucketCount);
    
    const buckets = Array.from({ length: bucketCount }, (_, i) => {
      const min = Math.round(target.rawMin + i * bucketSize);
      const max = Math.round(target.rawMin + (i + 1) * bucketSize - (i === bucketCount - 1 ? 0 : 1));
      return {
        label: `${min}-${max}`,
        min,
        max,
        count: 0
      };
    });

    rawScores.forEach(score => {
      const matchedBucket = buckets.find(b => score >= b.min && score <= b.max);
      if (matchedBucket) {
        matchedBucket.count++;
      } else {
        // Fallback edge
        if (score <= target.rawMin) buckets[0].count++;
        else if (score >= target.rawMax) buckets[buckets.length - 1].count++;
      }
    });

    return buckets;
  }, [target, allQuestionnaireSessions, allBatterySessions, compiledRules]);

  const maxBucketCount = Math.max(1, ...histogramData.map(b => b.count));

  return (
    <div className="space-y-6 text-left">
      
      {/* HEADER BAR */}
      <div>
        <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider bg-amber-50 border border-amber-100 px-3 py-1 rounded-full">
          Crowd Standardization System
        </span>
        <h3 className="font-extrabold text-slate-900 text-lg tracking-tight mt-3">
          Manage Crowd References for {target.name}
        </h3>
        <p className="text-xs text-slate-500 mt-1 leading-normal">
          Calculates real-time, cohort-relative percentiles directly from aggregate participant assessment responses, enforcing privacy guards like sample size censoring.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* COLUMN 1: ELIGIBILITY FILTERS */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/50 space-y-4 h-fit">
          <div className="flex items-center gap-1.5 font-bold text-slate-800 text-xs uppercase tracking-wider">
            <Sliders className="w-4.5 h-4.5 text-indigo-500" />
            <span>Eligibility Criteria & Privacy</span>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">
                Minimum Sample Size Threshold
              </label>
              <input
                type="number"
                min={3}
                max={500}
                value={minSampleSize}
                onChange={e => setMinSampleSize(parseInt(e.target.value) || 5)}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold"
              />
              <span className="text-[10px] text-slate-400 mt-1 block leading-normal">
                Prevents calculating curves or disclosing percentiles until this exact number of completed sessions has been reached.
              </span>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-2.5">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeAdmins}
                  onChange={e => setExcludeAdmins(e.target.checked)}
                  className="mt-0.5 cursor-pointer"
                />
                <div>
                  <span className="font-semibold text-slate-700">Exclude Administrative Accounts</span>
                  <span className="text-[9px] text-slate-400 block leading-normal">Discard scores recorded by tester, super-user, or researcher accounts.</span>
                </div>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeSandbox}
                  onChange={e => setExcludeSandbox(e.target.checked)}
                  className="mt-0.5 cursor-pointer"
                />
                <div>
                  <span className="font-semibold text-slate-700">Exclude Sandbox & Mock Results</span>
                  <span className="text-[9px] text-slate-400 block leading-normal">Excludes clinical dry runs or system test executions.</span>
                </div>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeIncomplete}
                  onChange={e => setExcludeIncomplete(e.target.checked)}
                  className="mt-0.5 cursor-pointer"
                />
                <div>
                  <span className="font-semibold text-slate-700">Exclude Incomplete / Aborted Runs</span>
                  <span className="text-[9px] text-slate-400 block leading-normal">Reject sessions that were terminated before final completion.</span>
                </div>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeManuallyFlagged}
                  onChange={e => setExcludeManuallyFlagged(e.target.checked)}
                  className="mt-0.5 cursor-pointer"
                />
                <div>
                  <span className="font-semibold text-slate-700">Exclude Duplicate User Attempts</span>
                  <span className="text-[9px] text-slate-400 block leading-normal">Filters out multiple attempts from a single user ID, keeping only their first screener.</span>
                </div>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enablePrivacy}
                  onChange={e => setEnablePrivacy(e.target.checked)}
                  className="mt-0.5 cursor-pointer"
                />
                <div>
                  <span className="font-semibold text-slate-700">Censor Small Subgroups (Privacy Guard)</span>
                  <span className="text-[9px] text-slate-400 block leading-normal">Do not segment stats if demographic bins are smaller than 2 participants.</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* COLUMN 2 & 3: STATS ENGINE & DRAFTING */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* DATABASE POOL SUMMARY */}
          <div className="bg-slate-50 border border-slate-200/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Live Database Inspection</span>
              <h4 className="text-sm font-bold text-slate-800 mt-1">
                {statsOverview.eligibleCount} Eligible Sessions Found
              </h4>
              <p className="text-[10px] text-slate-400 leading-normal">
                Requires minimum N = {minSampleSize} for calculation.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {statsOverview.isEligible ? (
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100 px-2.5 py-1 rounded">
                  ✓ Ready for Compilation
                </span>
              ) : (
                <span className="text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-100 px-2.5 py-1 rounded flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Need {minSampleSize - statsOverview.eligibleCount} more runs
                </span>
              )}

              <button
                type="button"
                onClick={handleCalculate}
                disabled={!statsOverview.isEligible || isCalculating}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{isCalculating ? 'Calculating...' : 'Run Engine'}</span>
              </button>
            </div>
          </div>

          {/* DYNAMIC CALCULATED RESULTS (IF COMPILED) */}
          {calculatedVersion ? (
            <div className="bg-gradient-to-b from-indigo-50/20 to-white border border-indigo-100/50 rounded-3xl p-5 space-y-6 animate-in fade-in duration-200">
              <div className="flex items-center justify-between border-b border-indigo-100/30 pb-3">
                <div>
                  <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest block">Standard Cohort Output Draft</span>
                  <h4 className="font-bold text-slate-800 text-sm mt-0.5">Crowd-Referenced Norm Distribution (N = {calculatedVersion.eligibleSampleSize})</h4>
                </div>
                <button
                  onClick={handlePublish}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow shadow-indigo-100 flex items-center gap-1 cursor-pointer"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Publish Reference Version</span>
                </button>
              </div>

              {/* STATS HIGHLIGHTS */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Mean Score</span>
                  <span className="text-xl font-extrabold text-slate-800 block mt-1">{calculatedVersion.stats.mean}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Median Score</span>
                  <span className="text-xl font-extrabold text-slate-800 block mt-1">{calculatedVersion.stats.median}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Standard Dev (σ)</span>
                  <span className="text-xl font-extrabold text-slate-800 block mt-1">{calculatedVersion.stats.sd}</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Trimmed Mean (10%)</span>
                  <span className="text-xl font-extrabold text-indigo-600 block mt-1">{calculatedVersion.stats.trimmedMean ?? '--'}</span>
                </div>
              </div>

              {/* HISTOGRAM DISTRIBUTION CHART */}
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1">
                    <BarChart3 className="w-4 h-4 text-indigo-500" />
                    Frequency distribution of raw scores
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">Buckets range: {target.rawMin} - {target.rawMax}</span>
                </div>

                <div className="flex items-end justify-between h-28 pt-4 pb-2 px-2 border-b border-slate-100">
                  {histogramData.map((b, idx) => {
                    const pct = maxBucketCount > 0 ? (b.count / maxBucketCount) * 100 : 0;
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center group relative mx-0.5">
                        {/* Hover count bubble */}
                        <span className="absolute -top-6 bg-slate-900 text-white font-bold font-mono text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition duration-150 shadow">
                          N = {b.count}
                        </span>
                        
                        {/* Bar */}
                        <div 
                          className="w-full bg-gradient-to-t from-indigo-500 to-sky-400 rounded-t-md hover:from-indigo-600 hover:to-indigo-500 transition-all duration-300"
                          style={{ height: `${Math.max(4, pct)}%` }}
                        />

                        {/* Label */}
                        <span className="text-[8px] text-slate-400 font-mono mt-1.5 whitespace-nowrap rotate-12 origin-center">
                          {b.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* PERCENTILES GENERATED */}
              <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3 text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  Calculated Percentile Reference Table
                </span>
                
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center font-mono text-xs">
                  {calculatedVersion.percentiles.map(p => (
                    <div key={p.percentile} className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <span className="text-[9px] text-slate-400 block font-sans font-bold">P-{p.percentile}</span>
                      <span className="text-slate-800 font-bold mt-0.5 block">{p.rawScore}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : activePublishedVersion ? (
            /* ACTIVE VERSION SUMMARY */
            <div className="bg-emerald-50/20 border border-emerald-100 rounded-3xl p-5 text-xs text-slate-600 space-y-4">
              <div className="flex items-center gap-2 text-emerald-800 font-bold">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <div>
                  <h4 className="text-sm">Active Published Crowd Reference v{activePublishedVersion.versionNumber} is Live</h4>
                  <p className="text-[10px] text-emerald-500/80 font-normal mt-0.5">
                    Calibrated on {new Date(activePublishedVersion.calculatedAt).toLocaleDateString()} • Pool N = {activePublishedVersion.eligibleSampleSize}
                  </p>
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-emerald-100/50 grid grid-cols-3 gap-2 font-mono text-center text-slate-700">
                <div>
                  <span className="text-[9px] font-sans text-slate-400 block font-bold">Pooled Mean</span>
                  <span className="text-sm font-bold block mt-0.5">{activePublishedVersion.stats.mean}</span>
                </div>
                <div>
                  <span className="text-[9px] font-sans text-slate-400 block font-bold">Pooled SD</span>
                  <span className="text-sm font-bold block mt-0.5">{activePublishedVersion.stats.sd}</span>
                </div>
                <div>
                  <span className="text-[9px] font-sans text-slate-400 block font-bold">Sample size</span>
                  <span className="text-sm font-bold block mt-0.5">N = {activePublishedVersion.eligibleSampleSize}</span>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 leading-normal">
                This crowd reference group is actively served as a fallback or primary benchmark for clients depending on the target selection priority policy. Click 'Run Engine' to re-calculate statistics on newly collected database sessions.
              </p>
            </div>
          ) : (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center text-center text-slate-400">
              <Users className="w-12 h-12 text-slate-300 mb-3" />
              <h4 className="font-bold text-slate-600">Dynamic Calculation Pending</h4>
              <p className="text-xs max-w-sm mt-1 leading-normal">
                Ensure that your eligibility criteria on the left panel are met. Click 'Run Engine' in the banner to pool participant rows and calculate percentile calibrations dynamically.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
