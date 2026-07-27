import re

def fix_file(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()

    # Fix: if (await enforce(orgInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    # to:  if (await orgInput.isVisible({ timeout: 3000 }).catch(() => false)) {
    content = re.sub(
        r'if\s*\(\s*await\s*enforce\(\s*([a-zA-Z0-9_]+)\.isVisible\(\{?\s*timeout:\s*[0-9]+\s*\}?\)\.catch\(\(\) => false\)\s*\)\s*\{',
        r'if (await \1.isVisible({ timeout: 3000 }).catch(() => false)) {',
        content
    )

    content = re.sub(
        r'if\s*\(\s*await\s*enforce\(\s*([a-zA-Z0-9_]+)\.isVisible\(\)\.catch\(\(\) => false\)\s*\)\s*\{',
        r'if (await \1.isVisible({ timeout: 3000 }).catch(() => false)) {',
        content
    )

    # Any lingering `if (await orgInput))`
    content = re.sub(
        r'if\s*\(\s*await\s*([a-zA-Z0-9_]+)\)\)\s*\{',
        r'if (await \1.isVisible({ timeout: 3000 }).catch(() => false)) {',
        content
    )

    with open(filename, 'w', encoding='utf-8') as f:
        f.write(content)

fix_file('e2e_high_rigor_study.cjs')
fix_file('e2e_study.cjs')
