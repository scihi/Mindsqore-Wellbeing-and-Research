const fs = require('fs');
let code = fs.readFileSync('src/features/client/ClientAuthView.tsx', 'utf8');

code = code.replace(
  `  const handleDemoResearcherLogin = async () => {`,
  `  const handleDemoAdminLogin = async () => {
    setError('');
    try {
      const passwordHash = await sha256("mindsquore2026");
      const user = await authService.login("admin", passwordHash);
      onAuthenticate(user);
      triggerNotification('Admin session initialized. Welcome, System Administrator!');
    } catch (err: any) {
      setError(err.message || 'Failed to initialize admin session.');
    }
  };

  const handleDemoResearcherLogin = async () => {`
);

code = code.replace(
  `              <button
                type="button"
                onClick={handleDemoResearcherLogin}
                className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Sign In as Demo Researcher</span>
              </button>
            </div>`,
  `              <button
                type="button"
                onClick={handleDemoResearcherLogin}
                className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer mb-2"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Sign In as Demo Researcher</span>
              </button>
              
              <button
                type="button"
                onClick={handleDemoAdminLogin}
                className="w-full py-2 bg-gradient-to-r from-slate-700 to-slate-900 hover:from-slate-800 hover:to-black text-white font-semibold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Sign In as System Administrator</span>
              </button>
            </div>`
);

fs.writeFileSync('src/features/client/ClientAuthView.tsx', code);
console.log("Patched");
