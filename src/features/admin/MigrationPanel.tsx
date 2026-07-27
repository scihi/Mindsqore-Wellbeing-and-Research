import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Database, 
  CheckCircle2, 
  AlertTriangle, 
  Play, 
  RefreshCw, 
  AlertCircle, 
  FileText, 
  Check, 
  ShieldCheck, 
  HardDrive
} from 'lucide-react';
import { apiCall } from '../../services/researchBackend';

interface MigrationPanelProps {
  onLogAction?: (user: string, action: string, details: string) => void;
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;
}

interface TableStatus {
  sqliteCount: number;
  pgInserted: number;
  copyDurationMs: number;
  verifyDurationMs: number;
}

interface Mismatch {
  table: string;
  issue: string;
  col?: string;
  sqliteValue?: any;
  postgresValue?: any;
  pk?: any;
  sqliteCount?: number;
  pgCount?: number;
  message?: string;
}

interface RelationshipIssue {
  table: string;
  issue: string;
  foreignKey: string;
  missingParentValue: string;
}

interface MigrationReport {
  startedAt: string;
  endedAt: string;
  totalTablesChecked: number;
  tables: Record<string, TableStatus>;
}

interface VerificationReport {
  status: 'success' | 'failed';
  verifiedAt: string;
  mismatches: Mismatch[];
  relationshipIssues: RelationshipIssue[];
}

interface MigrationStatusResponse {
  isRunning: boolean;
  progress: number;
  currentTable: string;
  error: string | null;
  report: {
    migration: MigrationReport;
    verification: VerificationReport;
    failedRecords: any[];
  } | null;
}

export function MigrationPanel({ onLogAction, triggerNotification }: MigrationPanelProps) {
  const [status, setStatus] = useState<MigrationStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);

  const fetchStatus = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiCall<MigrationStatusResponse>('/api/research/admin/migrate-status');
      if (res) {
        setStatus(res);
      }
    } catch (e: any) {
      console.error('Error fetching migration status:', e);
      triggerNotification('Failed to fetch migration status', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // Poll status while migration is running
  useEffect(() => {
    if (status?.isRunning) {
      const interval = setInterval(() => {
        fetchStatus(true);
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [status?.isRunning]);

  const handleStartMigration = async () => {
    setTriggering(true);
    try {
      const res = await apiCall<{ success: boolean; error?: string }>('/api/research/admin/migrate', 'POST');
      if (res?.success) {
        triggerNotification('Safe migration engine initialized successfully', 'success');
        if (onLogAction) {
          onLogAction('Administrator', 'TRIGGER_MIGRATION', 'Manually triggered SQLite to Postgres safe migration.');
        }
        // Immediately fetch status
        fetchStatus(true);
      } else {
        triggerNotification(res?.error || 'Failed to start migration', 'error');
      }
    } catch (e: any) {
      triggerNotification('Failed to initialize safe migration engine', 'error');
    } finally {
      setTriggering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white/40 backdrop-blur-md rounded-3xl border border-white/60 p-8 shadow-sm">
        <RefreshCw className="w-10 h-10 text-sky-500 animate-spin mb-4" />
        <p className="text-slate-500 font-medium text-sm">Querying safe migration engine status...</p>
      </div>
    );
  }

  const report = status?.report;
  const isSucceeded = report && report.verification?.status === 'success';
  const hasMismatches = report && (report.verification?.mismatches?.length > 0 || report.verification?.relationshipIssues?.length > 0);

  return (
    <div className="space-y-8">
      {/* HEADER HERO ACCENT */}
      <div className="bg-gradient-to-r from-slate-900 to-sky-955 text-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
          <Database className="w-96 h-96 -mr-20 -mb-20" />
        </div>
        
        <div className="space-y-2 z-10">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 bg-sky-500/20 text-sky-400 rounded-lg">
              <Database className="w-5 h-5" />
            </span>
            <span className="text-xs font-extrabold tracking-widest uppercase text-sky-400">Database Engine Sync</span>
          </div>
          <h3 className="text-2xl font-black tracking-tight">Safe Migration Controller</h3>
          <p className="text-slate-300 text-sm max-w-xl">
            Transfers complete datasets from native transactional SQLite pools to production Cloud SQL Postgres instances with zero-loss exact validation.
          </p>
        </div>

        <button
          onClick={handleStartMigration}
          disabled={status?.isRunning || triggering}
          className={`z-10 flex items-center gap-2.5 font-semibold text-sm px-6 py-4 rounded-xl transition cursor-pointer shadow-lg active:scale-[0.98] ${
            status?.isRunning 
              ? 'bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed shadow-none' 
              : 'bg-sky-500 hover:bg-sky-600 text-white shadow-sky-500/20'
          }`}
        >
          {status?.isRunning ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Migrating Data...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" />
              <span>Run Safe Migration Engine</span>
            </>
          )}
        </button>
      </div>

      {/* ACTIVE RUN PROGRESS CARD */}
      {status?.isRunning && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4"
        >
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-2.5 py-1 rounded-full">
                <RefreshCw className="w-3 h-3 animate-spin" /> Live Sync Active
              </span>
              <p className="text-slate-500 text-xs">Copying table: <span className="font-bold text-slate-800">{status.currentTable}</span></p>
            </div>
            <span className="text-2xl font-black text-slate-800 font-mono">{status.progress}%</span>
          </div>
          
          <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden">
            <motion.div 
              className="bg-gradient-to-r from-sky-500 to-indigo-500 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${status.progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </motion.div>
      )}

      {/* OVERALL HEALTH BENTO PANEL */}
      {report && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex items-start gap-4">
            <div className={`p-3.5 rounded-2xl ${isSucceeded ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50/80 text-rose-600'}`}>
              {isSucceeded ? <ShieldCheck className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
            </div>
            <div className="space-y-1">
              <h4 className="text-slate-400 text-xs font-extrabold uppercase tracking-wider">Verification Status</h4>
              <p className="text-lg font-black text-slate-800">
                {isSucceeded ? '100% Verified' : 'Sync Discrepancy'}
              </p>
              <p className="text-slate-500 text-xs leading-relaxed">
                {isSucceeded 
                  ? 'All records matched byte-for-byte SHA-256 integrity check.' 
                  : 'Engine halted due to structural or validation mismatch.'}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex items-start gap-4">
            <div className="p-3.5 bg-sky-50 text-sky-600 rounded-2xl">
              <HardDrive className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-slate-400 text-xs font-extrabold uppercase tracking-wider">Tables Transferred</h4>
              <p className="text-lg font-black text-slate-800">
                {Object.keys(report.migration?.tables || {}).length} Tables Checked
              </p>
              <p className="text-slate-500 text-xs leading-relaxed">
                Processed in strict topological hierarchy ensuring safe insertions.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex items-start gap-4">
            <div className="p-3.5 bg-indigo-50 text-indigo-600 rounded-2xl">
              <FileText className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-slate-400 text-xs font-extrabold uppercase tracking-wider">Failed Transactions</h4>
              <p className="text-lg font-black text-slate-800">
                {report.failedRecords?.length || 0} Records Rejected
              </p>
              <p className="text-slate-500 text-xs leading-relaxed">
                Failed SQL insertions logged with complete payload audits.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* DISCREPANCY LISTINGS */}
      {hasMismatches && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-rose-50/50 border border-rose-100 rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-rose-800">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <h4 className="font-extrabold text-sm tracking-tight">Active Engine Discrepancies</h4>
          </div>
          
          <div className="divide-y divide-rose-100 max-h-96 overflow-y-auto">
            {report.verification?.mismatches?.map((m, idx) => (
              <div key={idx} className="py-3 text-xs text-rose-700 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                <div>
                  <span className="font-extrabold bg-rose-100/60 text-rose-800 px-2 py-0.5 rounded mr-2 uppercase tracking-wide text-[10px]">
                    {m.table}
                  </span>
                  <span className="font-semibold text-slate-700">{m.issue.replace(/_/g, ' ')}</span>
                  {m.col && <span className="text-slate-400 font-mono ml-1">({m.col})</span>}
                </div>
                <div className="font-mono text-slate-500 text-right">
                  {m.sqliteCount !== undefined ? `SQLite: ${m.sqliteCount} | PG: ${m.pgCount}` : 
                   m.sqliteValue !== undefined ? `SQLite: ${String(m.sqliteValue)} | PG: ${String(m.postgresValue)}` : 
                   m.message || `PK: ${m.pk}`}
                </div>
              </div>
            ))}

            {report.verification?.relationshipIssues?.map((r, idx) => (
              <div key={`rel-${idx}`} className="py-3 text-xs text-rose-700 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                <div>
                  <span className="font-extrabold bg-rose-100/60 text-rose-800 px-2 py-0.5 rounded mr-2 uppercase tracking-wide text-[10px]">
                    {r.table}
                  </span>
                  <span className="font-semibold text-slate-700">Broken FK Constraint: </span>
                  <span className="text-indigo-600 font-mono">{r.foreignKey}</span>
                </div>
                <div className="font-mono text-slate-500 text-right">
                  Missing Parent: {r.missingParentValue}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* TABLE MIGRATION SUMMARY GRID */}
      {report?.migration?.tables && (
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h4 className="font-extrabold text-slate-800 text-sm">Table Sync Statistics</h4>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider font-mono">
              Timestamp: {new Date(report.migration.startedAt).toLocaleString()}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[640px]">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Table Identifier</th>
                  <th className="py-3.5 px-6 text-center">SQLite Row Count</th>
                  <th className="py-3.5 px-6 text-center">Postgres Inserted</th>
                  <th className="py-3.5 px-6 text-center">Copy Speed</th>
                  <th className="py-3.5 px-6 text-center">Verify Speed</th>
                  <th className="py-3.5 px-6 text-right">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(report.migration.tables).map(([tableName, stats]: [string, any]) => {
                  const tableMismatch = report.verification?.mismatches?.some(m => m.table === tableName) ||
                                        report.verification?.relationshipIssues?.some(r => r.table === tableName);
                  return (
                    <tr key={tableName} className="hover:bg-slate-50/40 transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-slate-700 font-mono text-xs">
                        {tableName}
                      </td>
                      <td className="py-3.5 px-6 text-center text-slate-600 font-mono text-xs font-medium">
                        {stats.sqliteCount.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-6 text-center text-slate-600 font-mono text-xs font-medium">
                        {stats.pgInserted.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-6 text-center text-slate-400 font-mono text-xs">
                        {stats.copyDurationMs}ms
                      </td>
                      <td className="py-3.5 px-6 text-center text-slate-400 font-mono text-xs">
                        {stats.verifyDurationMs}ms
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {tableMismatch ? (
                          <span className="inline-flex items-center gap-1 text-xs text-rose-600 bg-rose-50 font-bold px-2.5 py-1 rounded-full">
                            <AlertCircle className="w-3.5 h-3.5" /> Mismatch
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 font-bold px-2.5 py-1 rounded-full">
                            <Check className="w-3.5 h-3.5" /> Match
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
