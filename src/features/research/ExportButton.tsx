import React, { useState } from 'react';
import { DownloadCloud, Loader2 } from 'lucide-react';
import { apiCall } from '../../services/researchBackend';

interface ExportButtonProps {
  datasetVersionId?: string;
  publicationId?: string;
  googleAccessToken?: string | null;
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ExportButton({ datasetVersionId, publicationId, googleAccessToken, triggerNotification }: ExportButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleSheetsExport = async () => {
    if (!googleAccessToken) {
      triggerNotification("Please ensure you are explicitly logged into your Google account context.", "error");
      return;
    }

    setExporting(true);
    try {
      const data = await apiCall<{ success: boolean; url: string }>("/api/research/export/google-sheets", "POST", {
        datasetVersionId,
        publicationId,
        googleAccessToken
      });

      triggerNotification("Data exported successfully! Opening spreadsheet...", "success");
      window.open(data.url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      triggerNotification(err.message || "Failed to export data matrix.", "error");
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      onClick={handleSheetsExport}
      disabled={exporting}
      className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-emerald-700 bg-emerald-50 rounded-lg hover:bg-emerald-100 disabled:opacity-50 transition-colors"
    >
      {exporting ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Streaming to Sheets...</span>
        </>
      ) : (
        <>
          <DownloadCloud className="w-4 h-4" />
          <span>Export Dataset to Google Sheets</span>
        </>
      )}
    </button>
  );
}
