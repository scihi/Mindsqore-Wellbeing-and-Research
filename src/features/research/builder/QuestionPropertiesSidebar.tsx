import React, { useState } from 'react';
import { InstrumentQuestion, InstrumentVersion } from '../../../types';
import { ShieldCheck, GitBranch, Database, Settings, Trash2, Plus } from 'lucide-react';
import { motion } from 'motion/react';

interface QuestionPropertiesSidebarProps {
  question: InstrumentQuestion;
  version: InstrumentVersion;
  onUpdate: (q: InstrumentQuestion) => void;
}

export function QuestionPropertiesSidebar({ question, version, onUpdate }: QuestionPropertiesSidebarProps) {
  const [tab, setTab] = useState<'validation' | 'logic' | 'coding' | 'settings'>('validation');

  const updateValidation = (updates: any) => {
    onUpdate({ ...question, validation: { ...(question.validation || {}), ...updates } });
  };

  return (
    <div className="flex flex-col h-full bg-white">
       <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 truncate pr-2">{question.title || 'Untitled Question'}</h3>
       </div>
       <div className="flex bg-slate-50 border-b border-slate-100 p-1">
          <button onClick={() => setTab('validation')} className={`flex-1 py-2 text-xs font-semibold rounded-md flex justify-center transition ${tab === 'validation' ? 'bg-white shadow-sm text-purple-700' : 'text-slate-500 hover:bg-slate-100'}`} title="Validation"><ShieldCheck className="w-4 h-4" /></button>
          <button onClick={() => setTab('logic')} className={`flex-1 py-2 text-xs font-semibold rounded-md flex justify-center transition ${tab === 'logic' ? 'bg-white shadow-sm text-purple-700' : 'text-slate-500 hover:bg-slate-100'}`} title="Logic"><GitBranch className="w-4 h-4" /></button>
          <button onClick={() => setTab('coding')} className={`flex-1 py-2 text-xs font-semibold rounded-md flex justify-center transition ${tab === 'coding' ? 'bg-white shadow-sm text-purple-700' : 'text-slate-500 hover:bg-slate-100'}`} title="Response Coding"><Database className="w-4 h-4" /></button>
          <button onClick={() => setTab('settings')} className={`flex-1 py-2 text-xs font-semibold rounded-md flex justify-center transition ${tab === 'settings' ? 'bg-white shadow-sm text-purple-700' : 'text-slate-500 hover:bg-slate-100'}`} title="Settings"><Settings className="w-4 h-4" /></button>
       </div>
       
       <div className="flex-1 overflow-y-auto p-4">
          {tab === 'validation' && (
             <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-800">Validation Rules</h4>
                
                {['short_text', 'long_text'].includes(question.type) && (
                   <>
                      <div>
                         <label className="block text-xs font-semibold text-slate-600 mb-1">Min Length</label>
                         <input type="number" value={question.validation?.minLength || ''} onChange={e => updateValidation({minLength: parseInt(e.target.value) || undefined})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" />
                      </div>
                      <div>
                         <label className="block text-xs font-semibold text-slate-600 mb-1">Max Length</label>
                         <input type="number" value={question.validation?.maxLength || ''} onChange={e => updateValidation({maxLength: parseInt(e.target.value) || undefined})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" />
                      </div>
                      <div>
                         <label className="block text-xs font-semibold text-slate-600 mb-1">Custom Regex</label>
                         <input type="text" value={question.validation?.regex || ''} onChange={e => updateValidation({regex: e.target.value})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm font-mono" placeholder="^pattern$" />
                      </div>
                   </>
                )}
                
                {['numeric'].includes(question.type) && (
                   <>
                      <div>
                         <label className="block text-xs font-semibold text-slate-600 mb-1">Min Value</label>
                         <input type="number" value={question.validation?.minNum || ''} onChange={e => updateValidation({minNum: parseFloat(e.target.value) || undefined})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" />
                      </div>
                      <div>
                         <label className="block text-xs font-semibold text-slate-600 mb-1">Max Value</label>
                         <input type="number" value={question.validation?.maxNum || ''} onChange={e => updateValidation({maxNum: parseFloat(e.target.value) || undefined})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" />
                      </div>
                      <label className="flex items-center gap-2 text-sm text-slate-700">
                         <input type="checkbox" checked={question.validation?.integerOnly || false} onChange={e => updateValidation({integerOnly: e.target.checked})} className="rounded text-purple-600 focus:ring-purple-500" />
                         Integer Only
                      </label>
                   </>
                )}
                
                {['multiple_choice'].includes(question.type) && (
                   <>
                      <div>
                         <label className="block text-xs font-semibold text-slate-600 mb-1">Min Selections</label>
                         <input type="number" value={question.validation?.minSelections || ''} onChange={e => updateValidation({minSelections: parseInt(e.target.value) || undefined})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" />
                      </div>
                      <div>
                         <label className="block text-xs font-semibold text-slate-600 mb-1">Max Selections</label>
                         <input type="number" value={question.validation?.maxSelections || ''} onChange={e => updateValidation({maxSelections: parseInt(e.target.value) || undefined})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" />
                      </div>
                      <div>
                         <label className="block text-xs font-semibold text-slate-600 mb-1">Exact Selections</label>
                         <input type="number" value={question.validation?.exactSelections || ''} onChange={e => updateValidation({exactSelections: parseInt(e.target.value) || undefined})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" />
                      </div>
                   </>
                )}
                
                <div>
                   <label className="block text-xs font-semibold text-slate-600 mb-1">Custom Error Message</label>
                   <input type="text" value={question.validation?.customErrorMessage || ''} onChange={e => updateValidation({customErrorMessage: e.target.value})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" placeholder="Please enter a valid response" />
                </div>
             </div>
          )}
          
          
          {tab === 'logic' && (
             <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-800">Branching Logic</h4>
                {(question.logic || []).map((rule, idx) => (
                   <div key={rule.id} className="p-3 border border-purple-200 bg-purple-50 rounded-lg text-sm space-y-3">
                      <div className="flex justify-between items-center">
                         <span className="font-bold text-purple-900 text-xs uppercase tracking-wider">Rule {idx + 1}</span>
                         <button onClick={() => {
                            const newLogic = [...(question.logic || [])];
                            newLogic.splice(idx, 1);
                            onUpdate({...question, logic: newLogic});
                         }} className="text-purple-400 hover:text-rose-500"><Trash2 className="w-3.5 h-3.5"/></button>
                      </div>
                      
                      <div className="flex flex-col gap-1">
                         <label className="text-xs font-semibold text-slate-600">Action</label>
                         <select value={rule.action} onChange={e => {
                            const newLogic = [...(question.logic || [])];
                            newLogic[idx].action = e.target.value as any;
                            onUpdate({...question, logic: newLogic});
                         }} className="p-1.5 border border-purple-200 rounded text-xs bg-white">
                            <option value="show_question">Show This Question</option>
                            <option value="hide_question">Hide This Question</option>
                            <option value="skip_to_section">Skip to Section</option>
                            <option value="end_survey">End Survey</option>
                         </select>
                      </div>

                      {(rule.action === 'skip_to_section') && (
                         <div className="flex flex-col gap-1">
                            <label className="text-xs font-semibold text-slate-600">Target Section</label>
                            <select value={rule.targetId || ''} onChange={e => {
                               const newLogic = [...(question.logic || [])];
                               newLogic[idx].targetId = e.target.value;
                               onUpdate({...question, logic: newLogic});
                            }} className="p-1.5 border border-purple-200 rounded text-xs bg-white">
                               <option value="">Select Section...</option>
                               {version.sections.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                            </select>
                         </div>
                      )}

                      <div className="border-t border-purple-100 pt-2 space-y-2">
                         <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-600">Conditions</span>
                            <select value={rule.matchType} onChange={e => {
                               const newLogic = [...(question.logic || [])];
                               newLogic[idx].matchType = e.target.value as any;
                               onUpdate({...question, logic: newLogic});
                            }} className="text-xs border border-purple-200 rounded p-1 bg-white">
                               <option value="all">Match All</option>
                               <option value="any">Match Any</option>
                            </select>
                         </div>
                         
                         {rule.conditions.map((cond, cIdx) => (
                            <div key={cIdx} className="bg-white p-2 border border-purple-100 rounded space-y-2">
                               <select value={cond.sourceQuestionId} onChange={e => {
                                  const newLogic = [...(question.logic || [])];
                                  newLogic[idx].conditions[cIdx].sourceQuestionId = e.target.value;
                                  onUpdate({...question, logic: newLogic});
                               }} className="w-full text-xs border border-slate-200 rounded p-1">
                                  <option value="">Select Question...</option>
                                  {version.sections.flatMap(s => s.questions).filter(q => q.id !== question.id).map(q => (
                                     <option key={q.id} value={q.id}>{q.title}</option>
                                  ))}
                               </select>
                               
                               <div className="flex gap-2">
                                  <select value={cond.operator} onChange={e => {
                                     const newLogic = [...(question.logic || [])];
                                     newLogic[idx].conditions[cIdx].operator = e.target.value as any;
                                     onUpdate({...question, logic: newLogic});
                                  }} className="flex-1 text-xs border border-slate-200 rounded p-1">
                                     <option value="equals">Equals</option>
                                     <option value="not_equals">Not Equals</option>
                                     <option value="contains">Contains</option>
                                     <option value="greater_than">&gt;</option>
                                     <option value="less_than">&lt;</option>
                                     <option value="is_empty">Is Empty</option>
                                     <option value="is_not_empty">Is Not Empty</option>
                                  </select>
                                  {!['is_empty', 'is_not_empty'].includes(cond.operator) && (
                                     <input type="text" value={cond.value} onChange={e => {
                                        const newLogic = [...(question.logic || [])];
                                        newLogic[idx].conditions[cIdx].value = e.target.value;
                                        onUpdate({...question, logic: newLogic});
                                     }} className="w-20 text-xs border border-slate-200 rounded p-1" placeholder="Value" />
                                  )}
                               </div>
                               <button onClick={() => {
                                  const newLogic = [...(question.logic || [])];
                                  newLogic[idx].conditions.splice(cIdx, 1);
                                  onUpdate({...question, logic: newLogic});
                               }} className="text-[10px] text-rose-500 font-semibold uppercase">Remove</button>
                            </div>
                         ))}
                         
                         <button onClick={() => {
                            const newLogic = [...(question.logic || [])];
                            newLogic[idx].conditions.push({ sourceQuestionId: '', operator: 'equals', value: '' });
                            onUpdate({...question, logic: newLogic});
                         }} className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1">
                            <Plus className="w-3 h-3" /> Add Condition
                         </button>
                      </div>
                   </div>
                ))}
                
                {(!question.logic || question.logic.length === 0) && (
                   <div className="p-4 bg-purple-50 border border-purple-100 rounded-lg text-sm text-purple-800 text-center">
                      <p className="font-semibold mb-2">No Logic Rules</p>
                   </div>
                )}
                
                <button onClick={() => {
                   const newLogic = [...(question.logic || [])];
                   newLogic.push({
                      id: 'logic-' + Date.now(),
                      action: 'show_question',
                      matchType: 'all',
                      conditions: []
                   });
                   onUpdate({...question, logic: newLogic});
                }} className="w-full py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition text-xs font-bold shadow-sm flex justify-center items-center gap-1">
                   <Plus className="w-4 h-4"/> Add Rule
                </button>
                <p className="text-xs text-slate-500 text-center mt-2">
                   Add rules to show/hide this question or skip to a specific section based on previous answers.
                </p>
             </div>
          )}

          
          {tab === 'coding' && (
             <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-800">Response Coding</h4>
                <p className="text-xs text-slate-500">Configure stable values for dataset export.</p>
                
                <div>
                   <label className="block text-xs font-semibold text-slate-600 mb-1">Variable Label (Dataset)</label>
                   <input type="text" value={question.coding?.variableLabel || ''} onChange={e => onUpdate({...question, coding: {...(question.coding||{}), variableLabel: e.target.value}})} className="w-full p-2 border border-slate-200 rounded outline-none focus:border-purple-400 text-sm" placeholder="e.g. Q1_Age" />
                </div>
                
                {['single_choice', 'multiple_choice', 'dropdown'].includes(question.type) && (
                   <div className="space-y-2 mt-4">
                      <h5 className="text-xs font-bold text-slate-700">Option Codes</h5>
                      {question.options?.map(opt => (
                         <div key={opt.id} className="flex items-center gap-2">
                            <span className="text-xs text-slate-500 truncate w-24">{opt.label || 'Untitled'}</span>
                            <input type="text" value={opt.code} onChange={e => {
                               const newOptions = (question.options||[]).map(o => o.id === opt.id ? {...o, code: e.target.value} : o);
                               onUpdate({...question, options: newOptions});
                            }} className="flex-1 p-1 border border-slate-200 rounded outline-none focus:border-purple-400 text-xs font-mono" />
                         </div>
                      ))}
                   </div>
                )}
             </div>
          )}
          
          {tab === 'settings' && (
             <div className="space-y-4">
                <h4 className="text-sm font-bold text-slate-800">Question Settings</h4>
                <div className="p-4 bg-slate-50 rounded-lg text-sm text-slate-500 text-center border border-slate-100">
                   General options apply.
                </div>
             </div>
          )}
       </div>
    </div>
  );
}
