const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const targetFunction = `export function resolvePostLoginRoute(user: User, redirectIntent?: string | null): string {
  // 1. Honor explicit redirect intents (e.g., direct study links)
  if (redirectIntent) {
    return redirectIntent;
  }

  const portals: PortalContext[] = Array.isArray(user.portals) ? user.portals : ['client'];

  // 2. Single-role Client User
  if (portals.length === 1 && portals[0] === 'client') {
    return 'client_dashboard';
  }

  // 3. Multi-role / Researcher Users
  if (portals.includes('research')) {
    const lastPortal = localStorage.getItem('ms_last_active_portal');
    if (lastPortal === 'client') {
      return 'client_dashboard';
    }
    // Default researchers to the Research Hub
    return 'research_hub';
  }

  // 4. Admin / Control Users
  if (user.role === 'administrator' || portals.includes('control')) {
    // Check last portal context for admins too if we want
    const lastPortal = localStorage.getItem('ms_last_active_portal');
    if (lastPortal === 'client') return 'client_dashboard';
    if (lastPortal === 'research') return 'research_hub';
    return 'admin';
  }

  return 'client_dashboard';
}`;

const newFunction = `export function resolvePostLoginRoute(user: User, redirectIntent?: string | null): string {
  // 1. Honor explicit redirect intents (e.g., direct study links)
  if (redirectIntent) {
    return redirectIntent;
  }

  const portals: PortalContext[] = Array.isArray(user.portals) ? user.portals : ['client'];
  const lastPortal = localStorage.getItem('ms_last_active_portal');

  // 2. Control / Admin Users
  if (user.role === 'administrator' || portals.includes('control')) {
    if (lastPortal === 'client') return 'client_dashboard';
    if (lastPortal === 'research') return 'research_hub';
    return 'admin';
  }

  // 3. Multi-role / Researcher Users
  if (portals.includes('research')) {
    if (lastPortal === 'client') {
      return 'client_dashboard';
    }
    // Default researchers to the Research Hub
    return 'research_hub';
  }

  // 4. Single-role Client User (or fallback)
  return 'client_dashboard';
}`;

content = content.replace(targetFunction, newFunction);
fs.writeFileSync('src/App.tsx', content);
console.log('resolvePostLoginRoute logic updated');
