import React from 'react';
import { BookOpen, Info, Users, ShieldAlert, CheckCircle, HelpCircle } from 'lucide-react';
import { NormDefinition, CrowdReferenceVersion } from '../admin/norms/normsTypes';

interface ClientReferenceDisclosureProps {
  isOpen: boolean;
  onClose: () => void;
  normDefinition?: NormDefinition;
  crowdVersion?: CrowdReferenceVersion;
  targetName: string;
}

export function ClientReferenceDisclosure({
  isOpen,
  onClose,
  normDefinition,
  crowdVersion,
  targetName
}: ClientReferenceDisclosureProps) {
  if (!isOpen) return null;

  // Determine metadata based on whether we have an approved norm or crowd reference
  const isCrowd = !!crowdVersion;
  
  const referenceType = isCrowd 
    ? 'MindScore Crowd Reference' 
    : normDefinition?.sourceType === 'external_research'
    ? 'External Peer-Reviewed Research Norm'
    : normDefinition?.sourceType === 'local_clinical'
    ? 'Administrator-Approved Local Norm'
    : 'Standard Clinical Range';

  const sourceName = isCrowd 
    ? 'MindScore Coordinated Crowd Dataset' 
    : normDefinition?.name || 'Standard Diagnostic Criteria';

  const authorText = isCrowd 
    ? 'MindScore Aggregated Participants (Anonymous)' 
    : normDefinition?.description || 'Published diagnostic guidelines';

  const sampleSize = isCrowd 
    ? crowdVersion.eligibleSampleSize 
    : normDefinition?.sampleSize || 0;

  const geographyText = isCrowd 
    ? 'Global / Distributed' 
    : normDefinition?.geography || 'United States';

  const populationDesc = isCrowd 
    ? 'Calculated dynamically from verified completed participant assessments in the MindScore ecosystem.' 
    : normDefinition?.population || 'Clinical outpatient screening sample';

  const languageText = isCrowd ? 'English' : normDefinition?.language || 'English';
  
  const lastUpdated = isCrowd 
    ? new Date(crowdVersion.calculatedAt).toLocaleDateString() 
    : normDefinition?.createdAt 
    ? new Date(normDefinition.createdAt).toLocaleDateString() 
    : 'Standard Calibration';

  const limitations = isCrowd 
    ? 'This reference is calculated purely from MindScore participant data and is NOT a standardized national representative norm, clinical trial benchmark, or diagnostic IQ distribution. It should be used strictly for peer-group context and self-reflection.' 
    : normDefinition?.licenseTerms || 'Standard clinical reference limitations apply.';

  return (
    <div id="reference-disclosure-modal" className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden flex flex-col my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* HEADER */}
        <div className="p-6 border-b border-slate-100 flex items-start justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isCrowd ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'}`}>
              {isCrowd ? <Users className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">About This Reference</h3>
              <p className="text-xs text-slate-500 font-mono">Benchmark data for {targetName}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-full hover:bg-slate-200 transition text-sm leading-none cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-6 space-y-5 flex-1 overflow-y-auto max-h-[60vh] scrollbar-thin">
          
          {/* REFERENCE BANNER */}
          <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
            isCrowd 
              ? 'bg-amber-50/50 border-amber-100 text-amber-900' 
              : 'bg-indigo-50/50 border-indigo-100 text-indigo-900'
          }`}>
            <Info className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider">
                {referenceType}
              </p>
              <p className="text-xs mt-1 leading-relaxed opacity-90">
                {isCrowd 
                  ? '“MindScore Crowd Reference — based on available participant data.”'
                  : 'This score compares your raw performance against published research data to establish a standard percentile rank.'}
              </p>
            </div>
          </div>

          {/* SPECIFICS GRID */}
          <div className="grid grid-cols-2 gap-4 text-xs font-medium">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <span className="text-slate-400 block mb-0.5">Primary Source</span>
              <span className="text-slate-800 font-semibold truncate block">{sourceName}</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <span className="text-slate-400 block mb-0.5">Sample Size</span>
              <span className="text-slate-800 font-extrabold flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                N = {sampleSize ? sampleSize.toLocaleString() : 'N/A'}
              </span>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <span className="text-slate-400 block mb-0.5">Geographic Region</span>
              <span className="text-slate-800 font-semibold">{geographyText}</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <span className="text-slate-400 block mb-0.5">Last Calibration</span>
              <span className="text-slate-800 font-semibold">{lastUpdated}</span>
            </div>
          </div>

          {/* POPULATION */}
          <div className="space-y-1.5 text-xs">
            <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Reference Cohort</h4>
            <p className="text-slate-600 leading-relaxed bg-slate-50/50 p-3 rounded-xl border border-slate-100">
              {populationDesc}
            </p>
          </div>

          {/* DETAILED STATS (IF RESEARCH NORM) */}
          {!isCrowd && normDefinition?.statisticalParameters && (
            <div className="space-y-1.5 text-xs">
              <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Statistical Calibration</h4>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-around font-mono text-center">
                <div>
                  <span className="text-[10px] text-slate-400 block">Mean</span>
                  <span className="text-slate-800 font-bold">{normDefinition.statisticalParameters.mean ?? 'N/A'}</span>
                </div>
                <div className="border-l border-slate-200 h-6"></div>
                <div>
                  <span className="text-[10px] text-slate-400 block">SD</span>
                  <span className="text-slate-800 font-bold">{normDefinition.statisticalParameters.sd ?? 'N/A'}</span>
                </div>
                <div className="border-l border-slate-200 h-6"></div>
                <div>
                  <span className="text-[10px] text-slate-400 block">SEM</span>
                  <span className="text-slate-800 font-bold">{normDefinition.statisticalParameters.standardErrorOfMeasurement ?? 'N/A'}</span>
                </div>
              </div>
            </div>
          )}

          {/* LIMITATIONS BANNER */}
          <div className="p-3.5 bg-rose-50/35 border border-rose-100/50 rounded-2xl text-xs space-y-1">
            <div className="flex items-center gap-1.5 text-rose-700 font-bold">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Limitations & Interpretive Warning</span>
            </div>
            <p className="text-rose-600/90 leading-relaxed text-[11px]">
              {limitations}
            </p>
          </div>
        </div>

        {/* FOOTER */}
        <div className="p-5 border-t border-slate-100 bg-slate-50/80 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition cursor-pointer"
          >
            Understand & Close
          </button>
        </div>
      </div>
    </div>
  );
}
