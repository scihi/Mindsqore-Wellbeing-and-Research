import re

with open('src/features/research/ResearchShell.tsx', 'r') as f:
    content = f.read()

content = re.sub(r'const newEvent: ResearchActivityEvent = \{', r'const newEvent = {', content)
content = re.sub(r'timestamp: new Date\(\)\.toISOString\(\), workspaceId: activeWorkspaceId \|\| \'\', resourceType: \'project\', resourceId: projectId \|\| \'\'', r'timestamp: new Date().toISOString(), workspaceId: activeWorkspaceId || "", resourceType: "project", resourceId: projectId || "" } as ResearchActivityEvent', content)
content = content.replace('} as ResearchActivityEvent\n    };', '} as ResearchActivityEvent;\n')

with open('src/features/research/ResearchShell.tsx', 'w') as f:
    f.write(content)

