import React, { useState } from 'react';
import { X, Copy, Download, FileText, Check } from 'lucide-react';

interface ApaPreprintModalProps {
  isOpen: boolean;
  onClose: () => void;
  versionDetail: {
    version: {
      id: string;
      name: string;
      description: string;
      selectedVariables: string[];
      variableOverrides?: any;
      transformations?: any[];
      provenance?: any;
      created_at: string;
    };
    cases: any[];
  };
  triggerNotification: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ApaPreprintModal({ isOpen, onClose, versionDetail, triggerNotification }: ApaPreprintModalProps) {
  const [activeTab, setActiveTab] = useState<'apa' | 'latex'>('apa');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const { version, cases } = versionDetail;
  const variables = version.selectedVariables || [];
  const overrides = version.variableOverrides || {};
  const transformations = version.transformations || [];
  const provenance = version.provenance || {};

  // Simple statistics computation on the fly
  const sampleSize = cases.length;
  const excludedCount = provenance.casesExcluded || 0;

  // Compute variable means/SDs for numeric fields
  const statsMap: { [key: string]: { mean: number; sd: number } } = {};
  variables.forEach((vId) => {
    const vals = cases
      .map((c) => Number(c[vId]))
      .filter((n) => !isNaN(n) && n !== null && n !== undefined);
    if (vals.length > 0) {
      const sum = vals.reduce((a, b) => a + b, 0);
      const mean = sum / vals.length;
      const variance = vals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (vals.length - 1 || 1);
      const sd = Math.sqrt(variance);
      statsMap[vId] = { mean, sd };
    } else {
      statsMap[vId] = { mean: 0, sd: 0 };
    }
  });

  // Generate APA Preprint Text
  const generateApaText = () => {
    let text = `========================================================================\n`;
    text += `MANUSCRIPT PREPRINT: STUDY COMPILATION AND DATA PROFILE\n`;
    text += `========================================================================\n\n`;
    text += `Title: Psychometric Profile, Derived Scoring, and Sample Integrity of the ${version.name} Cohort\n`;
    text += `Date of Analysis: ${new Date().toLocaleDateString()}\n`;
    text += `MindSqore Study Identifier: ${version.id}\n\n`;
    text += `------------------------------------------------------------------------\n`;
    text += `ABSTRACT\n`;
    text += `------------------------------------------------------------------------\n`;
    text += `This paper details the methodological setup and descriptive results of a survey screening cohort compiled under the MindSqore research framework. The target dataset version ("${version.name}") contains a final sample of N = ${sampleSize} participants after applying strict exclusion parameters. We outline the item structures, base measurement variables, and mathematical transformations applied to standard psychological domains. The psychometric profile, distribution metrics, and data lineage values are reported to facilitate reproducible academic analysis.\n\n`;
    text += `------------------------------------------------------------------------\n`;
    text += `METHOD\n`;
    text += `------------------------------------------------------------------------\n`;
    text += `Participants & Exclusions\n`;
    text += `The initial research recruitment pool was subjected to data governance filters to ensure reliability. A total of ${excludedCount} cases were excluded from the final compiled dataset version due to criteria such as survey speeding or incomplete responses. The final analysis subset consists of N = ${sampleSize} participants. The quality classification for this dataset version is logged as: "${provenance.qualityFlag || 'PASS'}".\n\n`;
    text += `Measures & Variables\n`;
    text += `The compiled scale consists of ${variables.length} primary variables: ${variables.join(', ')}. `;
    variables.forEach((vId) => {
      const ov = overrides[vId] || {};
      const reverseStr = ov.reverseCoded ? ` (reverse coded: min = ${ov.minBound}, max = ${ov.maxBound})` : '';
      text += `The variable "${vId}" represents: ${ov.label || vId}${reverseStr}. `;
    });
    text += `\n\n`;

    if (transformations.length > 0) {
      text += `Data Scoring & Derived Transformations\n`;
      text += `To evaluate latent psychological constructs, several derived scoring transformations were programmatically compiled. `;
      transformations.forEach((t: any) => {
        text += `The derived index "${t.id}" (${t.label || 'No description'}) was calculated using a formula operator of type "${t.formulaType}" on variables [${t.sourceVariables.join(', ')}]. `;
      });
      text += `\n\n`;
    }

    text += `------------------------------------------------------------------------\n`;
    text += `RESULTS\n`;
    text += `------------------------------------------------------------------------\n`;
    text += `Descriptive statistics were computed for all primary variables in the compiled dataset (N = ${sampleSize}).\n\n`;
    text += `Table 1\n`;
    text += `Mean and Standard Deviation scores for Compiled Core Variables\n`;
    text += `------------------------------------------------------------\n`;
    text += `Variable ID               Mean          SD          N\n`;
    text += `------------------------------------------------------------\n`;
    variables.forEach((vId) => {
      const stats = statsMap[vId] || { mean: 0, sd: 0 };
      const idPad = vId.padEnd(25, ' ');
      const mStr = stats.mean.toFixed(3).padEnd(12, ' ');
      const sdStr = stats.sd.toFixed(3).padEnd(12, ' ');
      text += `${idPad}${mStr}${sdStr}${sampleSize}\n`;
    });
    text += `------------------------------------------------------------\n\n`;
    text += `Discussion & Research Guidelines\n`;
    text += `Researchers utilizing this dataset should cite the MindSqore screening pipeline and report the SHA256 integrity fingerprint: ${provenance.fingerprint || 'N/A'}.\n`;
    return text;
  };

  // Generate LaTeX Codebook Text
  const generateLatexText = () => {
    let tex = `% --- MindSqore LaTeX Codebook & Tables ---\n`;
    tex += `\\documentclass[12pt]{article}\n`;
    tex += `\\usepackage{booktabs} % For professional tables\n`;
    tex += `\\usepackage{amsmath}  % For mathematical equations\n`;
    tex += `\\usepackage{geometry}\n`;
    tex += `\\geometry{margin=1in}\n\n`;
    tex += `\\title{Canonical Codebook and Data Dictionary: ${version.name.replace(/_/g, '\\_')}}\n`;
    tex += `\\author{MindSqore Research Workshop}\n`;
    tex += `\\date{\\today}\n\n`;
    tex += `\\begin{document}\n`;
    tex += `\\maketitle\n\n`;
    tex += `\\section{Dataset Provenance and Governance}\n`;
    tex += `This codebook details the variables and scoring transformations for dataset version \\texttt{${version.id}}. `;
    tex += `The dataset was frozen on ${new Date(version.created_at || Date.now()).toLocaleDateString()} and contains $N = ${sampleSize}$ eligible participants. `;
    tex += `A total of $${excludedCount}$ cases were excluded based on speeder filters and completeness criteria. `;
    tex += `The cryptographic fingerprint of this data compile is:\n`;
    tex += `\\begin{center}\n`;
    tex += `\\texttt{${(provenance.fingerprint || 'N/A').substring(0, 32)}...}\n`;
    tex += `\\end{center}\n\n`;

    tex += `\\section{Variable Dictionary}\n`;
    tex += `Table~\\ref{tab:codebook} outlines the scale items compiled in this version.\n\n`;
    tex += `\\begin{table}[htbp]\n`;
    tex += `  \\centering\n`;
    tex += `  \\caption{Data Dictionary and Item Configurations}\n`;
    tex += `  \\label{tab:codebook}\n`;
    tex += `  \\begin{tabular}{llcl}\n`;
    tex += `    \\toprule\n`;
    tex += `    Variable ID & Description/Label & Recode & Measurement Level \\\\\n`;
    tex += `    \\midrule\n`;

    variables.forEach((vId) => {
      const ov = overrides[vId] || {};
      const recodeStr = ov.reverseCoded ? `Reverse (${ov.minBound}-${ov.maxBound})` : 'Standard';
      const labelClean = (ov.label || vId).replace(/_/g, '\\_').replace(/%/g, '\\%');
      tex += `    \\texttt{${vId.replace(/_/g, '\\_')}} & ${labelClean} & ${recodeStr} & Scale \\\\\n`;
    });

    tex += `    \\bottomrule\n`;
    tex += `  \\end{tabular}\n`;
    tex += `\\end{table}\n\n`;

    if (transformations.length > 0) {
      tex += `\\section{Mathematical Formulations of Derived Variables}\n`;
      tex += `To compute index scores for latent constructs, the following mathematical formulations were applied to the raw data:\n\n`;
      transformations.forEach((t: any) => {
        const cleanId = t.id.replace(/_/g, '\\_');
        const sumTerms = t.sourceVariables.map((v: string) => `\\text{${v.replace(/_/g, '\\_')}}`).join(' + ');
        tex += `The derived variable \\texttt{${cleanId}} (\\textit{${(t.label || '').replace(/_/g, '\\_')}}) is formulated as:\n`;
        if (t.formulaType === 'sum') {
          tex += `\\begin{equation}\n`;
          tex += `  \\text{${cleanId}} = ${sumTerms}\n`;
          tex += `\\end{equation}\n\n`;
        } else if (t.formulaType === 'mean') {
          tex += `\\begin{equation}\n`;
          tex += `  \\text{${cleanId}} = \\frac{1}{${t.sourceVariables.length}} \\left( ${sumTerms} \\right)\n`;
          tex += `\\end{equation}\n\n`;
        } else {
          tex += `\\begin{equation}\n`;
          tex += `  \\text{${cleanId}} = \\text{Formula}(${t.sourceVariables.map((x: string) => x.replace(/_/g, '\\_')).join(', ')})\n`;
          tex += `\\end{equation}\n\n`;
        }
      });
    }

    tex += `\\end{document}\n`;
    return tex;
  };

  const handleCopy = () => {
    const textToCopy = activeTab === 'apa' ? generateApaText() : generateLatexText();
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    triggerNotification('Copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const textContent = activeTab === 'apa' ? generateApaText() : generateLatexText();
    const filename = activeTab === 'apa' ? `${version.name}_apa_preprint.txt` : `${version.name}_codebook.tex`;
    const element = document.createElement('a');
    const file = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    triggerNotification('File download started!', 'success');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-6">
      <div className="bg-white/95 rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 flex justify-between items-center bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-purple-400" />
            <div>
              <h2 className="font-bold text-base leading-tight">APA Preprint & LaTeX Codebook Generator</h2>
              <p className="text-[10px] text-slate-400 font-medium">Export manuscript text blocks and professional LaTeX code for Overleaf/Word.</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="bg-slate-100 px-5 pt-3 border-b border-slate-200 flex justify-between items-center gap-4">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('apa')}
              className={`pb-2.5 px-3 font-bold text-xs border-b-2 transition select-none ${
                activeTab === 'apa' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              APA Preprint Manuscript
            </button>
            <button
              onClick={() => setActiveTab('latex')}
              className={`pb-2.5 px-3 font-bold text-xs border-b-2 transition select-none ${
                activeTab === 'latex' ? 'border-purple-600 text-purple-700' : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              LaTeX Codebook (.tex)
            </button>
          </div>
          <div className="flex gap-2 pb-2.5">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-[11px] rounded-lg transition flex items-center gap-1"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              onClick={handleDownload}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] rounded-lg transition flex items-center gap-1 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
          </div>
        </div>

        {/* Code Preview Area */}
        <div className="flex-1 overflow-auto p-6 bg-slate-950 font-mono text-[11px] leading-relaxed text-slate-300 select-text selection:bg-purple-500/30">
          <pre className="whitespace-pre-wrap font-mono">
            {activeTab === 'apa' ? generateApaText() : generateLatexText()}
          </pre>
        </div>
      </div>
    </div>
  );
}
