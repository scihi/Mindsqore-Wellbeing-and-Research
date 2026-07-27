import re

with open('src/features/research/ResearchShell.tsx', 'r') as f:
    content = f.read()

guard = """
  if (!props.currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center">
          <h2 className="text-xl font-bold text-slate-900">Authentication Required</h2>
          <p className="text-sm text-slate-600 mt-2">
            You must be logged in to access the Research Workspace.
          </p>
          <button
            onClick={() => props.onNavigateToAuth ? props.onNavigateToAuth() : window.dispatchEvent(new CustomEvent('open-login-modal'))}
            className="mt-6 w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }
"""

# Replace all occurrences of the guard with empty string first
content = content.replace(guard, "")

# Then insert it only inside ResearchShell
# Find the start of ResearchShell function
pattern = r'(export function ResearchShell\(props: ResearchShellProps\) \{\n\s*const navigate = useNavigate\(\);\n)'
content = re.sub(pattern, r'\1' + guard, content)

with open('src/features/research/ResearchShell.tsx', 'w') as f:
    f.write(content)
