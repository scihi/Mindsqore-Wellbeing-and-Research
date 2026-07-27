import React, { useState, useMemo } from 'react';
import { 
  ClipboardList, 
  BookOpen, 
  Settings, 
  Users, 
  Sliders, 
  HelpCircle, 
  Search, 
  Layers, 
  History, 
  CheckCircle, 
  ShieldAlert,
  GraduationCap
} from 'lucide-react';
import { 
  NormTarget, 
  CandidateSource, 
  CompatibilityReview, 
  NormDefinition, 
  CrowdEligibilityRules, 
  CrowdReferenceVersion, 
  NormSelectionPolicy 
} from './normsTypes';
import { Questionnaire, CompositeAssessment, TestBattery, SessionResult, BatterySession } from '../../../types';
import { normsDb, getNormTargets } from './normsDatabase';
import { NormCoverageAudit } from './NormCoverageAudit';
import { NormResearchWorkspace } from './NormResearchWorkspace';
import { NormEditor } from './NormEditor';
import { CrowdReferenceManager } from './CrowdReferenceManager';
import { NormComparisonSandbox } from './NormComparisonSandbox';

interface NormManagementDashboardProps {
  questionnaires: Questionnaire[];
  composites: CompositeAssessment[];
  batteries: TestBattery[];
  allQuestionnaireSessions: SessionResult[];
  allBatterySessions: BatterySession[];
  onLogAdminAction: (user: string, action: string, details: string) => void;
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;
  currentUser: any;
}

export function NormManagementDashboard({
  questionnaires,
  composites,
  batteries,
  allQuestionnaireSessions,
  allBatterySessions,
  onLogAdminAction,
  triggerNotification,
  currentUser
}: NormManagementDashboardProps) {
  
  // 1. Gather all targets from the repository dynamically
  const targets = useMemo(() => {
    return getNormTargets(questionnaires, composites, batteries);
  }, [questionnaires, composites, batteries]);

  // 2. Local Database / State management loaded from localStorage
  const [sources, setSources] = useState<CandidateSource[]>(() => normsDb.getSources());
  const [reviews, setReviews] = useState<CompatibilityReview[]>(() => normsDb.getReviews());
  const [definitions, setDefinitions] = useState<NormDefinition[]>(() => normsDb.getDefinitions());
  const [eligibilityRules, setEligibilityRules] = useState<CrowdEligibilityRules[]>(() => normsDb.getEligibilityRules());
  const [crowdVersions, setCrowdVersions] = useState<CrowdReferenceVersion[]>(() => normsDb.getCrowdVersions());
  const [policies, setPolicies] = useState<NormSelectionPolicy[]>(() => normsDb.getPolicies());
  const [audits, setAudits] = useState(() => normsDb.getAudits());

  // Navigation states
  const [activeSubTab, setActiveSubTab] = useState<'audit' | 'research' | 'registry' | 'crowd' | 'sandbox' | 'history'>('audit');
  const [selectedTarget, setSelectedTarget] = useState<NormTarget | null>(null);
  const [isEditingNorm, setIsEditingNorm] = useState(false);

  // Sync helpers
  const handleAddSource = (newSource: CandidateSource) => {
    const updated = [newSource, ...sources];
    setSources(updated);
    normsDb.saveSources(updated);
    
    // Log audit
    const details = `Registered new candidate research source "${newSource.title}" N=${newSource.sampleSize}`;
    normsDb.logEvent(currentUser?.username || 'admin', 'REGISTER_RESEARCH', newSource.id, 'source', details);
    onLogAdminAction(currentUser?.username || 'admin', 'REGISTER_RESEARCH', details);
    setAudits(normsDb.getAudits());
    triggerNotification('Candidate research source registered successfully.', 'success');
  };

  const handleAddReview = (reviewData: { sourceId: string; targetId: string; targetType: any; level: any; notes: string; approved: boolean }) => {
    const newReview: CompatibilityReview = {
      id: `rev-${Date.now()}`,
      sourceId: reviewData.sourceId,
      targetId: reviewData.targetId,
      targetType: reviewData.targetType,
      reviewer: currentUser?.username || 'admin',
      reviewedAt: new Date().toISOString(),
      level: reviewData.level,
      notes: reviewData.notes,
      approvedForNormCreation: reviewData.approved
    };

    const updated = [newReview, ...reviews];
    setReviews(updated);
    normsDb.saveReviews(updated);

    // If approved, pre-create selection policy if none exists
    const hasPolicy = policies.some(p => p.targetId === reviewData.targetId);
    if (reviewData.approved && !hasPolicy) {
      const newPolicy: NormSelectionPolicy = {
        id: reviewData.targetId,
        targetId: reviewData.targetId,
        targetType: reviewData.targetType,
        priorityOrder: ['external_research', 'crowd_reference'],
        fallbackToRawOnly: true
      };
      const updatedPolicies = [...policies, newPolicy];
      setPolicies(updatedPolicies);
      normsDb.savePolicies(updatedPolicies);
    }

    const sourceTitle = sources.find(s => s.id === reviewData.sourceId)?.title || reviewData.sourceId;
    const details = `Performed compatibility review of "${sourceTitle}" against target "${reviewData.targetId}". Outcome: ${reviewData.level} (${reviewData.approved ? 'APPROVED' : 'REJECTED'})`;
    normsDb.logEvent(currentUser?.username || 'admin', 'COMPATIBILITY_REVIEW', reviewData.targetId, reviewData.targetType, details);
    onLogAdminAction(currentUser?.username || 'admin', 'COMPATIBILITY_REVIEW', details);
    setAudits(normsDb.getAudits());
    triggerNotification('Compatibility review committed.', 'success');
  };

  const handleSaveNorm = (norm: NormDefinition) => {
    // Check if modifying or creating
    const index = definitions.findIndex(d => d.id === norm.id);
    let updated: NormDefinition[] = [];
    let action = 'CREATE_NORM';
    let details = '';

    if (index >= 0) {
      updated = [...definitions];
      // Archive old active version if there is any
      updated.forEach(d => {
        if (d.targetId === norm.targetId && d.id !== norm.id) {
          d.active = false; // deactivate former norms
        }
      });
      updated[index] = norm;
      action = 'REVISE_NORM';
      details = `Revised normative table definition "${norm.name}" to version ${norm.version}`;
    } else {
      updated = [norm, ...definitions];
      // Deactivate others for same target
      updated.forEach(d => {
        if (d.targetId === norm.targetId && d.id !== norm.id) {
          d.active = false;
        }
      });
      details = `Created new normative table definition "${norm.name}" (Version 1)`;
    }

    setDefinitions(updated);
    normsDb.saveDefinitions(updated);
    setIsEditingNorm(false);

    normsDb.logEvent(currentUser?.username || 'admin', action, norm.targetId, norm.targetType, details);
    onLogAdminAction(currentUser?.username || 'admin', action, details);
    setAudits(normsDb.getAudits());
    triggerNotification('Normative definition authorized and active.', 'success');
  };

  const handleSaveEligibilityRules = (rules: CrowdEligibilityRules) => {
    const existingIndex = eligibilityRules.findIndex(r => r.id === rules.id || r.targetId === rules.targetId);
    let updated: CrowdEligibilityRules[] = [];
    if (existingIndex >= 0) {
      updated = [...eligibilityRules];
      updated[existingIndex] = rules;
    } else {
      updated = [rules, ...eligibilityRules];
    }

    setEligibilityRules(updated);
    normsDb.saveEligibilityRules(updated);

    const details = `Updated Crowd eligibility criteria for target "${rules.targetId}" (Min N=${rules.minSampleSize})`;
    normsDb.logEvent(currentUser?.username || 'admin', 'UPDATE_CROWD_RULES', rules.targetId, rules.targetType, details);
    onLogAdminAction(currentUser?.username || 'admin', 'UPDATE_CROWD_RULES', details);
    setAudits(normsDb.getAudits());
  };

  const handlePublishCrowdVersion = (version: CrowdReferenceVersion) => {
    // 1. Add version to versions list
    const updatedVersions = [version, ...crowdVersions];
    // Deactivate previous active crowd versions for same target
    updatedVersions.forEach(v => {
      if (v.targetId === version.targetId && v.id !== version.id) {
        v.status = 'Superseded';
      }
    });
    setCrowdVersions(updatedVersions);
    normsDb.saveCrowdVersions(updatedVersions);

    // 2. Auto-create/validate selection policy for crowd references
    const hasPolicy = policies.some(p => p.targetId === version.targetId);
    if (!hasPolicy) {
      const newPolicy: NormSelectionPolicy = {
        id: version.targetId,
        targetId: version.targetId,
        targetType: version.targetType,
        priorityOrder: ['external_research', 'crowd_reference'],
        fallbackToRawOnly: true
      };
      const updatedPolicies = [...policies, newPolicy];
      setPolicies(updatedPolicies);
      normsDb.savePolicies(updatedPolicies);
    }

    const details = `Published new dynamic Crowd Reference v${version.versionNumber} for target "${version.targetId}" (Cohort Sample Size N=${version.eligibleSampleSize})`;
    normsDb.logEvent(currentUser?.username || 'admin', 'PUBLISH_CROWD_VERSION', version.targetId, version.targetType, details);
    onLogAdminAction(currentUser?.username || 'admin', 'PUBLISH_CROWD_VERSION', details);
    setAudits(normsDb.getAudits());
    triggerNotification(`Published Crowd Reference v${version.versionNumber}!`, 'success');
  };

  // Helper: Find active norm definition and active crowd reference for target
  const activeNorm = selectedTarget ? definitions.find(d => d.targetId === selectedTarget.id && d.active) : null;
  const activeCrowdRules = selectedTarget ? eligibilityRules.find(r => r.targetId === selectedTarget.id) : null;

  return (
    <div className="bg-slate-50/40 border border-slate-200/55 rounded-3xl p-6 shadow-inner text-slate-800">
      
      {/* TITLE BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 pb-5 mb-6">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 font-extrabold text-sm uppercase tracking-wider">
            <GraduationCap className="w-5 h-5 text-indigo-500" />
            <span>Standardization Center</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-1.5">Norms Control Center</h2>
          <p className="text-slate-400 text-xs mt-1">
            Standardize raw outcomes using scientific external benchmarks and dynamic participant pool curves.
          </p>
        </div>

        {selectedTarget && (
          <div className="bg-white px-4 py-2 border border-slate-200 rounded-2xl flex items-center gap-3 shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            <div className="text-xs">
              <span className="text-[9px] text-slate-400 font-bold uppercase block">Scoping Target</span>
              <span className="text-slate-800 font-bold leading-none">{selectedTarget.name}</span>
            </div>
            <button
              onClick={() => setSelectedTarget(null)}
              className="text-xs text-slate-400 hover:text-slate-600 font-bold ml-2 cursor-pointer"
            >
              ✕ Clear
            </button>
          </div>
        )}
      </div>

      {/* ADMIN LEVEL SUB-TABS */}
      <div className="flex border-b border-slate-200 mb-6 overflow-x-auto scrollbar-none gap-1 bg-slate-100/50 p-1 rounded-2xl border border-slate-200/20">
        <button
          onClick={() => { setActiveSubTab('audit'); setIsEditingNorm(false); }}
          className={`px-4 py-2 rounded-xl font-bold text-xs tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'audit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          Coverage Audit
        </button>
        <button
          onClick={() => { setActiveSubTab('research'); setIsEditingNorm(false); }}
          className={`px-4 py-2 rounded-xl font-bold text-xs tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'research' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Research Workspace
        </button>
        <button
          onClick={() => { 
            if (!selectedTarget) {
              alert('Please select a target scale or subtest in the Coverage Audit first!');
              return;
            }
            setActiveSubTab('registry'); 
            setIsEditingNorm(false); 
          }}
          className={`px-4 py-2 rounded-xl font-bold text-xs tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'registry' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Settings className="w-4 h-4" />
          Norm Registry
        </button>
        <button
          onClick={() => { 
            if (!selectedTarget) {
              alert('Please select a target scale or subtest in the Coverage Audit first!');
              return;
            }
            setActiveSubTab('crowd'); 
            setIsEditingNorm(false); 
          }}
          className={`px-4 py-2 rounded-xl font-bold text-xs tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'crowd' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Users className="w-4 h-4" />
          Crowd References
        </button>
        <button
          onClick={() => { 
            if (!selectedTarget) {
              alert('Please select a target scale or subtest in the Coverage Audit first!');
              return;
            }
            setActiveSubTab('sandbox'); 
            setIsEditingNorm(false); 
          }}
          className={`px-4 py-2 rounded-xl font-bold text-xs tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'sandbox' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Layers className="w-4 h-4" />
          Score Sandbox
        </button>
        <button
          onClick={() => { setActiveSubTab('history'); setIsEditingNorm(false); }}
          className={`px-4 py-2 rounded-xl font-bold text-xs tracking-wider transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'history' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <History className="w-4 h-4" />
          Audited Calibration Logs
        </button>
      </div>

      {/* CORE SUB-VIEW MOUNT ROUTING */}
      <div className="space-y-6">
        
        {/* SUBTAB: COVERAGE AUDIT */}
        {activeSubTab === 'audit' && (
          <NormCoverageAudit
            targets={targets}
            definitions={definitions}
            policies={policies}
            onSelectTarget={(target) => {
              setSelectedTarget(target);
              setActiveSubTab('registry'); // auto-navigate to registry on select
            }}
          />
        )}

        {/* SUBTAB: RESEARCH WORKSPACE */}
        {activeSubTab === 'research' && (
          <NormResearchWorkspace
            sources={sources}
            targets={targets}
            onAddSource={handleAddSource}
            onAddReview={handleAddReview}
            currentUser={currentUser}
          />
        )}

        {/* SUBTAB: NORM REGISTRY & FORM EDITOR */}
        {activeSubTab === 'registry' && selectedTarget && (
          isEditingNorm ? (
            <NormEditor
              target={selectedTarget}
              existingNorm={activeNorm}
              onSave={handleSaveNorm}
              onCancel={() => setIsEditingNorm(false)}
            />
          ) : (
            <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm text-left space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">Active Normative Lookup</span>
                  <h3 className="font-extrabold text-slate-900 text-lg leading-tight mt-1">Registry Definition for {selectedTarget.name}</h3>
                </div>
                <button
                  onClick={() => setIsEditingNorm(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow transition cursor-pointer"
                >
                  {activeNorm ? 'Revise Active Norm Table' : 'Create Normative Table'}
                </button>
              </div>

              {activeNorm ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-medium">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[10px]">Title</span>
                      <span className="text-slate-800 font-bold block mt-0.5">{activeNorm.name}</span>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[10px]">Reference Metric</span>
                      <span className="text-slate-800 font-bold block mt-0.5 uppercase">{activeNorm.normType.replace('_', ' ')}</span>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <span className="text-slate-400 block text-[10px]">Version</span>
                      <span className="text-slate-800 font-bold block mt-0.5">v{activeNorm.version} (Active / Published)</span>
                    </div>
                  </div>

                  <div className="text-xs">
                    <h4 className="font-bold text-slate-700 mb-1.5 uppercase tracking-wider text-[9px]">Conversion Rows</h4>
                    <div className="max-h-60 overflow-y-auto border border-slate-200/50 rounded-xl">
                      <table className="w-full text-left font-mono">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[9px] font-bold">
                            <th className="py-2 px-4 text-center">Raw Score</th>
                            <th className="py-2 px-4">Standard Value</th>
                            <th className="py-2 px-4">Confidence Limits</th>
                            <th className="py-2 px-4">Inferred Diagnostic Label</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                          {activeNorm.rows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/30">
                              <td className="py-1.5 px-4 text-center font-bold">{row.rawScore}</td>
                              <td className="py-1.5 px-4 font-extrabold text-indigo-600">{row.normValue}</td>
                              <td className="py-1.5 px-4 text-slate-500">
                                {row.confidenceMin !== undefined && row.confidenceMax !== undefined 
                                  ? `[${row.confidenceMin} to ${row.confidenceMax}]` 
                                  : 'N/A'}
                              </td>
                              <td className="py-1.5 px-4 font-sans font-medium">{row.interpretationLabel || 'None'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-10 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-400">
                  <p className="text-xs">No active normative reference registered in the library for this target output.</p>
                  <p className="text-[10px] text-slate-400 mt-1">To establish percentiles or standard scores, click "Create Normative Table" above.</p>
                </div>
              )}
            </div>
          )
        )}

        {/* SUBTAB: CROWD REFERENCES SYSTEM */}
        {activeSubTab === 'crowd' && selectedTarget && (
          <CrowdReferenceManager
            target={selectedTarget}
            existingRules={activeCrowdRules}
            existingVersions={crowdVersions}
            allQuestionnaireSessions={allQuestionnaireSessions}
            allBatterySessions={allBatterySessions}
            onSaveRules={handleSaveEligibilityRules}
            onPublishVersion={handlePublishCrowdVersion}
          />
        )}

        {/* SUBTAB: PSYCHOMETRIC SANDBOX COMPASS */}
        {activeSubTab === 'sandbox' && selectedTarget && (
          <NormComparisonSandbox
            target={selectedTarget}
            definitions={definitions}
            crowdVersions={crowdVersions}
          />
        )}

        {/* SUBTAB: HISTORY LOGS */}
        {activeSubTab === 'history' && (
          <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm text-left">
            <h3 className="font-extrabold text-slate-900 text-base mb-4">Standardization Audit Trail & Calibration Log</h3>
            
            <div className="overflow-x-auto rounded-2xl border border-slate-200/50">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[9px] font-bold">
                    <th className="py-3 px-6">Timestamp</th>
                    <th className="py-3 px-6">User</th>
                    <th className="py-3 px-6">Action Flag</th>
                    <th className="py-3 px-6">Target Component</th>
                    <th className="py-3 px-6">Audit Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-600">
                  {audits.map(event => (
                    <tr key={event.id} className="hover:bg-slate-50/40">
                      <td className="py-3.5 px-6 whitespace-nowrap text-[11px] font-mono text-slate-400">
                        {new Date(event.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-6 font-bold text-slate-800">{event.user}</td>
                      <td className="py-3.5 px-6 font-mono font-bold text-indigo-600 text-[10px] uppercase tracking-wider">{event.action}</td>
                      <td className="py-3.5 px-6 font-mono text-[10px]">{event.targetId}</td>
                      <td className="py-3.5 px-6 text-slate-500 font-sans max-w-md truncate" title={event.details}>{event.details}</td>
                    </tr>
                  ))}
                  {audits.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-slate-400">
                        Audit trail is currently empty. Activities will be recorded automatically upon calibration changes.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SUBTAB FALLBACK WARNING */}
        {!selectedTarget && ['registry', 'crowd', 'sandbox'].includes(activeSubTab) && (
          <div className="bg-slate-50 border border-slate-200/60 rounded-3xl p-10 flex flex-col items-center justify-center text-center text-slate-400">
            <ClipboardList className="w-12 h-12 text-slate-300 mb-3" />
            <h4 className="font-bold text-slate-600">No Target Selected</h4>
            <p className="text-xs max-w-sm mt-1 leading-normal">
              Please go to the "Coverage Audit" tab first and select an assessment output (e.g. GAD-7) to load its registry or calculate crowd-referenced curves.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
