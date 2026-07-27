import React, { useState } from 'react';
import { TestBattery, BatterySession } from '../../types';
import { ReviewCase } from './types';
import { calculateBatteryResults } from '../../services/batteryEngine';
import { evaluateOversightRules } from './oversightEngine';
import { getBatterySnapshot } from '../../services/batteryEngine';
import { Settings, RefreshCw, AlertTriangle, CheckCircle, Database } from 'lucide-react';

interface DiagnosticsProps {
  sessions: BatterySession[];
  batteries: TestBattery[];
  reviewCases: ReviewCase[];
  onReconcile: (newCases: ReviewCase[]) => void;
  onClose: () => void;
}

export function Diagnostics({
  sessions,
  batteries,
  reviewCases,
  onReconcile,
  onClose
}: DiagnosticsProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{
    missingCases: ReviewCase[];
    orphanedCount: number;
    totalEvaluated: number;
  } | null>(null);

  const runScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      let missingCases: ReviewCase[] = [];
      let orphanedCount = 0;
      let totalEvaluated = 0;

      // Scan all completed/awaiting_human_scoring sessions
      sessions.forEach(session => {
        if (session.status === 'completed' || session.status === 'awaiting_human_scoring' || session.status === 'results_pending_review') {
          totalEvaluated++;
          const battery = getBatterySnapshot(session.batteryId, session.batteryVersion);
          if (battery) {
            // Re-evaluate preliminary results
            const preliminaryResults = calculateBatteryResults(battery, session);
            const potentialCase = evaluateOversightRules(battery, session, preliminaryResults.componentResults);

            if (potentialCase) {
              // Check if a case already exists for this session
              const existingCase = reviewCases.find(c => c.sessionId === session.id);
              if (!existingCase) {
                missingCases.push(potentialCase);
              }
            }
          }
        }
      });

      // Find orphaned cases (no session exists)
      reviewCases.forEach(c => {
        const hasSession = sessions.some(s => s.id === c.sessionId);
        if (!hasSession) orphanedCount++;
      });

      setScanResult({
        missingCases,
        orphanedCount,
        totalEvaluated
      });
      setIsScanning(false);
    }, 800);
  };

  const handleApplyReconciliation = () => {
    if (scanResult && scanResult.missingCases.length > 0) {
      onReconcile(scanResult.missingCases);
      setScanResult(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-xl overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-800">Diagnostics & Reconciliation</h2>
              <p className="text-slate-500 text-xs">Scan and repair Review Case persistence issues</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition">
            <Settings className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-sm text-slate-600">
            This tool safely scans all historical `BatterySession` records against the current `TestBattery` oversight rules to identify completed assessments that should have triggered Human Oversight but failed to create a `ReviewCase`.
          </p>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800">System Scan</h3>
              <p className="text-xs text-slate-500 mt-1">Evaluate {sessions.length} sessions for missing cases.</p>
            </div>
            <button
              onClick={runScan}
              disabled={isScanning}
              className="px-4 py-2 bg-slate-900 hover:bg-black text-white font-bold rounded-xl transition text-sm flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
              {isScanning ? 'Scanning...' : 'Run Diagnostics'}
            </button>
          </div>

          {scanResult && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
              <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Scan Results</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-slate-100 bg-slate-50 rounded-xl p-4">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Sessions Evaluated</span>
                  <p className="text-2xl font-extrabold text-slate-700 mt-1">{scanResult.totalEvaluated}</p>
                </div>
                <div className="border border-slate-100 bg-slate-50 rounded-xl p-4">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Orphaned Cases</span>
                  <p className="text-2xl font-extrabold text-slate-700 mt-1">{scanResult.orphanedCount}</p>
                </div>
              </div>

              <div className={`border rounded-xl p-4 flex items-start gap-3 ${
                scanResult.missingCases.length > 0 ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50 border-emerald-200'
              }`}>
                {scanResult.missingCases.length > 0 ? (
                  <AlertTriangle className="w-5 h-5 text-rose-500 mt-0.5" />
                ) : (
                  <CheckCircle className="w-5 h-5 text-emerald-500 mt-0.5" />
                )}
                <div>
                  <h5 className={`font-bold ${scanResult.missingCases.length > 0 ? 'text-rose-800' : 'text-emerald-800'}`}>
                    {scanResult.missingCases.length} Missing Review Cases Detected
                  </h5>
                  <p className={`text-sm mt-1 ${scanResult.missingCases.length > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {scanResult.missingCases.length > 0 
                      ? 'Reconciliation is recommended to persist the missing cases to the Human Oversight Queue.'
                      : 'All completed assessments requiring Human Oversight are correctly tracked in the active queue.'}
                  </p>
                </div>
              </div>

              {scanResult.missingCases.length > 0 && (
                <button
                  onClick={handleApplyReconciliation}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition"
                >
                  Apply Reconciliation (Create {scanResult.missingCases.length} Cases)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
