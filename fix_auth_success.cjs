const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const targetHelper = `export function resolvePostLoginRoute(user: User, redirectIntent?: string | null): string {`;
const replacementHelper = `
export function deriveContextFromRoute(route: string, user: User): PortalContext {
  if (route.includes('admin')) return 'control';
  if (route.includes('research')) return 'research';
  return 'client';
}

export function resolvePostLoginRoute(user: User, redirectIntent?: string | null): string {`;

content = content.replace(targetHelper, replacementHelper);

const targetBody = `    if (user.portals && user.portals.length > 0) {
      setActivePortalContext(user.portals[0]);
    } else {
      setActivePortalContext('client');
    }`;

// We need to defer setActivePortalContext until after resolvePostLoginRoute
// Wait, resolvePostLoginRoute is called at the end of handleAuthSuccess.
// So let's just update the targetView logic and setActivePortalContext there.

content = content.replace(targetBody, `    // Will set context below based on target view`);

const targetEnd = `    const targetView = resolvePostLoginRoute(user, pendingRedirectUrl);
    navigateTo(targetView);
    setPendingRedirectUrl(null);
  };`;

const replacementEnd = `    const targetView = resolvePostLoginRoute(user, pendingRedirectUrl);
    const resolvedContext = deriveContextFromRoute(targetView, user);
    setActivePortalContext(resolvedContext);
    localStorage.setItem('ms_last_active_portal', resolvedContext);
    
    navigateTo(targetView);
    setPendingRedirectUrl(null);
  };`;

content = content.replace(targetEnd, replacementEnd);
fs.writeFileSync('src/App.tsx', content);
console.log('Fixed handleAuthSuccess portal context derivation.');
