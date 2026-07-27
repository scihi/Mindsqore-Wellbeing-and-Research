const fs = require('fs');

function replaceText(file) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/button:has-text\("Register"\), button:has-text\("Sign Up"\)/g, 'button:has-text("Create Account")');
  content = content.replace(/text=Register/g, 'text="Create Account"');
  fs.writeFileSync(file, content, 'utf8');
}

replaceText('e2e_high_rigor_study.cjs');
replaceText('e2e_study.cjs');
