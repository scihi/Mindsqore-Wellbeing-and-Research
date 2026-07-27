import React, { useState, useEffect } from 'react';
import Markdown from 'react-markdown';
import { ResearchPublication } from '../../../types';
import { 
  Brain, Play, CheckCircle, AlertTriangle, Loader2, Sparkles, 
  Download, Copy, Check, FileText, Eye, Code2, MessageSquare, 
  RefreshCw, BarChart2, Activity, Layers, ShieldCheck, Printer,
  ChevronDown, ChevronUp, Clock, HelpCircle, ExternalLink
} from 'lucide-react';
import { getStoredUserId } from '../../../services/researchBackend';
import { GeminiChatbox } from '../../../components/chat/GeminiChatbox';

interface AIAnalysisWorkspaceProps {
  publicationId: string;
  publications: ResearchPublication[];
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function ReportMarkdownRenderer({ content }: { content: string }) {
  if (!content) return null;

  return (
    <div className="prose prose-purple max-w-none text-slate-800 text-sm sm:text-base leading-relaxed space-y-4">
      <Markdown
        components={{
          h1: ({ children }) => (
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 border-b border-purple-200/80 pb-3 mt-8 mb-4 flex items-center gap-3">
              <div className="p-2 rounded-xl bg-purple-100 text-purple-700 shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <span>{children}</span>
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base sm:text-lg font-bold text-slate-900 border-l-4 border-purple-600 pl-3.5 py-1 mt-7 mb-3.5 bg-gradient-to-r from-purple-50/80 via-purple-50/30 to-transparent rounded-r-xl flex items-center gap-2">
              <span>{children}</span>
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm sm:text-base font-bold text-purple-950 mt-5 mb-2.5 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-purple-600 shrink-0" />
              <span>{children}</span>
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xs sm:text-sm font-semibold text-slate-800 mt-4 mb-2 flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>{children}</span>
            </h4>
          ),
          p: ({ children }) => (
            <p className="mb-3.5 leading-relaxed text-slate-700 text-xs sm:text-sm">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="list-none pl-1 my-3 space-y-2 text-slate-700 text-xs sm:text-sm">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-6 my-3 space-y-2 text-slate-700 text-xs sm:text-sm marker:text-purple-600 marker:font-bold">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="flex items-start gap-2.5 text-slate-700 text-xs sm:text-sm leading-relaxed">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 mt-2 shrink-0" />
              <div className="flex-1">{children}</div>
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-purple-950 bg-purple-50/90 px-1.5 py-0.5 rounded border border-purple-200/60 shadow-2xs">
              {children}
            </strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-purple-500 bg-gradient-to-r from-purple-50/70 to-purple-50/20 p-4 rounded-r-2xl my-4 text-slate-800 italic text-xs sm:text-sm shadow-2xs">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto my-6 rounded-2xl border border-slate-200/80 shadow-2xs bg-white">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-slate-100/80 text-slate-800 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-slate-100 text-slate-700 text-xs">
              {children}
            </tbody>
          ),
          tr: ({ children }) => (
            <tr className="hover:bg-purple-50/30 transition-colors even:bg-slate-50/40">
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th className="p-3 font-bold text-slate-800 border-b border-slate-200 text-left">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="p-3 border-t border-slate-100 align-top leading-relaxed">
              {children}
            </td>
          ),
          code: ({ children }) => (
            <code className="bg-slate-100 text-purple-900 font-mono text-xs px-1.5 py-0.5 rounded border border-slate-200/80">
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="bg-slate-900 text-purple-200 p-4.5 rounded-2xl font-mono text-xs overflow-x-auto my-4 border border-slate-800 shadow-inner leading-relaxed">
              {children}
            </pre>
          ),
          hr: () => (
            <hr className="my-6 border-0 h-px bg-gradient-to-r from-transparent via-purple-200 to-transparent" />
          )
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}

export function AIAnalysisWorkspace({
  publicationId,
  publications,
  triggerNotification
}: AIAnalysisWorkspaceProps) {
  const [status, setStatus] = useState<'idle' | 'running' | 'complete' | 'failed'>('idle');
  const [report, setReport] = useState<any>(null);
  const [activeView, setActiveView] = useState<'formatted' | 'source' | 'chat'>('formatted');
  const [copied, setCopied] = useState(false);
  const [showProvenance, setShowProvenance] = useState(false);

  const publication = publications.find(p => p.id === publicationId);

  const fetchReport = async () => {
    try {
      const userId = getStoredUserId();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (userId) headers['X-User-Id'] = userId;

      const res = await fetch(`/api/research/publications/${publicationId}/ai-report`, { headers });
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setReport(data);
          setStatus(data.status);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchReport();
    const interval = setInterval(() => {
      if (status === 'running') fetchReport();
    }, 5000);
    return () => clearInterval(interval);
  }, [publicationId, status]);

  const handleRunAnalysis = async () => {
    try {
      setStatus('running');
      const userId = getStoredUserId();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (userId) headers['X-User-Id'] = userId;

      const res = await fetch(`/api/research/publications/${publicationId}/ai-report/run`, {
        method: 'POST',
        headers
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to start analysis');
      }

      triggerNotification('AI Statistical Synthesis started. Processing pipeline...', 'info');
    } catch (err: any) {
      triggerNotification(err.message, 'error');
      setStatus('failed');
    }
  };

  const handleCopyMarkdown = () => {
    if (!report?.report_text) return;
    navigator.clipboard.writeText(report.report_text);
    setCopied(true);
    triggerNotification('Report Markdown copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadMarkdown = () => {
    if (!report?.report_text) return;
    const blob = new Blob([report.report_text], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeTitle = (publication?.title || 'Study').replace(/[^a-z0-9]/gi, '_');
    link.setAttribute('download', `MindSqore_AI_Interpretation_${safeTitle}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerNotification('Markdown file (.md) downloaded successfully!', 'success');
  };

  const handlePrint = () => {
    window.print();
  };

  if (!publication) return <div className="p-6 text-slate-500 text-sm">Publication study dataset not found</div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top Banner Header (Client Assessment Style) */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-xs font-semibold backdrop-blur-md">
              <Brain className="w-3.5 h-3.5 text-purple-300" />
              <span>Personalized AI Interpretation</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {publication.title}
            </h2>
            <p className="text-purple-200/80 text-xs sm:text-sm leading-relaxed">
              Automated research synthesis synthesizing raw scores, psychometric scale alphas, exploratory factor structures, and regression models in APA-formatted markdown.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              onClick={handleRunAnalysis}
              disabled={status === 'running'}
              className="flex items-center justify-center gap-2 px-5 py-3 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs sm:text-sm rounded-2xl transition shadow-lg shadow-purple-950/40 disabled:opacity-50 cursor-pointer"
            >
              {status === 'running' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Synthesizing...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Run / Refresh AI Interpretation</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* STATUS: RUNNING */}
      {status === 'running' && (
        <div className="bg-white/80 backdrop-blur-xl border border-purple-100 rounded-3xl p-10 flex flex-col items-center justify-center text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4 shadow-sm animate-pulse">
            <Loader2 className="w-7 h-7 animate-spin" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Generating AI Statistical Interpretation</h3>
          <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto mt-2 leading-relaxed">
            Executing automated statistical pipeline across continuous variables, calculating Cronbach's alpha, rotating EFA matrices, fitting OLS regressions, and synthesizing APA text...
          </p>
        </div>
      )}

      {/* STATUS: FAILED */}
      {status === 'failed' && (
        <div className="bg-red-50/80 backdrop-blur-md border border-red-200/80 rounded-3xl p-6 flex items-start gap-4 shadow-sm">
          <div className="p-2.5 rounded-2xl bg-red-100 text-red-600 shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-red-950 font-bold text-base">Synthesis Pipeline Encountered an Error</h3>
            <p className="text-red-700 text-xs sm:text-sm leading-relaxed">
              {report?.error_message || 'An unexpected error occurred while executing the AI interpretation. Please check dataset variables and try again.'}
            </p>
            <button 
              onClick={handleRunAnalysis} 
              className="mt-3 inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium text-xs rounded-xl transition"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Retry Synthesis
            </button>
          </div>
        </div>
      )}

      {/* STATUS: IDLE / NO REPORT GENERATED YET */}
      {status === 'idle' && !report && (
        <div className="bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-3xl p-12 text-center flex flex-col items-center justify-center shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center mb-4 shadow-sm">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No AI Interpretation Generated Yet</h3>
          <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mb-6 leading-relaxed">
            Click below to launch Gemini AI model synthesis over the frozen dataset version to generate a structured APA report with Markdown support.
          </p>
          <button
            onClick={handleRunAnalysis}
            className="inline-flex items-center gap-2 px-6 py-3 bg-purple-700 hover:bg-purple-800 text-white font-semibold text-xs sm:text-sm rounded-2xl transition shadow-md hover:shadow-lg cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Generate AI Interpretation Now</span>
          </button>
        </div>
      )}

      {/* MAIN REPORT VIEW CONTAINER */}
      {report && (
        <div className="space-y-6">
          {/* Action Toolbar & Navigation Tabs (Matching Client Assessment) */}
          <div className="bg-white/90 backdrop-blur-xl border border-slate-200/80 rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            {/* View Switcher Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-2xl border border-slate-200/60">
              <button
                onClick={() => setActiveView('formatted')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeView === 'formatted'
                    ? 'bg-white text-purple-900 shadow-sm border border-purple-100'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-purple-600" />
                <span>Formatted Report</span>
              </button>

              <button
                onClick={() => setActiveView('source')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeView === 'source'
                    ? 'bg-white text-purple-900 shadow-sm border border-purple-100'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <Code2 className="w-3.5 h-3.5 text-purple-600" />
                <span>Markdown File (.md)</span>
              </button>

              <button
                onClick={() => setActiveView('chat')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeView === 'chat'
                    ? 'bg-white text-purple-900 shadow-sm border border-purple-100'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                <span>Ask AI Assistant</span>
              </button>
            </div>

            {/* Markdown Export & Download Toolbar */}
            <div className="flex items-center gap-2 flex-wrap justify-end">
              <button
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/80 hover:border-purple-200 font-semibold text-xs rounded-xl transition cursor-pointer"
                title="Copy raw markdown to clipboard"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Markdown'}</span>
              </button>

              <button
                onClick={handleDownloadMarkdown}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200/80 font-semibold text-xs rounded-xl transition cursor-pointer"
                title="Download report as .md file"
              >
                <Download className="w-3.5 h-3.5 text-purple-600" />
                <span>Download .md File</span>
              </button>

              <button
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 font-semibold text-xs rounded-xl transition cursor-pointer"
                title="Print report"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* VIEW 1: RICH FORMATTED MARKDOWN REPORT */}
          {activeView === 'formatted' && (
            <div className="bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8">
              {/* Header Badges & Metadata */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5 text-xs text-slate-500">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Report Complete</span>
                  </span>
                  <span className="font-mono text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                    Dataset Version: {report.dataset_version_id || 'active'}
                  </span>
                </div>

                {report.updated_at && (
                  <div className="flex items-center gap-1 text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Generated {new Date(report.updated_at).toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* Rendered Markdown Body */}
              <ReportMarkdownRenderer content={report.report_text} />
            </div>
          )}

          {/* VIEW 2: RAW MARKDOWN FILE SOURCE CODE */}
          {activeView === 'source' && (
            <div className="bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4 text-purple-600" />
                    Raw Markdown Source Code (.md)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Copy or export this raw markdown directly into your research manuscripts, LaTeX documents, or external repositories.
                  </p>
                </div>
                <button
                  onClick={handleDownloadMarkdown}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Save .md
                </button>
              </div>

              <textarea
                readOnly
                value={report.report_text || ''}
                rows={22}
                className="w-full font-mono text-xs p-5 bg-slate-900 text-purple-200 rounded-2xl border border-slate-800 outline-none focus:ring-2 focus:ring-purple-500/50 leading-relaxed resize-y selection:bg-purple-700 selection:text-white"
              />
            </div>
          )}

          {/* VIEW 3: INTERACTIVE AI ASSISTANT CHAT (Client Assessment Gemini Chatbox style) */}
          {activeView === 'chat' && (
            <div className="bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-3xl shadow-sm overflow-hidden min-h-[480px]">
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-purple-50/40 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-xs">
                    <Brain className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider">
                      Researcher AI Assistant
                    </h3>
                    <p className="text-xs text-slate-500">
                      Ask follow-up questions, request APA reporting snippets, or clarify statistical model diagnostics.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-6 min-h-[400px]">
                <GeminiChatbox 
                  mode="researcher" 
                  contextId={report.dataset_version_id || publicationId} 
                  contextData={report} 
                />
              </div>
            </div>
          )}

          {/* Provenance & Execution Lineage Drawer */}
          <div className="bg-white/60 backdrop-blur-md border border-slate-200/60 rounded-2xl overflow-hidden shadow-2xs">
            <button
              onClick={() => setShowProvenance(!showProvenance)}
              className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 transition text-left cursor-pointer"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>Dataset Lineage & Provenance Manifest</span>
              </div>
              {showProvenance ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showProvenance && (
              <div className="p-5 border-t border-slate-100 bg-slate-50/50 text-xs font-mono text-slate-600 space-y-1.5">
                {(() => {
                  try {
                    const ids = JSON.parse(report.source_result_set_ids || '{}');
                    return (
                      <>
                        <p><span className="font-semibold text-slate-800">Scoring Computation Set:</span> {ids.computationResultSetId || 'None'}</p>
                        <p><span className="font-semibold text-slate-800">Psychometric Sets:</span> {ids.psychometricIds?.join(', ') || 'None'}</p>
                        <p><span className="font-semibold text-slate-800">EFA Sets:</span> {ids.efaIds?.join(', ') || 'None'}</p>
                        <p><span className="font-semibold text-slate-800">Regression Sets:</span> {ids.regressionIds?.join(', ') || 'None'}</p>
                        <p className="text-[11px] text-slate-400 mt-2 font-sans">
                          Immutable execution trace attached to report ID: {report.id || 'N/A'}
                        </p>
                      </>
                    );
                  } catch (e) {
                    return <p className="text-slate-400 font-sans">Standard provenance metadata loaded.</p>;
                  }
                })()}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
