import React, { useState, useEffect } from 'react';
import Markdown from 'react-markdown';
import { Send, CheckCircle, Loader2 } from 'lucide-react';
import { datasetService } from '../../services/researchBackend';

interface PublishingWindowProps {
  projectId: string;
  datasetVersionId: string;
  onPublishComplete?: (url: string) => void;
}

export function PublishingWindow({ projectId, datasetVersionId, onPublishComplete }: PublishingWindowProps) {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState('');

  // We will assume that datasetService has something for ai_diagnostic_reports
  // but if not, let's fetch dataset versions to see if we can get it.
  useEffect(() => {
    datasetService.fetchVersionDetail(datasetVersionId).then(({ version }) => {
      setReport(version.ai_diagnostic_report || "No AI Diagnostic Report generated for this version.");
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    })
  }, [datasetVersionId]);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const res = await fetch('/api/public/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          datasetVersionId,
          title: "Anxiety in the Workspace and Management Support",
          authors: "Dr. Alex Thorne & End-to-End AI",
          report: report
        })
      });
      const data = await res.json();
      if (data.success) {
        const url = `/research/${data.slug}`;
        setPublishedUrl(url);
        if (onPublishComplete) onPublishComplete(url);
      } else {
        alert(data.error);
      }
    } catch (e) {
      console.error(e);
      alert("Failed to publish");
    }
    setPublishing(false);
  }

  if (loading) {
    return <div className="p-8 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-slate-400" /></div>;
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col h-full max-h-[800px]">
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <div>
           <h3 className="text-lg font-bold text-slate-800">Publish Research Paper</h3>
           <p className="text-sm text-slate-500">Preview the AI Diagnostic Report before making it public.</p>
        </div>
        {!publishedUrl ? (
          <button 
            onClick={handlePublish}
            disabled={publishing}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg disabled:opacity-50"
          >
             {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
             Publish to Public Catalog
          </button>
        ) : (
          <div className="flex flex-col items-end">
             <div className="flex items-center gap-1 text-green-600 font-medium mb-1">
               <CheckCircle className="w-4 h-4" /> Published!
             </div>
             <a href={publishedUrl} target="_blank" rel="noreferrer" className="text-xs text-purple-600 hover:underline">
               View Public Paper &rarr;
             </a>
          </div>
        )}
      </div>
      <div className="flex-1 overflow-auto p-8 prose prose-slate max-w-none bg-slate-50">
         <div className="bg-white p-8 border border-slate-200 shadow-sm rounded-lg">
           <Markdown>{report}</Markdown>
         </div>
      </div>
    </div>
  );
}
