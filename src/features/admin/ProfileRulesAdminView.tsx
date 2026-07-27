import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, Edit3, Trash2, Sliders, Layers, FileText, Check, AlertTriangle, Info, HelpCircle
} from 'lucide-react';
import { ProfileDomain, ProfileMetricOutput, InterpretationRule, Questionnaire } from '../../types';

interface ProfileRulesAdminViewProps {
  domains: ProfileDomain[];
  metrics: ProfileMetricOutput[];
  rules: InterpretationRule[];
  questionnaires: Questionnaire[];
  onSaveDomains: (domains: ProfileDomain[]) => void;
  onSaveMetrics: (metrics: ProfileMetricOutput[]) => void;
  onSaveRules: (rules: InterpretationRule[]) => void;
}

export function ProfileRulesAdminView({
  domains,
  metrics,
  rules,
  questionnaires,
  onSaveDomains,
  onSaveMetrics,
  onSaveRules
}: ProfileRulesAdminViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<'domains' | 'metrics' | 'rules'>('domains');

  // Editing states
  const [editingDomainId, setEditingDomainId] = useState<string | null>(null);
  const [domainForm, setDomainForm] = useState<Partial<ProfileDomain>>({});

  const [editingMetricId, setEditingMetricId] = useState<string | null>(null);
  const [metricForm, setMetricForm] = useState<Partial<ProfileMetricOutput>>({});

  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleForm, setRuleForm] = useState<Partial<InterpretationRule>>({});
  
  // Rule Domain Criteria helpers
  const [newCriteriaDomainId, setNewCriteriaDomainId] = useState('');
  const [newCriteriaMin, setNewCriteriaMin] = useState(0);
  const [newCriteriaMax, setNewCriteriaMax] = useState(100);

  // -------------------------------------------------------------
  // DOMAIN HANDLERS
  // -------------------------------------------------------------
  const handleStartAddDomain = () => {
    setEditingDomainId('new');
    setDomainForm({ id: 'dom-' + Date.now().toString(36), name: '', description: '' });
  };

  const handleStartEditDomain = (dom: ProfileDomain) => {
    setEditingDomainId(dom.id);
    setDomainForm({ ...dom });
  };

  const handleSaveDomain = () => {
    if (!domainForm.id || !domainForm.name) {
      alert('Domain ID and Name are required.');
      return;
    }
    let updated: ProfileDomain[];
    if (editingDomainId === 'new') {
      if (domains.some(d => d.id === domainForm.id)) {
        alert('Domain ID must be unique.');
        return;
      }
      updated = [...domains, domainForm as ProfileDomain];
    } else {
      updated = domains.map(d => d.id === editingDomainId ? (domainForm as ProfileDomain) : d);
    }
    onSaveDomains(updated);
    setEditingDomainId(null);
  };

  const handleDeleteDomain = (id: string) => {
    if (confirm('Are you sure you want to delete this Profile Domain? This will affect metrics configured with this domain.')) {
      onSaveDomains(domains.filter(d => d.id !== id));
    }
  };

  // -------------------------------------------------------------
  // METRIC HANDLERS
  // -------------------------------------------------------------
  const handleStartAddMetric = () => {
    setEditingMetricId('new');
    setMetricForm({
      id: 'm-' + Date.now().toString(36),
      name: '',
      sourceScaleId: questionnaires[0]?.id || '',
      sourceType: 'raw',
      normalizationMethod: 'min_max',
      scoreDirection: 'negative',
      domainId: domains[0]?.id || '',
      contributionWeight: 1.0,
      validityDays: 90,
      minimumCompletenessRequired: true,
      eligibleForOverall: true
    });
  };

  const handleStartEditMetric = (met: ProfileMetricOutput) => {
    setEditingMetricId(met.id);
    setMetricForm({ ...met });
  };

  const handleSaveMetric = () => {
    if (!metricForm.id || !metricForm.name || !metricForm.sourceScaleId || !metricForm.domainId) {
      alert('Metric ID, Name, Source Scale and Domain are required.');
      return;
    }
    let updated: ProfileMetricOutput[];
    if (editingMetricId === 'new') {
      if (metrics.some(m => m.id === metricForm.id)) {
        alert('Metric ID must be unique.');
        return;
      }
      updated = [...metrics, metricForm as ProfileMetricOutput];
    } else {
      updated = metrics.map(m => m.id === editingMetricId ? (metricForm as ProfileMetricOutput) : m);
    }
    onSaveMetrics(updated);
    setEditingMetricId(null);
  };

  const handleDeleteMetric = (id: string) => {
    if (confirm('Are you sure you want to delete this Profile Metric? It will no longer contribute to profile scores.')) {
      onSaveMetrics(metrics.filter(m => m.id !== id));
    }
  };

  // -------------------------------------------------------------
  // RULE HANDLERS
  // -------------------------------------------------------------
  const handleStartAddRule = () => {
    setEditingRuleId('new');
    setRuleForm({
      id: 'rule-' + Date.now().toString(36),
      name: '',
      priority: 1,
      domainCriteria: {},
      title: '',
      summary: '',
      message: '',
      strengths: '',
      challenges: '',
      nextSteps: ''
    });
  };

  const handleStartEditRule = (r: InterpretationRule) => {
    setEditingRuleId(r.id);
    setRuleForm({ ...r });
  };

  const handleSaveRule = () => {
    if (!ruleForm.id || !ruleForm.name || !ruleForm.title || !ruleForm.message) {
      alert('Rule ID, Name, Title, and Message are required.');
      return;
    }
    let updated: InterpretationRule[];
    if (editingRuleId === 'new') {
      if (rules.some(r => r.id === ruleForm.id)) {
        alert('Rule ID must be unique.');
        return;
      }
      updated = [...rules, ruleForm as InterpretationRule];
    } else {
      updated = rules.map(r => r.id === editingRuleId ? (ruleForm as InterpretationRule) : r);
    }
    onSaveRules(updated);
    setEditingRuleId(null);
  };

  const handleDeleteRule = (id: string) => {
    if (confirm('Are you sure you want to delete this Interpretation Rule?')) {
      onSaveRules(rules.filter(r => r.id !== id));
    }
  };

  const handleAddCriteria = () => {
    if (!newCriteriaDomainId) return;
    const currentCriteria = { ...(ruleForm.domainCriteria || {}) };
    currentCriteria[newCriteriaDomainId] = { min: newCriteriaMin, max: newCriteriaMax };
    setRuleForm({ ...ruleForm, domainCriteria: currentCriteria });
    setNewCriteriaDomainId('');
    setNewCriteriaMin(0);
    setNewCriteriaMax(100);
  };

  const handleRemoveCriteria = (domId: string) => {
    const currentCriteria = { ...(ruleForm.domainCriteria || {}) };
    delete currentCriteria[domId];
    setRuleForm({ ...ruleForm, domainCriteria: currentCriteria });
  };

  return (
    <div className="space-y-6">
      {/* Horizontal pill navigation */}
      <div className="flex border-b border-slate-200/60 pb-3 gap-2">
        <button
          onClick={() => { setActiveSubTab('domains'); setEditingDomainId(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'domains' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-4 h-4" />
          Profile Domains ({domains.length})
        </button>
        <button
          onClick={() => { setActiveSubTab('metrics'); setEditingMetricId(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'metrics' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Profile Metric Outputs ({metrics.length})
        </button>
        <button
          onClick={() => { setActiveSubTab('rules'); setEditingRuleId(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'rules' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          Interpretation Rules ({rules.length})
        </button>
      </div>

      {/* -------------------------------------------------------------
          SUB-TAB: DOMAINS
          ------------------------------------------------------------- */}
      {activeSubTab === 'domains' && (
        <div className="bg-white/50 border border-white/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-bold text-slate-800 text-base">Psychological Status Domains</h4>
              <p className="text-xs text-slate-400 mt-0.5">High-level categories that capture client well-being parameters.</p>
            </div>
            {!editingDomainId && (
              <button
                onClick={handleStartAddDomain}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition"
              >
                <Plus className="w-4 h-4" /> Add Domain
              </button>
            )}
          </div>

          {editingDomainId ? (
            <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-4">
              <h5 className="font-bold text-xs text-indigo-700 uppercase tracking-widest">
                {editingDomainId === 'new' ? 'New Profile Domain' : 'Edit Profile Domain'}
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Domain ID</label>
                  <input
                    type="text"
                    value={domainForm.id || ''}
                    disabled={editingDomainId !== 'new'}
                    onChange={e => setDomainForm({ ...domainForm, id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs disabled:bg-slate-100/50"
                    placeholder="e.g. dom-coping"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Domain Display Name</label>
                  <input
                    type="text"
                    value={domainForm.name || ''}
                    onChange={e => setDomainForm({ ...domainForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                    placeholder="e.g. Cognitive Coping & Focus"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description</label>
                <textarea
                  value={domainForm.description || ''}
                  onChange={e => setDomainForm({ ...domainForm, description: e.target.value })}
                  rows={2}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                  placeholder="Explain what specific aspects of psychological health are aggregated within this domain..."
                />
              </div>
              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={() => setEditingDomainId(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveDomain}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
                >
                  Save Domain
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {domains.map(dom => (
                <div key={dom.id} className="bg-slate-50/40 p-4 border border-slate-100/60 rounded-2xl flex justify-between items-center hover:bg-white/40 transition">
                  <div>
                    <h5 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                      <span>{dom.name}</span>
                      <span className="text-[10px] font-mono font-medium text-slate-400 px-1.5 py-0.5 bg-slate-100 border border-slate-200/60 rounded-md">{dom.id}</span>
                    </h5>
                    <p className="text-xs text-slate-500 mt-1">{dom.description}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handleStartEditDomain(dom)}
                      className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteDomain(dom.id)}
                      className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {domains.length === 0 && (
                <p className="text-center py-8 text-slate-400 text-xs">No profile domains configured yet.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------
          SUB-TAB: METRICS
          ------------------------------------------------------------- */}
      {activeSubTab === 'metrics' && (
        <div className="bg-white/50 border border-white/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-bold text-slate-800 text-base">Profile Metric Outputs</h4>
              <p className="text-xs text-slate-400 mt-0.5">Define which scale outputs map to which domain, with weights and normalization policies.</p>
            </div>
            {!editingMetricId && (
              <button
                onClick={handleStartAddMetric}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition"
              >
                <Plus className="w-4 h-4" /> Add Metric
              </button>
            )}
          </div>

          {editingMetricId ? (
            <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-4">
              <h5 className="font-bold text-xs text-indigo-700 uppercase tracking-widest">
                {editingMetricId === 'new' ? 'New Profile Metric' : 'Edit Profile Metric'}
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Metric ID</label>
                  <input
                    type="text"
                    value={metricForm.id || ''}
                    disabled={editingMetricId !== 'new'}
                    onChange={e => setMetricForm({ ...metricForm, id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs disabled:bg-slate-100/50"
                    placeholder="e.g. m-gad7"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Metric Display Name</label>
                  <input
                    type="text"
                    value={metricForm.name || ''}
                    onChange={e => setMetricForm({ ...metricForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                    placeholder="e.g. GAD-7 Anxiety Index"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Profile Domain Mapping</label>
                  <select
                    value={metricForm.domainId || ''}
                    onChange={e => setMetricForm({ ...metricForm, domainId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    {domains.map(dom => (
                      <option key={dom.id} value={dom.id}>{dom.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Source Scale</label>
                  <select
                    value={metricForm.sourceScaleId || ''}
                    onChange={e => setMetricForm({ ...metricForm, sourceScaleId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    {questionnaires.map(q => (
                      <option key={q.id} value={q.id}>{q.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Source Type</label>
                  <select
                    value={metricForm.sourceType || 'raw'}
                    onChange={e => setMetricForm({ ...metricForm, sourceType: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    <option value="raw">Raw Scale Score</option>
                    <option value="subscale">Subscale Specific Score</option>
                  </select>
                </div>
                {metricForm.sourceType === 'subscale' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Subscale ID</label>
                    <input
                      type="text"
                      value={metricForm.sourceSubscaleId || ''}
                      onChange={e => setMetricForm({ ...metricForm, sourceSubscaleId: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                      placeholder="e.g. anx-cognitive"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Normalization method</label>
                  <select
                    value={metricForm.normalizationMethod || 'min_max'}
                    onChange={e => setMetricForm({ ...metricForm, normalizationMethod: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    <option value="min_max">Min-Max Scaling</option>
                    <option value="already_normalized">No Normalization (Already 0-100)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Score direction</label>
                  <select
                    value={metricForm.scoreDirection || 'negative'}
                    onChange={e => setMetricForm({ ...metricForm, scoreDirection: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  >
                    <option value="positive">Positive (Higher is better psychological well-being)</option>
                    <option value="negative">Negative (Lower raw score is better, e.g. Anxiety)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Contribution weight</label>
                  <input
                    type="number"
                    step="0.1"
                    value={metricForm.contributionWeight ?? 1.0}
                    onChange={e => setMetricForm({ ...metricForm, contributionWeight: parseFloat(e.target.value) || 1.0 })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Validity window (Days)</label>
                  <input
                    type="number"
                    value={metricForm.validityDays ?? 90}
                    onChange={e => setMetricForm({ ...metricForm, validityDays: parseInt(e.target.value) || 90 })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    checked={metricForm.minimumCompletenessRequired !== false}
                    onChange={e => setMetricForm({ ...metricForm, minimumCompletenessRequired: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span className="text-xs font-semibold text-slate-600">Requires Completeness</span>
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    checked={metricForm.eligibleForOverall !== false}
                    onChange={e => setMetricForm({ ...metricForm, eligibleForOverall: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span className="text-xs font-semibold text-slate-600">Eligible for Overall Score</span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={() => setEditingMetricId(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveMetric}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
                >
                  Save Metric
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {metrics.map(met => {
                const dom = domains.find(d => d.id === met.domainId);
                const scale = questionnaires.find(q => q.id === met.sourceScaleId);
                return (
                  <div key={met.id} className="bg-slate-50/40 p-4 border border-slate-100/60 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-white/40 transition">
                    <div>
                      <h5 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 flex-wrap">
                        <span>{met.name}</span>
                        <span className="text-[10px] font-mono font-medium text-slate-400 px-1.5 py-0.5 bg-slate-100 border border-slate-200/60 rounded-md">{met.id}</span>
                        <span className="text-[10px] bg-indigo-50 border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                          {dom ? dom.name : met.domainId}
                        </span>
                      </h5>
                      <p className="text-xs text-slate-500 mt-1">
                        Source: <span className="font-semibold">{scale?.title || met.sourceScaleId}</span> ({met.sourceType === 'subscale' ? `Subscale: ${met.sourceSubscaleId}` : 'Raw Score'})
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                        <span>Weight: {met.contributionWeight}</span>
                        <span>•</span>
                        <span>Validity: {met.validityDays} days</span>
                        <span>•</span>
                        <span>Dir: {met.scoreDirection}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0 self-end md:self-center">
                      <button
                        onClick={() => handleStartEditMetric(met)}
                        className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteMetric(met.id)}
                        className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {metrics.length === 0 && (
                <p className="text-center py-8 text-slate-400 text-xs">No profile metrics configured yet.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* -------------------------------------------------------------
          SUB-TAB: INTERPRETATION RULES
          ------------------------------------------------------------- */}
      {activeSubTab === 'rules' && (
        <div className="bg-white/50 border border-white/60 backdrop-blur-xl rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="font-bold text-slate-800 text-base">Interpretation Rules</h4>
              <p className="text-xs text-slate-400 mt-0.5">Define logic rules to map client aggregate domain scores into deterministic, clinical-grade interpretative messages.</p>
            </div>
            {!editingRuleId && (
              <button
                onClick={handleStartAddRule}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition"
              >
                <Plus className="w-4 h-4" /> Add Rule
              </button>
            )}
          </div>

          {editingRuleId ? (
            <div className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 space-y-4">
              <h5 className="font-bold text-xs text-indigo-700 uppercase tracking-widest">
                {editingRuleId === 'new' ? 'New Interpretation Rule' : 'Edit Interpretation Rule'}
              </h5>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Rule ID</label>
                  <input
                    type="text"
                    value={ruleForm.id || ''}
                    disabled={editingRuleId !== 'new'}
                    onChange={e => setRuleForm({ ...ruleForm, id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs disabled:bg-slate-100/50"
                    placeholder="e.g. rule-severe"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Rule Identifier Name</label>
                  <input
                    type="text"
                    value={ruleForm.name || ''}
                    onChange={e => setRuleForm({ ...ruleForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                    placeholder="e.g. Severe Distress Alert"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Priority (Higher ties break first)</label>
                  <input
                    type="number"
                    value={ruleForm.priority ?? 1}
                    onChange={e => setRuleForm({ ...ruleForm, priority: parseInt(e.target.value) || 1 })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
              </div>

              {/* DOMAIN CRITERIA SELECTOR */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-3">
                <span className="font-bold text-xs text-slate-700 block">Domain Score Threshold Criteria</span>
                
                <div className="flex flex-wrap gap-2">
                  {Object.entries(ruleForm.domainCriteria || {}).map(([domId, range]) => {
                    const domName = domains.find(d => d.id === domId)?.name || domId;
                    const r = range as { min: number; max: number };
                    return (
                      <span key={domId} className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700">
                        <span className="font-bold text-slate-900">{domName}:</span> {r.min}-{r.max}
                        <button
                          type="button"
                          onClick={() => handleRemoveCriteria(domId)}
                          className="text-rose-500 hover:text-rose-700 font-bold ml-1"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                  {Object.keys(ruleForm.domainCriteria || {}).length === 0 && (
                    <span className="text-slate-400 text-xs italic">No domain threshold restrictions. This is a catch-all fallback rule.</span>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-slate-100 flex-wrap">
                  <select
                    value={newCriteriaDomainId}
                    onChange={e => setNewCriteriaDomainId(e.target.value)}
                    className="bg-white border border-slate-200 p-2 rounded-lg text-xs"
                  >
                    <option value="">-- Add Domain Requirement --</option>
                    {domains.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-slate-400">Min:</span>
                    <input
                      type="number"
                      value={newCriteriaMin}
                      onChange={e => setNewCriteriaMin(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
                      className="w-16 border border-slate-200 p-1 text-xs rounded"
                      min="0"
                      max="100"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-slate-400">Max:</span>
                    <input
                      type="number"
                      value={newCriteriaMax}
                      onChange={e => setNewCriteriaMax(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
                      className="w-16 border border-slate-200 p-1 text-xs rounded"
                      min="0"
                      max="100"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddCriteria}
                    className="bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs px-3 py-1.5 rounded-lg font-bold"
                  >
                    Add Criteria
                  </button>
                </div>
              </div>

              {/* OVERALL RANGE LIMITS */}
              <div className="bg-white p-4 rounded-xl border border-slate-200/60 space-y-3">
                <span className="font-bold text-xs text-slate-700 block">Overall Score Range Requirement (Optional)</span>
                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={!!ruleForm.overallRange}
                      onChange={e => {
                        if (e.target.checked) {
                          setRuleForm({ ...ruleForm, overallRange: { min: 0, max: 100 } });
                        } else {
                          const updated = { ...ruleForm };
                          delete updated.overallRange;
                          setRuleForm(updated);
                        }
                      }}
                      className="w-4 h-4 rounded text-indigo-600"
                    />
                    <span>Limit by overall consolidated score</span>
                  </label>
                  {ruleForm.overallRange && (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <span className="text-slate-400">Min:</span>
                        <input
                          type="number"
                          value={ruleForm.overallRange.min}
                          onChange={e => setRuleForm({
                            ...ruleForm,
                            overallRange: { ...ruleForm.overallRange!, min: Math.max(0, parseInt(e.target.value) || 0) }
                          })}
                          className="w-16 border border-slate-200 p-1 text-xs rounded"
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-slate-400">Max:</span>
                        <input
                          type="number"
                          value={ruleForm.overallRange.max}
                          onChange={e => setRuleForm({
                            ...ruleForm,
                            overallRange: { ...ruleForm.overallRange!, max: Math.max(0, parseInt(e.target.value) || 0) }
                          })}
                          className="w-16 border border-slate-200 p-1 text-xs rounded"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* CLINICAL COPY EDITING */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Interpretation Display Title</label>
                    <input
                      type="text"
                      value={ruleForm.title || ''}
                      onChange={e => setRuleForm({ ...ruleForm, title: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                      placeholder="e.g. Adaptive Coping Profile"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Executive Summary</label>
                    <input
                      type="text"
                      value={ruleForm.summary || ''}
                      onChange={e => setRuleForm({ ...ruleForm, summary: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium"
                      placeholder="e.g. Robust resilience reserves paired with moderate stress levels."
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Detailed Interpretation Narrative Message</label>
                  <textarea
                    value={ruleForm.message || ''}
                    onChange={e => setRuleForm({ ...ruleForm, message: e.target.value })}
                    rows={3}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed"
                    placeholder="Enter clinical message explaining the interaction of metrics, coping capabilities, and symptoms..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Key Strengths</label>
                    <textarea
                      value={ruleForm.strengths || ''}
                      onChange={e => setRuleForm({ ...ruleForm, strengths: e.target.value })}
                      rows={2}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed"
                      placeholder="e.g. Excellent cognitive reframing, high stress recovery baseline..."
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Active Challenges</label>
                    <textarea
                      value={ruleForm.challenges || ''}
                      onChange={e => setRuleForm({ ...ruleForm, challenges: e.target.value })}
                      rows={2}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed"
                      placeholder="e.g. Prone to over-intellectualizing emotional discomfort under intense workload..."
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Recommended Next Steps</label>
                    <textarea
                      value={ruleForm.nextSteps || ''}
                      onChange={e => setRuleForm({ ...ruleForm, nextSteps: e.target.value })}
                      rows={2}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs leading-relaxed"
                      placeholder="e.g. Establish a routine for brief mindfulness breathing before transition periods..."
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={() => setEditingRuleId(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveRule}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
                >
                  Save Interpretation Rule
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {rules.map(rule => (
                <div key={rule.id} className="bg-slate-50/40 p-4 border border-slate-100/60 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-white/40 transition">
                  <div className="space-y-1">
                    <h5 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 flex-wrap">
                      <span>{rule.name}</span>
                      <span className="text-[10px] font-mono font-medium text-slate-400 px-1.5 py-0.5 bg-slate-100 border border-slate-200/60 rounded-md">{rule.id}</span>
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-bold">
                        Priority: {rule.priority}
                      </span>
                    </h5>
                    <p className="text-xs font-semibold text-indigo-700">{rule.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{rule.summary}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {Object.entries(rule.domainCriteria).map(([domId, range]) => {
                        const domName = domains.find(d => d.id === domId)?.name || domId;
                        return (
                          <span key={domId} className="text-[10px] bg-slate-100 border border-slate-200/50 rounded-md px-1.5 py-0.5 text-slate-600 font-semibold">
                            {domName}: {range.min}-{range.max}
                          </span>
                        );
                      })}
                      {rule.overallRange && (
                        <span className="text-[10px] bg-sky-50 border border-sky-100 rounded-md px-1.5 py-0.5 text-sky-700 font-bold">
                          Consolidated Overall: {rule.overallRange.min}-{rule.overallRange.max}
                        </span>
                      )}
                      {Object.keys(rule.domainCriteria).length === 0 && !rule.overallRange && (
                        <span className="text-[10px] bg-amber-50 border border-amber-100 text-amber-800 rounded-md px-1.5 py-0.5 font-bold">
                          Catch-all Fallback Rule
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 self-end md:self-center">
                    <button
                      onClick={() => handleStartEditRule(rule)}
                      className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteRule(rule.id)}
                      className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
              {rules.length === 0 && (
                <p className="text-center py-8 text-slate-400 text-xs">No interpretation rules configured yet.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
