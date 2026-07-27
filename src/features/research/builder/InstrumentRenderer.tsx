import React, { useState, useEffect } from 'react';
import { InstrumentVersion, InstrumentSection, InstrumentQuestion } from '../../../types';
import { ArrowLeft, ArrowRight, CheckCircle, Calendar, Clock, FileText, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SafetyCrisisNotice, isSafetyItemTriggered } from '../../../components/common/SafetyCrisisNotice';

interface InstrumentRendererProps {
  version: InstrumentVersion;
  isPreview?: boolean;
  initialResponses?: Record<string, any>;
  onSaveAndComplete?: (responses: Record<string, any>) => void;
  onResponsesChange?: (responses: Record<string, any>) => void;
}

export function InstrumentRenderer({ version, isPreview = false, initialResponses = {}, onSaveAndComplete, onResponsesChange }: InstrumentRendererProps) {
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, any>>(initialResponses);
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    if (onResponsesChange) {
      onResponsesChange(responses);
    }
  }, [responses, onResponsesChange]);

  const currentSection = version.sections[currentSectionIndex];

  const handleNext = () => {
    if (currentSectionIndex < version.sections.length - 1) {
      setCurrentSectionIndex(prev => prev + 1);
    } else {
      setIsComplete(true);
      if (onSaveAndComplete) {
         onSaveAndComplete(responses);
      }
    }
  };

  const handlePrev = () => {
    if (currentSectionIndex > 0) {
      setCurrentSectionIndex(prev => prev - 1);
    }
  };

  if (isComplete) {
     return (
        <div className="text-center py-16 px-4 animate-fade-in" id="survey-completion-state">
           <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
              <CheckCircle className="w-10 h-10 text-emerald-600" />
           </div>
           <h2 className="text-3xl font-black text-slate-900 mb-2">Thank You!</h2>
           <p className="text-slate-500 max-w-md mx-auto leading-relaxed">
              Your valuable responses have been recorded successfully. You can now close this tab.
           </p>
           {isPreview && (
              <button 
                 onClick={() => { setIsComplete(false); setCurrentSectionIndex(0); setResponses({}); }} 
                 className="mt-8 px-6 py-2.5 bg-slate-900 text-white font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-slate-800 shadow transition-all active:scale-95"
              >
                 Restart Preview
              </button>
           )}
        </div>
     );
  }

  if (!currentSection) return null;

  return (
    <div className="max-w-2xl mx-auto py-4" id="survey-renderer-wrapper">
      {version.sections.length > 1 && version.settings.showProgressIndicator && (
         <div className="mb-6" id="survey-progress-bar">
            <div className="flex justify-between text-xs font-bold text-slate-400 mb-2">
               <span>SECTION {currentSectionIndex + 1} OF {version.sections.length}</span>
               <span>{Math.round((currentSectionIndex / version.sections.length) * 100)}% COMPLETE</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
               <motion.div 
                 initial={{ width: 0 }} 
                 animate={{ width: `${((currentSectionIndex + 1) / version.sections.length) * 100}%` }} 
                 className="h-full bg-purple-600"
               />
            </div>
         </div>
      )}

      <motion.div
        key={currentSection.id}
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -15 }}
        transition={{ duration: 0.25 }}
        className="space-y-6"
      >
        <div className="border-b border-slate-100 pb-5" id="survey-section-header">
           <h2 className="text-xl font-bold text-slate-900">{currentSection.title}</h2>
           {currentSection.description && <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{currentSection.description}</p>}
        </div>

        <div className="space-y-7" id="survey-questions-list">
          {currentSection.questions.map((q, qIdx) => (
            <div key={q.id} className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm" id={`survey-question-card-${q.id}`}>
               <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-start gap-1">
                     {version.settings.showQuestionNumbers && <span className="text-slate-400 mr-1 font-mono">{qIdx + 1}.</span>}
                     <span>{q.title}</span>
                     {q.required && <span className="text-rose-500 ml-0.5" title="Required">*</span>}
                  </h3>
                  {q.description && <p className="text-xs text-slate-450 mt-1.5 leading-relaxed">{q.description}</p>}
               </div>

               <div className="pt-2">
                  {/* Render Inputs based on type */}
                  {q.type === 'short_text' && (
                    <input 
                      type="text" 
                      value={responses[q.id] || ''} 
                      onChange={e => setResponses({...responses, [q.id]: e.target.value})} 
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 outline-none text-sm font-medium text-slate-800 transition" 
                      placeholder="Your text response..." 
                    />
                  )}
                  
                  {q.type === 'long_text' && (
                    <textarea 
                      value={responses[q.id] || ''} 
                      onChange={e => setResponses({...responses, [q.id]: e.target.value})} 
                      rows={4} 
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 outline-none text-sm font-medium text-slate-800 transition resize-none leading-relaxed" 
                      placeholder="Your detailed response..." 
                    />
                  )}
                  
                  {q.type === 'single_choice' && (
                    <div className="space-y-2.5">
                       {q.options?.map(opt => {
                          const isSelected = responses[q.id] === opt.code;
                          return (
                             <button
                                key={opt.id}
                                type="button"
                                onClick={() => setResponses({...responses, [q.id]: opt.code})}
                                className={`w-full flex items-center gap-3.5 p-3.5 border text-left rounded-xl cursor-pointer transition-all ${
                                   isSelected 
                                     ? 'bg-purple-50/50 border-purple-400 text-purple-950 font-semibold shadow-sm ring-1 ring-purple-400' 
                                     : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                             >
                                <div className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                                   isSelected ? 'border-purple-600 bg-purple-600' : 'border-slate-300'
                                }`}>
                                   {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </div>
                                <span className="text-sm font-medium">{opt.label}</span>
                             </button>
                          );
                       })}
                    </div>
                  )}

                  {q.type === 'multiple_choice' && (
                    <div className="space-y-2.5">
                       {q.options?.map(opt => {
                          const curr = responses[q.id] || [];
                          const isSelected = curr.includes(opt.code);
                          return (
                             <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                   if (isSelected) {
                                      setResponses({...responses, [q.id]: curr.filter((c: string) => c !== opt.code)});
                                   } else {
                                      setResponses({...responses, [q.id]: [...curr, opt.code]});
                                   }
                                }}
                                className={`w-full flex items-center gap-3.5 p-3.5 border text-left rounded-xl cursor-pointer transition-all ${
                                   isSelected 
                                     ? 'bg-purple-50/50 border-purple-400 text-purple-950 font-semibold shadow-sm ring-1 ring-purple-400' 
                                     : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                             >
                                <div className={`w-4.5 h-4.5 rounded border flex items-center justify-center flex-shrink-0 transition-all ${
                                   isSelected ? 'border-purple-600 bg-purple-600' : 'border-slate-300'
                                }`}>
                                   {isSelected && <Check className="w-3.5 h-3.5 text-white stroke-[3px]" />}
                                </div>
                                <span className="text-sm font-medium">{opt.label}</span>
                             </button>
                          );
                       })}
                    </div>
                  )}

                  {q.type === 'dropdown' && (
                    <select 
                      value={responses[q.id] || ''} 
                      onChange={e => setResponses({...responses, [q.id]: e.target.value})} 
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 outline-none text-sm font-medium text-slate-800 transition cursor-pointer"
                    >
                       <option value="" disabled>Select an option</option>
                       {q.options?.map(opt => (
                          <option key={opt.id} value={opt.code}>{opt.label}</option>
                       ))}
                    </select>
                  )}

                  {q.type === 'linear_scale' && (() => {
                     const min = q.scaleMin ?? 1;
                     const max = q.scaleMax ?? 5;
                     const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i);
                     const lowLabel = q.minLabel ?? (q.options?.find(o => o.code === min.toString())?.label ?? '');
                     const highLabel = q.maxLabel ?? (q.options?.find(o => o.code === max.toString())?.label ?? '');
                     
                     return (
                        <div className="space-y-3" id={`scale-container-${q.id}`}>
                           {(lowLabel || highLabel) && (
                              <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider px-1">
                                 <span>{lowLabel}</span>
                                 <span>{highLabel}</span>
                              </div>
                           )}
                           <div className="flex justify-between items-center gap-2 bg-slate-50 p-4 rounded-2xl border border-slate-150">
                              {steps.map(val => {
                                 const valStr = val.toString();
                                 const isSelected = responses[q.id] === valStr;
                                 return (
                                    <button
                                       key={val}
                                       type="button"
                                       onClick={() => setResponses({...responses, [q.id]: valStr})}
                                       className={`w-10 h-10 rounded-full font-bold text-sm flex items-center justify-center transition-all ${
                                          isSelected 
                                             ? 'bg-purple-600 text-white shadow-md shadow-purple-100 scale-110 ring-2 ring-purple-300' 
                                             : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                                       }`}
                                    >
                                       {val}
                                    </button>
                                 );
                              })}
                           </div>
                        </div>
                     );
                  })()}

                  {q.type === 'yes_no' && (
                    <div className="flex gap-4">
                       {['Yes', 'No'].map(val => {
                          const isSelected = responses[q.id] === val;
                          return (
                             <button
                                key={val}
                                type="button"
                                onClick={() => setResponses({...responses, [q.id]: val})}
                                className={`flex-1 p-4 border text-center font-bold rounded-2xl text-sm transition-all ${
                                   isSelected 
                                     ? 'bg-purple-600 text-white border-purple-600 shadow-md scale-[1.02] ring-2 ring-purple-200' 
                                     : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:scale-[1.01]'
                                }`}
                             >
                                {val}
                             </button>
                          );
                       })}
                    </div>
                  )}

                  {q.type === 'date' && (
                    <div className="relative">
                       <Calendar className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                       <input 
                          type="date" 
                          value={responses[q.id] || ''} 
                          onChange={e => setResponses({...responses, [q.id]: e.target.value})} 
                          className="w-full p-3 pl-12 bg-white border border-slate-200 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 outline-none transition text-sm font-medium text-slate-800" 
                       />
                    </div>
                  )}

                  {q.type === 'time' && (
                    <div className="relative">
                       <Clock className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                       <input 
                          type="time" 
                          value={responses[q.id] || ''} 
                          onChange={e => setResponses({...responses, [q.id]: e.target.value})} 
                          className="w-full p-3 pl-12 bg-white border border-slate-200 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 outline-none transition text-sm font-medium text-slate-800" 
                       />
                    </div>
                  )}

                  {q.type === 'numeric' && (
                    <input 
                      type="number" 
                      value={responses[q.id] || ''} 
                      onChange={e => setResponses({...responses, [q.id]: e.target.value})} 
                      className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 outline-none transition text-sm font-medium text-slate-800" 
                      placeholder="Enter a numerical value..." 
                    />
                  )}

                  {q.type === 'instruction' && (
                    <div className="bg-slate-50 border border-slate-100 p-4.5 rounded-2xl text-slate-650 leading-relaxed text-sm font-medium">
                       {q.description || 'Please read carefully before proceeding.'}
                    </div>
                  )}

                  {isSafetyItemTriggered(q, responses[q.id]) && (
                     <SafetyCrisisNotice />
                  )}
               </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-between items-center pt-5 border-t border-slate-200" id="survey-navigation-footer">
           {currentSectionIndex > 0 ? (
              <button 
                 onClick={handlePrev} 
                 className="px-5 py-2 text-slate-600 font-semibold hover:bg-slate-100 rounded-xl transition flex items-center gap-1.5"
                 type="button"
              >
                 <ArrowLeft className="w-4 h-4" /> Back
              </button>
           ) : <div />}
           
           <button 
              onClick={handleNext} 
              className="px-7 py-2.5 bg-slate-900 text-white font-bold text-sm rounded-xl hover:bg-slate-800 transition shadow-sm hover:shadow active:scale-95 flex items-center gap-2"
              type="button"
           >
              {currentSectionIndex === version.sections.length - 1 ? 'Submit Responses' : 'Next Section'}
              {currentSectionIndex < version.sections.length - 1 && <ArrowRight className="w-4 h-4" />}
           </button>
        </div>
      </motion.div>
    </div>
  );
}
