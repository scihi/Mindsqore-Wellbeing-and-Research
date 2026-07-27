import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Search, X, Filter, ArrowLeft, ArrowUpDown, Sparkles, BookOpen, Layers, CheckCircle2 } from 'lucide-react';
import { Category, Questionnaire } from '../../types';
import { AssessmentCard } from '../../components/common/AssessmentCard';

interface AssessmentLibraryViewProps {
  categories: Category[];
  questionnaires: Questionnaire[];
  onSelect: (id: string) => void;
  onBackToHome: () => void;
}

type SortOption = 'default' | 'alpha_asc' | 'alpha_desc' | 'newest' | 'duration_asc';
type DurationFilter = 'all' | 'short' | 'medium' | 'long';

export function AssessmentLibraryView({
  categories,
  questionnaires,
  onSelect,
  onBackToHome
}: AssessmentLibraryViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDuration, setSelectedDuration] = useState<DurationFilter>('all');
  const [selectedSort, setSelectedSort] = useState<SortOption>('default');

  // Active questionnaires only
  const activeQuestionnaires = useMemo(() => {
    return questionnaires.filter(q => q.active);
  }, [questionnaires]);

  // Dynamic list of categories with counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: activeQuestionnaires.length };
    activeQuestionnaires.forEach(q => {
      counts[q.categoryId] = (counts[q.categoryId] || 0) + 1;
    });
    return counts;
  }, [activeQuestionnaires]);

  // Filtered & Sorted Questionnaires
  const filteredQuestionnaires = useMemo(() => {
    let result = activeQuestionnaires.filter(q => {
      // Category filter
      if (selectedCategory !== 'all' && q.categoryId !== selectedCategory) {
        return false;
      }

      // Duration filter helper
      const estNum = parseInt(q.estTime || '5', 10) || 5;
      if (selectedDuration === 'short' && estNum >= 5) return false;
      if (selectedDuration === 'medium' && (estNum < 5 || estNum > 10)) return false;
      if (selectedDuration === 'long' && estNum <= 10) return false;

      // Search term matching title, description, category, instructions, keywords
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const cat = categories.find(c => c.id === q.categoryId);
        const catName = cat ? cat.name.toLowerCase() : '';
        const titleMatch = q.title.toLowerCase().includes(term);
        const descMatch = (q.description || '').toLowerCase().includes(term);
        const instructionsMatch = (q.instructions || '').toLowerCase().includes(term);
        const categoryMatch = catName.includes(term);

        if (!titleMatch && !descMatch && !instructionsMatch && !categoryMatch) {
          return false;
        }
      }

      return true;
    });

    // Sorting
    return result.sort((a, b) => {
      if (selectedSort === 'alpha_asc') {
        return a.title.localeCompare(b.title);
      }
      if (selectedSort === 'alpha_desc') {
        return b.title.localeCompare(a.title);
      }
      if (selectedSort === 'newest') {
        return (b.version || 1) - (a.version || 1);
      }
      if (selectedSort === 'duration_asc') {
        const durA = parseInt(a.estTime || '5', 10) || 5;
        const durB = parseInt(b.estTime || '5', 10) || 5;
        return durA - durB;
      }
      return 0; // Default published order
    });
  }, [activeQuestionnaires, categories, selectedCategory, selectedDuration, selectedSort, searchTerm]);

  const hasActiveFilters = searchTerm !== '' || selectedCategory !== 'all' || selectedDuration !== 'all' || selectedSort !== 'default';

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedDuration('all');
    setSelectedSort('default');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10"
    >
      {/* BREADCRUMB / BACK LINK */}
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={onBackToHome}
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-sky-600 transition cursor-pointer font-sans group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Home</span>
        </button>
        <span className="text-xs font-semibold text-slate-400 font-sans">
          {activeQuestionnaires.length} Validated Scales Available
        </span>
      </div>

      {/* HEADER SECTION */}
      <div className="bg-gradient-to-br from-indigo-950/90 via-slate-900/95 to-teal-950/90 rounded-3xl p-8 sm:p-10 text-white mb-8 shadow-xl border border-white/10 relative overflow-hidden backdrop-blur-2xl">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-sky-400/10 blur-[80px] rounded-full pointer-events-none"></div>
        <div className="relative z-10 max-w-3xl">
          <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-500/20 text-sky-300 border border-sky-400/20 inline-flex items-center gap-2 mb-3 font-sans">
            <BookOpen className="w-3.5 h-3.5 text-sky-300" />
            Complete Scale Repository
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3 font-sans text-white leading-tight">
            Assessment Library
          </h1>
          <p className="text-base text-slate-300 leading-relaxed font-sans max-w-2xl">
            Explore validated psychological assessments available on MindSqore. Filter by clinical or wellness dimension, duration, or search specific construct keywords.
          </p>

          {/* PROMINENT SEARCH INPUT */}
          <div className="mt-6 relative max-w-2xl">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search assessments..."
              aria-label="Search assessments"
              className="w-full pl-12 pr-10 py-4 rounded-2xl bg-white/10 border border-white/15 text-white placeholder-slate-400 outline-none focus:border-sky-400 focus:bg-white/15 transition backdrop-blur-md font-sans text-sm shadow-inner"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 rounded-full transition cursor-pointer"
                aria-label="Clear search text"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* FILTERS & SORTING CONTROLS */}
      <div className="bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-4 sm:p-5 mb-8 shadow-sm space-y-4">
        {/* CATEGORY PILLS */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-sans">
              <Filter className="w-3.5 h-3.5 text-sky-600" />
              Psychological Dimension
            </span>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-xs font-bold text-sky-600 hover:text-sky-700 hover:underline transition font-sans cursor-pointer"
              >
                Clear Search & Filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition font-sans cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-sky-600 text-white shadow-md shadow-sky-500/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
              }`}
            >
              All ({categoryCounts.all || 0})
            </button>

            {categories.map(cat => {
              const count = categoryCounts[cat.id] || 0;
              if (count === 0 && selectedCategory !== cat.id) return null;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition font-sans cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-sky-600 text-white shadow-md shadow-sky-500/20'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* SECONDARY FILTERS & SORT DROPDOWNS */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs font-sans">
          {/* DURATION FILTER */}
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">Duration:</span>
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'all', label: 'Any Duration' },
                  { id: 'short', label: '< 5 min' },
                  { id: 'medium', label: '5-10 min' },
                  { id: 'long', label: '10+ min' },
                ] as const
              ).map(d => (
                <button
                  key={d.id}
                  onClick={() => setSelectedDuration(d.id)}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                    selectedDuration === d.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* SORT DROPDOWN */}
          <div className="flex items-center gap-2 ml-auto">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-bold text-slate-500">Sort by:</span>
            <select
              value={selectedSort}
              onChange={e => setSelectedSort(e.target.value as SortOption)}
              aria-label="Sort assessments"
              className="bg-slate-100 border border-slate-200 text-slate-800 font-bold py-1.5 px-3 rounded-lg outline-none focus:border-sky-500 transition cursor-pointer"
            >
              <option value="default">Default Order</option>
              <option value="alpha_asc">Alphabetical (A - Z)</option>
              <option value="alpha_desc">Alphabetical (Z - A)</option>
              <option value="newest">Newest Version</option>
              <option value="duration_asc">Shortest Duration</option>
            </select>
          </div>
        </div>
      </div>

      {/* ASSESSMENT GRID */}
      {filteredQuestionnaires.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredQuestionnaires.map(q => {
            const cat = categories.find(c => c.id === q.categoryId);
            return (
              <AssessmentCard
                key={q.id}
                questionnaire={q}
                categoryName={cat?.name || 'Psychological Scale'}
                onSelect={onSelect}
              />
            );
          })}
        </div>
      ) : (
        /* EMPTY SEARCH STATE */
        <div className="bg-white border border-slate-200/80 rounded-3xl p-12 text-center max-w-xl mx-auto my-8 shadow-sm">
          <div className="w-14 h-14 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-sky-100">
            <Search className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2 font-sans">
            No assessments found.
          </h3>
          <p className="text-sm text-slate-500 mb-6 font-sans leading-relaxed">
            Try searching with different keywords or clearing your active category and duration filters.
          </p>
          <button
            onClick={resetFilters}
            className="px-6 py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-sky-500/20 cursor-pointer font-sans"
          >
            Clear Search & Filters
          </button>
        </div>
      )}
    </motion.div>
  );
}
