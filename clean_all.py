import os
import re

files_to_clean = [
    'src/features/research/builder/SurveyBuilder.tsx',
    'src/features/research/builder/PublicationWorkspace.tsx',
    'src/features/research/WorkspaceSettings.tsx',
    'src/features/research/analysis/AnalysisWorkspace.tsx',
    'src/features/research/analysis/AnalyzeWorkspace.tsx',
    'src/features/research/modeling/ModelingWorkspace.tsx',
    'src/features/research/psychometrics/PsychometricsWorkspace.tsx',
    'src/features/research/efa/EfaWorkspace.tsx',
    'src/features/research/data/DataWorkspace.tsx',
    'src/features/research/ResearchHub.tsx' # Just to be sure
]

patterns_to_remove = [
    r'\s*googleUser\??:\s*any;\n',
    r'\s*googleAccessToken\??:\s*string\s*\|\s*null;?\n',
    r'\s*onGoogleLogin\??:\s*\(\)\s*=>\s*void;\n',
    r'\s*onGoogleLogout\??:\s*\(\)\s*=>\s*void;\n',
    r'\s*handleGoogleLogin\??:\s*\(\)\s*=>\s*void;\n',
    r'googleUser,\s*googleAccessToken,\s*onGoogleLogin,\s*onGoogleLogout,?',
    r'googleUser,\s*googleAccessToken,\s*handleGoogleLogin,\s*handleGoogleLogout,?',
    r'googleUser,\s*googleAccessToken,\s*onGoogleLogin,?',
    r'googleUser,\s*googleAccessToken,\s*handleGoogleLogin,?',
    r'googleAccessToken,\s*',
    r'\s*googleUser=\{googleUser\}',
    r'\s*googleAccessToken=\{googleAccessToken\}',
    r'\s*onGoogleLogin=\{onGoogleLogin\}',
    r'\s*onGoogleLogout=\{onGoogleLogout\}',
    r'\s*handleGoogleLogin=\{handleGoogleLogin\}',
    r'\s*handleGoogleLogout=\{handleGoogleLogout\}',
]

for filepath in files_to_clean:
    if not os.path.exists(filepath): continue
    with open(filepath, 'r') as f:
        content = f.read()
    
    for pattern in patterns_to_remove:
        content = re.sub(pattern, '', content)
    
    with open(filepath, 'w') as f:
        f.write(content)

