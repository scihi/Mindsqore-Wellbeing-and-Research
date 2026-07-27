const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Ensure BookOpen is imported
if (!content.includes('BookOpen')) {
  // It is already imported at line 3! 
  // `import { BrainCircuit, Lock, LayoutDashboard, LogOut, ShieldAlert, Heart, BookOpen } from 'lucide-react';`
}
