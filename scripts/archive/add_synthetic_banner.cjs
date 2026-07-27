const fs = require('fs');

function patchFile(filename) {
  let code = fs.readFileSync(filename, 'utf8');
  
  if (code.includes('Synthetic Development Data')) {
    return;
  }
  
  // Find where to inject the banner
  // Look for something like <div className="p-4... or <div className="max-w-7xl...
  // In DataWorkspace:
  if (filename.includes('DataWorkspace.tsx')) {
    code = code.replace(
      `<div className="flex-1 bg-slate-50 min-h-0 flex flex-col">
      {/* Header */}`,
      `<div className="flex-1 bg-slate-50 min-h-0 flex flex-col">
      {/* Synthetic Banner */}
      {(draftPreview?.cases?.some((c: any) => c.values?.sys_synthetic_flag) || selectedVersion?.cases?.some((c: any) => c.values?.sys_synthetic_flag)) && (
        <div className="bg-amber-100 border-b border-amber-200 p-2 text-center">
          <span className="text-amber-800 text-xs font-bold uppercase tracking-wider">Synthetic Development Data — Not Real Participant Data.</span>
        </div>
      )}
      {/* Header */}`
    );
  }
  
  if (filename.includes('AnalysisWorkspace.tsx')) {
    code = code.replace(
      `<div className="max-w-7xl mx-auto px-6 py-6">
        <div className="mb-8">`,
      `<div className="max-w-7xl mx-auto px-6 py-6">
        {analysisData?.cases?.some((c: any) => c.values?.sys_synthetic_flag || c.participantId?.includes('Synthetic Development Data')) && (
          <div className="bg-amber-100 border border-amber-200 rounded-lg p-3 text-center mb-6">
            <span className="text-amber-800 text-xs font-bold uppercase tracking-wider">Synthetic Development Data — Not Real Participant Data.</span>
          </div>
        )}
        <div className="mb-8">`
    );
  }

  fs.writeFileSync(filename, code);
  console.log(`Patched ${filename}`);
}

patchFile('src/features/research/data/DataWorkspace.tsx');
patchFile('src/features/research/analysis/AnalysisWorkspace.tsx');
