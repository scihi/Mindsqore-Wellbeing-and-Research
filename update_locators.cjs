const fs = require('fs');

function replaceText(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/button:has-text\("Sign In"\), button:has-text\("Log In"\)/g, 'button:has-text("Portal Login")');
  content = content.replace(/text=Sign In/g, 'text=Portal Login');
  content = content.replace(/button:has-text\("Sign In"\)/g, 'button:has-text("Portal Login")');
  content = content.replace(/button:has-text\("Log In"\)/g, 'button:has-text("Portal Login")');
  fs.writeFileSync(file, content, 'utf8');
}

replaceText('e2e_high_rigor_study.cjs');
// Wait, I created e2e_study_fixed.cjs, let me replace in there and copy it over to e2e_study.cjs
if (fs.existsSync('e2e_study_fixed.cjs')) {
  replaceText('e2e_study_fixed.cjs');
  fs.copyFileSync('e2e_study_fixed.cjs', 'e2e_study.cjs');
} else {
  replaceText('e2e_study.cjs');
}
