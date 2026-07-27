const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');
const oldSync = `  // Route URL Synchronization
  useEffect(() => {
    if (location.pathname.startsWith('/research')) {
      if (currentView !== 'research_hub') setCurrentView('research_hub');
    } else if (location.pathname === '/login') {
      if (currentView !== 'login') setCurrentView('login');
    } else if (location.pathname === '/client') {
      if (currentView !== 'client_dashboard') setCurrentView('client_dashboard');
    } else if (location.pathname === '/') {
      if (currentView !== 'hub') setCurrentView('hub');
    }
  }, [location.pathname]);`;

const newSync = `  // Route URL Synchronization
  useEffect(() => {
    if (location.pathname.startsWith('/research')) {
      if (currentView !== 'research_hub') setCurrentView('research_hub');
    } else if (location.pathname === '/login') {
      if (currentView !== 'login') setCurrentView('login');
    } else if (location.pathname === '/client') {
      if (currentView !== 'client_dashboard') setCurrentView('client_dashboard');
    } else if (location.pathname === '/admin') {
      if (currentView !== 'admin') setCurrentView('admin');
    } else if (location.pathname === '/') {
      if (currentView !== 'hub') setCurrentView('hub');
    }
  }, [location.pathname]);`;

if (content.includes("  // Route URL Synchronization")) {
  content = content.replace(oldSync, newSync);
  fs.writeFileSync('src/App.tsx', content);
  console.log("Fixed route URL synchronization 2");
} else {
  console.log("Could not find route URL synchronization block");
}
