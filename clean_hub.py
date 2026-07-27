import re

with open('src/features/research/ResearchHub.tsx', 'r') as f:
    content = f.read()

content = re.sub(r'\s*googleUser:\s*any;\n', '\n', content)
content = re.sub(r'\s*googleAccessToken:\s*string\s*\|\s*null;\n', '\n', content)
content = re.sub(r'\s*onGoogleLogin:\s*\(\)\s*=>\s*void;\n', '\n', content)
content = re.sub(r'\s*onGoogleLogout:\s*\(\)\s*=>\s*void;\n', '\n', content)

content = re.sub(r'googleUser, googleAccessToken, onGoogleLogin, onGoogleLogout,?', '', content)

# Remove the googleUser JSX block
content = re.sub(r'\{googleUser \? \([\s\S]*?\) : \([\s\S]*?onClick=\{onGoogleLogin\}[\s\S]*?<\/button>\s*\)\}', '', content)

with open('src/features/research/ResearchHub.tsx', 'w') as f:
    f.write(content)

