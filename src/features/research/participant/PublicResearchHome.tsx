import React, { useState, useMemo } from 'react';
import { ResearchPublication, ResearchInstrument, InstrumentVersion } from '../../../types';
import { Search, Clock, Globe, ArrowRight, ShieldCheck, Database, Calendar, FlaskConical, X, CheckCircle2, UserCheck, Sparkles, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface PublicResearchHomeProps {
  publications: ResearchPublication[];
  instruments: ResearchInstrument[];
  versions: InstrumentVersion[];
  onParticipate: (pubId: string) => void;
}

export function PublicResearchHome({ publications, instruments, versions, onParticipate }: PublicResearchHomeProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStudy, setSelectedStudy] = useState<ResearchPublication | null>(null);

  // Filter ONLY public, active, and discovery-enabled publications
  const discoverablePublications = useMemo(() => {
    return publications.filter(p => 
      (p.mode === 'public' || (p as any).accessPolicy === 'public') && 
      p.status === 'active' && 
      (p.publicDiscovery?.appearInDiscovery === true || (p as any).isDiscovery === true)
    );
  }, [publications]);

  // Extract unique categories for filter pills
  const availableCategories = useMemo(() => {
    const cats = new Set<string>();
    discoverablePublications.forEach(p => {
      const cat = p.publicDiscovery?.category;
      if (cat) cats.add(cat);
    });
    return Array.from(cats);
  }, [discoverablePublications]);

  const filteredPubs = useMemo(() => {
    return discoverablePublications.filter(p => {
      const categoryMatch = selectedCategory === 'all' || (p.publicDiscovery?.category || 'General Research') === selectedCategory;

      const rawTags = (p as any).discoveryTags;
      const tags = Array.isArray(rawTags) ? rawTags : (rawTags && typeof rawTags === 'object' && Array.isArray((rawTags as any).tags) ? (rawTags as any).tags : []);
      const matchesTags = tags.some((t: string) => t && typeof t === 'string' && t.toLowerCase().includes(searchTerm.toLowerCase()));

      const textMatch = !searchTerm || 
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (p.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.publicDiscovery?.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        matchesTags;

      return categoryMatch && textMatch;
    });
  }, [discoverablePublications, selectedCategory, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        
        {/* HERO SECTION */}
        <div className="bg-gradient-to-br from-indigo-950/90 via-slate-900/95 to-purple-950/90 rounded-3xl p-8 sm:p-12 text-white mb-10 shadow-xl border border-white/10 backdrop-blur-2xl relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-72 h-72 bg-purple-500/10 blur-[90px] rounded-full pointer-events-none"></div>
          <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#c084fc_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>
          
          <div className="relative z-10 max-w-3xl">
            <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-400/20 inline-flex items-center gap-2 mb-4 backdrop-blur-sm font-sans">
              <FlaskConical className="w-3.5 h-3.5 text-purple-300" />
              Public Research Portal • Open Science • Ethics Approved
            </span>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-4 font-sans leading-tight bg-gradient-to-r from-white via-purple-100 to-indigo-200 bg-clip-text text-transparent">
              Participate in Active Psychological Science
            </h1>

            <p className="text-base sm:text-lg text-slate-300 mb-8 leading-relaxed font-sans max-w-2xl">
              Contribute to validated psychological, clinical, and behavioral studies. Your responses help researchers establish norms, validate measurement scales, and advance human understanding.
            </p>

            {/* SEARCH INPUT FIELD */}
            <div className="relative max-w-2xl">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search active studies by keyword, topic, or researcher..."
                className="w-full pl-12 pr-10 py-4 rounded-2xl bg-white/10 border border-white/15 text-white placeholder-slate-400 outline-none focus:border-purple-400 focus:bg-white/15 transition backdrop-blur-md font-sans text-sm shadow-inner"
              />
              {searchTerm && (
                <button 
                  onClick={() => setSearchTerm('')} 
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded-full transition"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* CATEGORY FILTER PILLS */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="w-4 h-4 text-purple-600" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-sans">Filter by Research Domain</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer font-sans ${
                selectedCategory === 'all'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              All Research Domains ({discoverablePublications.length})
            </button>
            {availableCategories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer font-sans ${
                  selectedCategory === cat
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* STUDY CATALOG GRID */}
        {filteredPubs.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-200/80 rounded-3xl shadow-sm p-8">
            <Database className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-900 mb-2 font-sans">No Studies Match Your Criteria</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-6 font-sans">
              There are currently no active public studies matching "{searchTerm || selectedCategory}". Try adjusting your search keywords or domain filter.
            </p>
            <button
              onClick={() => { setSearchTerm(''); setSelectedCategory('all'); }}
              className="px-5 py-2.5 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-xl font-bold text-xs transition font-sans cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPubs.map(pub => (
              <motion.div 
                key={pub.id}
                whileHover={{ y: -4 }}
                className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden"
                onClick={() => setSelectedStudy(pub)}
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 border border-purple-100 font-sans">
                      {pub.publicDiscovery?.category || 'General Research'}
                    </span>
                    {pub.collectionWindowEnd && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/60 text-amber-700 flex items-center gap-1 font-sans">
                        <Calendar className="w-3 h-3" /> Closing Soon
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-purple-600 transition font-sans leading-tight">
                    {pub.title}
                  </h3>

                  <p className="text-sm text-slate-600 line-clamp-3 mb-6 font-sans leading-relaxed">
                    {pub.description || 'Participate in this active psychological research study.'}
                  </p>
                </div>

                <div>
                  {/* METADATA CHIPS */}
                  <div className="bg-slate-50/80 rounded-2xl p-3.5 border border-slate-100 mb-5 flex items-center justify-between text-xs text-slate-500 font-medium font-sans">
                    <span className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-slate-400" /> 
                      {pub.publicDiscovery?.language || 'English'}
                    </span>
                    <span className="flex items-center gap-1 text-slate-600">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> 
                      {pub.allowAnonymous ? 'Anonymous' : 'Verified ID'}
                    </span>
                  </div>

                  <div className="border-t border-slate-100 pt-4 flex items-center justify-between text-xs font-bold text-purple-600 font-sans group-hover:text-purple-700">
                    <span>View Study Details</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* STUDY DETAIL MODAL */}
      <AnimatePresence>
        {selectedStudy && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md"
            onClick={() => setSelectedStudy(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] border border-slate-100"
              onClick={e => e.stopPropagation()}
            >
              {/* MODAL HEADER */}
              <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 p-6 sm:p-8 text-white relative border-b border-white/10">
                <button 
                  onClick={() => setSelectedStudy(null)}
                  className="absolute right-4 top-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>

                <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-400/20 inline-block mb-3 font-sans">
                  {selectedStudy.publicDiscovery?.category || 'General Research'}
                </span>

                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-3 font-sans text-white leading-tight">
                  {selectedStudy.title}
                </h2>

                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-300 font-sans">
                  <span>Researcher: <strong className="text-white">{selectedStudy.publicDiscovery?.researcherDisplayName || 'Verified Principal Investigator'}</strong></span>
                  <span>•</span>
                  <span>Language: <strong className="text-white">{selectedStudy.publicDiscovery?.language || 'English'}</strong></span>
                </div>
              </div>
              
              {/* MODAL BODY */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6 font-sans">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Study Overview</h3>
                  <p className="text-slate-700 leading-relaxed text-sm">
                    {selectedStudy.description || 'This research study evaluates specific psychological measures to build standardized population norms and advance scientific literature.'}
                  </p>
                </div>
                
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/70 space-y-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> 
                    Eligibility & Ethical Governance
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedStudy.publicDiscovery?.participantRequirementsSummary || 'Standard participation rules apply. You will review a detailed informed consent summary before answering questions.'}
                  </p>
                  
                  <div className="pt-3 border-t border-slate-200/80 flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                      Anonymous: {selectedStudy.allowAnonymous ? 'Yes' : 'No'}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                      Consent Flow Required: {selectedStudy.requireConsent ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* MODAL FOOTER */}
              <div className="p-5 sm:p-6 border-t border-slate-100 bg-slate-50 flex justify-end items-center gap-3 font-sans">
                <button 
                  onClick={() => setSelectedStudy(null)} 
                  className="px-5 py-2.5 text-slate-600 font-bold text-xs hover:bg-slate-200/60 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    const pubId = selectedStudy.id;
                    setSelectedStudy(null);
                    onParticipate(pubId);
                  }} 
                  className="px-7 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-purple-500/20 cursor-pointer flex items-center gap-2"
                >
                  <span>Participate in Study</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

