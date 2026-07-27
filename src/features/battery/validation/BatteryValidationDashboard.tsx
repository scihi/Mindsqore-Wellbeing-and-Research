import React, { useMemo } from 'react';
import { TestBattery } from '../../../types';
import { validateBatteryPrePublish } from './BatteryValidationEngine';
import { ShieldCheck, AlertTriangle, XCircle, CheckCircle, Search, Target, AlertCircle } from 'lucide-react';

interface BatteryValidationDashboardProps {
  battery: TestBattery;
  onEnterVerificationMode: () => void;
  onNavigateToError: (compId: string, qId?: string) => void;
}

export function BatteryValidationDashboard({
  battery,
  onEnterVerificationMode,
  onNavigateToError
}: BatteryValidationDashboardProps) {
  const report = useMemo(() => validateBatteryPrePublish(battery), [battery]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-extrabold text-slate-800 text-lg">Pre-Publish Validation Engine</h3>
          <p className="text-slate-400 text-sm">Verify all questions, answer keys, and oversight rules before publication.</p>
        </div>
        <button
          onClick={onEnterVerificationMode}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition"
        >
          <Search className="w-4 h-4" />
          Question Verification Mode
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Total Questions</span>
          <span className="text-3xl font-extrabold text-slate-800">{report.questionStats.total}</span>
        </div>
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-emerald-600 text-xs font-bold uppercase tracking-wider">Verified & Ready</span>
          <span className="text-3xl font-extrabold text-emerald-700">{report.questionStats.verified + report.questionStats.humanReviewRequired}</span>
        </div>
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-rose-600 text-xs font-bold uppercase tracking-wider">Unverified / Invalid</span>
          <span className="text-3xl font-extrabold text-rose-700">{report.questionStats.unverified + report.questionStats.invalidRules + report.questionStats.missingKeys + report.questionStats.failedTests}</span>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-amber-600 text-xs font-bold uppercase tracking-wider">Human Oversight</span>
          <span className="text-3xl font-extrabold text-amber-700">{report.questionStats.humanReviewRequired}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h4 className="font-bold text-slate-800 flex items-center gap-2">
            <XCircle className="w-5 h-5 text-rose-500" />
            Publication Blockers ({report.blockers.length})
          </h4>
          <div className="space-y-4 max-h-80 overflow-y-auto">
            {report.structuredBlockers.length === 0 ? (
              <p className="text-sm text-emerald-600 font-bold flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> No publication blockers.
              </p>
            ) : (
              <div>
                <p className="text-xs text-rose-600 font-bold mb-3">{report.blockers.length - report.structuredBlockers.filter(b => b.type === 'question' && b.message.includes('fully verified')).length} Resolved / {report.blockers.length} Total Publication Blockers</p>
                {report.structuredBlockers.map((b, idx) => (
                  <div key={idx} className="bg-rose-50 border border-rose-100 p-3 rounded-lg flex items-start justify-between mb-2">
                    <div>
                      <span className="text-sm text-rose-700 font-medium block">{b.message}</span>
                      {b.compId && <span className="text-[10px] text-rose-500 font-mono mt-1 block">Comp: {b.compId} {b.qId ? `| Q: ${b.qId}` : ''}</span>}
                    </div>
                    {b.type === 'question' && b.compId && b.qId && (
                      <button 
                        onClick={() => onNavigateToError(b.compId!, b.qId)}
                        className="text-xs text-rose-600 font-bold bg-white px-3 py-1.5 rounded border border-rose-200 hover:bg-rose-100 whitespace-nowrap ml-4 transition"
                      >
                        Fix Issue
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h4 className="font-bold text-slate-800 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Warnings ({report.warnings.length})
          </h4>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {report.warnings.length === 0 ? (
              <p className="text-sm text-slate-500">No warnings.</p>
            ) : (
              report.warnings.map((w, idx) => (
                <div key={idx} className="bg-amber-50 border border-amber-100 p-3 rounded-lg">
                  <span className="text-sm text-amber-700">{w}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl p-6 flex items-center justify-between">
        <div>
          <h4 className="font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            Overall Readiness
          </h4>
          <p className="text-slate-400 text-sm mt-1">
            {report.isValid ? 'Battery is fully validated and ready for publication.' : 'Resolve blockers before publication is permitted.'}
          </p>
        </div>
        <div className={`px-4 py-2 rounded-xl font-bold uppercase tracking-widest text-xs ${
          report.isValid ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
        }`}>
          {report.isValid ? 'Valid' : 'Blocked'}
        </div>
      </div>
    </div>
  );
}
