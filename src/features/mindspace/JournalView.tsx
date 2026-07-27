import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  BookOpen, Plus, Search, Pin, Archive, Trash2, Edit2, Check, X, 
  ArrowLeft, Tag, Calendar, Heart, Eye, ArrowUpLeft, AlertCircle, Save
} from 'lucide-react';
import { JournalEntry, User } from '../../types';
import { useNavigation } from '../../components/NavigationContext';

interface JournalViewProps {
  currentUser: User;
  entries: JournalEntry[];
  onSaveEntries: (entries: JournalEntry[]) => void;
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const MOODS = [
  { id: 'great', label: 'Thriving', color: 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20', icon: '🌸' },
  { id: 'good', label: 'Balanced', color: 'bg-sky-500/10 text-sky-500 hover:bg-sky-500/20', icon: '☀️' },
  { id: 'neutral', label: 'Grounded', color: 'bg-slate-500/10 text-slate-500 hover:bg-slate-500/20', icon: '🍃' },
  { id: 'anxious', label: 'Restless', color: 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20', icon: '☁️' },
  { id: 'sad', label: 'Reflective', color: 'bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20', icon: '💧' },
  { id: 'tired', label: 'Fatigued', color: 'bg-rose-500/10 text-rose-500 hover:bg-rose-500/20', icon: '🪵' },
];

export function JournalView({
  currentUser,
  entries,
  onSaveEntries,
  triggerNotification
}: JournalViewProps) {
  const { registerDirtyCheck } = useNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'pinned' | 'archived'>('all');
  
  // Editor States
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [editMood, setEditMood] = useState<any>(null);
  const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');

  // Timer state for current writing session
  const [startTime, setStartTime] = useState<number>(0);
  const autosaveTimerRef = useRef<any>(null);
  const textRef = useRef<{ title: string; body: string }>({ title: '', body: '' });

  // Filter client-owned entries only
  const clientEntries = entries.filter(e => e.userId === currentUser?.id);

  // Sync ref for autosave closure
  useEffect(() => {
    textRef.current = { title: editTitle, body: editBody };
  }, [editTitle, editBody]);

  // Start/Stop Timer when editing starts/stops
  useEffect(() => {
    if (isEditing) {
      setStartTime(Date.now());
      // Setup autosave loop every 10 seconds
      autosaveTimerRef.current = setInterval(() => {
        performAutosave();
      }, 10000);
    } else {
      if (autosaveTimerRef.current) {
        clearInterval(autosaveTimerRef.current);
      }
    }
    return () => {
      if (autosaveTimerRef.current) clearInterval(autosaveTimerRef.current);
    };
  }, [isEditing, editingId]);

  useEffect(() => {
    if (isEditing) {
      return registerDirtyCheck('journal-editor', () => {
        performAutosave();
        triggerNotification('Journal entry autosaved successfully.', 'success');
        return null; // Return null so no block confirmation is needed!
      });
    }
  }, [isEditing, registerDirtyCheck, editTitle, editBody, editMood, editTags]);

  const performAutosave = () => {
    const { title, body } = textRef.current;
    if (!title.trim() && !body.trim()) return;

    setAutosaveStatus('saving');
    
    // Update or Create Draft in list
    const updatedEntries = [...entries];
    const targetId = editingId || 'j-temp-draft';

    const index = updatedEntries.findIndex(e => e.id === targetId);
    
    const draftEntry: JournalEntry = {
      id: targetId,
      userId: currentUser.id || 'u-demo-client',
      title: title || 'Untitled Entry',
      body: body || '',
      createdAt: index >= 0 ? updatedEntries[index].createdAt : new Date().toISOString(),
      lastEditedAt: new Date().toISOString(),
      tags: editTags,
      moodCheckIn: editMood,
      isPinned: index >= 0 ? updatedEntries[index].isPinned : false,
      isArchived: index >= 0 ? updatedEntries[index].isArchived : false,
      durationMinutes: index >= 0 ? updatedEntries[index].durationMinutes : 1
    };

    if (index >= 0) {
      updatedEntries[index] = draftEntry;
    } else {
      updatedEntries.push(draftEntry);
      setEditingId(targetId); // lock into draft ID
    }

    onSaveEntries(updatedEntries);
    setTimeout(() => {
      setAutosaveStatus('saved');
    }, 800);
  };

  const handleStartNew = () => {
    setEditingId(null);
    setEditTitle('');
    setEditBody('');
    setEditTags([]);
    setEditMood(null);
    setIsEditing(true);
    setAutosaveStatus('idle');
  };

  const handleStartEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setEditTitle(entry.title);
    setEditBody(entry.body);
    setEditTags(entry.tags || []);
    setEditMood(entry.moodCheckIn || null);
    setIsEditing(true);
    setAutosaveStatus('idle');
  };

  const handleManualSave = () => {
    if (!editTitle.trim() && !editBody.trim()) {
      triggerNotification('Cannot save empty journal entry', 'error');
      return;
    }

    const duration = Math.round((Date.now() - startTime) / 60000) || 1;
    const finalId = editingId && editingId !== 'j-temp-draft' ? editingId : 'j-' + Date.now();
    
    const savedEntry: JournalEntry = {
      id: finalId,
      userId: currentUser.id || 'u-demo-client',
      title: editTitle.trim() || 'Untitled Reflections',
      body: editBody,
      createdAt: editingId ? (entries.find(e => e.id === editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
      lastEditedAt: new Date().toISOString(),
      tags: editTags,
      moodCheckIn: editMood,
      isPinned: editingId ? (entries.find(e => e.id === editingId)?.isPinned || false) : false,
      isArchived: editingId ? (entries.find(e => e.id === editingId)?.isArchived || false) : false,
      durationMinutes: (entries.find(e => e.id === editingId)?.durationMinutes || 0) + duration
    };

    // Filter out potential temp draft
    let cleanList = entries.filter(e => e.id !== 'j-temp-draft' && e.id !== finalId);
    cleanList.unshift(savedEntry);

    onSaveEntries(cleanList);
    triggerNotification('Journal entry saved successfully', 'success');
    setIsEditing(false);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to permanently delete this private journal entry?')) {
      const updated = entries.filter(e => e.id !== id);
      onSaveEntries(updated);
      triggerNotification('Journal entry permanently deleted', 'info');
    }
  };

  const handleTogglePin = (id: string) => {
    const updated = entries.map(e => e.id === id ? { ...e, isPinned: !e.isPinned } : e);
    onSaveEntries(updated);
    triggerNotification(entries.find(e => e.id === id)?.isPinned ? 'Entry unpinned' : 'Entry pinned for quick access', 'success');
  };

  const handleToggleArchive = (id: string) => {
    const updated = entries.map(e => e.id === id ? { ...e, isArchived: !e.isArchived } : e);
    onSaveEntries(updated);
    const wasArchived = entries.find(e => e.id === id)?.isArchived;
    triggerNotification(wasArchived ? 'Entry restored to main feed' : 'Entry archived', 'success');
  };

  const handleAddTag = () => {
    if (newTagInput.trim() && !editTags.includes(newTagInput.trim().toLowerCase())) {
      setEditTags([...editTags, newTagInput.trim().toLowerCase()]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setEditTags(editTags.filter(t => t !== tagToRemove));
  };

  // Get all unique tags from client entries for filters
  const allUniqueTags = Array.from(
    new Set(clientEntries.flatMap(e => e.tags || []))
  );

  // Filter entries list
  const filteredEntries = clientEntries.filter(e => {
    const matchesSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          e.body.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTag = !selectedTag || (e.tags && e.tags.includes(selectedTag));
    
    if (filterType === 'pinned') return matchesSearch && matchesTag && e.isPinned && !e.isArchived;
    if (filterType === 'archived') return matchesSearch && matchesTag && e.isArchived;
    return matchesSearch && matchesTag && !e.isArchived; // default all: non-archived
  });

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      {!isEditing && (
        <div className="flex justify-between items-center flex-wrap gap-4 bg-slate-50 border border-slate-200/60 p-5 rounded-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 leading-snug">Private Reflections Diary</h3>
              <p className="text-xs text-slate-500 mt-0.5">Your journal is completely private and isolated. Safe for honest introspection.</p>
            </div>
          </div>
          <button
            onClick={handleStartNew}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Reflections Entry</span>
          </button>
        </div>
      )}

      {/* JOURNAL EDITOR */}
      {isEditing ? (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/95 border border-slate-200 shadow-xl rounded-3xl p-6 sm:p-8 space-y-6 max-w-4xl mx-auto backdrop-blur-xl relative"
        >
          {/* Editor Header Navigation */}
          <div className="flex justify-between items-center flex-wrap gap-3 pb-4 border-b border-slate-100">
            <button
              onClick={() => {
                performAutosave();
                setIsEditing(false);
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 transition py-1.5 px-3 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Feed</span>
            </button>

            <div className="flex items-center gap-3.5">
              {autosaveStatus === 'saving' && (
                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 bg-sky-500 rounded-full animate-ping" />
                  Autosaving draft...
                </span>
              )}
              {autosaveStatus === 'saved' && (
                <span className="text-[10px] text-emerald-500 font-mono flex items-center gap-1 font-medium">
                  <Check className="w-3.5 h-3.5" />
                  Draft autosaved
                </span>
              )}
              <button
                onClick={handleManualSave}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition shadow flex items-center gap-1 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Entry</span>
              </button>
            </div>
          </div>

          {/* Title input */}
          <div className="space-y-1">
            <input
              type="text"
              placeholder="Give your reflections a title..."
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full text-xl sm:text-2xl font-extrabold text-slate-900 border-b border-transparent focus:border-indigo-100 pb-2 focus:outline-none"
            />
            <span className="text-[10px] text-slate-400 font-mono">
              Created: {editingId ? new Date(entries.find(e => e.id === editingId)?.createdAt || Date.now()).toLocaleDateString() : 'New Draft'}
            </span>
          </div>

          {/* Mood Check-In selector */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">Current Mood Check-in</span>
            <div className="flex flex-wrap gap-1.5">
              {MOODS.map(mood => (
                <button
                  key={mood.id}
                  onClick={() => setEditMood(editMood === mood.id ? null : mood.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    editMood === mood.id 
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm' 
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{mood.icon}</span>
                  <span>{mood.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Body Content input */}
          <div className="space-y-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">Journal Body content</span>
            <textarea
              placeholder="Begin typing here... Let your thoughts flow without judgment. This area supports plain formatting. Focus on what you feel, what triggers you, and what supports your regulator composure."
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              rows={12}
              className="w-full text-slate-700 text-sm leading-relaxed border border-slate-100 p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-100/80 bg-slate-50/30"
            />
          </div>

          {/* Tags manager */}
          <div className="space-y-2 border-t border-slate-50 pt-4">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">Reflections Tags / Labels</span>
            <div className="flex flex-wrap gap-1.5 items-center">
              {editTags.map(tag => (
                <span key={tag} className="bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1">
                  <span>#{tag}</span>
                  <button onClick={() => handleRemoveTag(tag)} className="text-slate-400 hover:text-rose-500 cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <div className="flex items-center gap-1 relative max-w-[150px]">
                <input
                  type="text"
                  placeholder="add tag..."
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                  className="bg-transparent border border-dashed border-slate-300 text-slate-600 text-[10px] font-bold px-2.5 py-1 rounded-lg focus:outline-none focus:border-indigo-500 w-full"
                />
                <button onClick={handleAddTag} className="absolute right-2 text-indigo-600 font-bold text-xs cursor-pointer">
                  +
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      ) : (
        /* MAIN JOURNAL VIEW (FEED & FILTERS) */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Left panel: Filters and tags list */}
          <div className="space-y-5 bg-white/40 border border-slate-200/60 p-5 rounded-2xl">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search reflections..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              />
            </div>

            {/* General Filter Buttons */}
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block px-1">Scope</span>
              {[
                { id: 'all', label: 'All Reflections', count: clientEntries.filter(e => !e.isArchived).length, icon: BookOpen },
                { id: 'pinned', label: 'Pinned Entries', count: clientEntries.filter(e => e.isPinned && !e.isArchived).length, icon: Pin },
                { id: 'archived', label: 'Archive Vault', count: clientEntries.filter(e => e.isArchived).length, icon: Archive },
              ].map(f => {
                const Icon = f.icon;
                return (
                  <button
                    key={f.id}
                    onClick={() => setFilterType(f.id as any)}
                    className={`w-full flex items-center justify-between text-left text-xs font-bold px-3 py-2 rounded-xl transition cursor-pointer ${
                      filterType === f.id 
                        ? 'bg-indigo-600 text-white' 
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{f.label}</span>
                    </div>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                      filterType === f.id ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {f.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Unique tags filter list */}
            {allUniqueTags.length > 0 && (
              <div className="space-y-1.5 pt-3 border-t border-slate-200/40">
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block px-1">Filter by Tag</span>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setSelectedTag(null)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                      !selectedTag 
                        ? 'bg-slate-800 border-slate-800 text-white' 
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    Clear Tag
                  </button>
                  {allUniqueTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        selectedTag === tag 
                          ? 'bg-indigo-600 border-indigo-600 text-white' 
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right panel: Main feed of entries */}
          <div className="md:col-span-3 space-y-4">
            {filteredEntries.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {filteredEntries.map(entry => {
                  const entryMood = MOODS.find(m => m.id === entry.moodCheckIn);
                  return (
                    <motion.div
                      layout
                      key={entry.id}
                      className="bg-white/80 border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition duration-200 relative flex flex-col justify-between"
                    >
                      <div>
                        {/* Title & Icons */}
                        <div className="flex justify-between items-start gap-4 mb-2">
                          <div className="flex items-center gap-2">
                            {entry.isPinned && <Pin className="w-3.5 h-3.5 text-indigo-500 fill-current" />}
                            <h4 className="font-extrabold text-slate-900 text-base leading-snug">{entry.title}</h4>
                          </div>
                          
                          {/* Actions */}
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleTogglePin(entry.id)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-indigo-600 transition cursor-pointer"
                              title={entry.isPinned ? 'Unpin' : 'Pin'}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleToggleArchive(entry.id)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition cursor-pointer"
                              title={entry.isArchived ? 'Restore' : 'Archive'}
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(entry.id)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                              title="Delete permanently"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Date / Metadata */}
                        <div className="flex items-center gap-2.5 text-[10px] text-slate-400 font-mono mb-3.5">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{new Date(entry.createdAt).toLocaleString()}</span>
                          {entry.durationMinutes && entry.durationMinutes > 0 ? (
                            <span>• Written for {entry.durationMinutes}m</span>
                          ) : null}
                          {entryMood && (
                            <span className="flex items-center gap-0.5 bg-slate-50 border border-slate-150 px-1.5 py-0.5 rounded text-slate-500">
                              <span>{entryMood.icon}</span>
                              <span className="font-sans font-bold">{entryMood.label}</span>
                            </span>
                          )}
                        </div>

                        {/* Snippet body */}
                        <p className="text-slate-600 text-xs leading-relaxed font-sans whitespace-pre-line mb-4">
                          {entry.body.length > 300 ? entry.body.substring(0, 300) + '...' : entry.body}
                        </p>
                      </div>

                      {/* Footer: Tags & button */}
                      <div className="flex justify-between items-center flex-wrap gap-3 border-t border-slate-50 pt-3 mt-1">
                        <div className="flex flex-wrap gap-1">
                          {entry.tags && entry.tags.map(t => (
                            <span key={t} className="bg-slate-50 border border-slate-250 text-slate-500 text-[9px] font-bold px-2 py-0.5 rounded-md">
                              #{t}
                            </span>
                          ))}
                        </div>
                        <button
                          onClick={() => handleStartEdit(entry)}
                          className="px-3 py-1.5 text-[11px] font-extrabold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg flex items-center gap-1 transition cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit & Review</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 text-center border border-dashed border-slate-200 rounded-3xl bg-white/40">
                <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-700">No Reflections Entry Registered</h4>
                <p className="text-slate-400 text-xs mt-1 max-w-xs mx-auto">
                  {searchQuery || selectedTag || filterType !== 'all' 
                    ? 'No entries match your current search queries or tag labels.' 
                    : 'Your diary vault is ready. Write your very first quiet reflections draft now.'}
                </p>
                {(searchQuery || selectedTag || filterType !== 'all') && (
                  <button
                    onClick={() => { setSearchQuery(''); setSelectedTag(null); setFilterType('all'); }}
                    className="mt-4 text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Clear Filter Locks
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
