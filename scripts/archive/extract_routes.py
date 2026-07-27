import re

with open('server.ts', 'r') as f:
    content = f.read()

# Find the start and end of the dataset routes
# They start after "export function executeDatasetRedraft" and end before "// STAGE 6: SCORING & COMPUTATION ENGINE"

start_marker = "export function executeDatasetRedraft(v: any, user: any, db: any, crypto: any) {"
end_marker = "// STAGE 6: SCORING & COMPUTATION ENGINE"

if start_marker in content and end_marker in content:
    parts = content.split(start_marker)
    after_start = parts[1]
    
    # We need to find where executeDatasetRedraft ends.
    # It ends with a closing brace.
    end_of_func = after_start.find("\n}\n")
    if end_of_func != -1:
        routes_part = after_start[end_of_func+3:]
        routes_part = routes_part.split(end_marker)[0]
        
        # Replace app.get, app.post etc with datasetsRouter.get, datasetsRouter.post
        # But wait! The routes in server.ts are mounted at /api/research/
        # If datasetsRouter is mounted at /api/research, we need to strip /api/research from the route paths.
        
        # E.g. /api/research/projects/:projectId/dataset-drafts -> /projects/:projectId/dataset-drafts
        
        routes_part = routes_part.replace("app.get(\"/api/research/", "datasetsRouter.get(\"/")
        routes_part = routes_part.replace("app.post(\"/api/research/", "datasetsRouter.post(\"/")
        routes_part = routes_part.replace("app.put(\"/api/research/", "datasetsRouter.put(\"/")
        routes_part = routes_part.replace("app.delete(\"/api/research/", "datasetsRouter.delete(\"/")
        
        with open('src/server/routes/datasets.ts', 'a') as out:
            out.write(routes_part)
            
        # Now remove these routes from server.ts
        new_content = parts[0] + start_marker + after_start[:end_of_func+3] + "\n// ==========================================\n" + end_marker + after_start.split(end_marker)[1]
        
        with open('server.ts', 'w') as f:
            f.write(new_content)
            
        print("Success")
    else:
        print("Could not find end of executeDatasetRedraft")
else:
    print("Could not find markers")
