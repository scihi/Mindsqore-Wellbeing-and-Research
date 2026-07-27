import React, { useState, useEffect } from 'react';
import { TestBattery } from '../../../types';
import { normsDb } from '../../admin/norms/normsDatabase';
import { NormDefinition } from '../../admin/norms/normsTypes';
import { NormEditor } from '../../admin/norms/NormEditor';
import { NormTarget } from '../../admin/norms/normsTypes';
import { Plus, Trash2, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

interface NormAssignmentManagerProps {
  battery: TestBattery;
  onUpdateBattery: (field: keyof TestBattery, value: any) => void;
}

export function NormAssignmentManager({ battery, onUpdateBattery }: NormAssignmentManagerProps) {
  const [availableNorms, setAvailableNorms] = useState<NormDefinition[]>([]);
  const [selectedNormId, setSelectedNormId] = useState<string>('');

  const [showEditor, setShowEditor] = useState(false);

  const handleSaveNewNorm = (newNorm: NormDefinition) => {
    newNorm.isPublished = true;
    const allDefs = normsDb.getDefinitions();
    normsDb.saveDefinitions([...allDefs, newNorm]);
    const updated = [...(battery.normTableIds || []), newNorm.id];
    onUpdateBattery('normTableIds', updated);
    
    // Refresh available norms
    const all = normsDb.getDefinitions().filter(n => n.isPublished && !n.isArchived);
    setAvailableNorms(all);
    
    setShowEditor(false);
  };
  
  useEffect(() => {
    // Load all published norms that might be compatible
    const all = normsDb.getDefinitions().filter(n => n.isPublished && !n.isArchived);
    setAvailableNorms(all);
  }, []);

  const dummyTarget: NormTarget = {
    id: battery.id || "new-target",
    name: battery.title || "Untitled",
    type: 'composite',
    rawMin: 0,
    rawMax: 100,
    scoreDirection: 'positive',
    scoringMethodology: 'sum',
    intendedPopulation: 'General',
    language: 'English',
    administrationMode: 'Self-report',
    timingRules: 'None',
    interpretationMethod: 'Normative'
  };

  if (showEditor) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <h3 className="font-bold text-slate-800 mb-4">Create New Norm Table</h3>
        <NormEditor 
          target={dummyTarget}
          onSave={handleSaveNewNorm}
          onCancel={() => setShowEditor(false)}
        />
      </div>
    );
  }




  const assignedNorms = availableNorms.filter(n => (battery.normTableIds || []).includes(n.id));
  const unassignedNorms = availableNorms.filter(n => !(battery.normTableIds || []).includes(n.id));

  const handleAssign = () => {
    if (!selectedNormId) return;
    const updated = [...(battery.normTableIds || []), selectedNormId];
    onUpdateBattery('normTableIds', updated);
    setSelectedNormId('');
  };

  const handleRemove = (id: string) => {
    const updated = (battery.normTableIds || []).filter(nId => nId !== id);
    onUpdateBattery('normTableIds', updated);
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
        <h4 className="font-bold text-slate-800 mb-4">Assign Published Norm Tables</h4>
        <div className="flex gap-4">
          <select
            value={selectedNormId}
            onChange={(e) => setSelectedNormId(e.target.value)}
            className="flex-1 px-4 py-2 border border-slate-200 rounded-xl bg-white text-sm"
          >
            <option value="">Select a norm table to assign...</option>
            {unassignedNorms.map(n => (
              <option key={n.id} value={n.id}>{n.name} (v{n.version}) - {n.population}</option>
            ))}
          </select>
          <button
            onClick={handleAssign}
            disabled={!selectedNormId}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold rounded-xl transition flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Assign
          </button>
        </div>
                <div className="flex items-center justify-between mt-3 px-1">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Info className="w-4 h-4" /> Need a new norm table?
          </p>
          <button onClick={() => setShowEditor(true)} className="text-indigo-600 hover:text-indigo-700 font-bold underline text-sm">Create Norm Table</button>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="font-bold text-slate-800">Currently Assigned Norms ({assignedNorms.length})</h4>
        {assignedNorms.length === 0 ? (
          <p className="text-sm text-slate-500 italic">No norm tables assigned yet. Result interpretations will fallback to raw scores if applicable.</p>
        ) : (
          assignedNorms.map(norm => (
            <div key={norm.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h5 className="font-bold text-slate-800">{norm.name}</h5>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[10px] font-bold">v{norm.version}</span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold">{norm.normType}</span>
                </div>
                <p className="text-xs text-slate-500">{norm.description}</p>
                <div className="flex gap-4 mt-2 text-[10px] text-slate-400 font-mono">
                  <span>Pop: {norm.population}</span>
                  <span>Target: {norm.targetId}</span>
                  <span>N={norm.sampleSize}</span>
                </div>
              </div>
              <button
                onClick={() => handleRemove(norm.id)}
                className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                title="Remove assignment"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}