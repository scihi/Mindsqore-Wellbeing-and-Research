import re

with open('src/features/research/ResearchShell.tsx', 'r') as f:
    content = f.read()

# Add myWorkspaces and navigateToProject to ResearchHub call
replacement = """        <ResearchHub
          {...props}
          myWorkspaces={props.workspaces.filter(w => props.workspaceMemberships.some(m => m.workspaceId === w.id && m.userId === (props.currentUser?.id || props.currentUser?.username)))}
          navigateToProject={(id) => navigate(`/research/projects/${id}`)}
          activeWorkspaceId={activeWorkspaceId!}
          setActiveWorkspaceId={setActiveWorkspaceId}
          onOpenSettings={() => navigate('/research/settings')}
          onOpenPublications={() => navigate('/research/publications')}
          logEvent={logEvent}
        />"""

content = re.sub(r'<\s*ResearchHub[\s\S]*?logEvent=\{logEvent\}\s*/>', replacement, content)

with open('src/features/research/ResearchShell.tsx', 'w') as f:
    f.write(content)

