import re

def strict_mode(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()

    # Find the lines that should remain silent catches
    # 1. "Become a Researcher"
    # 2. "wsSelect.isVisible" (workspace selector might be missing if there's no workspaces)
    # 3. "ensureLoggedIn" (only try to click Portal Login if it's there)

    # Let's just remove ALL `.catch(() => false)` and replace them with a throw,
    # EXCEPT for specific ones we whitelist.

    def replacer(match):
        code_block = match.group(0)
        # whitelist
        if 'becomeResearcherLink' in code_block or 'portalBtn' in code_block or 'wsSelect' in code_block or 'adminBody' in code_block:
            return code_block
        return code_block.replace('.catch(() => false)', '')

    # Wait, the previous fix restored everything to `.catch(() => false)`.
    # Let's replace `.catch(() => false)` with nothing, except on whitelisted lines.

    lines = content.split('\n')
    for i in range(len(lines)):
        line = lines[i]
        if '.catch(() => false)' in line:
            if 'becomeResearcherLink' in line or 'portalBtn' in line or 'wsSelect' in line or 'admin' in line.lower() or 'emailInput' in line:
                # Keep it
                pass
            else:
                lines[i] = line.replace('.catch(() => false)', '')

    with open(filename, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))

strict_mode('e2e_high_rigor_study.cjs')
strict_mode('e2e_study.cjs')

