import { getBatterySnapshot } from '../../services/batteryEngine';
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, CheckCircle, Clock, AlertTriangle, AlertCircle, FileText, Settings, Database, Activity, RefreshCw } from 'lucide-react';
import { ReviewCase, ReviewCaseStatus } from './types';
import { TestBattery, BatterySession, User } from '../../types';
import { ReviewWorkspace } from './ReviewWorkspace';
import { Diagnostics } from './Diagnostics';

interface HumanOversightCenterProps {
  reviewCases: ReviewCase[];
  batteries: TestBattery[];
  sessions: BatterySession[];
  currentUser: User;
  onUpdateCase: (updatedCase: ReviewCase) => void;
  onAddReviewCases: (cases: ReviewCase[]) => void;
  onUpdateSession: (updatedSession: BatterySession) => void;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type TabType = 'all' | 'new' | 'unassigned' | 'assigned_to_me' | 'low_confidence' | 'question_review' | 'open_ended' | 'scoring_failures' | 'invalid_responses' | 'conflicting' | 'norm_failures' | 'quality_audits' | 'mandatory' | 'processing_failures' | 'escalated' | 'resolved' | 'archived';

export function HumanOversightCenter({
  reviewCases,
  batteries,
  sessions,
  currentUser,
  onUpdateCase,
  onAddReviewCases,
  onUpdateSession,
  triggerNotification
}: HumanOversightCenterProps) {
  const [activeTab, setActiveTab] = useState<TabType>('new');
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const selectedCase = useMemo(() => reviewCases.find(c => c.id === selectedCaseId), [reviewCases, selectedCaseId]);

  const filteredCases = useMemo(() => {
    return reviewCases.filter(c => {
      if (activeTab === 'all') return c.status !== 'archived' && c.status !== 'resolved';
      if (activeTab === 'new') return c.status === 'new';
      if (activeTab === 'unassigned') return c.status === 'unassigned' || c.status === 'new';
      if (activeTab === 'assigned_to_me') return c.assignedReviewerId === currentUser?.id && c.status !== 'resolved' && c.status !== 'archived';
      if (activeTab === 'low_confidence') return c.triggers.some(t => t.code === 'LOW_CONFIDENCE');
      if (activeTab === 'question_review') return c.triggers.some(t => t.code === 'Q_ALWAYS' || t.code === 'COMP_ALWAYS');
      if (activeTab === 'open_ended') return c.triggers.some(t => t.code === 'OPEN_ENDED');
      if (activeTab === 'scoring_failures') return c.triggers.some(t => t.code === 'SCORING_PENDING' || t.code === 'SCORING_FAILED');
      if (activeTab === 'invalid_responses') return c.triggers.some(t => t.code === 'INVALID_RESPONSE');
      if (activeTab === 'conflicting') return c.triggers.some(t => t.code === 'CONFLICTING_EVAL');
      if (activeTab === 'norm_failures') return c.triggers.some(t => t.code === 'NORM_FAILURE');
      if (activeTab === 'quality_audits') return c.triggers.some(t => t.code === 'QUALITY_AUDIT');
      if (activeTab === 'mandatory') return c.triggers.some(t => t.code === 'MANDATORY_APPROVAL');
      if (activeTab === 'processing_failures') return c.triggers.some(t => t.code === 'PROCESSING_FAILURE');
      if (activeTab === 'escalated') return c.status === 'escalated';
      if (activeTab === 'resolved') return c.status === 'resolved';
      if (activeTab === 'archived') return c.status === 'archived';
      return true;
    });
  }, [reviewCases, activeTab, currentUser?.id]);

  const getCount = (tab: TabType) => {
    return reviewCases.filter(c => {
      if (tab === 'all') return c.status !== 'archived' && c.status !== 'resolved';
      if (tab === 'new') return c.status === 'new';
      if (tab === 'unassigned') return c.status === 'unassigned' || c.status === 'new';
      if (tab === 'assigned_to_me') return c.assignedReviewerId === currentUser?.id && c.status !== 'resolved' && c.status !== 'archived';
      if (tab === 'low_confidence') return c.triggers.some(t => t.code === 'LOW_CONFIDENCE');
      if (tab === 'question_review') return c.triggers.some(t => t.code === 'Q_ALWAYS' || t.code === 'COMP_ALWAYS');
      if (tab === 'open_ended') return c.triggers.some(t => t.code === 'OPEN_ENDED');
      if (tab === 'scoring_failures') return c.triggers.some(t => t.code === 'SCORING_PENDING' || t.code === 'SCORING_FAILED');
      if (tab === 'invalid_responses') return c.triggers.some(t => t.code === 'INVALID_RESPONSE');
      if (tab === 'conflicting') return c.triggers.some(t => t.code === 'CONFLICTING_EVAL');
      if (tab === 'norm_failures') return c.triggers.some(t => t.code === 'NORM_FAILURE');
      if (tab === 'quality_audits') return c.triggers.some(t => t.code === 'QUALITY_AUDIT');
      if (tab === 'mandatory') return c.triggers.some(t => t.code === 'MANDATORY_APPROVAL');
      if (tab === 'processing_failures') return c.triggers.some(t => t.code === 'PROCESSING_FAILURE');
      if (tab === 'escalated') return c.status === 'escalated';
      if (tab === 'resolved') return c.status === 'resolved';
      if (tab === 'archived') return c.status === 'archived';
      return true;
    }).length;
  };

  const tabs: { id: TabType; label: string; icon: any }[] = [
    { id: 'all', label: 'All Open', icon: Activity },
    { id: 'new', label: 'New', icon: AlertCircle },
    { id: 'unassigned', label: 'Unassigned', icon: Clock },
    { id: 'assigned_to_me', label: 'Assigned to Me', icon: CheckCircle },
    { id: 'open_ended', label: 'Open-Ended', icon: FileText },
    { id: 'scoring_failures', label: 'Scoring Failures', icon: AlertTriangle },
    { id: 'question_review', label: 'Question Review', icon: ShieldAlert },
    { id: 'resolved', label: 'Resolved', icon: CheckCircle },
  ];

  if (selectedCase && selectedCaseId) {
    const session = sessions.find(s => s.id === selectedCase.sessionId);
    const battery = getBatterySnapshot(selectedCase.batteryId, selectedCase.batteryVersion);
    
    return (
      <ReviewWorkspace
        reviewCase={selectedCase}
        session={session}
        battery={battery}
        currentUser={currentUser}
        onBack={() => setSelectedCaseId(null)}
        onUpdateCase={onUpdateCase}
        onUpdateSession={onUpdateSession}
        triggerNotification={triggerNotification}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">Human Oversight Center</h2>
          <p className="text-slate-500 text-sm">Review cases requiring human intervention or adjudication.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setShowDiagnostics(true)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-xl transition"
          >
            <RefreshCw className="w-4 h-4" />
            Diagnostics & Reconciliation
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        <div className="w-64 flex-shrink-0 space-y-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition ${
                activeTab === tab.id 
                  ? 'bg-indigo-50 text-indigo-700' 
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-indigo-500' : 'text-slate-400'}`} />
                {tab.label}
              </div>
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === tab.id ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
              }`}>
                {getCount(tab.id)}
              </span>
            </button>
          ))}
        </div>

        <div className="flex-1 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
            <h3 className="font-bold text-slate-700 capitalize">{activeTab.replace(/_/g, ' ')} Cases</h3>
          </div>
          
          <div className="divide-y divide-slate-100">
            {filteredCases.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <ShieldAlert className="w-8 h-8 mx-auto opacity-20" />
                <p>No cases found in this queue.</p>
              </div>
            ) : (
              filteredCases.map(c => {
                const b = getBatterySnapshot(c.batteryId, c.batteryVersion);
                return (
                  <div key={c.id} className="p-4 hover:bg-slate-50 transition flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-xs font-bold px-2 py-1 bg-amber-100 text-amber-700 rounded-md">
                          {c.priority.toUpperCase()}
                        </span>
                        <h4 className="font-bold text-slate-800">{b?.title || 'Unknown Battery'}</h4>
                        <span className="text-xs text-slate-400">ID: {c.id.substring(0, 12)}</span>
                      </div>
                      <p className="text-sm text-slate-600">
                        {c.triggers.map(t => t.reason).join(', ')}
                      </p>
                      <p className="text-xs text-slate-400 mt-2">
                        Created: {new Date(c.createdAt).toLocaleString()} • Status: {c.status}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedCaseId(c.id)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl transition"
                    >
                      Open Workspace
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {showDiagnostics && (
        <Diagnostics
          sessions={sessions}
          batteries={batteries}
          reviewCases={reviewCases}
          onReconcile={(newCases) => {
            onAddReviewCases(newCases);
            setShowDiagnostics(false);
            triggerNotification(`Reconciled and created ${newCases.length} new cases.`, 'success');
          }}
          onClose={() => setShowDiagnostics(false)}
        />
      )}
    </div>
  );
}
