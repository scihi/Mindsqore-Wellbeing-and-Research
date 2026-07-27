const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const oldRouting = `export function resolvePostLoginRoute(user: User, redirectIntent?: string | null): string {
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

const newRouting = `export function resolvePostLoginRoute(user: User, redirectIntent?: string | null): string {
  if (redirectIntent) {
    return redirectIntent;
  }
  const portals: PortalContext[] = Array.isArray(user.portals) ? user.portals : ['client'];
  if (user.role === 'administrator' || portals.includes('control')) {
    return 'admin';
  }
  if (portals.includes('research')) {
    return 'research_hub';
  }
  return 'client_dashboard';
}`;

content = content.replace(oldRouting, newRouting);
fs.writeFileSync('src/App.tsx', content);
