const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

// Ensure hasPortalAccess is imported from types
if (!content.includes('hasPortalAccess')) {
  content = content.replace(
    "import { \n  Category, Questionnaire, AuditLog", 
    "import { \n  hasPortalAccess,\n  Category, Questionnaire, AuditLog"
  );
}

// Replace in App.tsx
// Line 434: const isResearcher = currentUser.researcherProfile || currentUser.role === 'administrator';
content = content.replace(
  "const isResearcher = currentUser.researcherProfile || currentUser.role === 'administrator';",
  "const isResearcher = hasPortalAccess(currentUser, 'research');"
);

// Line 739: {currentUser && currentUser.role !== 'administrator' && (
content = content.replace(
  "{currentUser && currentUser.role !== 'administrator' && (",
  "{currentUser && hasPortalAccess(currentUser, 'client') && !hasPortalAccess(currentUser, 'control') && ("
);

// Line 752: {currentUser && (currentUser.researcherProfile || currentUser.role === 'administrator') && (
content = content.replace(
  "{currentUser && (currentUser.researcherProfile || currentUser.role === 'administrator') && (",
  "{currentUser && hasPortalAccess(currentUser, 'research') && ("
);

// Line 768: {currentUser.role === 'administrator' ? (
// Wait, admin specific tab is Control Portal
content = content.replace(
  "{currentUser.role === 'administrator' ? (",
  "{hasPortalAccess(currentUser, 'control') ? ("
);

fs.writeFileSync('src/App.tsx', content);

// NavigationContext.tsx
try {
  let navContent = fs.readFileSync('src/components/NavigationContext.tsx', 'utf-8');
  navContent = navContent.replace("currentUser?.role !== 'administrator'", "!hasPortalAccess(currentUser, 'control')");
  navContent = navContent.replace("currentUser?.role !== 'administrator'", "!hasPortalAccess(currentUser, 'control')");
  navContent = navContent.replace("currentUser?.role !== 'administrator'", "!hasPortalAccess(currentUser, 'control')");
  
  if (!navContent.includes('hasPortalAccess')) {
    navContent = navContent.replace(
      "import { Questionnaire, CompositeAssessment, User } from '../types';",
      "import { Questionnaire, CompositeAssessment, User, hasPortalAccess } from '../types';"
    );
  }
  fs.writeFileSync('src/components/NavigationContext.tsx', navContent);
} catch (e) {}

console.log('Successfully updated App.tsx and NavigationContext.tsx for UI guards.');
