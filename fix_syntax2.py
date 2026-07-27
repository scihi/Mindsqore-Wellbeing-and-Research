import re

with open('e2e_high_rigor_study.cjs', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix `if (await X))` -> `if (await X.isVisible().catch(() => false))`
content = re.sub(r'if \(await ([a-zA-Z0-9_]+)\)\)', r'if (await \1.isVisible({ timeout: 3000 }).catch(() => false))', content)

# Fix `if (await enforce(X.isVisible` -> `if (await X.isVisible`
content = re.sub(r'if \(await enforce\(([^)]+)\.isVisible[^)]+\)\)\)', r'if (await \1.isVisible({ timeout: 3000 }).catch(() => false))', content)

with open('e2e_high_rigor_study.cjs', 'w', encoding='utf-8') as f:
    f.write(content)

with open('e2e_study.cjs', 'r', encoding='utf-8') as f:
    content = f.read()

content = re.sub(r'if \(await ([a-zA-Z0-9_]+)\)\)', r'if (await \1.isVisible({ timeout: 3000 }).catch(() => false))', content)
content = re.sub(r'if \(await enforce\(([^)]+)\.isVisible[^)]+\)\)\)', r'if (await \1.isVisible({ timeout: 3000 }).catch(() => false))', content)

with open('e2e_study.cjs', 'w', encoding='utf-8') as f:
    f.write(content)
