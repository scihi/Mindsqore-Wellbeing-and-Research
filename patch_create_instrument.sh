sed -i 's/onClick={() => {/onClick={async () => {/g' src/features/research/ProjectDashboard.tsx

# we will replace from `const id =` down to `onOpenInstrument(id);`
cat << 'INNER' > replacement.txt
                      try {
                        const newInst = await instrumentService.create(projectId, 'New Instrument', '', [], { defaultLanguage: 'en', showProgressIndicator: true });
                        setInstruments([newInst, ...instruments]);
                        onOpenInstrument(newInst.id);
                      } catch (err: any) {
                        console.error('Failed to create instrument:', err);
                        alert(err.message || 'Failed to create instrument.');
                      }
INNER

# We need to do a python script to replace the block
python3 -c "
import sys
content = open('src/features/research/ProjectDashboard.tsx').read()
start_str = \"const id = 'inst-' + Date.now();\"
end_str = \"onOpenInstrument(id);\"
start_idx = content.find(start_str)
end_idx = content.find(end_str, start_idx) + len(end_str)
replacement = open('replacement.txt').read()
new_content = content[:start_idx] + replacement + content[end_idx:]
open('src/features/research/ProjectDashboard.tsx', 'w').write(new_content)
"
