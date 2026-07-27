import re
import os

files = ['src/features/research/builder/SurveyBuilder.tsx', 'src/features/research/data/DataWorkspace.tsx']

for f_path in files:
    if os.path.exists(f_path):
        with open(f_path, 'r') as f:
            content = f.read()
        
        # Remove if (!googleAccessToken) { if (onGoogleLogin) onGoogleLogin(); return; }
        content = re.sub(r'\s*if\s*\(!googleAccessToken\)\s*\{\s*if\s*\(onGoogleLogin\)\s*onGoogleLogin\(\);\s*return;\s*\}', '', content)
        content = re.sub(r'googleAccessToken', 'null', content) # Safely null out any remaining references
        
        with open(f_path, 'w') as f:
            f.write(content)
