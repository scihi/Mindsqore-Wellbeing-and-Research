import re

with open('src/features/research/ResearchShell.tsx', 'r') as f:
    content = f.read()

# 1. Update interface
content = re.sub(r'currentUser: User;', r'currentUser: User | null;\n  onNavigateToAuth?: () => void;', content)

# 2. Add auth guard in ResearchShell
auth_guard = """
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
content = re.sub(r'const navigate = useNavigate\(\);', r'const navigate = useNavigate();' + auth_guard, content)

# 3. Remove all google specific props everywhere
patterns_to_remove = [
    r'import \{ initAuth, googleSignIn, logout as googleLogout \} from \'\.\./\.\./lib/googleAuth\';\n',
    r'import \{ User as FirebaseUser \} from \'firebase/auth\';\n',
    r'\s*// Google Workspace Auth State\n\s*const \[googleUser, setGoogleUser\] = useState<FirebaseUser \| null>\(null\);\n\s*const \[googleAccessToken, setGoogleAccessToken\] = useState<string \| null>\(null\);\n',
    r'\s*useEffect\(\(\) => \{\s*const unsubscribe = initAuth\(\s*\(user, token\) => \{\s*setGoogleUser\(user\);\s*setGoogleAccessToken\(token\);\s*\},\s*\(\) => \{\s*setGoogleUser\(null\);\s*setGoogleAccessToken\(null\);\s*\}\s*\);\s*return \(\) => unsubscribe\(\);\s*\}, \[\]\);\n',
    r'\s*const handleGoogleLogin = async \(\) => \{\s*try \{\s*const result = await googleSignIn\(\);\s*if \(result\) \{\s*setGoogleUser\(result\.user\);\s*setGoogleAccessToken\(result\.accessToken\);\s*props\.triggerNotification\(\'Connected to Google Workspace\', \'success\'\);\s*\}\s*\} catch \(err: any\) \{\s*props\.triggerNotification\(\'Google Login failed: \' \+ err\.message, \'error\'\);\s*\}\s*\};\n',
    r'\s*const handleGoogleLogout = async \(\) => \{\s*await googleLogout\(\);\s*setGoogleUser\(null\);\s*setGoogleAccessToken\(null\);\s*props\.triggerNotification\(\'Disconnected from Google Workspace\', \'info\'\);\s*\};\n',
    
    # Props passing
    r'\s*googleUser=\{googleUser\}',
    r'\s*googleAccessToken=\{googleAccessToken\}',
    r'\s*onGoogleLogin=\{handleGoogleLogin\}',
    r'\s*onGoogleLogout=\{handleGoogleLogout\}',
    r'\s*handleGoogleLogin=\{handleGoogleLogin\}',
    r'\s*handleGoogleLogout=\{handleGoogleLogout\}',

    # Function signatures
    r', googleUser, googleAccessToken, handleGoogleLogin, handleGoogleLogout',
    r', googleUser, googleAccessToken, handleGoogleLogin',
    r', logEvent, googleAccessToken',
    r'logEvent, googleUser, googleAccessToken, handleGoogleLogin',
    r'props, logEvent',
    
    # Typed args
    r',\s*googleAccessToken: string \| null',
    
    r'\s*googleUser\s*:\s*any,?',
    r'\s*googleAccessToken\s*:\s*any,?',
    r'\s*googleAccessToken\s*:\s*string\s*\|\s*null;?',
]

for p in patterns_to_remove:
    content = re.sub(p, '', content)

with open('src/features/research/ResearchShell.tsx', 'w') as f:
    f.write(content)

