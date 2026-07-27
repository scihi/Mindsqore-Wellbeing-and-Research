import React from 'react';
import { X, FileText, User, Calendar, Clock, AlertTriangle, CheckCircle, Shield, Edit3, ArrowRight } from 'lucide-react';
import { exportSingleParticipantPdf } from '../../services/pdfReportService';

interface ParticipantRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  submissionDetail: {
    submission: {
      id: string;
      participantId: string;
      submittedAt: string;
      durationSeconds: number;
      isSpeeder?: boolean;
      hasAmendments?: boolean;
      responses: any;
      metadata?: any;
    };
    amendments?: any[];
  } | null;
  publicationTitle?: string;
  instrumentVersion?: string;
  triggerNotification?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ParticipantRecordModal({
  isOpen,
  onClose,
  submissionDetail,
  publicationTitle = 'Research Survey Study',
  instrumentVersion = '1.0',
  triggerNotification
}: ParticipantRecordModalProps) {
  if (!isOpen || !submissionDetail) return null;

  const { submission, amendments = [] } = submissionDetail;
  const formattedDate = new Date(submission.submittedAt).toLocaleString();
  const minutes = Math.floor(submission.durationSeconds / 60);
  const seconds = submission.durationSeconds % 60;
  const durationFormatted = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;

  // Parse raw responses
  let respList: { questionId: string; value: any }[] = [];
  const rawResponses = submission.responses;
  if (Array.isArray(rawResponses)) {
    respList = rawResponses.map((r: any) => typeof r === 'object' && r !== null ? { questionId: r.questionId || r.question_id || 'q', value: r.value } : { questionId: 'q', value: String(r) });
  } else if (typeof rawResponses === 'object' && rawResponses !== null) {
    respList = Object.entries(rawResponses).map(([k, v]) => ({ questionId: k, value: v }));
  } else if (rawResponses) {
    try {
      const parsed = JSON.parse(rawResponses);
      if (Array.isArray(parsed)) {
        respList = parsed.map((r: any) => typeof r === 'object' && r !== null ? { questionId: r.questionId || r.question_id || 'q', value: r.value } : { questionId: 'q', value: String(r) });
      } else if (typeof parsed === 'object' && parsed !== null) {
        respList = Object.entries(parsed).map(([k, v]) => ({ questionId: k, value: v }));
      }
    } catch (_) {}
  }

  const handleExportPdf = () => {
    exportSingleParticipantPdf({
      submission,
      amendments,
      publicationTitle,
      instrumentVersion
    });
    if (triggerNotification) {
      triggerNotification(`Exporting PDF Dossier for Participant ${submission.participantId}`, 'success');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* MODAL HEADER */}
        <div className="px-6 py-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600/30 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-300 bg-purple-950/80 border border-purple-800/80 px-2 py-0.5 rounded-md">
                  Individual Participant Dossier
                </span>
                {submission.isSpeeder && (
                  <span className="text-[10px] font-bold text-amber-300 bg-amber-950/80 border border-amber-800/80 px-2 py-0.5 rounded-md flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> SPEEDER
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5 flex items-center gap-2">
                Participant: <span className="text-purple-300 font-mono">{submission.participantId}</span>
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExportPdf}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileText className="w-4 h-4" /> Export Participant PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* METADATA BAR */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Submission ID</span>
            <span className="font-mono font-bold text-purple-700">{submission.id}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Submitted At</span>
            <span className="font-semibold text-slate-700">{formattedDate}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Duration</span>
            <span className="font-mono font-bold text-slate-800">{durationFormatted}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Study & Version</span>
            <span className="font-semibold text-slate-700 truncate block" title={publicationTitle}>
              {publicationTitle} (v{instrumentVersion})
            </span>
          </div>
        </div>

        {/* RESPONSES & AMENDMENTS BODY */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          
          {/* RESPONSES TABLE */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" /> Item-by-Item Participant Responses
              </h4>
              <span className="text-slate-500 font-medium">Total Items: {respList.length}</span>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-700 border-b border-slate-200">
                    <th className="p-3 font-bold w-12 text-center">#</th>
                    <th className="p-3 font-bold w-48">Variable / Item ID</th>
                    <th className="p-3 font-bold">Participant Response Value</th>
                    <th className="p-3 font-bold w-32 text-right">Audit Status</th>
                  </tr>
                </thead>
                <tbody>
                  {respList.map((resp, idx) => {
                    const amendment = amendments.find((am: any) => am.question_id === resp.questionId);
                    return (
                      <tr key={resp.questionId} className="border-b border-slate-100 hover:bg-purple-50/20 transition">
                        <td className="p-3 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                        <td className="p-3 font-mono font-bold text-purple-700">{resp.questionId}</td>
                        <td className="p-3 font-semibold text-slate-800">
                          {amendment ? (
                            <div className="flex items-center gap-2">
                              <span className="line-through text-slate-400">{String(resp.value ?? '')}</span>
                              <ArrowRight className="w-3 h-3 text-indigo-500" />
                              <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold border border-indigo-200">
                                {amendment.new_value}
                              </span>
                            </div>
                          ) : (
                            <span>{String(resp.value ?? 'N/A')}</span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          {amendment ? (
                            <span className="px-2 py-0.5 text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-bold">
                              AMENDED
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-bold">
                              VERIFIED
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

          {/* AUDIT TRAIL AMENDMENTS RECORD */}
          {amendments.length > 0 && (
            <div className="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-4 space-y-3">
              <h4 className="font-bold text-indigo-950 text-xs flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-600" /> Audit Trail: Investigator Amendments ({amendments.length})
              </h4>
              <div className="space-y-2">
                {amendments.map((am: any) => (
                  <div key={am.id} className="bg-white p-3 rounded-xl border border-indigo-100 text-xs space-y-1">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>Item: <span className="font-mono text-purple-700">{am.question_id}</span></span>
                      <span className="text-indigo-600">New Value: {am.new_value}</span>
                    </div>
                    <div className="text-slate-500 text-[11px]">
                      Amended by <strong className="text-slate-700">{am.amended_by || 'Investigator'}</strong> on {new Date(am.created_at || Date.now()).toLocaleString()}
                    </div>
                    <div className="text-slate-600 italic font-medium bg-slate-50 p-2 rounded-lg border border-slate-100 mt-1">
                      "{am.reason}"
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500 font-medium">
            Participant Code: <strong className="text-slate-700 font-mono">{submission.participantId}</strong>
          </span>
          <div className="flex gap-3">
            <button
              onClick={handleExportPdf}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileText className="w-4 h-4" /> Download PDF Report
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-100 transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
