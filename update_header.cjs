const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Ensure PortalSelector is imported
if (!content.includes('PortalSelector')) {
  content = content.replace(
    "import { PublicPaperView } from './components/public/PublicPaperView';",
    "import { PublicPaperView } from './components/public/PublicPaperView';\nimport { PortalSelector } from './components/PortalSelector';"
  );
}

const targetDiv = `{currentUser ? (
              <div className="flex items-center gap-2">
                {hasPortalAccess(currentUser, 'control') ? (`;

const newDiv = `{currentUser ? (
              <div className="flex items-center gap-2">
                <PortalSelector
                  currentUser={currentUser}
                  activeContext={activePortalContext}
                  isOpen={portalSelectorOpen}
                  setIsOpen={setPortalSelectorOpen}
                  onSelectContext={(ctx) => {
                    setActivePortalContext(ctx);
                    localStorage.setItem('ms_last_active_portal', ctx);
                    if (ctx === 'control') navigateTo('admin');
                    else if (ctx === 'research') navigateTo('research_hub');
                    else navigateTo('client_dashboard');
                  }}
                />
                {hasPortalAccess(currentUser, 'control') ? (`;

content = content.replace(targetDiv, newDiv);
fs.writeFileSync('src/App.tsx', content);
console.log('Added PortalSelector to Header');
