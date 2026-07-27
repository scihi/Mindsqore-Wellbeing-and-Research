import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Sliders, Plus, Edit2, Trash2, Check, X, ShieldAlert, 
  Volume2, Eye, EyeOff, Archive, BookOpen, Layers, Disc, Settings
} from 'lucide-react';
import { Sound, SoundLibrary, MindModeType } from '../../types';

interface AdminSoundPanelProps {
  libraries: SoundLibrary[];
  sounds: Sound[];
  onSaveLibraries: (libs: SoundLibrary[]) => void;
  onSaveSounds: (sounds: Sound[]) => void;
  onLogAction: (user: string, action: string, details: string) => void;
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminSoundPanel({
  libraries,
  sounds,
  onSaveLibraries,
  onSaveSounds,
  onLogAction,
  triggerNotification
}: AdminSoundPanelProps) {
  // Navigation: 'libraries' | 'sounds'
  const [panelTab, setPanelTab] = useState<'libraries' | 'sounds'>('libraries');

  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editType, setEditType] = useState<'library' | 'sound'>('library');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Library Form Fields
  const [libName, setLibName] = useState('');
  const [libDesc, setLibDesc] = useState('');
  const [libCategory, setLibCategory] = useState('Nature');
  const [libCover, setLibCover] = useState('');
  const [libSupportedModes, setLibSupportedModes] = useState<MindModeType[]>(['focus', 'zen']);

  // Sound Form Fields
  const [sndTitle, setSndTitle] = useState('');
  const [sndDesc, setSndDesc] = useState('');
  const [sndLibId, setSndLibId] = useState('');
  const [sndAudioUrl, setSndAudioUrl] = useState('rain_synth');
  const [sndCategory, setSndCategory] = useState('Nature');
  const [sndCreator, setSndCreator] = useState('MindSqore Synthesizer');
  const [sndLicensing, setSndLicensing] = useState('Creative Commons CC-BY-4.0');
  const [sndAttribution, setSndAttribution] = useState('Generative Web Audio Synth');
  const [sndSupportedModes, setSndSupportedModes] = useState<MindModeType[]>(['focus', 'zen']);

  // Modal Triggers
  const handleStartCreateLibrary = () => {
    setEditType('library');
    setEditingId(null);
    setLibName('');
    setLibDesc('');
    setLibCategory('Nature');
    setLibCover('');
    setLibSupportedModes(['focus', 'zen']);
    setIsEditing(true);
  };

  const handleStartEditLibrary = (lib: SoundLibrary) => {
    setEditType('library');
    setEditingId(lib.id);
    setLibName(lib.name);
    setLibDesc(lib.description);
    setLibCategory(lib.category);
    setLibCover(lib.coverImage || '');
    setLibSupportedModes(lib.supportedModes || []);
    setIsEditing(true);
  };

  const handleStartCreateSound = () => {
    setEditType('sound');
    setEditingId(null);
    setSndTitle('');
    setSndDesc('');
    setSndLibId(libraries[0]?.id || '');
    setSndAudioUrl('rain_synth');
    setSndCategory('Nature');
    setSndCreator('MindSqore Synthesizer');
    setSndLicensing('Creative Commons CC-BY-4.0');
    setSndAttribution('Generative Web Audio Synth');
    setSndSupportedModes(['focus', 'zen']);
    setIsEditing(true);
  };

  const handleStartEditSound = (snd: Sound) => {
    setEditType('sound');
    setEditingId(snd.id);
    setSndTitle(snd.title);
    setSndDesc(snd.description);
    setSndLibId(snd.libraryId);
    setSndAudioUrl(snd.audioUrl);
    setSndCategory(snd.category);
    setSndCreator(snd.creator);
    setSndLicensing(snd.licensing);
    setSndAttribution(snd.attribution);
    setSndSupportedModes(snd.supportedModes || []);
    setIsEditing(true);
  };

  // Save Handlers
  const handleSaveLibrary = () => {
    if (!libName.trim()) {
      triggerNotification('Library Name is required', 'error');
      return;
    }

    const isNew = !editingId;
    const finalId = editingId || 'lib-' + Date.now();

    const libObj: SoundLibrary = {
      id: finalId,
      name: libName.trim(),
      description: libDesc.trim(),
      category: libCategory,
      coverImage: libCover.trim() || 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=150&q=80',
      displayOrder: isNew ? libraries.length + 1 : (libraries.find(l => l.id === editingId)?.displayOrder || 1),
      isVisible: isNew ? true : (libraries.find(l => l.id === editingId)?.isVisible ?? true),
      isPublished: isNew ? true : (libraries.find(l => l.id === editingId)?.isPublished ?? true),
      isArchived: isNew ? false : (libraries.find(l => l.id === editingId)?.isArchived ?? false),
      supportedModes: libSupportedModes
    };

    let updatedList = [...libraries];
    if (isNew) {
      updatedList.push(libObj);
      onLogAction('admin', 'CREATE_SOUND_LIBRARY', `Created sound library "${libObj.name}" in category "${libObj.category}".`);
      triggerNotification('Sound library created successfully', 'success');
    } else {
      updatedList = updatedList.map(l => l.id === editingId ? libObj : l);
      onLogAction('admin', 'UPDATE_SOUND_LIBRARY', `Updated sound library "${libObj.name}" config.`);
      triggerNotification('Sound library configuration updated', 'success');
    }

    onSaveLibraries(updatedList);
    setIsEditing(false);
  };

  const handleSaveSound = () => {
    if (!sndTitle.trim()) {
      triggerNotification('Sound Title is required', 'error');
      return;
    }

    const isNew = !editingId;
    const finalId = editingId || 'snd-' + Date.now();

    const sndObj: Sound = {
      id: finalId,
      libraryId: sndLibId,
      title: sndTitle.trim(),
      description: sndDesc.trim(),
      audioUrl: sndAudioUrl,
      durationSeconds: 600, // standard duration
      category: sndCategory,
      tags: [sndCategory.toLowerCase(), 'generative'],
      creator: sndCreator,
      licensing: sndLicensing,
      attribution: sndAttribution,
      loopSuitable: true,
      supportedModes: sndSupportedModes,
      isPublished: isNew ? true : (sounds.find(s => s.id === editingId)?.isPublished ?? true),
      isArchived: isNew ? false : (sounds.find(s => s.id === editingId)?.isArchived ?? false),
      displayOrder: isNew ? sounds.length + 1 : (sounds.find(s => s.id === editingId)?.displayOrder || 1)
    };

    let updatedList = [...sounds];
    if (isNew) {
      updatedList.push(sndObj);
      onLogAction('admin', 'CREATE_SOUND', `Created sound track "${sndObj.title}" under library ID "${sndObj.libraryId}".`);
      triggerNotification('Sound track created successfully', 'success');
    } else {
      updatedList = updatedList.map(s => s.id === editingId ? sndObj : s);
      onLogAction('admin', 'UPDATE_SOUND', `Updated sound track "${sndObj.title}" configurations.`);
      triggerNotification('Sound track configuration updated', 'success');
    }

    onSaveSounds(updatedList);
    setIsEditing(false);
  };

  const handleDeleteLibrary = (id: string) => {
    const libName = libraries.find(l => l.id === id)?.name || id;
    if (confirm(`Are you sure you want to delete library "${libName}"? All assigned sounds will remain orphaned.`)) {
      const updated = libraries.filter(l => l.id !== id);
      onSaveLibraries(updated);
      onLogAction('admin', 'DELETE_SOUND_LIBRARY', `Permanently deleted sound library "${libName}".`);
      triggerNotification('Sound library deleted', 'info');
    }
  };

  const handleDeleteSound = (id: string) => {
    const sndTitle = sounds.find(s => s.id === id)?.title || id;
    if (confirm(`Permanently delete sound "${sndTitle}" from the catalog?`)) {
      const updated = sounds.filter(s => s.id !== id);
      onSaveSounds(updated);
      onLogAction('admin', 'DELETE_SOUND', `Permanently deleted sound track "${sndTitle}".`);
      triggerNotification('Sound track deleted', 'info');
    }
  };

  const handleToggleLibraryPublished = (id: string) => {
    const updated = libraries.map(l => {
      if (l.id === id) {
        const nextState = !l.isPublished;
        onLogAction('admin', nextState ? 'PUBLISH_SOUND_LIBRARY' : 'UNPUBLISH_SOUND_LIBRARY', `Changed published state for library "${l.name}" to ${nextState}.`);
        return { ...l, isPublished: nextState };
      }
      return l;
    });
    onSaveLibraries(updated);
    triggerNotification('Library visibility status toggled', 'success');
  };

  const handleToggleSoundPublished = (id: string) => {
    const updated = sounds.map(s => {
      if (s.id === id) {
        const nextState = !s.isPublished;
        onLogAction('admin', nextState ? 'PUBLISH_SOUND' : 'UNPUBLISH_SOUND', `Changed published state for sound "${s.title}" to ${nextState}.`);
        return { ...s, isPublished: nextState };
      }
      return s;
    });
    onSaveSounds(updated);
    triggerNotification('Sound visibility status toggled', 'success');
  };

  const handleToggleModeSelection = (mode: MindModeType) => {
    if (editType === 'library') {
      if (libSupportedModes.includes(mode)) {
        setLibSupportedModes(libSupportedModes.filter(m => m !== mode));
      } else {
        setLibSupportedModes([...libSupportedModes, mode]);
      }
    } else {
      if (sndSupportedModes.includes(mode)) {
        setSndSupportedModes(sndSupportedModes.filter(m => m !== mode));
      } else {
        setSndSupportedModes([...sndSupportedModes, mode]);
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER CRITERIA */}
      <div className="flex justify-between items-center flex-wrap gap-4 bg-slate-50 border border-slate-200/60 p-5 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
            <Sliders className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900 leading-snug">Generative Sound Systems Administration</h3>
            <p className="text-xs text-slate-500 mt-0.5">Configure synthetic oscillators, audio catalogs, and client ambient mixing libraries.</p>
          </div>
        </div>

        {!isEditing && (
          <div className="flex gap-2">
            <button
              onClick={handleStartCreateLibrary}
              className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Library</span>
            </button>
            <button
              onClick={handleStartCreateSound}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Sound</span>
            </button>
          </div>
        )}
      </div>

      {/* ADMIN PANEL VIEW */}
      {isEditing ? (
        /* EDITING FORM PORTAL */
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xl max-w-2xl mx-auto space-y-6"
        >
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <strong className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
              {editingId ? 'Edit Configuration' : 'Create New'} {editType === 'library' ? 'Sound Library' : 'Sound Track'}
            </strong>
            <button
              onClick={() => setIsEditing(false)}
              className="p-1 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {editType === 'library' ? (
            /* LIBRARY FORM */
            <div className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Library Name</label>
                <input
                  type="text"
                  placeholder="e.g. Dreamscapes, Nature hums..."
                  value={libName}
                  onChange={(e) => setLibName(e.target.value)}
                  className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500/30"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Description</label>
                <textarea
                  placeholder="Summarize the tone, frequency ranges, and restorative properties..."
                  value={libDesc}
                  onChange={(e) => setLibDesc(e.target.value)}
                  rows={3}
                  className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-sky-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Category Tag</label>
                  <select
                    value={libCategory}
                    onChange={(e) => setLibCategory(e.target.value)}
                    className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  >
                    <option value="Nature">Nature (Rain, Wave)</option>
                    <option value="Bells & Bowls">Bells & Bowls (Singing bowls, Bells)</option>
                    <option value="Binaural Focus">Binaural Focus (Alpha beat)</option>
                    <option value="Ambient hums">Ambient hums (Deep floor pad)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Cover Image URL</label>
                  <input
                    type="text"
                    placeholder="Unsplash image URL..."
                    value={libCover}
                    onChange={(e) => setLibCover(e.target.value)}
                    className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  />
                </div>
              </div>

              {/* Supported Modes Multi Selection */}
              <div className="space-y-1.5 pt-2">
                <label className="font-bold text-slate-700 block">Eligible Wellness Modes</label>
                <div className="flex flex-wrap gap-2">
                  {(['focus', 'zen', 'detox', 'study'] as MindModeType[]).map(mode => {
                    const active = libSupportedModes.includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => handleToggleModeSelection(mode)}
                        className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase transition cursor-pointer ${
                          active 
                            ? 'bg-sky-600 border-sky-600 text-white' 
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={handleSaveLibrary}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs rounded-xl transition shadow cursor-pointer mt-4"
              >
                Save Library Configuration
              </button>
            </div>
          ) : (
            /* SOUND FORM */
            <div className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Sound Track Title</label>
                <input
                  type="text"
                  placeholder="e.g. Deep forest morning breeze..."
                  value={sndTitle}
                  onChange={(e) => setSndTitle(e.target.value)}
                  className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Description / Instructions</label>
                <textarea
                  placeholder="Specify physical attributes, frequency detunes, and LFO modulators..."
                  value={sndDesc}
                  onChange={(e) => setSndDesc(e.target.value)}
                  rows={2}
                  className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Assigned Sound Library</label>
                  <select
                    value={sndLibId}
                    onChange={(e) => setSndLibId(e.target.value)}
                    className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  >
                    {libraries.map(lib => (
                      <option key={lib.id} value={lib.id}>{lib.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Synth Reference Engine</label>
                  <select
                    value={sndAudioUrl}
                    onChange={(e) => setSndAudioUrl(e.target.value)}
                    className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  >
                    <option value="rain_synth">Rain Oscillator (filtered brown noise clicks)</option>
                    <option value="ocean_synth">Ocean wave (filtered white noise swell LFO)</option>
                    <option value="bowl_synth">Bronze singing bowl (sine detuned chime cycles)</option>
                    <option value="forest_synth">Forest birds (sine downward chirps)</option>
                    <option value="binaural_synth">Binaural alpha/theta (120Hz/128Hz beats)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Category Tag</label>
                  <select
                    value={sndCategory}
                    onChange={(e) => setSndCategory(e.target.value)}
                    className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  >
                    <option value="Nature">Nature</option>
                    <option value="Bells & Bowls">Bells & Bowls</option>
                    <option value="Binaural Focus">Binaural Focus</option>
                    <option value="Ambient hums">Ambient hums</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Creator Name</label>
                  <input
                    type="text"
                    value={sndCreator}
                    onChange={(e) => setSndCreator(e.target.value)}
                    className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-xl p-2.5 focus:outline-none"
                  />
                </div>
              </div>

              {/* Supported Modes Multi Selection */}
              <div className="space-y-1.5 pt-2">
                <label className="font-bold text-slate-700 block">Eligible Wellness Modes</label>
                <div className="flex flex-wrap gap-2">
                  {(['focus', 'zen', 'detox', 'study'] as MindModeType[]).map(mode => {
                    const active = sndSupportedModes.includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => handleToggleModeSelection(mode)}
                        className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase transition cursor-pointer ${
                          active 
                            ? 'bg-indigo-600 border-indigo-600 text-white' 
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={handleSaveSound}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-xl transition shadow cursor-pointer mt-4"
              >
                Save Sound Configuration
              </button>
            </div>
          )}
        </motion.div>
      ) : (
        /* STANDARD TABBED DIRECTORIES LISTS */
        <div className="space-y-6">
          {/* Navigation Tab selection */}
          <div className="flex gap-2 border-b border-slate-100 pb-px">
            <button
              onClick={() => setPanelTab('libraries')}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold transition rounded-t-xl cursor-pointer ${
                panelTab === 'libraries'
                  ? 'text-sky-600 bg-slate-50 border border-slate-200 border-b-slate-50 -mb-px z-10'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Libraries ({libraries.length})</span>
            </button>
            <button
              onClick={() => setPanelTab('sounds')}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold transition rounded-t-xl cursor-pointer ${
                panelTab === 'sounds'
                  ? 'text-indigo-600 bg-slate-50 border border-slate-200 border-b-slate-50 -mb-px z-10'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Disc className="w-3.5 h-3.5" />
              <span>Individual Sounds ({sounds.length})</span>
            </button>
          </div>

          {/* TAB 1: LIBRARIES DIRECTORY */}
          {panelTab === 'libraries' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] uppercase font-bold text-slate-400 font-mono">
                    <th className="px-6 py-3">Library details</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Modes Compatibility</th>
                    <th className="px-6 py-3 text-center">Assigned Tracks</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {libraries.map(lib => {
                    const assignedSndsCount = sounds.filter(s => s.libraryId === lib.id).length;
                    return (
                      <tr key={lib.id} className="hover:bg-slate-50/50 transition">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <img src={lib.coverImage} className="w-9 h-9 rounded-lg object-cover" alt="lib cover" />
                            <div>
                              <strong className="text-slate-900 font-bold block">{lib.name}</strong>
                              <span className="text-[10px] text-slate-400 font-mono">ID: {lib.id}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-semibold">{lib.category}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1">
                            {lib.supportedModes && lib.supportedModes.map(m => (
                              <span key={m} className="bg-sky-50 text-sky-600 border border-sky-100 text-[8px] font-bold px-1.5 py-0.5 rounded uppercase">
                                {m}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center font-bold font-mono">
                          {assignedSndsCount}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => handleToggleLibraryPublished(lib.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold cursor-pointer ${
                              lib.isPublished 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {lib.isPublished ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            <span>{lib.isPublished ? 'Published' : 'Hidden'}</span>
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => handleStartEditLibrary(lib)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-950 transition cursor-pointer"
                              title="Edit Library"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteLibrary(lib.id)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                              title="Delete Library"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: SOUNDS DIRECTORY */}
          {panelTab === 'sounds' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-150 text-[10px] uppercase font-bold text-slate-400 font-mono">
                    <th className="px-6 py-3">Sound Track Details</th>
                    <th className="px-6 py-3">Library Map</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Synthesis Type</th>
                    <th className="px-6 py-3 text-center">Visibility</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {sounds.map(snd => {
                    const parentLib = libraries.find(l => l.id === snd.libraryId)?.name || 'Orphaned';
                    return (
                      <tr key={snd.id} className="hover:bg-slate-50/50 transition">
                        <td className="px-6 py-4">
                          <div>
                            <strong className="text-slate-900 font-bold block">{snd.title}</strong>
                            <span className="text-[10px] text-slate-400 font-mono">ID: {snd.id} • Creator: {snd.creator}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-medium text-slate-500">
                          {parentLib}
                        </td>
                        <td className="px-6 py-4 font-semibold">
                          {snd.category}
                        </td>
                        <td className="px-6 py-4 font-mono text-slate-500">
                          {snd.audioUrl}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={() => handleToggleSoundPublished(snd.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold cursor-pointer ${
                              snd.isPublished 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {snd.isPublished ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            <span>{snd.isPublished ? 'Published' : 'Hidden'}</span>
                          </button>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => handleStartEditSound(snd)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 hover:text-slate-950 transition cursor-pointer"
                              title="Edit Sound Track"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteSound(snd.id)}
                              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                              title="Delete Sound Track"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
