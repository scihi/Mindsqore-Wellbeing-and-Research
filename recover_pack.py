import subprocess
import os

def recover():
    result = subprocess.run(['git', 'verify-pack', '-v', '.git/objects/pack/pack-*.idx'], capture_output=True, text=True, shell=True)
    for line in result.stdout.split('\n'):
        if line.strip():
            parts = line.split()
            if len(parts) > 1 and parts[1] == 'blob':
                sha = parts[0]
                try:
                    content = subprocess.check_output(['git', 'cat-file', '-p', sha])
                    if b'interface ResearchShellProps' in content and b'ResearchShell(' in content:
                        with open('recovered_shell.tsx', 'wb') as f:
                            f.write(content)
                        print(f"Recovered {sha}")
                        return
                except Exception:
                    pass
    print("Not found")

recover()
