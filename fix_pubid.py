import re

def fix_pubid(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()

    # The original script does:
    # const studyInput = page.locator('input[value*="/study/"]').first();
    # if (await studyInput.isVisible({ timeout: 3000 })) {
    #   participantLink = await studyInput.getAttribute('value');
    # }

    # Let's replace it with code that correctly gets the link from our new input,
    # and THROWS if it can't find it, so we don't silently fail.
    
    new_code = """    // Extract public URL
    let participantLink = null;
    const studyInput = page.locator('input[readOnly]').first();
    await studyInput.waitFor({ state: 'visible', timeout: 5000 });
    participantLink = await studyInput.inputValue();
    
    if (!participantLink || !participantLink.includes('/study/')) {
        throw new Error('Failed to extract recruitment URL from input: ' + participantLink);
    }"""
    
    content = re.sub(
        r'// Extract public URL\s+let participantLink = null;\s+const studyInput = page\.locator\([^)]+\)\.first\(\);\s+if \(await studyInput\.isVisible\(\{ timeout: 3000 \}\)\) \{\s+participantLink = await studyInput\.getAttribute\([^)]+\);\s+\}',
        new_code,
        content
    )

    with open(filename, 'w', encoding='utf-8') as f:
        f.write(content)

fix_pubid('e2e_high_rigor_study.cjs')
fix_pubid('e2e_study.cjs')
