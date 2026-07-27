with open('src/server/routes/datasets.ts', 'r') as f:
    content = f.read()

# Find compileDataset and remove it
start_idx = content.find("export function compileDataset(")
if start_idx != -1:
    end_idx = content.find("\n}\n", start_idx)
    if end_idx != -1:
        content = content[:start_idx] + content[end_idx+3:]

with open('src/server/routes/datasets.ts', 'w') as f:
    f.write(content)
