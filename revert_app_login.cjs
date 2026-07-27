const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const target = `    if (hasPortalAccess(user, 'control')) {
      navigateTo('admin');
    } else if (hasPortalAccess(user, 'research')) {
      navigateTo('research_hub');
    } else {
      navigateTo('client_dashboard');
    }`;

const replacement = `    if (user.role === 'researcher') {
      navigateTo('research_hub');
    } else if (user.role === 'administrator') {
      navigateTo('admin');
    } else {
      navigateTo('client_dashboard');
    }`;

if (content.includes("if (hasPortalAccess(user, 'control'))")) {
  content = content.replace(target, replacement);
  fs.writeFileSync('src/App.tsx', content);
  console.log('Reverted post-login routing.');
} else {
  console.log('Could not find target in App.tsx');
}
