const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

if (!content.includes('import { PortalSelector }')) {
  content = content.replace(
    "import { PublicPaperView } from './components/public/PublicPaperView';",
    "import { PublicPaperView } from './components/public/PublicPaperView';\nimport { PortalSelector } from './components/PortalSelector';"
  );
}

if (!content.includes('const [pendingRedirectUrl')) {
  content = content.replace(
    "const [currentView, setCurrentView] = useState<string>('hub');",
    "const [currentView, setCurrentView] = useState<string>('hub');\n  const [pendingRedirectUrl, setPendingRedirectUrl] = useState<string | null>(null);"
  );
}

fs.writeFileSync('src/App.tsx', content);
console.log('Fixed undefined variable errors');
