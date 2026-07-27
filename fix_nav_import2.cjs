const fs = require('fs');
let content = fs.readFileSync('src/components/NavigationContext.tsx', 'utf-8');

if (!content.match(/import.*hasPortalAccess.*from '\.\.\/types'/)) {
  content = content.replace(
    "import { User, Questionnaire, CompositeAssessment, MindModeType } from '../types';",
    "import { User, Questionnaire, CompositeAssessment, MindModeType, hasPortalAccess } from '../types';"
  );
  fs.writeFileSync('src/components/NavigationContext.tsx', content);
}
