import React, { useState } from 'react';
import { ReviewCase, ReviewCaseStatus } from './types';
import { TestBattery, BatterySession, User } from '../../types';
import { ArrowLeft, Check, X, AlertTriangle, FileText, Send, UserCheck, Shield } from 'lucide-react';

interface ReviewWorkspaceProps {
  reviewCase: ReviewCase;
  session?: BatterySession;
  battery?: TestBattery;
  currentUser: User;
  onBack: () => void;
  onUpdateCase: (updatedCase: ReviewCase) => void;
  onUpdateSession: (updatedSession: BatterySession) => void;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ReviewWorkspace({
  reviewCase,
  session,
  battery,
  currentUser,
  onBack,
  onUpdateCase,
  onUpdateSession,
  triggerNotification
}: ReviewWorkspaceProps) {
  const [justification, setJustification] = useState('');

  const handleAction = (action: string, newStatus: ReviewCaseStatus) => {
    if (!justification.trim() && action !== 'Approve') {
      triggerNotification('Please provide a justification for this action.', 'error');
      return;
    }

    const updatedCase: ReviewCase = {
      ...reviewCase,
      status: newStatus,
      assignedReviewerId: reviewCase.assignedReviewerId || currentUser?.id || 'admin',
      auditHistory: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString(),
          reviewerId: currentUser?.id || 'admin',
          action: action as any,
          justification
        },
        ...reviewCase.auditHistory
      ]
    };
    onUpdateCase(updatedCase);

    if (newStatus === 'resolved' && session) {
      onUpdateSession({
        ...session,
        status: 'completed'
      });
    }

    triggerNotification(`Case marked as ${newStatus} (${action})`);
    onBack();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-full transition">
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </button>
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">Review Workspace</h2>
          <p className="text-slate-500 text-sm">Case ID: {reviewCase.id}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Trigger Reasons</h3>
            <div className="space-y-3">
              {reviewCase.triggers.map((t, idx) => (
                <div key={idx} className="bg-rose-50 border border-rose-100 p-4 rounded-xl flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0" />
                  <div>
                    <h4 className="font-bold text-rose-800 text-sm">{t.reason}</h4>
                    <p className="text-rose-600 text-xs mt-1">Code: {t.code} • Component: {t.componentId}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2">Response Data</h3>
            {session && battery ? (
              <div className="space-y-4">
                {reviewCase.triggers.map(t => {
                  if (!t.componentId) return null;
                  const comp = battery.components.find(c => c.id === t.componentId);
                  const answers = session.answers[t.componentId];
                  return (
                    <div key={t.componentId} className="border border-slate-100 p-4 rounded-xl space-y-2">
                      <h4 className="font-bold text-sm">{comp?.title}</h4>
                      {answers ? (
                        <div className="text-sm bg-slate-50 p-3 rounded-lg font-mono">
                          {JSON.stringify(answers, null, 2)}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500">No response recorded.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Session or Battery data unavailable.</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-800">Action Panel</h3>
            <textarea
              placeholder="Enter justification or notes..."
              value={justification}
              onChange={e => setJustification(e.target.value)}
              className="w-full h-32 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="space-y-2">
              <button onClick={() => handleAction('approved', 'resolved')} className="w-full flex items-center justify-center gap-2 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition">
                <Check className="w-4 h-4" /> Approve Result
              </button>
              <button onClick={() => handleAction('score_overridden', 'resolved')} className="w-full flex items-center justify-center gap-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition">
                <FileText className="w-4 h-4" /> Override & Resolve
              </button>
              <button onClick={() => handleAction('question_config_issue', 'escalated')} className="w-full flex items-center justify-center gap-2 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-xl font-bold transition">
                <AlertTriangle className="w-4 h-4" /> Flag Config Issue
              </button>
              <button onClick={() => handleAction('sent_back', 'resolved')} className="w-full flex items-center justify-center gap-2 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-xl font-bold transition">
                <Send className="w-4 h-4" /> Send for Reprocessing
              </button>
              <button onClick={() => handleAction('escalated', 'escalated')} className="w-full flex items-center justify-center gap-2 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold transition">
                <Shield className="w-4 h-4" /> Escalate to Senior
              </button>
              <button onClick={() => handleAction('archived', 'archived')} className="w-full flex items-center justify-center gap-2 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl font-bold transition">
                <X className="w-4 h-4" /> Invalid / Archive
              </button>
            </div>
          </div>
          
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-800 text-sm">Audit History</h3>
            <div className="space-y-3">
              {reviewCase.auditHistory.map(log => (
                <div key={log.id} className="text-xs space-y-1">
                  <div className="flex justify-between text-slate-500">
                    <span className="font-bold">{log.reviewerId}</span>
                    <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                  </div>
                  <p className="text-slate-700">Action: <span className="font-bold capitalize">{log.action.replace('_', ' ')}</span></p>
                  {log.justification && <p className="text-slate-500 italic">"{log.justification}"</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
