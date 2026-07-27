import re

with open('src/features/research/ProjectDashboard.tsx', 'r') as f:
    content = f.read()

content = re.sub(r'\s*googleUser\?:\s*any;\n', '\n', content)
content = re.sub(r'\s*googleAccessToken\?:\s*string\s*\|\s*null;\n', '\n', content)
content = re.sub(r'\s*onGoogleLogin\?:\s*\(\)\s*=>\s*void;\n', '\n', content)
content = re.sub(r'\s*onGoogleLogout\?:\s*\(\)\s*=>\s*void;\n', '\n', content)

content = re.sub(r'googleUser, googleAccessToken, onGoogleLogin, onGoogleLogout,?', '', content)

content = re.sub(r'\s*googleUser=\{googleUser\}', '', content)
content = re.sub(r'\s*googleAccessToken=\{googleAccessToken\}', '', content)
content = re.sub(r'\s*onGoogleLogin=\{onGoogleLogin\}', '', content)
content = re.sub(r'\s*onGoogleLogout=\{onGoogleLogout\}', '', content)

with open('src/features/research/ProjectDashboard.tsx', 'w') as f:
    f.write(content)

