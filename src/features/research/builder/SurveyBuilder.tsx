import React, { useState, useEffect, useCallback } from 'react';
import { ResearchInstrument, InstrumentVersion, InstrumentSection, InstrumentSettings, User, InstrumentQuestion, ResearchPublication, Questionnaire, CompositeAssessment } from '../../../types';
import { INITIAL_COMPOSITES, INITIAL_QUESTIONNAIRES } from '../../../services/database';
import { ArrowLeft, Save, Play, CheckCircle, AlertTriangle, Settings, FileText, Layers, Archive, History, Plus, ArrowUp, ArrowDown, Copy, Trash2, ExternalLink, RefreshCw, BookOpen, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { QuestionEditor } from './QuestionEditor';
import { InstrumentRenderer } from './InstrumentRenderer';
import { QuestionPropertiesSidebar } from './QuestionPropertiesSidebar';
import { VersionDiffViewer } from './VersionDiffViewer';
import { LogicTreeInspector } from './LogicTreeInspector';
import { instrumentService, apiCall } from '../../../services/researchBackend';
import { googleWorkspaceService } from '../../../lib/googleWorkspace';

interface SurveyBuilderProps {
  projectId: string;
  instrumentId: string;
  instruments: ResearchInstrument[];
  setInstruments: React.Dispatch<React.SetStateAction<ResearchInstrument[]>>;
  versions: InstrumentVersion[];
  setVersions: React.Dispatch<React.SetStateAction<InstrumentVersion[]>>;
  currentUser: User;
  questionnaires?: Questionnaire[];
  composites?: CompositeAssessment[];
  publications?: ResearchPublication[];
  setPublications?: React.Dispatch<React.SetStateAction<ResearchPublication[]>>;
  onOpenPublication?: (id: string) => void;
  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success'|'error'|'info') => void;
  logEvent: (action: string, type: any, id: string, details: string) => void;
}

function processClientQuestionnaireImport(
  questionnaire: Questionnaire,
  existingSections: InstrumentSection[]
): { newSection: InstrumentSection; freshQuestions: InstrumentQuestion[] } {
  const existingQIds = new Set<string>();
  existingSections.forEach((sec) => {
    (sec.questions || []).forEach((q) => {
      if (q && q.id) existingQIds.add(q.id);
    });
  });

  const sourceQnaireId = (questionnaire.id || 'qnaire').toString().toLowerCase().replace(/[^a-z0-9]/g, '_');
  const freshSectionId = `sec-imp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  const freshQuestions: InstrumentQuestion[] = [];

  (questionnaire.questions || []).forEach((q: any, idx: number) => {
    const originalId = (q.id || `q${idx + 1}`).toString();
    const baseFreshId = `q_${sourceQnaireId}_${originalId}`.replace(/[^a-zA-Z0-9_]/g, '_');
    let candidateId = baseFreshId;
    let counter = 1;
    while (existingQIds.has(candidateId)) {
      candidateId = `${baseFreshId}_${counter++}`;
    }
    existingQIds.add(candidateId);

    const isReverse = Boolean(q.reverseScored || q.isReverseCoded || q.reverse);

    const options = (q.options || []).map((o: any, oIdx: number) => {
      const val = o.value !== undefined ? String(o.value) : (o.code !== undefined ? String(o.code) : (o.id !== undefined ? String(o.id) : String(oIdx + 1)));
      const scoreVal = o.score !== undefined && !isNaN(Number(o.score)) ? Number(o.score) : (!isNaN(Number(val)) ? Number(val) : oIdx + 1);
      return {
        id: o.id || `opt-${oIdx + 1}`,
        value: val,
        code: o.code || val,
        label: o.label || o.text || val,
        score: scoreVal
      };
    });

    let qType: any = 'single_choice';
    if (q.type === 'likert') {
      qType = 'single_choice';
    } else if (q.type) {
      qType = q.type;
    }

    freshQuestions.push({
      id: candidateId,
      variableName: candidateId,
      title: q.text || q.title || q.prompt || `Question ${idx + 1}`,
      description: q.description || '',
      type: qType,
      required: q.required !== undefined ? q.required : true,
      order: idx,
      isSafetyItem: Boolean(q.isSafetyItem || q.id === 'q9' || q.id === 'q11' || q.id === 'q24' || q.id === 'q52'),
      options: options,
      scaleMin: q.scaleMin,
      scaleMax: q.scaleMax,
      minLabel: q.minLabel,
      maxLabel: q.maxLabel
    });
  });

  const newSection: InstrumentSection = {
    id: freshSectionId,
    title: questionnaire.title,
    description: questionnaire.description || `Imported scale from ${questionnaire.title}`,
    order: existingSections.length,
    questions: freshQuestions
  };

  return { newSection, freshQuestions };
}

function processClientCompositeImport(
  composite: CompositeAssessment,
  allQuestionnaires: Questionnaire[],
  existingSections: InstrumentSection[]
): InstrumentSection[] {
  let accumulatedSections = [...existingSections.filter(s => s.questions && s.questions.length > 0)];

  const getQnaireByScaleId = (scaleId: string) => {
    return allQuestionnaires.find((q: any) =>
      q.id === scaleId ||
      q.scaleId === scaleId ||
      q.id?.replace(/^q-/, '') === scaleId.replace(/^q-/, '') ||
      scaleId.replace(/^q-/, '') === q.id?.replace(/^q-/, '')
    );
  };

  for (const comp of composite.components) {
    const qnaire = getQnaireByScaleId(comp.scaleId);
    if (!qnaire) continue;

    const imported = processClientQuestionnaireImport(qnaire, accumulatedSections);
    accumulatedSections.push(imported.newSection);
  }

  return accumulatedSections;
}

export function SurveyBuilder({
  projectId, instrumentId, instruments, setInstruments, versions, setVersions,
  currentUser, questionnaires = [], composites = INITIAL_COMPOSITES, publications = [], setPublications, onOpenPublication, onBack, triggerNotification, logEvent,
}: SurveyBuilderProps) {
  const [view, setView] = useState<'build' | 'preview' | 'validation' | 'settings' | 'assign' | 'history' | 'logic'>('build');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);

  // Assessment Library Picker State
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [libraryTab, setLibraryTab] = useState<'questionnaires' | 'composites'>('questionnaires');
  const [searchQuery, setSearchQuery] = useState('');
  const [importingQId, setImportingQId] = useState<string | null>(null);
  
  const instrument = instruments.find(i => i.id === instrumentId);
  const [localSections, setLocalSections] = useState<InstrumentSection[]>([]);
  const [localSettings, setLocalSettings] = useState<InstrumentSettings | null>(null);
  const [localTitle, setLocalTitle] = useState("");
  const [localDescription, setLocalDescription] = useState("");
  const [isCreatingForm, setIsCreatingForm] = useState(false);

  const [selectedOldVersionId, setSelectedOldVersionId] = useState<string>('');
  const [selectedNewVersionId, setSelectedNewVersionId] = useState<string>('draft');

  // Sync / Initialize default old version comparison target
  useEffect(() => {
    if (instrument) {
      const instVers = versions
        .filter(v => v.instrumentId === instrument.id)
        .sort((a, b) => b.versionNumber - a.versionNumber);
      
      if (instVers.length > 0) {
        if (!selectedOldVersionId) {
          // Default old version to latest published version
          setSelectedOldVersionId(instVers[0].id);
        }
      }
    }
  }, [versions, instrument, selectedOldVersionId]);

  // Initialize draft version if it doesn't exist
  useEffect(() => {
    if (instrument) {
      if (instrument.sections && instrument.sections.length > 0) {
        setLocalSections(instrument.sections);
      } else if (instrument.questions && instrument.questions.length > 0) {
        // Handle legacy flat questions by wrapping them in a default section
        setLocalSections([{
          id: 'sec-legacy-' + Date.now(),
          title: 'Section 1',
          description: 'Legacy Questions',
          order: 0,
          questions: instrument.questions
        }]);
      } else {
        setLocalSections([{
          id: 'sec-' + Date.now(),
          title: 'Section 1',
          order: 0,
          questions: []
        }]);
      }
      setLocalSettings(instrument.settings || {
        defaultLanguage: instrument.language,
        showProgressIndicator: true,
        showQuestionNumbers: true,
        presentationMode: 'one_at_a_time',
        randomizeQuestionOrder: false,
        randomizeOptionOrder: false,
        allowResponseEditing: false,
        allowSaveAndResume: true,
        isAnonymous: false,
        requiresAuthentication: false
      });
      setLocalTitle(instrument.title);
      setLocalDescription(instrument.description || "");
    }
  }, [instrument]);

  const handleManualSave = async () => {
    if (!instrument) return;
    setIsSaving(true);
    setSaveError(false);
    try {
      const updated = await instrumentService.update(instrument.id, {
        title: localTitle,
        description: localDescription,
        sections: localSections,
        settings: localSettings
      });
      setInstruments(prev => prev.map(i => i.id === instrument.id ? updated : i));
      setLastSaved(new Date());
      triggerNotification('Draft saved manually', 'success');
    } catch (err: any) {
      setSaveError(true);
      triggerNotification(err.message || 'Failed to save draft', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  
  const validationErrors: { type: 'error' | 'warning', message: string, qId?: string }[] = [];
  const varNames = new Set<string>();
  
  const hasAnyQuestions = localSections.some(sec => sec.questions && sec.questions.length > 0);
  if (!hasAnyQuestions) {
    validationErrors.push({ type: 'error', message: "The survey instrument must contain at least one question." });
  }
  
  localSections.forEach((sec, sIdx) => {
    sec.questions.forEach((q, qIdx) => {
      if (!q.variableName || q.variableName.trim() === '') {
         validationErrors.push({ type: 'error', message: `Question ${qIdx + 1} in Section ${sIdx + 1} ('${q.title || 'Untitled'}') is missing a variable name.`, qId: q.id });
      } else {
         if (varNames.has(q.variableName)) {
           validationErrors.push({ type: 'error', message: `Duplicate variable name '${q.variableName}' in Question ${qIdx + 1}, Section ${sIdx + 1}.`, qId: q.id });
         } else if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(q.variableName)) {
           validationErrors.push({ type: 'error', message: `Invalid variable name '${q.variableName}' in Question ${qIdx + 1}. Only alphanumeric characters and underscores are allowed.`, qId: q.id });
         }
         varNames.add(q.variableName);
      }
      
      if (['single_choice', 'multiple_choice', 'dropdown'].includes(q.type)) {
        if (!q.options || q.options.length < 1) {
           validationErrors.push({ type: 'error', message: `Choice Question ${qIdx + 1} in Section ${sIdx + 1} requires at least 1 option.`, qId: q.id });
        } else {
           const codes = new Set();
           q.options.forEach(o => {
             if (codes.has(o.code)) {
               validationErrors.push({ type: 'error', message: `Duplicate option code '${o.code}' in Question ${qIdx + 1}, Section ${sIdx + 1}.`, qId: q.id });
             }
             codes.add(o.code);
           });
        }
      }
      
      if (q.logic && q.logic.length > 0) {
        q.logic.forEach((rule, rIdx) => {
           if (rule.action === 'skip_to_section' && !rule.targetId) {
             validationErrors.push({ type: 'error', message: `Logic Rule ${rIdx + 1} in Question ${qIdx + 1} is missing a target section.`, qId: q.id });
           }
           rule.conditions.forEach((cond, cIdx) => {
              if (!cond.sourceQuestionId) {
                validationErrors.push({ type: 'error', message: `Logic Condition ${cIdx + 1} in Rule ${rIdx + 1} for Question ${qIdx + 1} is missing a source question.`, qId: q.id });
              }
           });
        });
      }
    });
  });

  const handlePublish = async () => {
    if (!instrument) return;
        
    const hasAnyQuestions = localSections.some(sec => sec.questions && sec.questions.length > 0);
    const isValid = localSections.length > 0 && hasAnyQuestions;
    if (!isValid || validationErrors.length > 0) {
      triggerNotification('Cannot publish: Please fix validation errors first.', 'error');
      setView('validation');
      return;
    }

    
    try {
      setIsSaving(true);
      // Auto-save before publishing
      await instrumentService.update(instrument.id, {
        title: localTitle,
        description: localDescription,
        sections: localSections,
        settings: localSettings
      });
      
      const published = await instrumentService.publishVersion(instrument.id);
      
      setVersions(prev => [published, ...prev]);
      setInstruments(prev => prev.map(i => i.id === instrument.id ? {
         ...i,
         status: 'published',
         latestPublishedVersionId: published.id,
         activeDraftVersionId: undefined,
         updatedAt: new Date().toISOString()
      } : i));
      
      logEvent('PUBLISH_INSTRUMENT', 'instrument', instrument.id, 'Published instrument version ' + published.versionNumber);
      triggerNotification('Instrument published successfully', 'success');
      onBack();
    } catch (err: any) {
      triggerNotification(err.message || 'Failed to publish instrument', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateGoogleForm = async () => {
    if (!instrument) return;

    setIsCreatingForm(true);
    try {
      // Create a dummy instrument version from local state for the service
      const tempVersion: any = {
        titleSnapshot: localTitle,
        descriptionSnapshot: localDescription,
        sections: localSections
      };

      const { formUrl, responderUrl } = await googleWorkspaceService.createFormFromInstrument("", tempVersion);
      
      triggerNotification('Google Form created successfully!', 'success');
      window.open(responderUrl, '_blank');
      
      logEvent('CREATE_GOOGLE_FORM', 'instrument', instrument.id, 'Created Google Form integration.');
    } catch (err: any) {
      triggerNotification(err.message || 'Error creating Google Form', 'error');
    } finally {
      setIsCreatingForm(false);
    }
  };

  if (!instrument || !localSettings) {
    return <div className="p-8 text-center">Loading Instrument...</div>;
  }

  const getActiveQuestion = () => {
     if (!activeQuestionId) return null;
     for (const s of localSections) {
        const q = s.questions.find(q => q.id === activeQuestionId);
        if (q) return { question: q, sectionId: s.id };
     }
     return null;
  };
  const activeQ = getActiveQuestion();

  const addQuestion = (sectionId: string) => {
    const newQ: InstrumentQuestion = {
      id: 'q-' + Date.now(),
      variableName: 'var_' + Date.now(),
      title: 'New Question',
      order: 0,
      type: 'multiple_choice',
      required: true,
      options: [{ id: 'opt_1', code: '1', label: 'Option 1', order: 1 }, { id: 'opt_2', code: '2', label: 'Option 2', order: 2 }]
    };
    
    setLocalSections(prev => prev.map(s => {
      if (s.id === sectionId) {
        return { ...s, questions: [...s.questions, newQ] };
      }
      return s;
    }));
    setActiveQuestionId(newQ.id);
  };

  const addSection = () => {
    setLocalSections(prev => [
      ...prev,
      {
        id: 'sec-' + Date.now(),
        title: 'New Section',
        order: prev.length,
        questions: []
      }
    ]);
  };

  const deleteSection = (sectionId: string) => {
    const targetSec = localSections.find(s => s.id === sectionId);
    if (!targetSec) return;
    const qCount = (targetSec.questions || []).length;
    if (qCount > 0) {
      if (!window.confirm(`Are you sure you want to delete section "${targetSec.title || 'Untitled Section'}" and its ${qCount} question(s)?`)) {
        return;
      }
    }
    const remaining = localSections.filter(s => s.id !== sectionId);
    setLocalSections(remaining);
    if (activeQuestionId && targetSec.questions.some(q => q.id === activeQuestionId)) {
      setActiveQuestionId(null);
    }
    triggerNotification(`Section "${targetSec.title || 'Section'}" deleted`, 'info');
  };

  const moveSectionUp = (idx: number) => {
    if (idx <= 0) return;
    setLocalSections(prev => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[idx - 1];
      next[idx - 1] = temp;
      return next;
    });
  };

  const moveSectionDown = (idx: number) => {
    if (idx >= localSections.length - 1) return;
    setLocalSections(prev => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[idx + 1];
      next[idx + 1] = temp;
      return next;
    });
  };

  const allQuestionnaires = (questionnaires && questionnaires.length > 0) ? questionnaires : INITIAL_QUESTIONNAIRES;

  const filteredQuestionnaires = allQuestionnaires.filter(q => {
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    const categoryName = (q as any).category || q.categoryId || '';
    return (
      q.title.toLowerCase().includes(term) ||
      (q.description && q.description.toLowerCase().includes(term)) ||
      categoryName.toLowerCase().includes(term)
    );
  });

  const filteredComposites = composites.filter(c => {
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    return (
      c.title.toLowerCase().includes(term) ||
      (c.description && c.description.toLowerCase().includes(term))
    );
  });

  const handleImportAssessment = async (selectedQ: Questionnaire) => {
    setImportingQId(selectedQ.id);
    try {
      const payload = {
        questionnaire: selectedQ,
        projectId: projectId
      };
      const res = await apiCall<any>(`/api/research/instruments/${instrumentId}/import-assessment`, 'POST', payload);

      if (res && res.section) {
        setLocalSections(prev => {
          const nonEmp = prev.filter(s => s.questions && s.questions.length > 0);
          return [...nonEmp, res.section];
        });
        if (res.section.questions && res.section.questions.length > 0) {
          setActiveQuestionId(res.section.questions[0].id);
        }
        triggerNotification(
          `Imported "${selectedQ.title}" into survey! Auto-generated scoring draft created.`,
          'success'
        );
        if (logEvent) {
          logEvent('IMPORT_ASSESSMENT', 'instrument', instrumentId, `Imported questionnaire ${selectedQ.title}`);
        }
      }
      setShowLibraryPicker(false);
    } catch (err: any) {
      console.warn('Server import assessment failed, applying client-side fallback:', err);
      try {
        const clientResult = processClientQuestionnaireImport(selectedQ, localSections);
        setLocalSections(prev => {
          const nonEmp = prev.filter(s => s.questions && s.questions.length > 0);
          return [...nonEmp, clientResult.newSection];
        });
        if (clientResult.newSection.questions && clientResult.newSection.questions.length > 0) {
          setActiveQuestionId(clientResult.newSection.questions[0].id);
        }
        triggerNotification(
          `Imported "${selectedQ.title}" into survey!`,
          'success'
        );
        setShowLibraryPicker(false);
      } catch (fallbackErr: any) {
        triggerNotification(err.message || 'Failed to import assessment', 'error');
      }
    } finally {
      setImportingQId(null);
    }
  };

  const handleImportComposite = async (selectedComp: CompositeAssessment) => {
    setImportingQId(selectedComp.id);
    try {
      const allQnaires = allQuestionnaires;
      const res = await apiCall<any>(
        `/api/research/instruments/${instrumentId}/import-composite`,
        'POST',
        { composite: selectedComp, questionnaires: allQnaires, projectId: projectId }
      );

      if (res && res.sections) {
        setLocalSections(res.sections);
        const firstQ = res.sections.flatMap((s: any) => s.questions || [])[0];
        if (firstQ) {
          setActiveQuestionId(firstQ.id);
        }
        triggerNotification(
          `Imported composite "${selectedComp.title}" (${res.componentDraftIds?.length || selectedComp.components.length} sections)! Component & composite scoring drafts created.`,
          'success'
        );
        if (logEvent) {
          logEvent('IMPORT_COMPOSITE', 'instrument', instrumentId, `Imported composite assessment ${selectedComp.title}`);
        }
      }
      setShowLibraryPicker(false);
    } catch (err: any) {
      console.warn('Server import composite failed, applying client-side fallback:', err);
      try {
        const fallbackSections = processClientCompositeImport(selectedComp, allQuestionnaires, localSections);
        setLocalSections(fallbackSections);
        const firstQ = fallbackSections.flatMap((s: any) => s.questions || [])[0];
        if (firstQ) {
          setActiveQuestionId(firstQ.id);
        }
        triggerNotification(
          `Imported composite "${selectedComp.title}" into survey!`,
          'success'
        );
        setShowLibraryPicker(false);
      } catch (fallbackErr: any) {
        triggerNotification(err.message || 'Failed to import composite assessment', 'error');
      }
    } finally {
      setImportingQId(null);
    }
  };

  // Mock draft version for renderer
  const previewDraftVersion: InstrumentVersion = {
    id: 'preview',
    instrumentId: instrument.id,
    versionNumber: 0,
    status: 'draft',
    titleSnapshot: localTitle,
    descriptionSnapshot: localDescription,
    sections: localSections,
    settings: localSettings,
    createdBy: currentUser?.id || currentUser?.username || 'guest',
    createdAt: new Date().toISOString()
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Builder Header */}
      <header className="bg-white border-b border-slate-200 flex items-center justify-between px-4 h-14 flex-shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition" title="Back">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-bold text-slate-900">{localTitle || 'Untitled Instrument'}</h2>
            <p className="text-xs text-slate-500 capitalize">{instrument?.status || 'draft'} • {activeQuestionId ? 'Editing Question' : 'Overview'}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {(['build', 'preview', 'validation', 'settings', 'assign', 'history', 'logic'] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 text-xs font-bold rounded-md capitalize transition ${
                view === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {v === 'assign' ? 'Publish & Assign' : v === 'history' ? 'Version History' : v === 'logic' ? 'Logic Inspector' : v}
            </button>
          ))}
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={handleCreateGoogleForm}
            disabled={isCreatingForm || isSaving}
            className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition disabled:opacity-50"
            title="Create Google Form"
          >
            {isCreatingForm ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
            )}
          </button>
          <button onClick={handleManualSave} disabled={isSaving} className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition" title="Save Draft">
            <Save className="w-5 h-5" />
          </button>
          <button 
            onClick={handlePublish}
            disabled={isSaving}
            className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-lg transition shadow-sm"
          >
            Publish Version
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {view === 'build' && (
          <>
            <div className="w-64 bg-white border-r border-slate-200 flex flex-col">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900 text-sm">Outline</h3>
                <div className="flex items-center gap-1">
                  <button 
                    onClick={() => setShowLibraryPicker(true)} 
                    className="px-2 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold rounded-lg border border-purple-200 transition flex items-center gap-1"
                    title="Import full questionnaire from Assessment Library"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Library</span>
                  </button>
                  <button onClick={addSection} className="p-1 hover:bg-slate-100 rounded text-purple-600" title="Add empty section">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {localSections.map(s => (
                  <div key={s.id} className="space-y-1 p-1 bg-slate-50/50 rounded-lg border border-slate-100 mb-2">
                    <div className="px-2 py-1.5 text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between group">
                      <span className="truncate flex-1 pr-1" title={s.title}>{s.title || 'Untitled Section'}</span>
                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            addQuestion(s.id);
                          }}
                          className="p-1 hover:bg-purple-100 text-purple-600 rounded transition"
                          title="Add question to section"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSection(s.id);
                          }}
                          className="p-1 hover:bg-rose-100 text-slate-400 hover:text-rose-600 rounded transition"
                          title="Delete Section"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {s.questions.map(q => (
                      <button
                        key={q.id}
                        onClick={() => setActiveQuestionId(q.id)}
                        className={`w-full text-left px-3 py-2 text-sm rounded-lg transition truncate ${
                          activeQuestionId === q.id ? 'bg-purple-50 text-purple-700 font-medium' : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {q.title || 'Untitled Question'}
                      </button>
                    ))}
                    {s.questions.length === 0 && (
                      <p className="px-3 py-1 text-[11px] text-slate-400 italic">No questions yet</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex-1 bg-slate-50 overflow-y-auto p-8 flex flex-col">
              {activeQuestionId ? (
                <QuestionEditor 
                  question={localSections.flatMap(s => s.questions).find(q => q.id === activeQuestionId)!}
                  onUpdate={(updates) => {
                    setLocalSections(prev => prev.map(s => ({
                      ...s,
                      questions: s.questions.map(q => q.id === activeQuestionId ? { ...q, ...updates } : q)
                    })));
                  }}
                  onDelete={() => {
                    setLocalSections(prev => prev.map(s => ({
                      ...s,
                      questions: s.questions.filter(q => q.id !== activeQuestionId)
                    })));
                    setActiveQuestionId(null);
                  }}
                  isSelected={true}
                  onSelect={() => {}}
                  onMoveUp={() => {
                    const qId = activeQuestionId;
                    setLocalSections(prev => prev.map(s => {
                      const idx = s.questions.findIndex(q => q.id === qId);
                      if (idx > 0) {
                        const newQs = [...s.questions];
                        const temp = newQs[idx];
                        newQs[idx] = newQs[idx - 1];
                        newQs[idx - 1] = temp;
                        return { ...s, questions: newQs };
                      }
                      return s;
                    }));
                  }}
                  onMoveDown={() => {
                    const qId = activeQuestionId;
                    setLocalSections(prev => prev.map(s => {
                      const idx = s.questions.findIndex(q => q.id === qId);
                      if (idx !== -1 && idx < s.questions.length - 1) {
                        const newQs = [...s.questions];
                        const temp = newQs[idx];
                        newQs[idx] = newQs[idx + 1];
                        newQs[idx + 1] = temp;
                        return { ...s, questions: newQs };
                      }
                      return s;
                    }));
                  }}
                  onDuplicate={() => {
                    const qId = activeQuestionId;
                    const activeQObj = localSections.flatMap(s => s.questions).find(q => q.id === qId);
                    if (!activeQObj) return;
                    const duplicated: InstrumentQuestion = {
                      ...activeQObj,
                      id: 'q-' + Date.now(),
                      variableName: 'var_' + Date.now(),
                      title: activeQObj.title + ' (Copy)'
                    };
                    setLocalSections(prev => prev.map(s => {
                      const idx = s.questions.findIndex(q => q.id === qId);
                      if (idx !== -1) {
                        const newQs = [...s.questions];
                        newQs.splice(idx + 1, 0, duplicated);
                        return { ...s, questions: newQs };
                      }
                      return s;
                    }));
                  }}
                />
              ) : (
                <div className="max-w-4xl w-full mx-auto space-y-6">
                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">Survey Sections Overview</h2>
                      <p className="text-xs text-slate-500 mt-1">Manage, reorder, or delete questionnaire sections and their questions.</p>
                    </div>
                    <button
                      onClick={addSection}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition shadow-sm"
                    >
                      <Plus className="w-4 h-4" /> Add New Section
                    </button>
                  </div>

                  {localSections.length === 0 ? (
                    <div className="bg-white p-12 rounded-2xl border border-dashed border-slate-300 text-center space-y-4">
                      <Layers className="w-12 h-12 text-purple-300 mx-auto" />
                      <div>
                        <h3 className="font-bold text-slate-800">No Sections in Survey</h3>
                        <p className="text-xs text-slate-500 mt-1">Add a section or import from the Assessment Library to start building.</p>
                      </div>
                      <button
                        onClick={addSection}
                        className="px-4 py-2 bg-purple-600 text-white text-xs font-bold rounded-lg hover:bg-purple-700 transition"
                      >
                        Add Section
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {localSections.map((sec, sIdx) => (
                        <div key={sec.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-mono font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-md">
                                  Section {sIdx + 1}
                                </span>
                                <input
                                  type="text"
                                  value={sec.title || ''}
                                  onChange={(e) => {
                                    const newTitle = e.target.value;
                                    setLocalSections(prev => prev.map(s => s.id === sec.id ? { ...s, title: newTitle } : s));
                                  }}
                                  className="text-base font-bold text-slate-900 bg-transparent outline-none border-b border-transparent focus:border-purple-400 py-0.5 flex-1"
                                  placeholder="Section Title"
                                />
                              </div>
                              <input
                                type="text"
                                value={sec.description || ''}
                                onChange={(e) => {
                                  const newDesc = e.target.value;
                                  setLocalSections(prev => prev.map(s => s.id === sec.id ? { ...s, description: newDesc } : s));
                                }}
                                className="text-xs text-slate-500 bg-transparent outline-none border-b border-transparent focus:border-purple-200 w-full"
                                placeholder="Section Description (optional)"
                              />
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                onClick={() => moveSectionUp(sIdx)}
                                disabled={sIdx === 0}
                                className="p-1.5 text-slate-400 hover:text-purple-600 disabled:opacity-30 rounded hover:bg-slate-100 transition"
                                title="Move Section Up"
                              >
                                <ArrowUp className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => moveSectionDown(sIdx)}
                                disabled={sIdx === localSections.length - 1}
                                className="p-1.5 text-slate-400 hover:text-purple-600 disabled:opacity-30 rounded hover:bg-slate-100 transition"
                                title="Move Section Down"
                              >
                                <ArrowDown className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => addQuestion(sec.id)}
                                className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold rounded-lg border border-purple-200 transition flex items-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" /> Add Question
                              </button>
                              <button
                                onClick={() => deleteSection(sec.id)}
                                className="p-2 text-rose-500 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition border border-rose-200"
                                title="Delete Section"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
                              <span>{sec.questions.length} Question(s)</span>
                            </div>
                            {sec.questions.map((q, qIdx) => (
                              <div
                                key={q.id}
                                onClick={() => setActiveQuestionId(q.id)}
                                className="p-3 bg-slate-50 hover:bg-purple-50/50 rounded-xl border border-slate-100 hover:border-purple-200 transition cursor-pointer flex items-center justify-between group"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-mono text-slate-400 w-6">Q{qIdx + 1}.</span>
                                  <span className="text-sm font-medium text-slate-800 group-hover:text-purple-700 transition">
                                    {q.title || 'Untitled Question'}
                                  </span>
                                </div>
                                <span className="text-xs text-purple-600 font-bold opacity-0 group-hover:opacity-100 transition">
                                  Edit &rarr;
                                </span>
                              </div>
                            ))}
                            {sec.questions.length === 0 && (
                              <div className="p-4 bg-slate-50/50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                                No questions in this section yet. Click "Add Question" above.
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {activeQuestionId && (
              <QuestionPropertiesSidebar
                question={localSections.flatMap(s => s.questions).find(q => q.id === activeQuestionId)!}
                version={previewDraftVersion}
                onUpdate={(updates) => {
                  setLocalSections(prev => prev.map(s => ({
                    ...s,
                    questions: s.questions.map(q => q.id === activeQuestionId ? { ...q, ...updates } : q)
                  })));
                }}
              />
            )}
          </>
        )}
        
        {view === 'preview' && (
           <div className="flex-1 bg-slate-100 p-8 overflow-y-auto flex justify-center">
              <div className="max-w-3xl w-full bg-white shadow-xl rounded-2xl border border-slate-200 p-8">
                 <h1 className="text-3xl font-bold text-slate-900 mb-2">{localTitle}</h1>
                 <p className="text-slate-600 mb-8">{localDescription}</p>
                 <InstrumentRenderer 
                   version={previewDraftVersion} 
                   isPreview={true}
                 />
              </div>
           </div>
        )}
        
        {view === 'validation' && (
           <div className="flex-1 p-8 overflow-y-auto bg-slate-50" id="validation-dashboard-view">
              <div className="max-w-4xl mx-auto space-y-6">
                 <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Validation Dashboard</h2>
                    <p className="text-sm text-slate-400 font-medium">Automatic structural scan and logic analyzer diagnostics check.</p>
                 </div>

                 {validationErrors.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center shadow-sm max-w-2xl mx-auto">
                       <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4 border border-emerald-100">
                          <CheckCircle className="w-8 h-8 text-emerald-600" />
                       </div>
                       <h3 className="text-lg font-bold text-slate-950 uppercase tracking-wider">No validation issues</h3>
                       <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto font-medium leading-relaxed">
                          Your instrument passes all structural, naming, and choice integrity checks. You are fully ready to publish this version.
                       </p>
                    </div>
                 ) : (
                    <div className="space-y-4">
                       <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 flex items-center gap-3">
                          <AlertTriangle className="w-5 h-5 text-rose-600" />
                          <span className="text-xs font-bold text-rose-950 uppercase tracking-wide">
                             {validationErrors.filter(e => e.type === 'error').length} Blocker(s) must be resolved before publishing
                          </span>
                       </div>

                       <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
                          {validationErrors.map((error, idx) => {
                             const isError = error.type === 'error';
                             return (
                                <div key={idx} className="p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition hover:bg-slate-50/50">
                                   <div className="flex items-start gap-3.5">
                                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                                         isError 
                                            ? 'bg-rose-50 border-rose-100 text-rose-600' 
                                            : 'bg-amber-50 border-amber-100 text-amber-600'
                                      }`}>
                                         <AlertTriangle className="w-4.5 h-4.5" />
                                      </div>
                                      <div>
                                         <span className={`inline-block text-[9px] font-bold uppercase px-2 py-0.5 rounded-md mb-1 border ${
                                            isError 
                                               ? 'bg-rose-50 text-rose-700 border-rose-100' 
                                               : 'bg-amber-50 text-amber-700 border-amber-100'
                                         }`}>
                                            {error.type}
                                         </span>
                                         <p className="text-xs text-slate-700 font-medium leading-relaxed">{error.message}</p>
                                      </div>
                                   </div>
                                   {error.qId && (
                                      <button 
                                         onClick={() => {
                                            setView('build');
                                            setActiveQuestionId(error.qId || null);
                                         }}
                                         className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1.5 self-end sm:self-center"
                                      >
                                         <span>Fix Question</span> &rarr;
                                      </button>
                                   )}
                                </div>
                             );
                          })}
                       </div>
                    </div>
                 )}
              </div>
           </div>
        )}

        {view === 'assign' && (
           <div className="flex-1 p-8 overflow-y-auto bg-slate-50">
              <div className="max-w-4xl mx-auto space-y-6">
                 <h2 className="text-2xl font-bold text-slate-900 mb-6">Publish & Assign</h2>
                 {instrument?.status !== 'published' ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-amber-800">
                       <h3 className="font-bold mb-2">Instrument not yet published</h3>
                       <p className="text-sm">You must publish at least one version of this instrument before you can assign it to participants. Go to the 'Build' tab and click 'Publish Version'.</p>
                    </div>
                 ) : (
                    <>
                       <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
                          <div className="flex justify-between items-center mb-4">
                             <h3 className="font-bold text-slate-900">Research Publications</h3>
                             <div className="flex items-center gap-2">
                               <select 
                                  id="version-select"
                                  className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-slate-50"
                               >
                                  {versions.filter(v => v.instrumentId === instrument.id).map(v => (
                                     <option key={v.id} value={v.id}>Version {v.versionNumber} ({new Date(v.publishedAt || '').toLocaleDateString()})</option>
                                  ))}
                               </select>
                               <button
                               onClick={async () => {
                                 const selectEl = document.getElementById('version-select') as HTMLSelectElement;
                                 const selectedVersionId = selectEl ? selectEl.value : instrument.latestPublishedVersionId;
                                 if (!selectedVersionId || !setPublications || !onOpenPublication) return;
                                 try {
                                   const newPub = await apiCall<ResearchPublication>('/api/research/publications', 'POST', {
                                        projectId: projectId,
                                        instrumentId: instrument.id,
                                        instrumentVersionId: selectedVersionId,
                                        title: instrument.title + ' (Publication)',
                                        description: instrument.description || '',
                                        isDiscovery: true,
                                        mode: 'public',
                                        accessPolicy: 'public',
                                        publicDiscovery: {
                                             appearInDiscovery: true,
                                             category: 'Cognitive Science',
                                             tags: ['cognitive']
                                        },
                                        requireEligibility: false,
                                        requireConsent: false
                                   });
                                   setPublications(prev => [newPub, ...prev]);
                                   logEvent('CREATE_PUBLICATION', 'project', projectId, `Created new publication draft for version ${selectedVersionId}.`);
                                   onOpenPublication(newPub.id);
                                 } catch (err: any) {
                                   triggerNotification(err.message, 'error');
                                 }
                               }}
                               className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm rounded-lg transition"
                             >
                               + New Publication
                             </button>
                             </div>
                          </div>
                          
                          <div className="space-y-4">
                             {publications.filter(p => p.instrumentId === instrument.id).length === 0 ? (
                                <div className="text-center p-8 border border-dashed border-slate-200 rounded-xl text-slate-500 text-sm">
                                   No active publications. Create one to generate a participant access link.
                                </div>
                             ) : (
                                publications.filter(p => p.instrumentId === instrument.id).map(pub => {
                                   const pubVersion = versions.find(v => v.id === pub.instrumentVersionId);
                                   return (
                                     <div key={pub.id} className="p-4 border border-slate-200 rounded-xl hover:border-purple-300 transition flex items-center justify-between">
                                        <div>
                                           <div className="flex items-center gap-2 mb-1">
                                              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${pub.status === 'active' ? 'bg-emerald-100 text-emerald-800' : pub.status === 'draft' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-800'}`}>
                                                 {pub.status}
                                              </span>
                                              <h4 className="font-bold text-slate-900">{pub.title}</h4>
                                           </div>
                                           <p className="text-xs text-slate-500">Version: {pubVersion?.versionNumber || pub.instrumentVersionId}</p>
                                        </div>
                                        <button 
                                          onClick={() => onOpenPublication && onOpenPublication(pub.id)}
                                          className="text-purple-600 hover:text-purple-700 font-bold text-sm px-4 py-2 hover:bg-purple-50 rounded-lg transition"
                                        >
                                          Configure &rarr;
                                        </button>
                                     </div>
                                   );
                                })
                             )}
                          </div>
                       </div>
                    </>
                 )}
              </div>
           </div>
        )}

        {view === 'history' && (() => {
          const instrumentVersions = versions
            .filter(v => v.instrumentId === instrument.id)
            .sort((a, b) => b.versionNumber - a.versionNumber);

          const getQuestionsForVersion = (versionId: string) => {
            if (versionId === 'draft') {
              const flatQuestions = localSections.flatMap(s => s.questions);
              return flatQuestions.map(q => ({
                id: q.id,
                text: q.title,
                type: q.type,
                required: q.required,
                subscaleId: undefined,
                options: (q.options || []).map(o => ({
                  label: o.label,
                  value: o.code,
                  score: 0
                }))
              }));
            }

            const foundVersion = versions.find(v => v.id === versionId);
            if (!foundVersion) return [];

            const flatQuestions = foundVersion.sections.flatMap(s => s.questions);
            return flatQuestions.map(q => ({
              id: q.id,
              text: q.title,
              type: q.type,
              required: q.required,
              subscaleId: undefined,
              options: (q.options || []).map(o => ({
                label: o.label,
                value: o.code,
                score: 0
              }))
            }));
          };

          const oldQs = getQuestionsForVersion(selectedOldVersionId);
          const newQs = getQuestionsForVersion(selectedNewVersionId);

          const oldVerNumber = selectedOldVersionId === 'draft' ? 0 : versions.find(v => v.id === selectedOldVersionId)?.versionNumber;
          const newVerNumber = selectedNewVersionId === 'draft' ? 0 : versions.find(v => v.id === selectedNewVersionId)?.versionNumber;

          return (
            <div className="flex-1 p-8 overflow-y-auto bg-slate-50">
              <div className="max-w-4xl mx-auto space-y-6">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Instrument Version History</h2>
                  <p className="text-sm text-slate-500 mt-1">Select and compare different snapshot iterations of your questionnaire to view a visual diff highlighting additions, deletions, or structural changes.</p>
                </div>

                {/* Selection Bar */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                    {/* Old version selector */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Base Version (Old):</label>
                      <select
                        value={selectedOldVersionId}
                        onChange={(e) => setSelectedOldVersionId(e.target.value)}
                        className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition font-medium bg-slate-50/50"
                      >
                        <option value="" disabled>Select base version...</option>
                        <option value="draft">Current Draft (Modified)</option>
                        {instrumentVersions.map((v) => (
                          <option key={v.id} value={v.id}>
                            Version {v.versionNumber} ({new Date(v.publishedAt || '').toLocaleDateString()})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* New version selector */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Compare Version (New):</label>
                      <select
                        value={selectedNewVersionId}
                        onChange={(e) => setSelectedNewVersionId(e.target.value)}
                        className="w-full p-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition font-medium bg-slate-50/50"
                      >
                        <option value="" disabled>Select compare version...</option>
                        <option value="draft">Current Draft (Modified)</option>
                        {instrumentVersions.map((v) => (
                          <option key={v.id} value={v.id}>
                            Version {v.versionNumber} ({new Date(v.publishedAt || '').toLocaleDateString()})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Render the Visual Diff Panel */}
                {selectedOldVersionId && selectedNewVersionId ? (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                    <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
                      <History className="w-5 h-5 text-purple-600" />
                      <h3 className="font-bold text-slate-900">
                        Comparing {selectedOldVersionId === 'draft' ? 'Current Draft' : `Version ${oldVerNumber}`} with {selectedNewVersionId === 'draft' ? 'Current Draft' : `Version ${newVerNumber}`}
                      </h3>
                    </div>
                    <VersionDiffViewer
                      oldVersionQuestions={oldQs}
                      newVersionQuestions={newQs}
                      oldVersionNumber={oldVerNumber}
                      newVersionNumber={newVerNumber}
                    />
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-12 text-center text-slate-500">
                    <History className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="font-bold text-slate-700">Select Versions to Compare</p>
                    <p className="text-sm text-slate-500 mt-1">Please select both a Base Version and a Compare Version above to view structural deltas.</p>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {view === 'logic' && (
          <div className="flex-1 p-8 overflow-y-auto bg-slate-50">
            <div className="max-w-7xl mx-auto space-y-6">
              <div className="flex flex-col gap-1">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Survey Logic Inspector</h2>
                <p className="text-xs text-slate-500">
                  Analyze dynamic screening conditions, question skip rules, branching pathways, and simulate the participant experience live.
                </p>
              </div>
              <LogicTreeInspector 
                sections={localSections} 
                publications={publications} 
                instrumentId={instrumentId} 
              />
            </div>
          </div>
        )}

        {view === 'settings' && (
           <div className="flex-1 p-8 overflow-y-auto bg-slate-50">
              <div className="max-w-3xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-900 mb-6">Instrument Settings</h2>
                 <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
                    <div>
                       <h3 className="font-bold text-slate-800 mb-4">Presentation</h3>
                       <div className="space-y-3">
                          <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                            <input type="checkbox" checked={localSettings.showProgressIndicator} onChange={(e) => setLocalSettings({...localSettings, showProgressIndicator: e.target.checked})} className="rounded text-purple-600 focus:ring-purple-500" />
                            Show Progress Indicator
                          </label>
                          <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
                            <input type="checkbox" checked={localSettings.showQuestionNumbers} onChange={(e) => setLocalSettings({...localSettings, showQuestionNumbers: e.target.checked})} className="rounded text-purple-600 focus:ring-purple-500" />
                            Show Question Numbers
                          </label>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        )}
      </div>

      {/* Assessment Library Picker Modal */}
      {showLibraryPicker && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Assessment Library</h3>
                  <p className="text-xs text-slate-500">Select a validated questionnaire to import into this instrument with auto-generated draft scoring</p>
                </div>
              </div>
              <button 
                onClick={() => setShowLibraryPicker(false)}
                className="text-slate-400 hover:text-slate-600 p-2 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-white space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <button
                  onClick={() => setLibraryTab('questionnaires')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    libraryTab === 'questionnaires'
                      ? 'bg-purple-100 text-purple-700'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  Single Questionnaires ({filteredQuestionnaires.length})
                </button>
                <button
                  onClick={() => setLibraryTab('composites')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                    libraryTab === 'composites'
                      ? 'bg-purple-100 text-purple-700'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  Composite Batteries ({filteredComposites.length})
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder={
                    libraryTab === 'questionnaires'
                      ? "Search questionnaires by title, category, or description..."
                      : "Search composite batteries by title or description..."
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {libraryTab === 'questionnaires' ? (
                filteredQuestionnaires.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-medium">No questionnaires found in library.</p>
                  </div>
                ) : (
                  filteredQuestionnaires.map((q) => (
                    <div 
                      key={q.id}
                      className="p-4 rounded-xl border border-slate-200 hover:border-purple-200 hover:bg-purple-50/30 transition flex items-center justify-between gap-4 group"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm truncate">{q.title}</h4>
                          {((q as any).category || q.categoryId) && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 rounded-md">
                              {(q as any).category || q.categoryId}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2">{q.description || 'Standard assessment scale.'}</p>
                        <div className="flex items-center gap-4 text-[11px] text-slate-400 font-medium pt-1">
                          <span>{q.questions?.length || 0} Questions</span>
                          <span>•</span>
                          <span>{q.subscales?.length || 0} Subscales</span>
                          {(q.estTime || (q as any).estimatedTimeMinutes) && (
                            <>
                              <span>•</span>
                              <span>{q.estTime || `~${(q as any).estimatedTimeMinutes} min`}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => handleImportAssessment(q)}
                        disabled={importingQId === q.id}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition shadow-sm flex items-center gap-2 flex-shrink-0 disabled:opacity-50 cursor-pointer"
                      >
                        {importingQId === q.id ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Importing...</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Import Section</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))
                )
              ) : (
                filteredComposites.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm font-medium">No composite batteries found in library.</p>
                  </div>
                ) : (
                  filteredComposites.map((comp) => (
                    <div 
                      key={comp.id}
                      className="p-4 rounded-xl border border-slate-200 hover:border-purple-200 hover:bg-purple-50/30 transition flex items-center justify-between gap-4 group"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm truncate">{comp.title}</h4>
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700 rounded-md">
                            Composite Battery
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2">{comp.description || 'Multi-scale composite assessment.'}</p>
                        <div className="flex items-center gap-4 text-[11px] text-slate-400 font-medium pt-1">
                          <span>{comp.components?.length || 0} Component Scales</span>
                          <span>•</span>
                          <span>{comp.domains?.length || 0} Domains</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleImportComposite(comp)}
                        disabled={importingQId === comp.id}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition shadow-sm flex items-center gap-2 flex-shrink-0 disabled:opacity-50 cursor-pointer"
                      >
                        {importingQId === comp.id ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Importing...</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Import Composite</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))
                )
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button
                onClick={() => setShowLibraryPicker(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-200/50 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
