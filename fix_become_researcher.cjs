const fs = require('fs');
let content = fs.readFileSync('src/features/research/BecomeResearcher.tsx', 'utf-8');

const importReplacement = `import { User, PortalContext } from '../../types';
import { authService } from '../../services/researchBackend';`;

content = content.replace(`import { User, PortalContext } from '../../types';`, importReplacement);

const target = `  const handleComplete = () => {
    const updatedUser: User = {
      ...currentUser,
      portals: Array.from(new Set([...(currentUser.portals || []), 'research'] as PortalContext[])),
      researcherProfile: {
        displayName: currentUser.name || currentUser.username,
        organization: org,
        intendedUse,
        acceptedTermsAt: new Date().toISOString()
      }
    };
    onUpgrade(updatedUser);
  };`;

const replacement = `  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleComplete = async () => {
    setIsSubmitting(true);
    setError('');
    try {
      const updatedUser = await authService.upgradeResearcher(org, intendedUse);
      onUpgrade(updatedUser);
    } catch (err: any) {
      setError(err.message || 'Failed to activate research portal.');
    } finally {
      setIsSubmitting(false);
    }
  };`;

if (content.includes("const handleComplete = () => {")) {
  content = content.replace(target, replacement);
  // Also replace Activate Research Portal button disabled state and text
  const btnTarget = `                  disabled={!agree}
                  className="px-6 py-2 bg-purple-600 text-white rounded-full font-semibold hover:bg-purple-700 transition disabled:opacity-50 flex items-center gap-2"
                >
                  Activate Research Portal
                </button>`;
  const btnReplacement = `                  disabled={!agree || isSubmitting}
                  className="px-6 py-2 bg-purple-600 text-white rounded-full font-semibold hover:bg-purple-700 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting ? 'Activating...' : 'Activate Research Portal'}
                </button>
                {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
`;
  content = content.replace(btnTarget, btnReplacement);
  
  fs.writeFileSync('src/features/research/BecomeResearcher.tsx', content);
  console.log('Successfully updated BecomeResearcher.tsx');
} else {
  console.log('Could not find target in BecomeResearcher.tsx');
}
