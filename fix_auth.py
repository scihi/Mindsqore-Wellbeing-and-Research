import re

def fix_auth_redirect(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()

    new_code = """  async function ensureLoggedIn(page) {
    const portalBtn = page.locator('button:has-text("PORTAL LOGIN"), button:has-text("Portal Login")').first();
    if (await portalBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      logStep('auth.check', 'Re-authenticating researcher session');
      const originalUrl = page.url();
      await portalBtn.click();
      await waitFor(page, 1000);
      const emailInput = page.locator('input[type="text"], input[type="email"]').first();
      const passInput = page.locator('input[type="password"]').first();
      if (await emailInput.isVisible({ timeout: 3000 }).catch(() => false)) {
        await emailInput.fill('marcus.vance@research.org');
        await passInput.fill('Research2026!');
        const submitBtn = page.locator('button[type="submit"], button:has-text("Portal Login")').first();
        await submitBtn.click();
        await waitFor(page, 2500);
        
        if (page.url() !== originalUrl) {
           logStep('auth.redirect', 'Navigating back to ' + originalUrl);
           await page.goto(originalUrl, { waitUntil: 'networkidle' });
           await waitFor(page, 2000);
        }
      }
    }
  }"""
    
    # Replace the existing ensureLoggedIn function
    content = re.sub(
        r'async function ensureLoggedIn\(page\) \{.*?\}\s*\}',
        new_code,
        content,
        flags=re.DOTALL
    )

    with open(filename, 'w', encoding='utf-8') as f:
        f.write(content)

fix_auth_redirect('e2e_high_rigor_study.cjs')
fix_auth_redirect('e2e_study.cjs')
