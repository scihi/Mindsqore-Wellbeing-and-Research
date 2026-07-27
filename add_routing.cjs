const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf-8');

const helper = `
export function resolvePostLoginRoute(user: User, redirectIntent?: string | null): string {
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
}
`;

if (!content.includes('resolvePostLoginRoute')) {
  content = content.replace("export default function App() {", helper + "\nexport default function App() {");
}

const target = `    if (user.role === 'researcher') {
      navigateTo('research_hub');
    } else if (user.role === 'administrator') {
      navigateTo('admin');
    } else {
      navigateTo('client_dashboard');
    }`;

const replacement = `    const targetView = resolvePostLoginRoute(user, pendingRedirectUrl);
    navigateTo(targetView);
    setPendingRedirectUrl(null);`;

content = content.replace(target, replacement);

if (!content.includes('pendingRedirectUrl')) {
  content = content.replace(
    "const [currentView, setCurrentView] = useState<string>('hub');",
    "const [currentView, setCurrentView] = useState<string>('hub');\n  const [pendingRedirectUrl, setPendingRedirectUrl] = useState<string | null>(null);"
  );
}

fs.writeFileSync('src/App.tsx', content);
console.log('App.tsx routing updated');
