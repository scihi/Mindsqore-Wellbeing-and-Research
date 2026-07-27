const fs = require('fs');
let content = fs.readFileSync('src/services/researchBackend.ts', 'utf-8');

const target = `  async upgradeResearcher(organization: string, intendedUse: string): Promise<User> {
    const user = await apiCall<User>('/api/auth/become-researcher', 'POST', { organization, intendedUse });
    return user;
  },`;
const replacement = `  async upgradeResearcher(organization: string, intendedUse: string): Promise<User> {
    const res = await apiCall<any>('/api/auth/become-researcher', 'POST', { organization, intendedUse });
    return res.user || res;
  },`;

if (content.includes("async upgradeResearcher")) {
  content = content.replace(target, replacement);
  fs.writeFileSync('src/services/researchBackend.ts', content);
  console.log('Successfully updated upgradeResearcher in researchBackend.ts');
} else {
  console.log('Could not find target in researchBackend.ts');
}
