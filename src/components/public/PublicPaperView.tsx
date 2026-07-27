import React, { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import { 
  Sparkles, 
  Calendar, 
  Users, 
  ChevronLeft
} from 'lucide-react';
import { motion } from 'motion/react';
import { LoadingScreen } from '../research/CoherenceUI';

export function PublicPaperView() {
  const [slug, setSlug] = useState<string | null>(null);
  const [paper, setPaper] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const pathParts = window.location.pathname.split('/');
    if (pathParts.length >= 3 && pathParts[1] === 'research') {
       setSlug(pathParts[2]);
    } else {
       setError('Invalid URL');
       setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!slug) return;
    
    // Fetch paper metadata and text
    fetch(`/api/public/papers/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error('Paper not found');
        return res.json();
      })
      .then((data) => {
        setPaper(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [slug]);

  if (loading) return <LoadingScreen message="Loading research paper..." />;
  
  if (error || !paper) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
        <div className="bg-white p-8 rounded-xl shadow-sm text-center max-w-md w-full border border-slate-200" id="paper-error-card">
          <h2 className="text-xl font-bold text-slate-800 mb-2">Paper Not Found</h2>
          <p className="text-slate-500 mb-6">{error || 'Unable to load paper.'}</p>
          <a href="/" className="text-purple-600 font-medium hover:text-purple-700">
            Return Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col" id="public-paper-view-container">
      {/* Header Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm" id="public-paper-header">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
           <a href="/" className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors" id="back-to-hub-link">
              <ChevronLeft className="w-4 h-4" />
              <span className="font-semibold text-sm">MindSqore Hub</span>
           </a>
           
           <div className="flex items-center gap-2 text-slate-400" id="verified-science-badge">
              <Sparkles className="w-4 h-4 text-purple-600 animate-pulse" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">Verified Science Publication</span>
           </div>
        </div>
      </div>

      <div className="flex-grow max-w-4xl w-full mx-auto px-6 py-10" id="public-paper-content-area">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-8"
          id="public-paper-animated-wrapper"
        >
          {/* Paper Title and Authors Card */}
          <div className="bg-white rounded-3xl p-8 md:p-10 border border-slate-200 shadow-sm relative overflow-hidden" id="paper-metadata-card">
            <div className="absolute top-0 left-0 w-2 h-full bg-gradient-to-b from-purple-500 to-indigo-600" />
            <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight leading-tight mb-6">
              {paper.title}
            </h1>
            
            <div className="flex flex-wrap items-center gap-6 text-sm text-slate-500">
              <div className="flex items-center gap-2 bg-slate-100 px-3.5 py-1.5 rounded-lg" id="paper-authors-info">
                <Users className="w-4 h-4 text-slate-500" />
                <span className="font-semibold text-slate-800">{paper.authors || "Verified Researcher"}</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-100 px-3.5 py-1.5 rounded-lg" id="paper-date-info">
                <Calendar className="w-4 h-4 text-slate-500" />
                <span className="font-semibold text-slate-800">
                  {new Date(paper.published_at).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Markdown Content */}
          <div className="bg-white rounded-3xl border border-slate-200 p-8 md:p-12 shadow-sm prose prose-slate prose-purple max-w-none" id="paper-markdown-body-card">
             <div className="markdown-body">
               <Markdown>{paper.ai_diagnostic_report}</Markdown>
             </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
