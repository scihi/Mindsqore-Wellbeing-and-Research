import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Music, Volume2, VolumeX, Heart, Play, Pause, Plus, Trash2, Sliders, Sparkles, Disc, ListMusic
} from 'lucide-react';
import { Sound, SoundLibrary, User } from '../../types';
import { audioEngine } from '../../services/audio';

interface SoundLibraryViewProps {
  currentUser: User;
  libraries: SoundLibrary[];
  sounds: Sound[];
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;
}

interface ActiveTrack {
  soundId: string;
  volume: number; // 0 to 1
  sound: Sound;
}

export function SoundLibraryView({
  currentUser,
  libraries,
  sounds,
  triggerNotification
}: SoundLibraryViewProps) {
  // Favorites storage
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(`ms_favorites_${currentUser?.id || 'client'}`);
      return stored ? JSON.parse(stored) : [];
    } catch(e) {
      return [];
    }
  });

  // Active playing tracks for multi-track mixing!
  const [activeTracks, setActiveTracks] = useState<ActiveTrack[]>([]);

  // Selected Library filter
  const [selectedLibraryId, setSelectedLibraryId] = useState<string | null>(null);

  // Sync favorites with localStorage
  useEffect(() => {
    localStorage.setItem(`ms_favorites_${currentUser?.id || 'client'}`, JSON.stringify(favorites));
  }, [favorites, currentUser?.id]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      audioEngine.stopAll();
    };
  }, []);

  const handleToggleFavorite = (soundId: string) => {
    if (favorites.includes(soundId)) {
      setFavorites(favorites.filter(id => id !== soundId));
      triggerNotification('Removed from favorites', 'info');
    } else {
      setFavorites([...favorites, soundId]);
      triggerNotification('Added to your favorite soundscapes', 'success');
    }
  };

  const handlePlayOrAddToMix = (sound: Sound) => {
    const exists = activeTracks.find(t => t.soundId === sound.id);
    if (exists) {
      // Toggle play/stop
      handleRemoveFromMix(sound.id);
    } else {
      const newTrack: ActiveTrack = {
        soundId: sound.id,
        volume: 0.5,
        sound
      };
      const updated = [...activeTracks, newTrack];
      setActiveTracks(updated);
      audioEngine.play(sound.id, sound.audioUrl, 0.5);
      triggerNotification(`Added "${sound.title}" to active mix`, 'success');
    }
  };

  const handleRemoveFromMix = (soundId: string) => {
    audioEngine.stop(soundId);
    setActiveTracks(activeTracks.filter(t => t.soundId !== soundId));
  };

  const handleVolumeChange = (soundId: string, volume: number) => {
    setActiveTracks(activeTracks.map(t => {
      if (t.soundId === soundId) {
        audioEngine.setVolume(soundId, volume);
        return { ...t, volume };
      }
      return t;
    }));
  };

  const handleClearMix = () => {
    audioEngine.stopAll();
    setActiveTracks([]);
    triggerNotification('Cleared active sound mix', 'info');
  };

  // Published list only
  const publishedLibraries = libraries.filter(lib => lib.isPublished && !lib.isArchived);
  const publishedSounds = sounds.filter(s => s.isPublished && !s.isArchived);

  // Determine displayed sounds
  const displayedSounds = selectedLibraryId
    ? publishedSounds.filter(s => s.libraryId === selectedLibraryId)
    : publishedSounds;

  return (
    <div className="space-y-6">
      {/* HEADER AMBIENT HERO */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white border border-white/10 shadow-lg relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />
        
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-400/20 flex items-center justify-center text-indigo-400 shadow-md">
            <Music className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-white">Generative Sound Sanctuary</h3>
            <p className="text-xs text-slate-300">Assemble multi-track physical audio landscapes. Combine Rain + Tibetan singing bowls to form your custom vibe.</p>
          </div>
        </div>

        {activeTracks.length > 0 && (
          <button
            onClick={handleClearMix}
            className="relative z-10 px-4 py-2 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 hover:border-rose-500/40 text-rose-300 text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Mute & Clear Mix
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* LEFT COLUMN: ACTIVE MULTI-TRACK MIXING CONSOLE */}
        <div className="bg-white/50 border border-slate-200 rounded-3xl p-5 space-y-6 lg:sticky lg:top-20">
          <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-indigo-500 animate-spin-slow" />
            <span>Active Mixing Console</span>
            {activeTracks.length > 0 && (
              <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full font-bold ml-auto font-mono">
                {activeTracks.length} Active
              </span>
            )}
          </h4>

          {activeTracks.length > 0 ? (
            <div className="space-y-4">
              {activeTracks.map(track => (
                <div key={track.soundId} className="bg-white border border-slate-150 p-4 rounded-2xl space-y-3 shadow-inner">
                  <div className="flex justify-between items-center">
                    <div>
                      <strong className="text-slate-800 text-xs font-bold block truncate max-w-[150px]">
                        {track.sound.title}
                      </strong>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {track.sound.category} • Vol: {Math.round(track.volume * 100)}%
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveFromMix(track.soundId)}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-500 transition cursor-pointer"
                      title="Mute track"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Volume Slider */}
                  <div className="flex items-center gap-2">
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={track.volume}
                      onChange={(e) => handleVolumeChange(track.soundId, Number(e.target.value))}
                      className="flex-grow h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                    <Volume2 className="w-3.5 h-3.5 text-slate-600" />
                  </div>
                </div>
              ))}
              
              <div className="p-3.5 bg-indigo-50/50 border border-indigo-100/50 rounded-2xl text-[10px] text-indigo-950 font-sans leading-normal">
                These oscillators run entirely natively in your sandbox. Feel free to minimize this profile, your custom ambient mix will remain active in the background.
              </div>
            </div>
          ) : (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <Disc className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-pulse" />
              <p className="text-xs text-slate-400 font-medium">Mixing board is empty</p>
              <p className="text-[10px] text-slate-400 max-w-[180px] mx-auto mt-1 leading-normal">
                Pick a validated soundscape on the right and click "Add to Mix" to assemble a custom wave layer.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: SOUND LIBRARIES & SOUNDS BENTO */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Library Filter Chips */}
          <div className="space-y-1.5">
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block px-1">Explore Libraries</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setSelectedLibraryId(null)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                  selectedLibraryId === null
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                All soundscapes
              </button>
              {publishedLibraries.map(lib => (
                <button
                  key={lib.id}
                  onClick={() => setSelectedLibraryId(lib.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    selectedLibraryId === lib.id
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {lib.name}
                </button>
              ))}
            </div>
          </div>

          {/* Soundscapes Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedSounds.map(sound => {
              const isPlaying = activeTracks.some(t => t.soundId === sound.id);
              const isFavorite = favorites.includes(sound.id);
              return (
                <div 
                  key={sound.id}
                  className={`bg-white border rounded-2xl p-4 flex flex-col justify-between hover:shadow-md transition duration-150 ${
                    isPlaying ? 'border-indigo-400/50 bg-indigo-50/5' : 'border-slate-200/80'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start gap-4 mb-2">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 border border-slate-200 text-[8px] font-bold uppercase tracking-wider rounded-md">
                        {sound.category}
                      </span>
                      
                      <button
                        onClick={() => handleToggleFavorite(sound.id)}
                        className={`p-1 rounded-lg transition cursor-pointer ${
                          isFavorite 
                            ? 'text-rose-500 hover:text-rose-600' 
                            : 'text-slate-300 hover:text-slate-500'
                        }`}
                        title={isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                    </div>

                    <strong className="text-slate-900 text-xs font-bold block leading-snug">{sound.title}</strong>
                    <p className="text-slate-400 text-[10px] font-mono leading-none mt-1">Creator: {sound.creator}</p>
                    <p className="text-slate-500 text-[11px] leading-relaxed mt-2.5 mb-4">{sound.description}</p>
                  </div>

                  <div className="flex justify-between items-center border-t border-slate-50 pt-3 mt-1.5">
                    <span className="text-[9px] text-slate-400 font-sans">
                      Licensing: CC-BY-4.0
                    </span>

                    <button
                      onClick={() => handlePlayOrAddToMix(sound)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                        isPlaying 
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100' 
                          : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                      }`}
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-3 h-3 fill-current" />
                          <span>Stop Track</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3 h-3" />
                          <span>Add to Mix</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}

            {displayedSounds.length === 0 && (
              <div className="col-span-2 py-16 text-center border border-dashed border-slate-200 bg-white/40 rounded-2xl">
                <Music className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-500 font-bold">No published soundscapes found</p>
                <p className="text-[10px] text-slate-400 max-w-xs mx-auto mt-0.5">Please check back later or ask an administrator to publish new soundscapes.</p>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
