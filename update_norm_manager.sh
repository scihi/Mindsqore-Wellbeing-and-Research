cat << 'INNER_EOF' > patch.cjs
const fs = require('fs');
const content = fs.readFileSync('src/features/battery/norms/NormAssignmentManager.tsx', 'utf-8');

const importNormEditor = "import { NormEditor } from '../../admin/norms/NormEditor';\nimport { NormTarget } from '../../admin/norms/normsTypes';";
let newContent = content.replace("import { NormDefinition } from '../../admin/norms/normsTypes';", "import { NormDefinition } from '../../admin/norms/normsTypes';\n" + importNormEditor);

const stateAndModal = `
  const [showEditor, setShowEditor] = useState(false);

  const handleSaveNewNorm = (newNorm: NormDefinition) => {
    newNorm.isPublished = true;
    normsDb.saveDefinition(newNorm);
    const updated = [...(battery.normTableIds || []), newNorm.id];
    onUpdateBattery('normTableIds', updated);
    
    // Refresh available norms
    const all = normsDb.getDefinitions().filter(n => n.isPublished && !n.isArchived);
    setAvailableNorms(all);
    
    setShowEditor(false);
  };
  
  const dummyTarget: NormTarget = {
    id: battery.id,
    name: battery.title,
    type: 'composite',
    rawMin: 0,
    rawMax: 100,
    scoreDirection: 'positive',
    scoringMethodology: 'sum',
    intendedPopulation: 'General'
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
`;

const buttonHtml = `        <div className="flex items-center justify-between mt-3 px-1">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Info className="w-4 h-4" /> Need a new norm table?
          </p>
          <button onClick={() => setShowEditor(true)} className="text-indigo-600 hover:text-indigo-700 font-bold underline text-sm">Create Norm Table</button>
        </div>`;

newContent = newContent.replace("  const [selectedNormId, setSelectedNormId] = useState<string>('');", "  const [selectedNormId, setSelectedNormId] = useState<string>('');\n" + stateAndModal);
newContent = newContent.replace(/<p className="text-xs text-slate-500 mt-3 flex items-center gap-1\.5">[\s\S]*?<\/p>/, buttonHtml);

fs.writeFileSync('src/features/battery/norms/NormAssignmentManager.tsx', newContent);
INNER_EOF
node patch.cjs
