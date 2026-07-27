import os
import zlib

def recover():
    for root, dirs, files in os.walk('.git/objects'):
        for file in files:
            path = os.path.join(root, file)
            if len(file) == 38:
                try:
                    with open(path, 'rb') as f:
                        data = zlib.decompress(f.read())
                        if b'interface ResearchShellProps' in data:
                            content = data.split(b'\x00', 1)[1]
                            with open('recovered_shell.tsx', 'wb') as out:
                                out.write(content)
                            print(f"Recovered from {path}")
                            return
                except Exception:
                    pass
    print("Not found")

recover()
