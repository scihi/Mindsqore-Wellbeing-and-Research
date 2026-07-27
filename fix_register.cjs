const fs = require('fs');
let content = fs.readFileSync('src/services/researchBackend.ts', 'utf-8');

const target = `  async register(name: string, email: string, passwordHash: string): Promise<User> {
    const user = await apiCall<User>('/api/auth/register', 'POST', { name, email, password: passwordHash });
    setStoredUserId(user.id || user.username);
    return user;
  },`;
const replacement = `  async register(name: string, email: string, passwordHash: string): Promise<User> {
    const res = await apiCall<any>('/api/auth/register', 'POST', { name, email, password: passwordHash });
    const user = res.user || res;
    setStoredUserId(user.id || user.username);
    return user;
  },`;

if (content.includes("async register")) {
  content = content.replace(target, replacement);
  fs.writeFileSync('src/services/researchBackend.ts', content);
  console.log('Successfully updated register in researchBackend.ts');
}
