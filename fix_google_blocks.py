import re
import os

files = ['src/features/research/builder/SurveyBuilder.tsx', 'src/features/research/data/DataWorkspace.tsx']

for f_path in files:
    if os.path.exists(f_path):
        with open(f_path, 'r') as f:
            content = f.read()
        
        # We know there is a block like `{googleAccessToken ? ...}` or `{googleUser ? ...}` 
        # But maybe it's just `{!googleAccessToken && ( ... )}`
        
        content = re.sub(r'\{!googleAccessToken[\s\S]*?Connect Google[\s\S]*?<\/button>\s*\}\s*\)\}', '', content)
        content = re.sub(r'\{!googleAccessToken[\s\S]*?onGoogleLogin[\s\S]*?<\/button>\s*\)\}', '', content)
        
        # If it's a ternary
        content = re.sub(r'\{googleAccessToken \? \([\s\S]*?\) : \([\s\S]*?onGoogleLogin[\s\S]*?<\/button>\s*\)\}', '', content)
        
        with open(f_path, 'w') as f:
            f.write(content)
