import { GeminiChatbox } from '../../../components/chat/GeminiChatbox';
import React, { useState, useEffect } from 'react';
import { DatasetVisualizer } from '../../../components/research/DatasetVisualizer';
import { 
  Database, Search, Filter, RefreshCw, Eye, Info, Variable, Check, 
  Trash2, Plus, Edit3, ArrowRight, CheckCircle2, AlertTriangle, Play,
  Download, FileSpreadsheet, FileJson, FileText, ChevronLeft, ChevronRight,
  ShieldAlert, Settings, Calendar, HelpCircle, Lock, Copy, ExternalLink, Sparkles,
  BarChart2, Calculator
} from 'lucide-react';
import { datasetService } from '../../../services/researchBackend';
import { googleWorkspaceService } from '../../../lib/googleWorkspace';
import { ConfirmDialog, LoadingScreen, EmptyState, PromptDialog } from '../../../components/research/CoherenceUI';
import { PublishingWindow } from '../../../components/research/PublishingWindow';
import { ApaPreprintModal } from '../../../components/research/ApaPreprintModal';
import { ParticipantRecordModal } from '../../../components/research/ParticipantRecordModal';
import { exportDetailedResearchDatasetPdf, exportSingleParticipantPdf } from '../../../services/pdfReportService';

interface DataWorkspaceProps {
  projectId: string;
  publications: any[];
  versions: any[];
  currentUser: any;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onExploreAnalysis: (versionId: string) => void;
  onExploreModeling?: (versionId: string) => void;
  onExplorePsychometrics?: (versionId: string) => void;
  onExploreEfa?: (versionId: string) => void;
  onExploreAnalyze?: (versionId: string) => void;
}

export function DataWorkspace({
  projectId, publications, versions, currentUser, triggerNotification, onExploreAnalysis, onExploreModeling,
  onExplorePsychometrics, onExploreEfa, onExploreAnalyze,
}: DataWorkspaceProps) {
  const [subTab, setSubTab] = useState<'registry' | 'dictionary' | 'drafts' | 'versions'>('registry');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Raw Registry State
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [totalSubmissions, setTotalSubmissions] = useState(0);
  const [registryFilters, setRegistryFilters] = useState({
    publicationId: '',
    instrumentVersionId: '',
    search: '',
    qualityFlag: '',
    amendmentPresence: '',
    limit: 10,
    offset: 0
  });
  const [selectedSubDetail, setSelectedSubDetail] = useState<any | null>(null);
  const [subDetailLoading, setSubDetailLoading] = useState(false);

  // Variable Dictionary State
  const [variables, setVariables] = useState<any[]>([]);
  const [dictionarySearch, setDictionarySearch] = useState('');

  // Drafts State
  const [drafts, setDrafts] = useState<any[]>([]);
  const [editingDraft, setEditingDraft] = useState<any | null>(null);
  const [draftStep, setDraftStep] = useState<number>(1);
  const [draftPreview, setDraftPreview] = useState<any | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Frozen Versions State
  const [frozenVersions, setFrozenVersions] = useState<any[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<any | null>(null);

  // New Derived Variable Form State
  const [newTrans, setNewTrans] = useState({
    id: '',
    label: '',
    formulaType: 'sum',
    sourceVariables: [] as string[],
    paramThreshold: 0,
    paramOperator: '>=',
    paramTrueVal: 1,
    paramFalseVal: 0
  });

  // Explicit Exclusion State in Editor
  const [newExclusionSubId, setNewExclusionSubId] = useState('');
  const [newExclusionReason, setNewExclusionReason] = useState('');
  const [exportingToSheets, setExportingToSheets] = useState(false);
  
  // Dialog States
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{isOpen: boolean, id: string}>({isOpen: false, id: ''});
  const [showFreezeConfirm, setShowFreezeConfirm] = useState(false);
  const [showPublishingWindow, setShowPublishingWindow] = useState(false);
  const [showApaPreprintModal, setShowApaPreprintModal] = useState(false);
  const [showParticipantModal, setShowParticipantModal] = useState(false);

  // Export Dataset Detailed PDF
  const handleExportDatasetPdf = () => {
    exportDetailedResearchDatasetPdf({
      datasetName: editingDraft?.name || 'Raw Research Dataset Registry',
      description: editingDraft?.description || 'Detailed research dataset export from MindSqore Data Workspace',
      projectId,
      generatedAt: new Date().toISOString(),
      generatedBy: currentUser?.name || currentUser?.username || 'Lead Investigator',
      submissions,
      variables,
      selectedVariables: editingDraft?.selectedVariables || variables.map(v => v.id),
      transformations: editingDraft?.transformations || [],
      fingerprint: selectedVersion?.fingerprint || 'FPRINT-' + Math.random().toString(36).substring(2, 10).toUpperCase()
    });
    triggerNotification('Generating detailed research dataset PDF report...', 'info');
  };

  // Fetching Data on mount & subTab switch
  useEffect(() => {
    fetchData();
  }, [subTab, projectId, registryFilters.offset, registryFilters.limit, registryFilters.publicationId, registryFilters.instrumentVersionId, registryFilters.search, registryFilters.qualityFlag, registryFilters.amendmentPresence]);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (subTab === 'registry') {
        const res = await datasetService.fetchRawRegistry(projectId, registryFilters);
        setSubmissions(res.submissions);
        setTotalSubmissions(res.total);
      } else if (subTab === 'dictionary') {
        const dict = await datasetService.fetchVariableDictionary(projectId);
        setVariables(dict);
      } else if (subTab === 'drafts') {
        const drs = await datasetService.listDrafts(projectId);
        setDrafts(drs);
      } else if (subTab === 'versions') {
        const vers = await datasetService.listVersions(projectId);
        setFrozenVersions(vers);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch data workspace items');
    } finally {
      setLoading(false);
    }
  };

  const loadSubmissionDetail = async (subId: string) => {
    setSubDetailLoading(true);
    try {
      const detail = await datasetService.fetchSubmissionDetail(subId);
      setSelectedSubDetail(detail);
      setShowParticipantModal(true);
    } catch (err: any) {
      triggerNotification(err.message || 'Failed to load details', 'error');
    } finally {
      setSubDetailLoading(false);
    }
  };

  // Draft Editor Management
  const handleStartCreateDraft = async () => {
    // Get variables first to let the user select
    let dict: any[] = [];
    try {
      dict = await datasetService.fetchVariableDictionary(projectId);
      setVariables(dict);
    } catch (_) {}

    setEditingDraft({
      name: '',
      description: '',
      sourceScope: { publicationIds: [], versionIds: [] },
      selectedVariables: dict.map(v => v.id), // Default select all
      variableOverrides: {},
      caseExclusionRules: {
        excludeSpeeders: true,
        speedingThreshold: 30,
        excludeStraightliners: true,
        excludeAmendments: false,
        minCompletionRate: 0.8,
        dateStart: '',
        dateEnd: ''
      },
      explicitExclusions: {},
      transformations: [],
      missingDataConfig: {
        completeCaseFilter: false,
        missingValueLabel: '-999'
      }
    });
    setDraftStep(1);
    setDraftPreview(null);
  };

  const handleEditDraft = async (draft: any) => {
    try {
      const dict = await datasetService.fetchVariableDictionary(projectId);
      setVariables(dict);
    } catch (_) {}

    setEditingDraft({ ...draft });
    setDraftStep(1);
    setDraftPreview(null);
  };

  const handleSaveDraft = async () => {
    if (!editingDraft.name.trim()) {
      triggerNotification('Dataset name is required', 'error');
      return;
    }

    try {
      if (editingDraft.id) {
        await datasetService.updateDraft(editingDraft.id, editingDraft);
        triggerNotification('Draft saved successfully', 'success');
      } else {
        await datasetService.createDraft(projectId, editingDraft);
        triggerNotification('Draft created successfully', 'success');
      }
      setEditingDraft(null);
      setSubTab('drafts');
    } catch (err: any) {
      triggerNotification(err.message || 'Error saving draft', 'error');
    }
  };

  const handleDeleteDraft = (draftId: string) => {
    setShowDeleteConfirm({ isOpen: true, id: draftId });
  };
  
  const handleConfirmDeleteDraft = async () => {
    try {
      await datasetService.deleteDraft(showDeleteConfirm.id);
      triggerNotification('Draft deleted', 'success');
      fetchData();
    } catch (err: any) {
      triggerNotification(err.message || 'Error deleting draft', 'error');
    }
  };

  const handleFetchPreview = async () => {
    if (!editingDraft.id) {
      triggerNotification('Please save the draft first before computing live preview.', 'info');
      return;
    }
    setPreviewLoading(true);
    try {
      const preview = await datasetService.fetchDraftPreview(editingDraft.id);
      setDraftPreview(preview);
      triggerNotification('Computed clean dataset preview successfully', 'success');
    } catch (err: any) {
      triggerNotification(err.message || 'Error generating preview', 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const [draftToFreeze, setDraftToFreeze] = useState<any | null>(null);

  const handleFreezeDataset = (draftObj?: any) => {
    const target = draftObj || editingDraft;
    if (!target || !target.id) {
      triggerNotification('Draft must be saved first before freezing', 'error');
      return;
    }
    setDraftToFreeze(target);
    setShowFreezeConfirm(true);
  };
  
  const handleConfirmFreezeDataset = async () => {
    const targetId = draftToFreeze?.id || editingDraft?.id;
    if (!targetId) return;
    setLoading(true);
    try {
      await datasetService.freezeDraft(targetId);
      triggerNotification('Dataset Version successfully frozen & published', 'success');
      setEditingDraft(null);
      setDraftToFreeze(null);
      setSubTab('versions');
    } catch (err: any) {
      triggerNotification(err.message || 'Error freezing dataset', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReDraftVersion = async (versionId: string) => {
    try {
      const copy = await datasetService.reDraftVersion(versionId);
      triggerNotification(`Cloned Version parameters into new Draft: ${copy.name}`, 'success');
      setSubTab('drafts');
    } catch (err: any) {
      triggerNotification(err.message || 'Error cloning version parameters', 'error');
    }
  };

  const loadVersionDetail = async (versionId: string) => {
    setLoading(true);
    try {
      const detail = await datasetService.fetchVersionDetail(versionId);
      setSelectedVersion(detail);
    } catch (err: any) {
      triggerNotification(err.message || 'Error loading version detail', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExportToSheets = async () => {
    if (!selectedVersion) return;

    setExportingToSheets(true);
    try {
      const headers = ['Participant ID', ...selectedVersion.version.selectedVariables, ...selectedVersion.version.transformations.map((t: any) => t.id)];
      const rows = selectedVersion.cases.map((c: any) => [
        c.participantId,
        ...selectedVersion.version.selectedVariables.map((vId: string) => c.values[vId]),
        ...selectedVersion.version.transformations.map((t: any) => c.values[t.id])
      ]);

      const url = await googleWorkspaceService.exportToSheets("", {
        title: `Research Data: ${selectedVersion.version.name} (v${selectedVersion.version.version_number})`,
        headers,
        rows
      });

      triggerNotification('Successfully exported to Google Sheets', 'success');
      window.open(url, '_blank');
    } catch (err: any) {
      triggerNotification(err.message || 'Error exporting to Google Sheets', 'error');
    } finally {
      setExportingToSheets(false);
    }
  };

  // derived variable add/delete helper
  const handleAddTransformation = () => {
    if (!newTrans.id.trim() || !newTrans.label.trim()) {
      triggerNotification('Derived variable name and label are required', 'error');
      return;
    }
    if (newTrans.sourceVariables.length === 0) {
      triggerNotification('Please select at least one source variable', 'error');
      return;
    }
    
    // Check duplication
    const exists = editingDraft.transformations.some((t: any) => t.id === newTrans.id) || 
                   editingDraft.selectedVariables.includes(newTrans.id);
    if (exists) {
      triggerNotification('Derived variable name already exists in dictionary or active variables.', 'error');
      return;
    }

    const tObj = {
      id: newTrans.id.trim(),
      label: newTrans.label.trim(),
      formulaType: newTrans.formulaType,
      sourceVariables: [...newTrans.sourceVariables],
      parameters: {
        threshold: newTrans.paramThreshold,
        operator: newTrans.paramOperator,
        trueValue: newTrans.paramTrueVal,
        falseValue: newTrans.paramFalseVal
      }
    };

    setEditingDraft({
      ...editingDraft,
      transformations: [...editingDraft.transformations, tObj]
    });

    setNewTrans({
      id: '',
      label: '',
      formulaType: 'sum',
      sourceVariables: [],
      paramThreshold: 0,
      paramOperator: '>=',
      paramTrueVal: 1,
      paramFalseVal: 0
    });
    triggerNotification('Derived variable added to draft', 'success');
  };

  const handleDeleteTransformation = (tId: string) => {
    setEditingDraft({
      ...editingDraft,
      transformations: editingDraft.transformations.filter((t: any) => t.id !== tId)
    });
  };

  // explicit exclusions helper
  const handleAddExplicitExclusion = () => {
    if (!newExclusionSubId.trim() || !newExclusionReason.trim()) {
      triggerNotification('Submission ID and exclusion reason are required', 'error');
      return;
    }
    setEditingDraft({
      ...editingDraft,
      explicitExclusions: {
        ...editingDraft.explicitExclusions,
        [newExclusionSubId.trim()]: newExclusionReason.trim()
      }
    });
    setNewExclusionSubId('');
    setNewExclusionReason('');
    triggerNotification('Explicit exclusion added', 'info');
  };

  const handleDeleteExplicitExclusion = (subId: string) => {
    const updated = { ...editingDraft.explicitExclusions };
    delete updated[subId];
    setEditingDraft({
      ...editingDraft,
      explicitExclusions: updated
    });
  };

  // Export functions (CSV, JSON, Codebook)
  const exportToCSV = (name: string, cases: any[], selectedVariables: string[], transformations: any[]) => {
    const headers = ['submissionId', 'participantId', 'submittedAt', 'durationSeconds', 'hasAmendments', ...selectedVariables, ...transformations.map(t => t.id)];
    
    const rows = cases.map(c => {
      const vals = headers.map(h => {
        if (c.values[h] !== undefined) return String(c.values[h]);
        if (c[h] !== undefined) return String(c[h]);
        return '';
      });
      return vals.map(v => `"${v.replace(/"/g, '""')}"`).join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${name.toLowerCase().replace(/\s+/g, '_')}_clean_dataset.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerNotification('CSV Export downloaded', 'success');
  };

  const exportToXLSX = async (name: string, cases: any[], selectedVariables: string[], transformations: any[]) => {
    const XLSX = await import('xlsx');
    
    const headers = ['submissionId', 'participantId', 'submittedAt', 'durationSeconds', 'hasAmendments', ...selectedVariables, ...transformations.map(t => t.id)];
    
    const data = cases.map(c => {
      const row: any = {};
      headers.forEach(h => {
        if (c.values[h] !== undefined) {
          row[h] = c.values[h];
        } else if (c[h] !== undefined) {
          row[h] = c[h];
        } else {
          row[h] = '';
        }
      });
      return row;
    });

    const worksheet = XLSX.utils.json_to_sheet(data, { header: headers });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Dataset");
    XLSX.writeFile(workbook, `${name.toLowerCase().replace(/\s+/g, '_')}_clean_dataset.xlsx`);
    triggerNotification('XLSX Export downloaded', 'success');
  };

  const exportToJSON = (name: string, cases: any[]) => {
    const blob = new Blob([JSON.stringify(cases, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${name.toLowerCase().replace(/\s+/g, '_')}_clean_dataset.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerNotification('JSON Export downloaded', 'success');
  };

  const exportCodebook = (name: string, description: string, variables: any[], selectedVariables: string[], overrides: any, transformations: any[]) => {
    let content = `========================================================================\n`;
    content += `CANONICAL RESEARCH CODEBOOK FOR: ${name.toUpperCase()}\n`;
    content += `Description: ${description || 'No description provided.'}\n`;
    content += `Generated on: ${new Date().toLocaleString()}\n`;
    content += `========================================================================\n\n`;

    content += `PART 1: DATA STRUCTURE & SUMMARY METADATA\n`;
    content += `------------------------------------------------------------------------\n`;
    content += `Total Base Variables: ${selectedVariables.length}\n`;
    content += `Total Derived/Transformed Variables: ${transformations.length}\n`;
    content += `Total Combined Data Columns: ${selectedVariables.length + transformations.length + 5}\n\n`;

    content += `PART 2: VARIABLE DICTIONARY\n`;
    content += `------------------------------------------------------------------------\n`;

    selectedVariables.forEach((vId, idx) => {
      const origVar = variables.find(v => v.id === vId);
      const ov = overrides[vId] || {};
      content += `${idx + 1}. VARIABLE NAME: ${vId}\n`;
      content += `   Label: ${ov.label || origVar?.text || 'Generic Label'}\n`;
      content += `   Source Type: ${origVar?.type || 'Inferred Type'}\n`;
      content += `   Measurement Level: ${origVar?.measurementLevel || 'Scale/Likert'}\n`;
      if (ov.reverseCoded) {
        content += `   Reverse Coded: YES (Min Bound: ${ov.minBound || 0}, Max Bound: ${ov.maxBound || 3})\n`;
      }
      if (ov.recodeMappings && Object.keys(ov.recodeMappings).length > 0) {
        content += `   Recode Mappings: ${JSON.stringify(ov.recodeMappings)}\n`;
      }
      content += `\n`;
    });

    if (transformations.length > 0) {
      content += `PART 3: DERIVED & TRANSFORMED VARIABLES\n`;
      content += `------------------------------------------------------------------------\n`;
      transformations.forEach((t: any, idx: number) => {
        content += `${idx + 1}. VARIABLE NAME: ${t.id}\n`;
        content += `   Label: ${t.label}\n`;
        content += `   Formula Type: ${t.formulaType.toUpperCase()}\n`;
        content += `   Source Variables: ${t.sourceVariables.join(', ')}\n`;
        if (t.formulaType === 'conditional') {
          content += `   Rule: IF ${t.sourceVariables[0]} ${t.parameters?.operator || '>='} ${t.parameters?.threshold || 0} THEN ${t.parameters?.trueValue || 1} ELSE ${t.parameters?.falseValue || 0}\n`;
        }
        content += `\n`;
      });
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${name.toLowerCase().replace(/\s+/g, '_')}_codebook.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerNotification('Codebook text downloaded', 'success');
  };

  // Helper validation
  const validateDraftBeforePreview = () => {
    const blockers: string[] = [];
    const warnings: string[] = [];

    if (!editingDraft.name.trim()) blockers.push('Dataset name is required');
    if (editingDraft.selectedVariables.length === 0) blockers.push('Select at least one variable to compile');
    
    // Cycle check on derived variables
    const adjList: Record<string, string[]> = {};
    editingDraft.transformations.forEach((t: any) => {
      adjList[t.id] = t.sourceVariables || [];
    });

    const visited: Record<string, boolean> = {};
    const recStack: Record<string, boolean> = {};
    let cycleDetected = false;

    function isCyclic(v: string): boolean {
      if (recStack[v]) return true;
      if (visited[v]) return false;
      visited[v] = true;
      recStack[v] = true;
      const neighbors = adjList[v] || [];
      for (const n of neighbors) {
        if (adjList[n] && isCyclic(n)) return true;
      }
      recStack[v] = false;
      return false;
    }

    for (const t of editingDraft.transformations) {
      if (isCyclic(t.id)) {
        cycleDetected = true;
        break;
      }
    }

    if (cycleDetected) {
      blockers.push('Circular dependencies detected in derived variables (e.g. Variable A depending on B, and B on A).');
    }

    // Check transformation source existence
    editingDraft.transformations.forEach((t: any) => {
      t.sourceVariables.forEach((sv: string) => {
        const exists = editingDraft.selectedVariables.includes(sv) || 
                       editingDraft.transformations.some((x: any) => x.id === sv);
        if (!exists) {
          warnings.push(`Transformation "${t.id}" uses variable "${sv}" which is not currently selected.`);
        }
      });
    });

    return { blockers, warnings };
  };

  const validation = editingDraft ? validateDraftBeforePreview() : { blockers: [], warnings: [] };

  return (
    <div id="data-workspace-root" className="bg-slate-50 min-h-screen">
      
      {/* Dialogs */}
      <ParticipantRecordModal
        isOpen={showParticipantModal}
        onClose={() => setShowParticipantModal(false)}
        submissionDetail={selectedSubDetail}
        publicationTitle={publications.find(p => p.id === selectedSubDetail?.submission?.publicationId)?.title || 'Research Survey Study'}
        triggerNotification={triggerNotification}
      />

      <ConfirmDialog
        isOpen={showDeleteConfirm.isOpen}
        onClose={() => setShowDeleteConfirm({ isOpen: false, id: '' })}
        onConfirm={handleConfirmDeleteDraft}
        title="Delete Dataset Draft"
        message="Are you sure you want to delete this dataset draft?"
        confirmLabel="Delete"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={showFreezeConfirm}
        onClose={() => { setShowFreezeConfirm(false); setDraftToFreeze(null); }}
        onConfirm={handleConfirmFreezeDataset}
        title="Freeze Dataset Version"
        message={`Freezing ${draftToFreeze?.name ? `"${draftToFreeze.name}"` : 'this dataset draft'} commits an immutable version copy (v1, v2). Future survey submissions or amendments will not retroactively alter a frozen version. Proceed?`}
        confirmLabel="Freeze & Commit Version"
      />

      {/* HEADER SECTION */}
      <div className="bg-white border-b border-slate-200 py-6 px-6 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-purple-600 font-semibold text-sm uppercase tracking-wider mb-1">
              <Database className="w-4 h-4" /> REPRODUCIBLE DATA PREPARATION
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Research Data Workspace</h1>
            <p className="text-slate-500 text-sm mt-1 max-w-xl">
              Inspect raw snapshots, build canonical dictionaries, apply exclusion rules, define mathematical transformations, and export clean datasets with complete codebooks.
            </p>
          </div>
          
          {!editingDraft && (
            <button 
              id="btn-new-draft"
              onClick={handleStartCreateDraft}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 text-white text-sm font-bold rounded-xl hover:bg-purple-700 active:scale-95 transition shadow-sm self-start"
            >
              <Plus className="w-4 h-4" /> Create Dataset Draft
            </button>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto py-8 px-6">
        
        {/* SUBTAB NAVIGATION */}
        {!editingDraft && (
          <div className="flex flex-wrap gap-2 mb-8 bg-slate-200/50 p-1 rounded-xl max-w-fit border border-slate-200">
            <button 
              onClick={() => { setSubTab('registry'); setSelectedSubDetail(null); }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${subTab === 'registry' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Database className="w-3.5 h-3.5" /> Raw Snapshot Registry
            </button>
            <button 
              onClick={() => setSubTab('dictionary')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${subTab === 'dictionary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Variable className="w-3.5 h-3.5" /> Variable Dictionary
            </button>
            <button 
              onClick={() => setSubTab('drafts')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${subTab === 'drafts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Edit3 className="w-3.5 h-3.5" /> Dataset Drafts
            </button>
            <button 
              onClick={() => { setSubTab('versions'); setSelectedVersion(null); }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${subTab === 'versions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Lock className="w-3.5 h-3.5" /> Frozen Versions ({frozenVersions.length})
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Error Encountered</div>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* ==================================== */}
        {/* VIEW 1: RAW SNAPSHOT REGISTRY        */}
        {/* ==================================== */}
        {subTab === 'registry' && !editingDraft && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left/Middle Column - Registry List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Database className="text-purple-600 w-5 h-5" /> Immutable Participant Submissions
                  </h2>
                  <button
                    onClick={handleExportDatasetPdf}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer self-start sm:self-auto"
                  >
                    <FileText className="w-4 h-4" /> Export Dataset PDF Report
                  </button>
                </div>
                
                {/* Filters */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                  <select 
                    value={registryFilters.publicationId}
                    onChange={(e) => setRegistryFilters({ ...registryFilters, publicationId: e.target.value, offset: 0 })}
                    className="p-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 outline-none"
                  >
                    <option value="">-- All Studies --</option>
                    {publications.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>

                  <select 
                    value={registryFilters.qualityFlag}
                    onChange={(e) => setRegistryFilters({ ...registryFilters, qualityFlag: e.target.value, offset: 0 })}
                    className="p-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 outline-none"
                  >
                    <option value="">-- All Quality Indices --</option>
                    <option value="speeder">Flagged Speeders only (&lt;30s)</option>
                  </select>

                  <select 
                    value={registryFilters.amendmentPresence}
                    onChange={(e) => setRegistryFilters({ ...registryFilters, amendmentPresence: e.target.value, offset: 0 })}
                    className="p-2 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 outline-none"
                  >
                    <option value="">-- Amendment Status --</option>
                    <option value="yes">Contains amendments</option>
                    <option value="no">Unamended records only</option>
                  </select>
                </div>

                <div className="relative mb-4">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text"
                    value={registryFilters.search}
                    onChange={(e) => setRegistryFilters({ ...registryFilters, search: e.target.value, offset: 0 })}
                    placeholder="Search participant code or submission ID..."
                    className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>

                {loading ? (
                  <div className="py-12 text-center text-slate-500 flex items-center justify-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin text-purple-600" /> Loading submissions...
                  </div>
                ) : submissions.length === 0 ? (
                  <div className="py-12 text-center text-slate-400">
                    No raw submissions found matching criteria.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-100 rounded-xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="p-3 font-semibold">Submission ID</th>
                          <th className="p-3 font-semibold">Participant ID</th>
                          <th className="p-3 font-semibold">Submitted At</th>
                          <th className="p-3 font-semibold text-center">Duration</th>
                          <th className="p-3 font-semibold text-center">Indicators</th>
                          <th className="p-3 font-semibold"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {submissions.map((sub) => (
                          <tr key={sub.id} className="border-b border-slate-100 hover:bg-purple-50/20 transition">
                            <td className="p-3 font-mono font-bold text-purple-600">{sub.id}</td>
                            <td className="p-3 font-semibold text-slate-700">{sub.participantId}</td>
                            <td className="p-3 text-slate-500">{new Date(sub.submittedAt).toLocaleString()}</td>
                            <td className="p-3 text-center font-mono text-slate-600">{sub.durationSeconds}s</td>
                            <td className="p-3">
                              <div className="flex justify-center gap-1">
                                {sub.isSpeeder && (
                                  <span className="px-1.5 py-0.5 text-[9px] bg-amber-50 text-amber-700 border border-amber-200 rounded font-bold">SPEEDER</span>
                                )}
                                {sub.hasAmendments && (
                                  <span className="px-1.5 py-0.5 text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-200 rounded font-bold">AMENDED</span>
                                )}
                                {!sub.isSpeeder && !sub.hasAmendments && (
                                  <span className="px-1.5 py-0.5 text-[9px] bg-slate-50 text-slate-400 border border-slate-200 rounded">NOMINAL</span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 text-right">
                              <button 
                                onClick={() => loadSubmissionDetail(sub.id)}
                                className="p-1 text-purple-600 hover:bg-purple-50 rounded transition"
                                title="Inspect submission details"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4 border-t border-slate-100 pt-4">
                  <span className="text-xs text-slate-500">
                    Showing {registryFilters.offset + 1} - {Math.min(registryFilters.offset + registryFilters.limit, totalSubmissions)} of {totalSubmissions} records
                  </span>
                  <div className="flex gap-2">
                    <button 
                      disabled={registryFilters.offset === 0}
                      onClick={() => setRegistryFilters({ ...registryFilters, offset: Math.max(0, registryFilters.offset - registryFilters.limit) })}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 text-xs rounded-lg font-bold hover:bg-slate-50 disabled:opacity-50 transition"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      disabled={registryFilters.offset + registryFilters.limit >= totalSubmissions}
                      onClick={() => setRegistryFilters({ ...registryFilters, offset: registryFilters.offset + registryFilters.limit })}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 text-xs rounded-lg font-bold hover:bg-slate-50 disabled:opacity-50 transition"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Column - Detail Inspector */}
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 min-h-[400px]">
                <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
                  <Info className="text-purple-600 w-4 h-4" /> Snapshot Detail Inspector
                </h3>

                {subDetailLoading ? (
                  <div className="py-24 text-center text-slate-500 flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="w-6 h-6 animate-spin text-purple-600" /> Loading detail snapshot...
                  </div>
                ) : !selectedSubDetail ? (
                  <div className="py-24 text-center text-slate-400 text-xs">
                    Select a submission snapshot to view immutable records, amendments, and quality telemetry.
                  </div>
                ) : (
                  <div className="space-y-4 text-xs">
                    <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Participant Code</div>
                        <div className="font-bold text-slate-800">{selectedSubDetail.submission.participantId}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Submitted At</div>
                        <div className="font-semibold text-slate-600">
                          {new Date(selectedSubDetail.submission.submittedAt).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>

                    {/* Responses & amendments side-by-side or marked list */}
                    <div>
                      <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                        <span>Participant Responses</span>
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-normal">Immutable</span>
                      </h4>
                      <div className="space-y-2 max-h-[220px] overflow-y-auto border border-slate-100 p-2.5 rounded-xl">
                        {(() => {
                          const rawResponses = selectedSubDetail.submission?.responses;
                          let respList: { questionId: string; value: any }[] = [];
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
                          return respList.map((resp: any) => {
                            const amendment = (selectedSubDetail.amendments || []).find((am: any) => am.question_id === resp.questionId);
                            return (
                              <div key={resp.questionId} className="pb-2 border-b border-slate-50 last:border-0 last:pb-0">
                                <div className="flex justify-between font-semibold text-slate-700">
                                  <span className="font-mono text-[11px] text-purple-600">{resp.questionId}</span>
                                  <div className="flex items-center gap-1.5">
                                    {amendment ? (
                                      <>
                                        <span className="line-through text-slate-400">{String(resp.value ?? '')}</span>
                                        <span className="text-indigo-600 bg-indigo-50 px-1 rounded font-bold text-[10px]" title={`Reason: ${amendment.reason}`}>
                                          {amendment.new_value}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-slate-800">{String(resp.value ?? '')}</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    {/* Amendments history */}
                    {selectedSubDetail.amendments.length > 0 && (
                      <div>
                        <h4 className="font-bold text-slate-900 mb-2 text-indigo-700">Audit Trail: Amendments Override</h4>
                        <div className="space-y-2 bg-indigo-50/40 p-2.5 rounded-xl border border-indigo-100">
                          {selectedSubDetail.amendments.map((am: any) => (
                            <div key={am.id} className="text-[10px] text-slate-600">
                              <span className="font-bold text-slate-800">{am.question_id}</span> updated to <span className="font-bold text-indigo-700">{am.new_value}</span> by {am.amended_by}
                              <div className="text-slate-400 mt-0.5 italic">"Reason: {am.reason}"</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="pt-2 flex flex-col gap-2 border-t border-slate-100">
                      <button
                        onClick={() => setShowParticipantModal(true)}
                        className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Open Full Participant Dossier
                      </button>
                      <button
                        onClick={() => {
                          exportSingleParticipantPdf({
                            submission: selectedSubDetail.submission,
                            amendments: selectedSubDetail.amendments,
                            publicationTitle: publications.find(p => p.id === selectedSubDetail?.submission?.publicationId)?.title || 'Research Survey Study'
                          });
                          triggerNotification(`Exporting PDF for Participant ${selectedSubDetail.submission.participantId}`, 'success');
                        }}
                        className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" /> Export Participant PDF
                      </button>
                    </div>
                  </div>
                )}

              </div>
            </div>

          </div>
        )}

        {/* ==================================== */}
        {/* VIEW 2: VARIABLE DICTIONARY          */}
        {/* ==================================== */}
        {subTab === 'dictionary' && !editingDraft && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Variable className="text-purple-600 w-5 h-5" /> Canonical Project Variables
                </h2>
                <p className="text-slate-500 text-xs mt-0.5">
                  Index of stable, reproducible question identities found across all registered instrument versions.
                </p>
              </div>

              <div className="relative md:w-80">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input 
                  type="text"
                  value={dictionarySearch}
                  onChange={(e) => setDictionarySearch(e.target.value)}
                  placeholder="Filter dictionary variables..."
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs outline-none"
                />
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center text-slate-500 flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-purple-600" /> Loading dictionary...
              </div>
            ) : variables.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                No questions or variables found in this project's instruments yet. Build surveys first!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="p-3 font-semibold">Variable Name</th>
                      <th className="p-3 font-semibold">Label/Question Text</th>
                      <th className="p-3 font-semibold">Survey Section</th>
                      <th className="p-3 font-semibold">Measurement Level</th>
                      <th className="p-3 font-semibold">Source Instrument</th>
                    </tr>
                  </thead>
                  <tbody>
                    {variables
                      .filter(v => v.id.toLowerCase().includes(dictionarySearch.toLowerCase()) || v.text.toLowerCase().includes(dictionarySearch.toLowerCase()))
                      .map((v) => (
                        <tr key={v.id} className="border-b border-slate-100 hover:bg-purple-50/20 transition">
                          <td className="p-3 font-mono font-bold text-purple-600">{v.id}</td>
                          <td className="p-3 text-slate-700 max-w-sm font-semibold">{v.text}</td>
                          <td className="p-3 text-slate-500">{v.section}</td>
                          <td className="p-3 text-slate-500">
                            <span className="px-2 py-0.5 text-[10px] bg-slate-100 text-slate-600 rounded font-bold border border-slate-200 uppercase">
                              {v.type}
                            </span>
                          </td>
                          <td className="p-3 text-slate-400 font-semibold">{v.instrumentTitle}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ==================================== */}
        {/* VIEW 3: DATASET DRAFTS               */}
        {/* ==================================== */}
        {subTab === 'drafts' && !editingDraft && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Edit3 className="text-purple-600 w-5 h-5" /> Customizable Dataset Prep Drafts
                </h2>
                <p className="text-slate-500 text-xs mt-0.5">
                  Prepare, refine, and test custom variable scopes, exclusions, and transformations before locking.
                </p>
              </div>
              <button 
                onClick={handleStartCreateDraft}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" /> Create New Dataset Draft
              </button>
            </div>

            {loading ? (
              <div className="py-12 text-center text-slate-500 flex items-center justify-center gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-purple-600" /> Loading drafts...
              </div>
            ) : drafts.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-4">
                <p>No dataset drafts created yet.</p>
                <button 
                  onClick={handleStartCreateDraft}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg text-xs font-bold"
                >
                  Create Your First Draft
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {drafts.map((d) => (
                  <div key={d.id} className="border border-slate-200 rounded-2xl p-5 hover:shadow-md transition bg-slate-50/50 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[10px] text-purple-600 font-bold uppercase">DRAFT</span>
                        <span className="text-[10px] text-slate-400">{new Date(d.created_at).toLocaleDateString()}</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-base">{d.name}</h3>
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2">{d.description || 'No description provided.'}</p>
                      
                      <div className="mt-4 space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Selected Variables:</span>
                          <span className="font-bold text-slate-700">{d.selectedVariables.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Derived Variables:</span>
                          <span className="font-bold text-slate-700">{d.transformations.length}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-6 border-t border-slate-100 pt-4">
                      <button 
                        onClick={() => handleEditDraft(d)}
                        className="flex-1 px-3 py-1.5 bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs font-bold rounded-lg transition"
                      >
                        Edit / Compile
                      </button>
                      <button 
                        onClick={() => handleFreezeDataset(d)}
                        className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg transition flex items-center gap-1 shadow-xs cursor-pointer"
                        title="Freeze & Lock into Immutable Dataset Version"
                      >
                        <Lock className="w-3.5 h-3.5" /> Freeze
                      </button>
                      <button 
                        onClick={() => handleDeleteDraft(d.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Delete draft"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================================== */}
        {/* EDITING DRAFT VIEW                   */}
        {/* ==================================== */}
        {editingDraft && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            
            {/* Editor Header */}
            <div className="bg-slate-900 text-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <span className="text-[10px] uppercase font-mono text-purple-400 font-bold tracking-widest">
                  DATASET PREPARATION WORKFLOW
                </span>
                <h2 className="text-xl font-bold tracking-tight">{editingDraft.id ? `Editing: ${editingDraft.name}` : 'New Dataset Draft'}</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={() => setEditingDraft(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-750 transition"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveDraft}
                  className="px-4 py-2 bg-purple-900/80 border border-purple-700 text-purple-200 text-xs font-bold rounded-xl hover:bg-purple-800 transition"
                >
                  Save Draft State
                </button>
                <button 
                  onClick={() => handleFreezeDataset()}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  title="Lock and publish an immutable dataset version"
                >
                  <Lock className="w-3.5 h-3.5" /> Freeze & Commit Version
                </button>
              </div>
            </div>

            {/* Workflow Steps navigation */}
            <div className="flex overflow-x-auto border-b border-slate-200 bg-slate-50 p-2 gap-1">
              {['1. Scope & Meta', '2. Base Variables', '3. Overrides & Coding', '4. Case Exclusions', '5. Transformations', '6. Missing Policy', '7. Preview & Freeze'].map((st, idx) => (
                <button
                  key={st}
                  onClick={() => setDraftStep(idx + 1)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${draftStep === idx + 1 ? 'bg-purple-600 text-white' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Editor Step Body */}
            <div className="p-6">
              
              {/* STEP 1: SCOPE & META */}
              {draftStep === 1 && (
                <div className="space-y-6 max-w-xl">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 uppercase">Dataset Name</label>
                    <input 
                      type="text"
                      value={editingDraft.name}
                      onChange={(e) => setEditingDraft({ ...editingDraft, name: e.target.value })}
                      placeholder="e.g. Anxiety Baselines — Clean Q3"
                      className="w-full p-2.5 border border-slate-200 rounded-xl text-sm outline-none font-semibold text-slate-800 focus:border-purple-600"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 uppercase">Description / Research Rationale</label>
                    <textarea 
                      value={editingDraft.description}
                      onChange={(e) => setEditingDraft({ ...editingDraft, description: e.target.value })}
                      placeholder="Specify the objective of this dataset preparation (e.g. testing GAD-7 internal consistency excluding severe outliers)."
                      rows={4}
                      className="w-full p-2.5 border border-slate-200 rounded-xl text-xs outline-none text-slate-700 focus:border-purple-600"
                    />
                  </div>

                  <div className="border border-amber-200 bg-amber-50/50 p-4 rounded-xl space-y-2">
                    <label className="flex items-center gap-2.5 text-xs font-bold text-amber-900 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={!!editingDraft.isSynthetic}
                        onChange={(e) => setEditingDraft({ ...editingDraft, isSynthetic: e.target.checked })}
                        className="rounded text-amber-600"
                      />
                      Sandbox / Test Mode (Synthetic Data)
                    </label>
                    <p className="text-[10px] text-amber-700 pl-6">Marks this dataset as non-production synthetic test data. Prevents it from polluting real clinical research findings.</p>
                  </div>

                  <div className="border-t border-slate-100 pt-4 space-y-4">
                    <h3 className="text-sm font-bold text-slate-900">Optional: Scope by Publications / Studies</h3>
                    <div className="space-y-2 max-h-48 overflow-y-auto border border-slate-100 p-3 rounded-xl bg-slate-50/50">
                      {publications.length === 0 ? (
                        <div className="text-slate-400 text-xs">No active studies to scope. Applies to all project cases.</div>
                      ) : (
                        publications.map(p => {
                          const isChecked = editingDraft.sourceScope.publicationIds?.includes(p.id);
                          return (
                            <label key={p.id} className="flex items-center gap-2.5 text-xs text-slate-700 font-semibold cursor-pointer">
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  const list = editingDraft.sourceScope.publicationIds || [];
                                  const updated = isChecked ? list.filter((id: string) => id !== p.id) : [...list, p.id];
                                  setEditingDraft({
                                    ...editingDraft,
                                    sourceScope: { ...editingDraft.sourceScope, publicationIds: updated }
                                  });
                                }}
                                className="rounded text-purple-600"
                              />
                              {p.title}
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: BASE VARIABLE SELECTION */}
              {draftStep === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Select Variables for Compilation</h3>
                      <p className="text-xs text-slate-500">Choose which core questionnaire fields are compiled into columns.</p>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setEditingDraft({ ...editingDraft, selectedVariables: variables.map(v => v.id) })}
                        className="px-2.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold rounded-lg"
                      >
                        Select All
                      </button>
                      <button 
                        onClick={() => setEditingDraft({ ...editingDraft, selectedVariables: [] })}
                        className="px-2.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold rounded-lg"
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[350px] overflow-y-auto pr-2">
                    {variables.map((v) => {
                      const isSelected = editingDraft.selectedVariables.includes(v.id);
                      return (
                        <div 
                          key={v.id} 
                          onClick={() => {
                            const updated = isSelected 
                              ? editingDraft.selectedVariables.filter((id: string) => id !== v.id)
                              : [...editingDraft.selectedVariables, v.id];
                            setEditingDraft({ ...editingDraft, selectedVariables: updated });
                          }}
                          className={`p-3 border rounded-xl cursor-pointer flex items-start gap-3 transition ${isSelected ? 'border-purple-300 bg-purple-50/20' : 'border-slate-200 hover:border-slate-300 bg-white'}`}
                        >
                          <input 
                            type="checkbox"
                            checked={isSelected}
                            readOnly
                            className="rounded text-purple-600 mt-0.5"
                          />
                          <div>
                            <div className="font-mono text-xs font-bold text-purple-700">{v.id}</div>
                            <div className="text-[11px] text-slate-600 font-semibold line-clamp-2 mt-0.5">{v.text}</div>
                            <div className="text-[9px] text-slate-400 mt-1 uppercase font-bold">{v.instrumentTitle}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 3: VARIABLE OVERRIDES / RECODING */}
              {draftStep === 3 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">Advanced: Variable Value Recoding</h3>
                  <p className="text-xs text-slate-500 mb-4">Note: These are Dataset Transformations for data preparation. Validated scoring requires a future explicit Scoring Configuration (Stage 6).</p>
                  <p className="text-xs text-slate-500">Configure overrides to dynamically reverse code or map categorical options.</p>

                  <div className="space-y-4 max-h-[380px] overflow-y-auto">
                    {editingDraft.selectedVariables.map((vId: string) => {
                      const origVar = variables.find(v => v.id === vId);
                      const ov = editingDraft.variableOverrides[vId] || {};
                      
                      return (
                        <div key={vId} className="border border-slate-200 p-4 rounded-2xl bg-slate-50/30 flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div>
                            <div className="font-mono text-xs font-bold text-purple-600">{vId}</div>
                            <div className="text-xs text-slate-700 font-semibold mt-1">{origVar?.text}</div>
                          </div>

                          <div className="flex flex-wrap gap-4 items-center shrink-0">
                            {/* Reverse Code Toggle */}
                            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                              <input 
                                type="checkbox"
                                checked={!!ov.reverseCoded}
                                onChange={(e) => {
                                  const updatedOverrides = { ...editingDraft.variableOverrides };
                                  updatedOverrides[vId] = {
                                    ...ov,
                                    reverseCoded: e.target.checked,
                                    minBound: ov.minBound !== undefined ? ov.minBound : 0,
                                    maxBound: ov.maxBound !== undefined ? ov.maxBound : 3
                                  };
                                  setEditingDraft({ ...editingDraft, variableOverrides: updatedOverrides });
                                }}
                                className="rounded text-purple-600"
                              />
                              Reverse Coded
                            </label>

                            {ov.reverseCoded && (
                              <div className="flex gap-2 items-center">
                                <input 
                                  type="number"
                                  value={ov.minBound ?? 0}
                                  placeholder="Min"
                                  onChange={(e) => {
                                    const updatedOverrides = { ...editingDraft.variableOverrides };
                                    updatedOverrides[vId] = { ...ov, minBound: Number(e.target.value) };
                                    setEditingDraft({ ...editingDraft, variableOverrides: updatedOverrides });
                                  }}
                                  className="w-12 p-1 text-center border border-slate-200 rounded text-xs outline-none"
                                />
                                <span className="text-xs text-slate-400">to</span>
                                <input 
                                  type="number"
                                  value={ov.maxBound ?? 3}
                                  placeholder="Max"
                                  onChange={(e) => {
                                    const updatedOverrides = { ...editingDraft.variableOverrides };
                                    updatedOverrides[vId] = { ...ov, maxBound: Number(e.target.value) };
                                    setEditingDraft({ ...editingDraft, variableOverrides: updatedOverrides });
                                  }}
                                  className="w-12 p-1 text-center border border-slate-200 rounded text-xs outline-none"
                                />
                              </div>
                            )}

                            {/* Categorical Recoding Map representation */}
                            <button
                              onClick={() => {
                                const mappingsStr = window.prompt("Enter mappings in JSON format (e.g. {\"Not at all\": \"0\", \"Several days\": \"1\"}):", JSON.stringify(ov.recodeMappings || {}));
                                if (mappingsStr !== null) {
                                  try {
                                    const parsed = JSON.parse(mappingsStr);
                                    const updatedOverrides = { ...editingDraft.variableOverrides };
                                    updatedOverrides[vId] = { ...ov, recodeMappings: parsed };
                                    setEditingDraft({ ...editingDraft, variableOverrides: updatedOverrides });
                                    triggerNotification('Recode mapping stored for variable', 'success');
                                  } catch (_) {
                                    triggerNotification('Invalid JSON mapping.', 'error');
                                  }
                                }
                              }}
                              className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-[10px] font-bold rounded-lg transition"
                            >
                              Recode Category ({Object.keys(ov.recodeMappings || {}).length})
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 4: CASE EXCLUSIONS */}
              {draftStep === 4 && (
                <div className="space-y-6 max-w-2xl">
                  <h3 className="text-sm font-bold text-slate-900">Define Case Inclusion / Exclusion Filters</h3>
                  <p className="text-xs text-slate-500">Automatically filter out participant sessions based on objective statistical criteria or explicit identifiers.</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Exclude speeders */}
                    <div className="border border-slate-200 p-4 rounded-2xl space-y-3">
                      <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                        <input 
                          type="checkbox"
                          checked={editingDraft.caseExclusionRules.excludeSpeeders}
                          onChange={(e) => setEditingDraft({
                            ...editingDraft,
                            caseExclusionRules: { ...editingDraft.caseExclusionRules, excludeSpeeders: e.target.checked }
                          })}
                          className="rounded text-purple-600"
                        />
                        Exclude Speeders
                      </label>
                      {editingDraft.caseExclusionRules.excludeSpeeders && (
                        <div className="flex items-center gap-2 pl-6">
                          <span className="text-xs text-slate-500">Duration threshold:</span>
                          <input 
                            type="number"
                            value={editingDraft.caseExclusionRules.speedingThreshold}
                            onChange={(e) => setEditingDraft({
                              ...editingDraft,
                              caseExclusionRules: { ...editingDraft.caseExclusionRules, speedingThreshold: Number(e.target.value) }
                            })}
                            className="w-16 p-1.5 border border-slate-200 rounded text-xs outline-none"
                          />
                          <span className="text-xs text-slate-400">seconds</span>
                        </div>
                      )}
                    </div>

                    {/* Exclude straightliners */}
                    <div className="border border-slate-200 p-4 rounded-2xl flex items-center justify-between">
                      <div>
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                          <input 
                            type="checkbox"
                            checked={editingDraft.caseExclusionRules.excludeStraightliners}
                            onChange={(e) => setEditingDraft({
                              ...editingDraft,
                              caseExclusionRules: { ...editingDraft.caseExclusionRules, excludeStraightliners: e.target.checked }
                            })}
                            className="rounded text-purple-600"
                          />
                          Exclude Straightliners
                        </label>
                        <p className="text-[10px] text-slate-400 pl-6 mt-1">Filters responses where numerical variance is 0 (straight-line responses).</p>
                      </div>
                    </div>

                    {/* Exclude amended responses */}
                    <div className="border border-slate-200 p-4 rounded-2xl flex items-center justify-between">
                      <div>
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                          <input 
                            type="checkbox"
                            checked={editingDraft.caseExclusionRules.excludeAmendments}
                            onChange={(e) => setEditingDraft({
                              ...editingDraft,
                              caseExclusionRules: { ...editingDraft.caseExclusionRules, excludeAmendments: e.target.checked }
                            })}
                            className="rounded text-purple-600"
                          />
                          Exclude Amended Records
                        </label>
                        <p className="text-[10px] text-slate-400 pl-6 mt-1">Exclude cases that have active response amendments Override history.</p>
                      </div>
                    </div>

                    {/* Minimum Completion rate */}
                    <div className="border border-slate-200 p-4 rounded-2xl space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800">Minimum Completion Rate</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input 
                          type="number"
                          step="0.05"
                          min="0"
                          max="1"
                          value={editingDraft.caseExclusionRules.minCompletionRate}
                          onChange={(e) => setEditingDraft({
                            ...editingDraft,
                            caseExclusionRules: { ...editingDraft.caseExclusionRules, minCompletionRate: Number(e.target.value) }
                          })}
                          className="w-16 p-1.5 border border-slate-200 rounded text-xs outline-none"
                        />
                        <span className="text-xs text-slate-500">(e.g. 0.80 = 80% answered variables)</span>
                      </div>
                    </div>
                  </div>

                  {/* Explicit Case Exclusions list */}
                  <div className="border-t border-slate-100 pt-6 space-y-4">
                    <h4 className="text-xs font-bold text-slate-900 uppercase">Explicit Exclusions list (Ad-hoc removal)</h4>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        placeholder="Submission/Case ID (e.g. sub-123)"
                        value={newExclusionSubId}
                        onChange={(e) => setNewExclusionSubId(e.target.value)}
                        className="p-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-purple-600"
                      />
                      <input 
                        type="text"
                        placeholder="Exclusion Rationale (e.g. known double entry)"
                        value={newExclusionReason}
                        onChange={(e) => setNewExclusionReason(e.target.value)}
                        className="flex-1 p-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-purple-600"
                      />
                      <button 
                        onClick={handleAddExplicitExclusion}
                        className="px-3 py-2 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 transition"
                      >
                        Add Case Exclusion
                      </button>
                    </div>

                    {Object.keys(editingDraft.explicitExclusions).length > 0 && (
                      <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-100">
                        {Object.entries(editingDraft.explicitExclusions).map(([subId, reason]: any) => (
                          <div key={subId} className="flex justify-between items-center text-xs">
                            <div>
                              <span className="font-mono font-bold text-purple-600">{subId}</span>: <span className="text-slate-600">{reason}</span>
                            </div>
                            <button 
                              onClick={() => handleDeleteExplicitExclusion(subId)}
                              className="text-rose-600 hover:bg-rose-50 p-1 rounded transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 5: TRANSFORMATIONS / DERIVED VARIABLES */}
              {draftStep === 5 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left panel - Add transformation form */}
                  <div className="lg:col-span-1 border border-slate-200 p-5 rounded-2xl bg-slate-50/50 space-y-4">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">New Derived Variable</h4>
                    
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Variable Identity</label>
                      <input 
                        type="text"
                        value={newTrans.id}
                        onChange={(e) => setNewTrans({ ...newTrans, id: e.target.value.replace(/[^a-zA-Z0-9_]/g, '') })}
                        placeholder="e.g. gad_total"
                        className="w-full p-2 border border-slate-200 rounded-lg text-xs outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Variable Label</label>
                      <input 
                        type="text"
                        value={newTrans.label}
                        onChange={(e) => setNewTrans({ ...newTrans, label: e.target.value })}
                        placeholder="e.g. Sum of GAD items"
                        className="w-full p-2 border border-slate-200 rounded-lg text-xs outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Formula Operator</label>
                      <select 
                        value={newTrans.formulaType}
                        onChange={(e) => setNewTrans({ ...newTrans, formulaType: e.target.value })}
                        className="w-full p-2 border border-slate-200 rounded-lg text-xs bg-white outline-none"
                      >
                        <option value="sum">Sum of variables</option>
                        <option value="mean">Mean of variables</option>
                        <option value="difference">Difference (VarA - VarB)</option>
                        <option value="conditional">Conditional / Binary Cutoff</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Source Variables</label>
                      <div className="max-h-32 overflow-y-auto border border-slate-200 p-2 rounded-lg bg-white space-y-1">
                        {editingDraft.selectedVariables.map((vId: string) => {
                          const isChecked = newTrans.sourceVariables.includes(vId);
                          return (
                            <label key={vId} className="flex items-center gap-2 text-xs text-slate-700 font-semibold cursor-pointer">
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  const updated = isChecked
                                    ? newTrans.sourceVariables.filter(x => x !== vId)
                                    : [...newTrans.sourceVariables, vId];
                                  setNewTrans({ ...newTrans, sourceVariables: updated });
                                }}
                                className="rounded text-purple-600"
                              />
                              {vId}
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {newTrans.formulaType === 'conditional' && (
                      <div className="bg-white p-2.5 border border-slate-200 rounded-lg space-y-2">
                        <div className="text-[10px] font-bold text-slate-400">CONDITIONAL RULES</div>
                        <div className="flex gap-2">
                          <select 
                            value={newTrans.paramOperator}
                            onChange={(e) => setNewTrans({ ...newTrans, paramOperator: e.target.value })}
                            className="p-1 border border-slate-200 rounded text-xs bg-white outline-none"
                          >
                            <option value=">=">&gt;=</option>
                            <option value=">">&gt;</option>
                            <option value="<=">&lt;=</option>
                            <option value="<">&lt;</option>
                            <option value="==">==</option>
                          </select>
                          <input 
                            type="number"
                            value={newTrans.paramThreshold}
                            onChange={(e) => setNewTrans({ ...newTrans, paramThreshold: Number(e.target.value) })}
                            className="w-14 p-1 border border-slate-200 rounded text-xs text-center"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-bold">
                          <div>
                            <div>True Value</div>
                            <input type="number" value={newTrans.paramTrueVal} onChange={(e) => setNewTrans({ ...newTrans, paramTrueVal: Number(e.target.value) })} className="w-full mt-1 border border-slate-200 rounded p-1 text-xs text-center" />
                          </div>
                          <div>
                            <div>False Value</div>
                            <input type="number" value={newTrans.paramFalseVal} onChange={(e) => setNewTrans({ ...newTrans, paramFalseVal: Number(e.target.value) })} className="w-full mt-1 border border-slate-200 rounded p-1 text-xs text-center" />
                          </div>
                        </div>
                      </div>
                    )}

                    <button 
                      onClick={handleAddTransformation}
                      className="w-full py-2 bg-purple-600 text-white rounded-lg text-xs font-bold hover:bg-purple-700 active:scale-95 transition"
                    >
                      Add Derived Variable
                    </button>
                  </div>

                  {/* Right panel - List added transformations */}
                  <div className="lg:col-span-2 space-y-4">
                    <h3 className="text-sm font-bold text-slate-900">Configured Derived Variables ({editingDraft.transformations.length})</h3>
                    {editingDraft.transformations.length === 0 ? (
                      <div className="py-12 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
                        No custom transformation variables added yet. Add mathematical combinations on the left.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {editingDraft.transformations.map((t: any) => (
                          <div key={t.id} className="border border-slate-200 p-4 rounded-xl flex items-start justify-between bg-white">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-bold text-purple-700">{t.id}</span>
                                <span className="px-2 py-0.5 text-[9px] bg-slate-100 border border-slate-200 rounded font-bold uppercase text-slate-600">{t.formulaType}</span>
                              </div>
                              <div className="text-xs text-slate-800 font-semibold mt-1">{t.label}</div>
                              <div className="text-[10px] text-slate-400 mt-1">Source Fields: {t.sourceVariables.join(', ')}</div>
                            </div>

                            <button 
                              onClick={() => handleDeleteTransformation(t.id)}
                              className="text-rose-600 hover:bg-rose-50 p-1.5 rounded transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 6: MISSING DATA POLICY */}
              {draftStep === 6 && (
                <div className="space-y-6 max-w-xl">
                  <h3 className="text-sm font-bold text-slate-900">Define Missing Data Resolution Policies</h3>
                  <p className="text-xs text-slate-500">Configure reproducible strategies for handling missing participant answers.</p>

                  <div className="space-y-4 border border-slate-200 p-5 rounded-2xl">
                    <label className="flex items-start gap-2.5 text-xs font-bold text-slate-800 cursor-pointer">
                      <input 
                        type="checkbox"
                        checked={editingDraft.missingDataConfig.completeCaseFilter}
                        onChange={(e) => setEditingDraft({
                          ...editingDraft,
                          missingDataConfig: { ...editingDraft.missingDataConfig, completeCaseFilter: e.target.checked }
                        })}
                        className="rounded text-purple-600 mt-0.5"
                      />
                      <div>
                        <span>Filter Out Incomplete Cases (Complete-Case Analysis)</span>
                        <p className="font-normal text-[10px] text-slate-400 mt-1">Automatically discards a participant row entirely if any of the selected variables are empty.</p>
                      </div>
                    </label>

                    <div className="border-t border-slate-100 pt-4 space-y-2">
                      <label className="text-[11px] font-bold text-slate-600 uppercase">Missing Values Numerical Label</label>
                      <input 
                        type="text"
                        value={editingDraft.missingDataConfig.missingValueLabel}
                        onChange={(e) => setEditingDraft({
                          ...editingDraft,
                          missingDataConfig: { ...editingDraft.missingDataConfig, missingValueLabel: e.target.value }
                        })}
                        placeholder="e.g. -999"
                        className="w-24 p-2 border border-slate-200 rounded-lg text-xs outline-none focus:border-purple-600 font-bold text-slate-700"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 7: PREVIEW, VALIDATION, AND FREEZE */}
              {draftStep === 7 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* Left Panel - Validation check */}
                    <div className="lg:col-span-1 border border-slate-200 p-5 rounded-2xl space-y-4 bg-slate-50/50">
                      <h4 className="text-xs font-bold text-slate-900 uppercase">Dataset Schema Verification</h4>
                      
                      {validation.blockers.length > 0 ? (
                        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl space-y-2 text-xs">
                          <div className="font-bold flex items-center gap-1.5 text-rose-700">
                            <AlertTriangle className="w-4 h-4 shrink-0" /> validation Blockers Detected
                          </div>
                          <ul className="list-disc pl-4 space-y-1">
                            {validation.blockers.map((b, i) => <li key={i}>{b}</li>)}
                          </ul>
                        </div>
                      ) : (
                        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Draft Schema Validated successfully!
                        </div>
                      )}

                      {validation.warnings.length > 0 && (
                        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-xl space-y-2 text-xs">
                          <div className="font-bold flex items-center gap-1.5 text-amber-700">
                            <Info className="w-4 h-4 shrink-0" /> Schema Warnings
                          </div>
                          <ul className="list-disc pl-4 space-y-1">
                            {validation.warnings.map((w, i) => <li key={i}>{w}</li>)}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-col gap-2 pt-4">
                        <button 
                          disabled={validation.blockers.length > 0 || previewLoading}
                          onClick={handleFetchPreview}
                          className="w-full py-2.5 bg-slate-900 text-white hover:bg-slate-850 rounded-xl text-xs font-bold disabled:opacity-50 transition"
                        >
                          {previewLoading ? 'Compiling Preview...' : 'Compute Live Dataset Preview'}
                        </button>
                        
                        <button 
                          disabled={validation.blockers.length > 0 || !draftPreview || loading}
                          onClick={handleFreezeDataset}
                          className="w-full py-2.5 bg-purple-600 text-white hover:bg-purple-700 rounded-xl text-xs font-bold disabled:opacity-50 transition flex items-center justify-center gap-1.5"
                        >
                          <Lock className="w-3.5 h-3.5" /> Freeze & Commit Version
                        </button>
                      </div>
                    </div>

                    {/* Right Panel - Live Preview Output */}
                    <div className="lg:col-span-2 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900">Dataset Preview Table</h3>
                        {draftPreview && (
                          <div className="flex flex-wrap gap-2">
                            <button 
                              onClick={handleExportDatasetPdf}
                              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" /> PDF Report
                            </button>
                            <button 
                              onClick={() => exportToCSV(editingDraft.name, draftPreview.cases, editingDraft.selectedVariables, editingDraft.transformations)}
                              className="px-2.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-bold flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" /> CSV
                            </button>
                            <button 
                              onClick={() => exportToXLSX(editingDraft.name, draftPreview.cases, editingDraft.selectedVariables, editingDraft.transformations)}
                              className="px-2.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-bold flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" /> XLSX
                            </button>
                            <button 
                              onClick={() => exportToJSON(editingDraft.name, draftPreview.cases)}
                              className="px-2.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-bold flex items-center gap-1.5"
                            >
                              <Download className="w-3.5 h-3.5" /> JSON
                            </button>
                          </div>
                        )}
                      </div>

                      {!draftPreview ? (
                        <div className="py-24 border border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
                          Click "Compute Live Dataset Preview" on the left to verify exclusion statistics and see the clean matrix.
                        </div>
                      ) : (
                        <div className="space-y-4 text-xs">
                          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                            <div className="text-center">
                              <div className="text-slate-400 text-[9px] uppercase font-bold">Total Raw Submissions</div>
                              <div className="font-bold text-slate-800 text-base">{draftPreview.totalRawCount}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-slate-400 text-[9px] uppercase font-bold text-emerald-600">Included Cases</div>
                              <div className="font-bold text-emerald-600 text-base">{draftPreview.cases.length}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-slate-400 text-[9px] uppercase font-bold text-rose-500">Excluded Cases</div>
                              <div className="font-bold text-rose-500 text-base">{draftPreview.excludedCases.length}</div>
                            </div>
                          </div>

                          <div className="overflow-x-auto max-h-48 border border-slate-100 rounded-xl">
                            <table className="w-full text-left text-[11px] border-collapse">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                  <th className="p-2 font-semibold">Participant Code</th>
                                  {editingDraft.selectedVariables.map((vId: string) => (
                                    <th key={vId} className="p-2 font-mono font-bold text-purple-600">{vId}</th>
                                  ))}
                                  {editingDraft.transformations.map((t: any) => (
                                    <th key={t.id} className="p-2 font-mono font-bold text-indigo-600">{t.id}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {draftPreview.cases.slice(0, 5).map((c: any, i: number) => (
                                  <tr key={i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                                    <td className="p-2 font-semibold text-slate-700">{c.participantId}</td>
                                    {editingDraft.selectedVariables.map((vId: string) => (
                                      <td key={vId} className="p-2 font-mono text-slate-600">{c.values[vId]}</td>
                                    ))}
                                    {editingDraft.transformations.map((t: any) => (
                                      <td key={t.id} className="p-2 font-mono text-indigo-600 font-bold">{c.values[t.id]}</td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <div className="text-[10px] text-slate-400 italic">Showing up to the first 5 compiled cases in grid preview. Export CSV for the full clean matrix.</div>

                          <div className="pt-4">
                            <DatasetVisualizer 
                              cases={draftPreview.cases}
                              selectedVariables={editingDraft.selectedVariables}
                              transformations={editingDraft.transformations}
                              allVariablesMetadata={variables}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              )}

            </div>

          </div>
        )}

        {/* ==================================== */}
        {/* VIEW 4: FROZEN DATASET VERSIONS      */}
        {/* ==================================== */}
        {subTab === 'versions' && !editingDraft && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left/Middle Column - Versions List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
                <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <Lock className="text-purple-600 w-5 h-5" /> Immutable Frozen Datasets
                </h2>

                {loading ? (
                  <div className="py-12 text-center text-slate-500 flex items-center justify-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin text-purple-600" /> Loading versions...
                  </div>
                ) : frozenVersions.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-xs">
                    No immutable dataset versions frozen yet. Complete a draft workflow and freeze to publish.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-100 rounded-xl">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <th className="p-3 font-semibold">ID</th>
                          <th className="p-3 font-semibold">Dataset Name</th>
                          <th className="p-3 font-semibold">Version</th>
                          <th className="p-3 font-semibold">Frozen At</th>
                          <th className="p-3 font-semibold">Provenance</th>
                          <th className="p-3"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {frozenVersions.map((v) => (
                          <tr key={v.id} className="border-b border-slate-100 hover:bg-purple-50/20 transition">
                            <td className="p-3 font-mono font-bold text-slate-500">{v.id}</td>
                            <td className="p-3 font-semibold text-slate-900">{v.name}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-md font-bold">
                                v{v.version_number}
                              </span>
                            </td>
                            <td className="p-3 text-slate-500">{new Date(v.created_at).toLocaleDateString()}</td>
                            <td className="p-3 font-semibold text-slate-500">{v.provenance.casesIncluded} cases</td>
                            <td className="p-3 text-right">
                              <button 
                                onClick={() => loadVersionDetail(v.id)}
                                className="px-2.5 py-1 bg-purple-600 text-white text-[10px] font-bold rounded-lg hover:bg-purple-700 transition"
                              >
                                Inspect / Export
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {selectedVersion && (
                <div className="mt-4">
                  <DatasetVisualizer 
                    cases={selectedVersion.cases}
                    selectedVariables={selectedVersion.version.selectedVariables}
                    transformations={selectedVersion.version.transformations}
                    allVariablesMetadata={variables}
                  />
                </div>
              )}
            </div>

            {/* Right Column - Version Inspector & Reproducibility checks */}
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 min-h-[400px]">
                <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
                  <ShieldAlert className="text-purple-600 w-4 h-4" /> Version Audit & Provenance
                </h3>

                {!selectedVersion ? (
                  <div className="py-24 text-center text-slate-400 text-xs">
                    Select a frozen version from the table to inspect details, verify data-fingerprints, and perform export actions.
                  </div>
                ) : (
                  <div className="space-y-5 text-xs">
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-2">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400 font-semibold">Fingerprint Check:</span>
                        {selectedVersion.version.isSourceChanged ? (
                          <span className="text-rose-600 font-bold uppercase flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" /> Source Changed
                          </span>
                        ) : (
                          <span className="text-emerald-600 font-bold uppercase flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Reproducible
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                        {selectedVersion.version.isSourceChanged 
                          ? 'WARNING: Raw submissions or amendments have altered since this dataset was frozen. To incorporate updates, use Redraft to build a new version.'
                          : 'VERIFIED: Underlying participant records are unaltered. This copy is 100% reproducible.'
                        }
                      </div>
                    </div>

                    {/* Metadata summary */}
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Created by:</span>
                        <span className="font-bold text-slate-700">{selectedVersion.version.provenance.creator}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Frozen timestamp:</span>
                        <span className="font-bold text-slate-700">{new Date(selectedVersion.version.created_at).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Total variables:</span>
                        <span className="font-bold text-slate-700">{selectedVersion.version.provenance.variableCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Cases Included:</span>
                        <span className="font-bold text-slate-700">{selectedVersion.version.provenance.casesIncluded}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Cases Excluded:</span>
                        <span className="font-bold text-slate-700">{selectedVersion.version.provenance.casesExcluded}</span>
                      </div>
                      {selectedVersion.version.provenance.qualityFlagRationale && (
                        <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded text-[10px] text-slate-500 italic">
                          {selectedVersion.version.provenance.qualityFlagRationale}
                        </div>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
                      {/* Explore in Analysis */}
                      <button 
                        onClick={() => onExploreAnalysis(selectedVersion.version.id)}
                        className="w-full py-2 bg-slate-900 text-white hover:bg-slate-850 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Explore in Analysis Workspace
                      </button>

                      {/* Publish to Public Catalog */}
                      <button 
                         onClick={() => setShowPublishingWindow(true)}
                        className="w-full py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 fill-current" /> Publish to Public Catalog
                      </button>
                      {/* Explore in Regression & Modeling */}
                      {onExploreModeling && (
                        <button 
                          onClick={() => onExploreModeling(selectedVersion.version.id)}
                          className="w-full py-2 bg-purple-600 text-white hover:bg-purple-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" /> Explore in Regression & Modeling
                        </button>
                      )}

                      {/* Explore in Psychometrics */}
                      {onExplorePsychometrics && (
                        <button 
                          onClick={() => onExplorePsychometrics(selectedVersion.version.id)}
                          className="w-full py-2 bg-purple-100 text-purple-800 hover:bg-purple-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                        >
                          <ShieldAlert className="w-3.5 h-3.5" /> Explore in Reliability & Psychometrics
                        </button>
                      )}

                      {/* Explore in EFA */}
                      {onExploreEfa && (
                        <button 
                          onClick={() => onExploreEfa(selectedVersion.version.id)}
                          className="w-full py-2 bg-indigo-100 text-indigo-800 hover:bg-indigo-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                        >
                          <BarChart2 className="w-3.5 h-3.5" /> Explore in Factor Analysis (EFA)
                        </button>
                      )}

                      {/* Explore in Statistical Analysis */}
                      {onExploreAnalyze && (
                        <button 
                          onClick={() => onExploreAnalyze(selectedVersion.version.id)}
                          className="w-full py-2 bg-amber-100 text-amber-800 hover:bg-amber-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                        >
                          <Calculator className="w-3.5 h-3.5" /> Explore in Statistical Analysis
                        </button>
                      )}

                      {/* APA / LaTeX Generator */}
                      <button 
                        onClick={() => setShowApaPreprintModal(true)}
                        className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <FileText className="w-3.5 h-3.5" /> APA / LaTeX Generator
                      </button>

                      {/* Export PDF Report */}
                      <button 
                        onClick={() => {
                          exportDetailedResearchDatasetPdf({
                            datasetName: selectedVersion.version.name,
                            description: selectedVersion.version.description,
                            projectId,
                            generatedAt: selectedVersion.version.created_at,
                            generatedBy: selectedVersion.version.provenance?.creator || 'Lead Investigator',
                            submissions: selectedVersion.cases,
                            variables,
                            selectedVariables: selectedVersion.version.selectedVariables,
                            transformations: selectedVersion.version.transformations,
                            fingerprint: selectedVersion.version.fingerprint
                          });
                          triggerNotification(`Exporting Detailed PDF Report for ${selectedVersion.version.name}`, 'info');
                        }}
                        className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
                      >
                        <FileText className="w-4 h-4" /> Export Detailed PDF Report
                      </button>

                      {/* Export CSV/JSON/Codebook */}
                      <div className="grid grid-cols-4 gap-2">
                        <button 
                          onClick={() => exportToCSV(selectedVersion.version.name, selectedVersion.cases, selectedVersion.version.selectedVariables, selectedVersion.version.transformations)}
                          className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg transition flex items-center justify-center gap-1"
                          title="Export CSV"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
                        </button>
                        <button 
                          onClick={() => exportToXLSX(selectedVersion.version.name, selectedVersion.cases, selectedVersion.version.selectedVariables, selectedVersion.version.transformations)}
                          className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg transition flex items-center justify-center gap-1"
                          title="Export XLSX"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" /> XLSX
                        </button>
                        <button 
                          onClick={() => exportToJSON(selectedVersion.version.name, selectedVersion.cases)}
                          className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg transition flex items-center justify-center gap-1"
                          title="Export JSON"
                        >
                          <FileJson className="w-3.5 h-3.5" /> JSON
                        </button>
                        <button 
                          onClick={() => exportCodebook(selectedVersion.version.name, selectedVersion.version.description, variables, selectedVersion.version.selectedVariables, selectedVersion.version.variableOverrides, selectedVersion.version.transformations)}
                          className="py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold rounded-lg transition flex items-center justify-center gap-1"
                          title="Export Codebook"
                        >
                          <FileText className="w-3.5 h-3.5" /> Book
                        </button>
                      </div>

                      {/* Google Sheets Export */}
                      <button 
                        disabled={exportingToSheets}
                        onClick={handleExportToSheets}
                        className="w-full py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        {exportingToSheets ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <img src="https://www.google.com/favicon.ico" className="w-3.5 h-3.5" alt="Google" />
                        )}
                        Export to Google Sheets
                      </button>

                      {/* Re-draft */}
                      <button 
                        onClick={() => handleReDraftVersion(selectedVersion.version.id)}
                        className="w-full py-2 bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                      >
                        <Copy className="w-3.5 h-3.5" /> Re-draft Version parameters
                      </button>
                    </div>
                  </div>
                )}
              </div>
              {/* GEMINI AI ASSISTANT FOR RESEARCHER */}
              {selectedVersion && (
                <div className="mt-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 h-[500px] flex flex-col">
                  <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
                    <Sparkles className="text-purple-600 w-4 h-4" /> AI Data Assistant
                  </h3>
                  <div className="flex-1 min-h-0">
                    <GeminiChatbox mode="researcher" contextId={selectedVersion.version.id} contextData={selectedVersion} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      {showPublishingWindow && selectedVersion && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-8">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-full flex flex-col relative overflow-hidden">
               <button onClick={() => setShowPublishingWindow(false)} className="absolute top-4 right-4 z-10 text-slate-400 hover:text-slate-800">
                  &times; Close
               </button>
               <div className="flex-1 overflow-auto">
                  <PublishingWindow 
                     projectId={projectId} 
                     datasetVersionId={selectedVersion.version.id} 
                     onPublishComplete={(url) => window.open(url, '_blank')}
                  />
               </div>
            </div>
         </div>
      )}
      {showApaPreprintModal && selectedVersion && (
        <ApaPreprintModal 
          isOpen={showApaPreprintModal}
          onClose={() => setShowApaPreprintModal(false)}
          versionDetail={selectedVersion}
          triggerNotification={triggerNotification}
        />
      )}
    </div>
    </div>
  );
}
