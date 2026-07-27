import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Question } from '../../../types';
import { EmptyState } from '../../../components/research/CoherenceUI';
import { 
  Plus, Trash2, Edit3, Check, Filter, Layers, 
  HelpCircle, AlertCircle, ArrowRight, Eye, ChevronDown, ChevronUp
} from 'lucide-react';

export type DiffStatus = 'added' | 'deleted' | 'modified' | 'unchanged';

export interface VisualDiffItem {
  questionId: string;
  status: DiffStatus;
  oldText?: string;
  newText?: string;
  changes: string[];
  oldType?: string;
  newType?: string;
  oldRequired?: boolean;
  newRequired?: boolean;
}

interface VersionDiffViewerProps {
  oldVersionQuestions: Question[];
  newVersionQuestions: Question[];
  oldVersionNumber?: number;
  newVersionNumber?: number;
}

export function computeInstrumentDiff(oldQs: Question[], newQs: Question[]): VisualDiffItem[] {
  const diffItems: VisualDiffItem[] = [];
  const oldMap = new Map(oldQs.map(q => [q.id, q]));
  const newMap = new Map(newQs.map(q => [q.id, q]));

  // Find deletions and modifications
  for (const [id, oldQ] of oldMap.entries()) {
    if (!newMap.has(id)) {
      diffItems.push({
        questionId: id,
        status: 'deleted',
        oldText: oldQ.text,
        oldType: oldQ.type,
        oldRequired: oldQ.required,
        changes: ['Question completely removed from this version.']
      });
    } else {
      const newQ = newMap.get(id)!;
      const changes: string[] = [];

      if (oldQ.text !== newQ.text) {
        changes.push(`Text updated`);
      }
      if (oldQ.type !== newQ.type) {
        changes.push(`Type shifted from ${oldQ.type} to ${newQ.type}`);
      }
      if (oldQ.required !== newQ.required) {
        changes.push(`Required status flipped to ${newQ.required}`);
      }
      if (JSON.stringify(oldQ.options) !== JSON.stringify(newQ.options)) {
        changes.push(`Response options or point weight scoring modified`);
      }

      diffItems.push({
        questionId: id,
        status: changes.length > 0 ? 'modified' : 'unchanged',
        oldText: oldQ.text,
        newText: newQ.text,
        oldType: oldQ.type,
        newType: newQ.type,
        oldRequired: oldQ.required,
        newRequired: newQ.required,
        changes
      });
    }
  }

  // Find additions
  for (const [id, newQ] of newMap.entries()) {
    if (!oldMap.has(id)) {
      diffItems.push({
        questionId: id,
        status: 'added',
        newText: newQ.text,
        newType: newQ.type,
        newRequired: newQ.required,
        changes: ['Newly authored question added to the tool.']
      });
    }
  }

  return diffItems;
}

export function VersionDiffViewer({ 
  oldVersionQuestions, 
  newVersionQuestions,
  oldVersionNumber,
  newVersionNumber
}: VersionDiffViewerProps) {
  const [filter, setFilter] = useState<'all' | 'changes-only' | 'added' | 'deleted' | 'modified'>('all');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  const diffItems = computeInstrumentDiff(oldVersionQuestions, newVersionQuestions);

  // Statistics
  const addedCount = diffItems.filter(item => item.status === 'added').length;
  const deletedCount = diffItems.filter(item => item.status === 'deleted').length;
  const modifiedCount = diffItems.filter(item => item.status === 'modified').length;
  const unchangedCount = diffItems.filter(item => item.status === 'unchanged').length;

  const filteredItems = diffItems.filter(item => {
    if (filter === 'all') return true;
    if (filter === 'changes-only') return item.status !== 'unchanged';
    return item.status === filter;
  });

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const renderStatusBadge = (status: DiffStatus) => {
    switch (status) {
      case 'added':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-sm">
            <Plus className="w-3.5 h-3.5" /> Added
          </span>
        );
      case 'deleted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 shadow-sm">
            <Trash2 className="w-3.5 h-3.5" /> Deleted
          </span>
        );
      case 'modified':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 shadow-sm">
            <Edit3 className="w-3.5 h-3.5" /> Modified
          </span>
        );
      case 'unchanged':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-50 text-slate-600 border border-slate-200">
            <Check className="w-3.5 h-3.5" /> Unchanged
          </span>
        );
    }
  };

  if (oldVersionQuestions.length === 0 && newVersionQuestions.length === 0) {
    return (
      <EmptyState
        icon={<Layers className="w-8 h-8 text-slate-400" />}
        title="No items to compare"
        description="There are no questions in either of the selected versions to perform a visual diff."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Top statistics summary panel */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-emerald-50/40 border border-emerald-100 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Added</span>
          <span className="text-3xl font-black text-emerald-700 mt-1">{addedCount}</span>
        </div>
        <div className="bg-rose-50/40 border border-rose-100 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">Deleted</span>
          <span className="text-3xl font-black text-rose-700 mt-1">{deletedCount}</span>
        </div>
        <div className="bg-amber-50/40 border border-amber-100 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Modified</span>
          <span className="text-3xl font-black text-amber-700 mt-1">{modifiedCount}</span>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between shadow-sm">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Unchanged</span>
          <span className="text-3xl font-black text-slate-600 mt-1">{unchangedCount}</span>
        </div>
      </div>

      {/* Toolbar / Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 border border-slate-200 rounded-2xl shadow-sm">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Filter Diff View:</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'changes-only', label: 'Changes Only' },
            { id: 'added', label: 'Added' },
            { id: 'modified', label: 'Modified' },
            { id: 'deleted', label: 'Deleted' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setFilter(btn.id as any)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                filter === btn.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Container */}
      <div className="space-y-4">
        {filteredItems.length === 0 ? (
          <EmptyState
            icon={<Filter className="w-8 h-8 text-slate-400" />}
            title="No matches found"
            description="Adjust your filter to view other types of structural deltas for this version comparison."
          />
        ) : (
          filteredItems.map((item) => {
            const isAdded = item.status === 'added';
            const isDeleted = item.status === 'deleted';
            const isModified = item.status === 'modified';
            const isUnchanged = item.status === 'unchanged';

            const containerBg = isAdded 
              ? 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-50' 
              : isDeleted 
              ? 'bg-rose-50/50 border-rose-200 line-through hover:bg-rose-50' 
              : isModified 
              ? 'bg-amber-50/50 border-amber-200 hover:bg-amber-50' 
              : 'bg-white border-slate-200 hover:bg-slate-50/50';

            const labelColor = isDeleted ? 'text-rose-700/70' : 'text-slate-800 font-medium';

            const isExpanded = expandedItems[item.questionId] || false;

            return (
              <motion.div
                key={item.questionId}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={`border rounded-2xl p-5 shadow-sm transition-all duration-150 ${containerBg}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                        ID: {item.questionId}
                      </span>
                      {renderStatusBadge(item.status)}
                    </div>

                    {/* Question Text Comparison */}
                    <div className="pt-1">
                      {isDeleted && (
                        <p className={`text-sm text-rose-900/60 leading-relaxed font-bold`}>
                          {item.oldText}
                        </p>
                      )}
                      {isAdded && (
                        <p className="text-sm text-emerald-900 font-bold leading-relaxed">
                          {item.newText}
                        </p>
                      )}
                      {isUnchanged && (
                        <p className="text-sm text-slate-900 font-bold leading-relaxed">
                          {item.newText}
                        </p>
                      )}
                      {isModified && (
                        <div className="space-y-2">
                          <div className="p-3 bg-rose-50/30 rounded-xl border border-rose-100/50">
                            <span className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block mb-1">Previous Version Text:</span>
                            <p className="text-sm text-rose-900/80 line-through">{item.oldText}</p>
                          </div>
                          <div className="p-3 bg-emerald-50/30 rounded-xl border border-emerald-100/50">
                            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block mb-1">Current Version Text:</span>
                            <p className="text-sm text-emerald-900 font-bold">{item.newText}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Expand button for changes list (only if changes exist) */}
                  {item.changes.length > 0 && (
                    <button
                      onClick={() => toggleExpand(item.questionId)}
                      className="self-start sm:self-center p-2 text-slate-400 hover:text-slate-600 hover:bg-white/80 rounded-xl border border-transparent hover:border-slate-200 transition flex items-center gap-1.5 text-xs font-bold"
                    >
                      <span>{isExpanded ? 'Hide Details' : 'Show Details'}</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  )}
                </div>

                {/* Sub-list of granular changes */}
                {isExpanded && item.changes.length > 0 && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="mt-4 pt-4 border-t border-dashed border-slate-200 space-y-3"
                  >
                    <div className="bg-white/80 rounded-xl p-4 border border-slate-100 space-y-2 shadow-inner">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Structural Modifications Detected:</span>
                      <ul className="space-y-1.5">
                        {item.changes.map((change, idx) => (
                          <li key={idx} className="text-xs text-slate-600 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                            <span>{change}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Display meta details for modification */}
                      {isModified && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3 pt-3 border-t border-slate-100">
                          {item.oldType !== item.newType && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Type Shift:</span>
                              <div className="flex items-center gap-2 text-xs text-slate-600 mt-1">
                                <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-mono">{item.oldType}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                                <span className="px-2 py-0.5 bg-purple-50 text-purple-700 font-mono font-bold rounded">{item.newType}</span>
                              </div>
                            </div>
                          )}
                          {item.oldRequired !== item.newRequired && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Validation Constraint:</span>
                              <div className="flex items-center gap-2 text-xs text-slate-600 mt-1">
                                <span className="font-bold text-slate-600">{item.oldRequired ? 'Required' : 'Optional'}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                                <span className="font-bold text-purple-700">{item.newRequired ? 'Required' : 'Optional'}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
