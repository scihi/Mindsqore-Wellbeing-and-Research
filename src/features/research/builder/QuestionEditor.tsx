import React from 'react';
import { InstrumentQuestion, QuestionOption } from '../../../types';
import { Plus, X, GripVertical, Settings2, GitBranch, ShieldCheck, ArrowUp, ArrowDown, Copy } from 'lucide-react';

interface QuestionEditorProps {
  question: InstrumentQuestion;
  onUpdate: (q: InstrumentQuestion) => void;
  onDelete: () => void;
  onDuplicate?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  disableMoveUp?: boolean;
  disableMoveDown?: boolean;
  isSelected: boolean;
  onSelect: () => void;
}

export const QuestionEditor: React.FC<QuestionEditorProps> = ({ question, onUpdate, onDelete, onDuplicate, onMoveUp, onMoveDown, disableMoveUp, disableMoveDown, isSelected, onSelect }) => {
  
  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value as any;
    let newOptions = question.options;
    
    // Initialize options if switching to a choice type and none exist
    if (['single_choice', 'multiple_choice', 'dropdown'].includes(newType) && (!newOptions || newOptions.length === 0)) {
      newOptions = [
        { id: 'opt-' + Date.now() + '-1', code: '1', label: 'Option 1', order: 0 },
        { id: 'opt-' + Date.now() + '-2', code: '2', label: 'Option 2', order: 1 }
      ];
    }
    
    onUpdate({ ...question, type: newType, options: newOptions });
  };

  const addOption = () => {
    const newOptions = [...(question.options || [])];
    const newOrder = newOptions.length;
    newOptions.push({
      id: 'opt-' + Date.now(),
      code: `${newOrder + 1}`,
      label: `Option ${newOrder + 1}`,
      order: newOrder
    });
    onUpdate({ ...question, options: newOptions });
  };

  const updateOption = (id: string, updates: Partial<QuestionOption>) => {
    const newOptions = (question.options || []).map(o => o.id === id ? { ...o, ...updates } : o);
    onUpdate({ ...question, options: newOptions });
  };

  const removeOption = (id: string) => {
    const newOptions = (question.options || []).filter(o => o.id !== id);
    onUpdate({ ...question, options: newOptions });
  };

  return (
    <div 
      className={`border rounded-xl p-5 relative group transition-all ${isSelected ? 'border-purple-400 bg-purple-50/10 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300'}`}
      onClick={onSelect}
    >
      {isSelected && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 -ml-2.5 bg-white border border-purple-200 rounded-full p-0.5 shadow-sm cursor-grab">
          <GripVertical className="w-4 h-4 text-slate-400" />
        </div>
      )}
      
      <div className="flex justify-between items-start mb-4 gap-4">
        <input 
          type="text" 
          value={question.title} 
          onChange={(e) => onUpdate({ ...question, title: e.target.value })} 
          className={`flex-1 font-semibold text-lg bg-transparent outline-none border-b focus:border-purple-300 ${isSelected ? 'text-purple-900 border-purple-200' : 'text-slate-800 border-transparent'}`} 
          placeholder="Question Text" 
        />
        
        <select 
          value={question.type} 
          onChange={handleTypeChange} 
          className="w-48 p-2 border border-slate-200 rounded-lg text-sm bg-white outline-none focus:border-purple-400 font-medium text-slate-700 shadow-sm"
        >
           <option value="short_text">Short Text</option>
           <option value="long_text">Long Text</option>
           <option value="single_choice">Single Choice</option>
           <option value="multiple_choice">Multiple Choice</option>
           <option value="dropdown">Dropdown</option>
           <option value="linear_scale">Linear Scale</option>
           <option value="numeric">Numeric</option>
           <option value="date">Date</option>
           <option value="time">Time</option>
           <option value="yes_no">Yes / No</option>
           <option value="instruction">Instruction (Read Only)</option>
        </select>
      </div>

      <input 
        type="text" 
        value={question.description || ''} 
        onChange={(e) => onUpdate({ ...question, description: e.target.value })} 
        className="w-full text-sm text-slate-500 bg-transparent outline-none border-b border-transparent focus:border-purple-200 mb-6" 
        placeholder="Description / Help text (optional)" 
      />

      {/* Options Renderer based on type */}
      {['single_choice', 'multiple_choice', 'dropdown'].includes(question.type) && (
        <div className="space-y-2 mb-6 ml-2">
          {question.options?.map((opt, idx) => (
            <div key={opt.id} className="flex items-center gap-3">
              {question.type === 'single_choice' && <div className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0" />}
              {question.type === 'multiple_choice' && <div className="w-4 h-4 rounded border border-slate-300 flex-shrink-0" />}
              {question.type === 'dropdown' && <span className="text-sm font-mono text-slate-400 w-4">{idx + 1}.</span>}
              
              <input 
                type="text" 
                value={opt.label}
                onChange={e => updateOption(opt.id, { label: e.target.value })}
                className="flex-1 text-sm py-1 bg-transparent outline-none border-b border-transparent hover:border-slate-200 focus:border-purple-400"
                placeholder="Option label"
              />
              
              {isSelected && (
                <button onClick={() => removeOption(opt.id)} className="p-1 text-slate-400 hover:text-rose-500 rounded transition">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
          {isSelected && (
            <div className="flex items-center gap-3 mt-2">
              <div className="w-4 h-4 flex-shrink-0" />
              <button onClick={addOption} className="text-sm font-semibold text-slate-500 hover:text-purple-600 transition flex items-center gap-1">
                <Plus className="w-3 h-3" /> Add Option
              </button>
            </div>
          )}
        </div>
      )}

      {question.type === 'linear_scale' && (
        <div className="space-y-4 mb-6 text-sm">
          <div className="flex items-center gap-4">
             <div className="flex flex-col gap-2">
                <span className="font-semibold text-slate-700">From</span>
                <select 
                  value={question.scaleMin ?? 1} 
                  onChange={e => onUpdate({ ...question, scaleMin: parseInt(e.target.value) })}
                  className="p-1 border rounded bg-slate-50 outline-none focus:ring-1 focus:ring-purple-500"
                >
                  <option value={0}>0</option>
                  <option value={1}>1</option>
                </select>
             </div>
             <div className="flex flex-col gap-2">
                <span className="font-semibold text-slate-700">To</span>
                <select 
                  value={question.scaleMax ?? 5} 
                  onChange={e => onUpdate({ ...question, scaleMax: parseInt(e.target.value) })}
                  className="p-1 border rounded bg-slate-50 outline-none focus:ring-1 focus:ring-purple-500"
                >
                  {[2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
             </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Min Label (e.g. Strongly Disagree)</label>
                <input 
                  type="text" 
                  value={question.minLabel ?? ''} 
                  onChange={e => onUpdate({ ...question, minLabel: e.target.value })} 
                  placeholder="Low end label" 
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-purple-500" 
                />
             </div>
             <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Max Label (e.g. Strongly Agree)</label>
                <input 
                  type="text" 
                  value={question.maxLabel ?? ''} 
                  onChange={e => onUpdate({ ...question, maxLabel: e.target.value })} 
                  placeholder="High end label" 
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg outline-none focus:border-purple-500" 
                />
             </div>
          </div>
        </div>
      )}

      {isSelected && (
        <div className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
             <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer text-slate-700">
                <input 
                  type="checkbox" 
                  checked={question.required} 
                  onChange={(e) => onUpdate({ ...question, required: e.target.checked })} 
                  className="rounded text-purple-600 focus:ring-purple-500 border-slate-300" 
                />
                Required
             </label>
             <div className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-1 rounded-md border border-slate-200 flex items-center gap-2">
               <span className="text-slate-400">var:</span> 
               <input 
                 type="text" 
                 value={question.variableName}
                 onChange={e => onUpdate({ ...question, variableName: e.target.value })}
                 className="bg-transparent outline-none w-24"
               />
             </div>
          </div>
          
          <div className="flex items-center gap-2">
            {onMoveUp && <button onClick={(e) => { e.stopPropagation(); onMoveUp(); }} disabled={disableMoveUp} className="p-1.5 text-slate-400 hover:text-purple-600 disabled:opacity-50 disabled:cursor-not-allowed rounded transition" title="Move Up"><ArrowUp className="w-4 h-4" /></button>}
            {onMoveDown && <button onClick={(e) => { e.stopPropagation(); onMoveDown(); }} disabled={disableMoveDown} className="p-1.5 text-slate-400 hover:text-purple-600 disabled:opacity-50 disabled:cursor-not-allowed rounded transition" title="Move Down"><ArrowDown className="w-4 h-4" /></button>}
            {onDuplicate && <button onClick={(e) => { e.stopPropagation(); onDuplicate(); }} className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded transition" title="Duplicate Question"><Copy className="w-4 h-4" /></button>}
            <div className="w-px h-4 bg-slate-200 mx-1" />
            <button onClick={onDelete} className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded transition" title="Delete Question">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
