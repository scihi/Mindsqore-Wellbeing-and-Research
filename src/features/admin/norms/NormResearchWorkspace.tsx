import React, { useState, useMemo } from 'react';
import { Search, Plus, BookOpen, AlertCircle, Check, ThumbsUp, ThumbsDown, HelpCircle, ArrowRight, ShieldAlert, Star } from 'lucide-react';
import { CandidateSource, NormTarget, SourceQualityRating } from './normsTypes';

interface NormResearchWorkspaceProps {
  sources: CandidateSource[];
  targets: NormTarget[];
  onAddSource: (source: CandidateSource) => void;
  onAddReview: (review: { sourceId: string; targetId: string; targetType: any; level: any; notes: string; approved: boolean }) => void;
  currentUser: any;
}

export function NormResearchWorkspace({
  sources,
  targets,
  onAddSource,
  onAddReview,
  currentUser
}: NormResearchWorkspaceProps) {
  const [search, setSearch] = useState('');
  const [selectedSource, setSelectedSource] = useState<CandidateSource | null>(null);
  
  // Create Source Form State
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formAuthors, setFormAuthors] = useState('');
  const [formYear, setFormYear] = useState(new Date().getFullYear());
  const [formPublisher, setFormPublisher] = useState('');
  const [formDoi, setFormDoi] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formInstrument, setFormInstrument] = useState('');
  const [formVersion, setFormVersion] = useState('1.0');
  const [formLanguage, setFormLanguage] = useState('English');
  const [formRegion, setFormRegion] = useState('United States');
  const [formPopulation, setFormPopulation] = useState('');
  const [formRecruitment, setFormRecruitment] = useState('');
  const [formSampleSize, setFormSampleSize] = useState(100);
  const [formAgeRange, setFormAgeRange] = useState('18 - 65');
  const [formGenderComp, setFormGenderComp] = useState('50% Female, 50% Male');
  const [formEduStrat, setFormEduStrat] = useState('Representative sample');
  const [formAdminMode, setFormAdminMode] = useState('Digital self-report');
  const [formScoringMethod, setFormScoringMethod] = useState('');
  const [formMean, setFormMean] = useState('');
  const [formSd, setFormSd] = useState('');
  const [formLimitations, setFormLimitations] = useState('');
  const [formCompNotes, setFormCompNotes] = useState('');
  const [formQuality, setFormQuality] = useState<SourceQualityRating>('high');

  // Review Form State
  const [reviewTargetId, setReviewTargetId] = useState('');
  const [reviewLevel, setReviewLevel] = useState('Exact Match');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewApproved, setReviewApproved] = useState(true);

  // Filter sources
  const filteredSources = useMemo(() => {
    return sources.filter(s => {
      const query = search.toLowerCase();
      return (
        s.title.toLowerCase().includes(query) ||
        s.authors.toLowerCase().includes(query) ||
        s.instrumentName.toLowerCase().includes(query) ||
        s.countryRegion.toLowerCase().includes(query)
      );
    });
  }, [sources, search]);

  const handleCreateSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formAuthors || !formInstrument) {
      alert('Please fill out all required fields.');
      return;
    }

    const newSource: CandidateSource = {
      id: `src-${Date.now()}`,
      title: formTitle,
      authors: formAuthors,
      publicationYear: formYear,
      publisherOrRepository: formPublisher,
      doi: formDoi || undefined,
      url: formUrl || undefined,
      accessDate: new Date().toISOString().split('T')[0],
      licenseStatus: 'Academic / Peer-reviewed citation',
      instrumentName: formInstrument,
      instrumentVersion: formVersion,
      language: formLanguage,
      countryRegion: formRegion,
      populationDescription: formPopulation,
      recruitmentMethod: formRecruitment || undefined,
      sampleSize: formSampleSize,
      ageRange: formAgeRange,
      sexGenderComposition: formGenderComp || undefined,
      educationStratification: formEduStrat || undefined,
      administrationMode: formAdminMode,
      scoringMethodology: formScoringMethod,
      descriptiveStats: {
        mean: formMean ? parseFloat(formMean) : undefined,
        sd: formSd ? parseFloat(formSd) : undefined
      },
      limitations: formLimitations,
      compatibilityNotes: formCompNotes,
      evidenceQuality: formQuality,
      createdAt: new Date().toISOString()
    };

    onAddSource(newSource);
    setSelectedSource(newSource);
    setShowCreateForm(false);
    resetForm();
  };

  const handleCreateReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSource || !reviewTargetId) return;

    const target = targets.find(t => t.id === reviewTargetId);
    if (!target) return;

    onAddReview({
      sourceId: selectedSource.id,
      targetId: reviewTargetId,
      targetType: target.type,
      level: reviewLevel as any,
      notes: reviewNotes,
      approved: reviewApproved
    });

    setReviewNotes('');
    alert('Compatibility review completed successfully!');
  };

  const resetForm = () => {
    setFormTitle('');
    setFormAuthors('');
    setFormYear(new Date().getFullYear());
    setFormPublisher('');
    setFormDoi('');
    setFormUrl('');
    setFormInstrument('');
    setFormVersion('1.0');
    setFormLanguage('English');
    setFormRegion('United States');
    setFormPopulation('');
    setFormRecruitment('');
    setFormSampleSize(100);
    setFormAgeRange('18 - 65');
    setFormGenderComp('50% Female, 50% Male');
    setFormEduStrat('Representative sample');
    setFormAdminMode('Digital self-report');
    setFormScoringMethod('');
    setFormMean('');
    setFormSd('');
    setFormLimitations('');
    setFormCompNotes('');
    setFormQuality('high');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* COLUMN 1: RESEARCH SOURCES LIST */}
      <div className="lg:col-span-1 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Candidate Sources ({filteredSources.length})</h3>
          <button
            onClick={() => setShowCreateForm(true)}
            className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow shadow-indigo-200"
          >
            <Plus className="w-4 h-4" />
            <span>Add Source</span>
          </button>
        </div>

        {/* SEARCH BOX */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
          <input
            type="text"
            placeholder="Search publications/topics..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-white rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-indigo-500 shadow-sm"
          />
        </div>

        {/* SOURCE CARDS */}
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1 scrollbar-thin">
          {filteredSources.map(s => {
            const isSelected = selectedSource?.id === s.id;
            return (
              <div
                key={s.id}
                onClick={() => {
                  setSelectedSource(s);
                  setShowCreateForm(false);
                }}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-left ${
                  isSelected 
                    ? 'bg-indigo-50/50 border-indigo-200 shadow-sm' 
                    : 'bg-white border-slate-200/60 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="font-bold text-slate-800 text-xs line-clamp-2 leading-tight">
                    {s.title}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase shrink-0 ${
                    s.evidenceQuality === 'high' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                    s.evidenceQuality === 'medium' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                    'bg-slate-50 text-slate-500 border border-slate-100'
                  }`}>
                    {s.evidenceQuality} Quality
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1 truncate">
                  {s.authors} • {s.publicationYear}
                </p>
                <div className="flex items-center justify-between mt-2.5 text-[9px] text-slate-500 font-medium">
                  <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200/20 font-mono">
                    N = {s.sampleSize.toLocaleString()}
                  </span>
                  <span>{s.countryRegion}</span>
                </div>
              </div>
            );
          })}
          {filteredSources.length === 0 && (
            <p className="text-center text-xs text-slate-400 py-6">No research sources found.</p>
          )}
        </div>
      </div>

      {/* COLUMN 2 & 3: FORM OR SELECTED DETAILED VIEW */}
      <div className="lg:col-span-2">
        {showCreateForm ? (
          /* CREATE SOURCE FORM */
          <form onSubmit={handleCreateSource} className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm text-left space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-slate-900 text-base">Register New Candidate Research Source</h3>
              <button 
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="text-xs text-slate-400 hover:text-slate-600 font-bold"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Publication Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. A Brief Measure for Assessing Generalized Anxiety Disorder"
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Authors *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Spitzer, R. L., Kroenke, K., et al."
                  value={formAuthors}
                  onChange={e => setFormAuthors(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Pub Year *</label>
                  <input
                    type="number"
                    required
                    value={formYear}
                    onChange={e => setFormYear(parseInt(e.target.value) || new Date().getFullYear())}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Sample Size *</label>
                  <input
                    type="number"
                    required
                    value={formSampleSize}
                    onChange={e => setFormSampleSize(parseInt(e.target.value) || 100)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Publisher/Repository</label>
                <input
                  type="text"
                  placeholder="e.g. Archives of Internal Medicine"
                  value={formPublisher}
                  onChange={e => setFormPublisher(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">DOI (Digital Object Identifier)</label>
                <input
                  type="text"
                  placeholder="e.g. 10.1001/archinte.166.10.1092"
                  value={formDoi}
                  onChange={e => setFormDoi(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Instrument Name Evaluated *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Generalized Anxiety Disorder Scale"
                  value={formInstrument}
                  onChange={e => setFormInstrument(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Inst. Version</label>
                  <input
                    type="text"
                    value={formVersion}
                    onChange={e => setFormVersion(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Evidence Quality</label>
                  <select
                    value={formQuality}
                    onChange={e => setFormQuality(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs cursor-pointer"
                  >
                    <option value="high">High Quality (Peer-reviewed)</option>
                    <option value="medium">Medium Quality (Academic/Institutional)</option>
                    <option value="low">Low Quality (Convenience/Unpublished)</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2 grid grid-cols-2 gap-4 border-t border-slate-100 pt-3">
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Cohort Description</label>
                  <textarea
                    placeholder="e.g. Outpatient clinic attendees with moderate-to-severe symptoms..."
                    value={formPopulation}
                    onChange={e => setFormPopulation(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Limitations</label>
                  <textarea
                    placeholder="e.g. Convenience sample of students only, may lack geriatric sensitivity."
                    value={formLimitations}
                    onChange={e => setFormLimitations(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">URL (Source link)</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={formUrl}
                    onChange={e => setFormUrl(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Language</label>
                  <input
                    type="text"
                    value={formLanguage}
                    onChange={e => setFormLanguage(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Region/Country</label>
                  <input
                    type="text"
                    value={formRegion}
                    onChange={e => setFormRegion(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow transition cursor-pointer mt-4"
            >
              Commit Source to Research Database
            </button>
          </form>
        ) : selectedSource ? (
          /* DETAILED SOURCE DETAILS WITH COMPATIBILITY REVIEW ATTACHER */
          <div className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm text-left space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">Verified Candidate Source</span>
                <h3 className="font-extrabold text-slate-900 text-lg leading-tight mt-1">{selectedSource.title}</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  By {selectedSource.authors} ({selectedSource.publicationYear})
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase shrink-0 ${
                selectedSource.evidenceQuality === 'high' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' :
                'bg-amber-50 text-amber-600 border border-amber-200'
              }`}>
                {selectedSource.evidenceQuality} Quality
              </span>
            </div>

            {/* METADATA GRID */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs font-medium">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Sample Size</span>
                <span className="text-slate-800 font-bold block mt-0.5">N = {selectedSource.sampleSize.toLocaleString()}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Geographic Focus</span>
                <span className="text-slate-800 font-bold block mt-0.5">{selectedSource.countryRegion}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Target Instrument</span>
                <span className="text-slate-800 font-bold block mt-0.5 truncate">{selectedSource.instrumentName}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Admin Mode</span>
                <span className="text-slate-800 font-semibold block mt-0.5">{selectedSource.administrationMode}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px]">License / Terms</span>
                <span className="text-slate-800 font-semibold block mt-0.5 truncate">{selectedSource.licenseStatus}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-slate-400 block text-[10px]">URL / DOI Link</span>
                {selectedSource.url ? (
                  <a href={selectedSource.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 font-bold hover:underline block mt-0.5 truncate">
                    {selectedSource.doi || 'Open Link ↗'}
                  </a>
                ) : (
                  <span className="text-slate-400 block mt-0.5">None</span>
                )}
              </div>
            </div>

            {/* DETAILS */}
            <div className="space-y-3.5 text-xs">
              <div>
                <h4 className="font-extrabold text-slate-700 uppercase tracking-wider text-[10px]">Cohort Demographics & Population</h4>
                <p className="text-slate-600 mt-1 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {selectedSource.populationDescription}
                </p>
              </div>
              <div>
                <h4 className="font-extrabold text-slate-700 uppercase tracking-wider text-[10px]">Known Methodological Limitations</h4>
                <p className="text-slate-600 mt-1 leading-relaxed bg-rose-50/20 p-3 rounded-xl border border-rose-100/30 text-rose-800">
                  {selectedSource.limitations}
                </p>
              </div>
            </div>

            {/* INTERACTIVE COMPATIBILITY REVIEW */}
            <div className="border-t border-slate-200 pt-5 space-y-4">
              <div className="flex items-center gap-2 text-indigo-900 font-bold text-sm">
                <ShieldAlert className="w-4.5 h-4.5 text-indigo-500" />
                <span>Perform Norm Compatibility Review</span>
              </div>
              <p className="text-slate-400 text-[11px] leading-normal">
                Before this research dataset can be utilized to produce standard normative scoring, a human expert must review compatibility of target item set, raw score limits, language, administration variables, and clinical construct.
              </p>

              <form onSubmit={handleCreateReview} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">Target Assessment Output</label>
                    <select
                      value={reviewTargetId}
                      onChange={e => setReviewTargetId(e.target.value)}
                      required
                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 cursor-pointer"
                    >
                      <option value="">-- Select Target --</option>
                      {targets.map(t => (
                        <option key={t.id} value={t.id}>
                          [{t.type.toUpperCase().substring(0,6)}] {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">Assigned Compatibility Level</label>
                    <select
                      value={reviewLevel}
                      onChange={e => setReviewLevel(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 cursor-pointer"
                    >
                      <option value="Exact Match">Exact Match (Same item set and scale bounds)</option>
                      <option value="Strong Match">Strong Match (High construct alignment)</option>
                      <option value="Partial Match">Partial Match (Adapted or shortened version)</option>
                      <option value="Research Reference Only">Research Reference Only (Informational)</option>
                      <option value="Incompatible">Incompatible (Incompatible raw bounds/item set)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">Review Notes & Calibration Mappings</label>
                  <textarea
                    required
                    placeholder="Provide specific notes detailing compatibility, translation variables, mathematical transformations, or constraints..."
                    value={reviewNotes}
                    onChange={e => setReviewNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-slate-200/50 pt-2 bg-white/40 p-2 rounded-lg">
                  <span className="font-bold text-[10px] text-slate-500">Authorize for Norm Creation?</span>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-1.5 font-bold text-[11px] text-emerald-600 cursor-pointer">
                      <input
                        type="radio"
                        checked={reviewApproved}
                        onChange={() => setReviewApproved(true)}
                        className="cursor-pointer"
                      />
                      <span>Approve</span>
                    </label>
                    <label className="flex items-center gap-1.5 font-bold text-[11px] text-rose-500 cursor-pointer">
                      <input
                        type="radio"
                        checked={!reviewApproved}
                        onChange={() => setReviewApproved(false)}
                        className="cursor-pointer"
                      />
                      <span>Reject</span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!reviewTargetId}
                  className="w-full py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold rounded-xl transition cursor-pointer"
                >
                  Commit Compatibility Review
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center text-center text-slate-400">
            <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
            <h4 className="font-bold text-slate-600">Select a candidate source to get started</h4>
            <p className="text-xs max-w-sm mt-1 leading-normal">
              Browse candidate peer-reviewed studies on the left panel or click "Add Source" to register a new clinical standard publication.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
