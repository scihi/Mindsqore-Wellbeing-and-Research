const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const oldNav = `  const navigateTo = (view: string, options?: any) => {
    if (view === 'research_hub') {
      navigate('/research');
    } else {
      if (window.location.pathname.startsWith('/research')) {
        navigate('/');
      }
    }
    if (navigateRef.current) {
      navigateRef.current(view, options);
    } else {
      setCurrentView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };`;

const newNav = `  const navigateTo = (view: string, options?: any) => {
    if (view === 'research_hub') {
      navigate('/research');
    } else if (view === 'login') {
      navigate('/login');
    } else if (view === 'client_dashboard') {
      navigate('/client');
    } else if (view === 'admin') {
      navigate('/admin');
    } else {
      navigate('/');
    }
    if (navigateRef.current) {
      navigateRef.current(view, options);
    } else {
      setCurrentView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };`;

if (content.includes("  const navigateTo = (view: string, options?: any) => {")) {
  content = content.replace(oldNav, newNav);
  fs.writeFileSync('src/App.tsx', content);
  console.log("Fixed navigateTo");
} else {
  console.log("Could not find navigateTo");
}
