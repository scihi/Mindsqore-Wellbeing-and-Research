import re

with open('e2e_study.cjs', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the broken block
target = """  try {
    const signInNav = page.locator('text=Sign In').first();
    if (await enforce(signInNav, 3000)) {
      await signInNav.click();
      await waitFor(page, 1500);
    } else {
    }"""
# The regex I used earlier removed the } else { ... } catch { ... } part, leaving the try open.
# I'll just write a regex to find `try { const signInNav = ... ` and replace it with a properly closed try/catch.

content = re.sub(
    r'try \{\s*const signInNav = page\.locator\(\'text=Portal Login\'\)\.first\(\);\s*if \(await enforce\(signInNav, 3000\)\) \{\s*await signInNav\.click\(\);\s*await waitFor\(page, 1500\);\s*\}\s*else\s*\{\s*\}',
    r"""try {
    const signInNav = page.locator('text=Portal Login').first();
    if (await enforce(signInNav, 3000)) {
      await signInNav.click();
      await waitFor(page, 1500);
    }
  } catch (e) {}
""",
    content
)

with open('e2e_study.cjs', 'w', encoding='utf-8') as f:
    f.write(content)
