import { TestBattery, BatteryComponent, Question } from '../../../types';
import { normsDb } from '../../admin/norms/normsDatabase';
import { ValidationStatus, QuestionValidation } from '../../oversight/types';

export interface ValidationBlocker {
  type: 'question' | 'norm' | 'interpretation' | 'graph' | 'battery';
  compId?: string;
  qId?: string;
  ruleId?: string;
  normId?: string;
  message: string;
}

export interface ValidationReport {
  isValid: boolean;
  blockers: string[];
  structuredBlockers: ValidationBlocker[];
  warnings: string[];
  questionStats: {
    total: number;
    verified: number;
    unverified: number;
    missingKeys: number;
    invalidRules: number;
    failedTests: number;
    humanReviewRequired: number;
    disabled: number;
  };
}

export function validateBatteryPrePublish(battery: TestBattery): ValidationReport {
  const report: ValidationReport = {
    isValid: true,
    blockers: [],
    structuredBlockers: [],
    warnings: [],
    questionStats: {
      total: 0,
      verified: 0,
      unverified: 0,
      missingKeys: 0,
      invalidRules: 0,
      failedTests: 0,
      humanReviewRequired: 0,
      disabled: 0
    }
  };

  if (!battery.title || battery.title.length < 3) {
    const msg = 'Battery must have a valid title.';
    report.blockers.push(msg);
    report.structuredBlockers.push({ type: 'battery', message: msg });
  }

  if (battery.components.length === 0) {
    const msg = 'Battery must contain at least one component or subtest.';
    report.blockers.push(msg);
    report.structuredBlockers.push({ type: 'battery', message: msg });
  }

  battery.components.forEach(comp => {
    if (comp.questions && comp.questions.length > 0) {
      comp.questions.forEach(q => {
        report.questionStats.total++;
        
        const status = q.validation?.status || 'unconfigured';
        
        if (status === 'disabled') {
          report.questionStats.disabled++;
          return;
        }

        if (status === 'verified') report.questionStats.verified++;
        else if (status === 'unconfigured' || status === 'needs_verification') report.questionStats.unverified++;
        else if (status === 'missing_key') report.questionStats.missingKeys++;
        else if (status === 'invalid_rule') report.questionStats.invalidRules++;
        else if (status === 'validation_failed') report.questionStats.failedTests++;
        
        if (q.humanReviewRule === 'always' || q.humanReviewRule === 'open_ended') {
          report.questionStats.humanReviewRequired++;
        }

        // Check if objective questions have valid configurations
        if (q.type === 'multiple_choice' || q.type === 'likert') {
          if (!q.options || q.options.length === 0) {
            const msg = `Question [${q.id}] in component [${comp.id}] is missing answer options.`;
            report.blockers.push(msg);
            report.structuredBlockers.push({ type: 'question', compId: comp.id, qId: q.id, message: msg });
          } else {
            const hasScore = q.options.some(o => typeof o.score === 'number');
            if (!hasScore) {
               const msg = `Question [${q.id}] in component [${comp.id}] has no answer key or score configured.`;
               report.blockers.push(msg);
               report.structuredBlockers.push({ type: 'question', compId: comp.id, qId: q.id, message: msg });
            }
          }
        }

        if (status !== 'verified' && status !== 'ready' && status !== 'human_review_required') {
          const msg = `Question [${q.id}] in component [${comp.id}] is not fully verified (${status}).`;
          report.blockers.push(msg);
          report.structuredBlockers.push({ type: 'question', compId: comp.id, qId: q.id, message: msg });
        }
      });
    }

    if (comp.randomizeItems && comp.itemPoolSize) {
       const available = comp.questions?.filter(q => q.validation?.status !== 'disabled').length || 0;
       if (available < comp.itemPoolSize) {
         const msg = `Component [${comp.id}] requires an item pool of ${comp.itemPoolSize} but only has ${available} valid items.`;
         report.blockers.push(msg);
         report.structuredBlockers.push({ type: 'battery', compId: comp.id, message: msg });
       }
    }
  });

  if (battery.compositeCalculations.length > 0) {
    battery.compositeCalculations.forEach(calc => {
      // Validate formula dependencies roughly
      if (!calc.formula) {
        const msg = `Formula [${calc.id}] is empty.`;
        report.blockers.push(msg);
        report.structuredBlockers.push({ type: 'battery', message: msg });
      }
    });
  } else {
    report.warnings.push('No composite scores defined. Standard scores may not be calculated.');
  }

  
  if (battery.normTableIds && battery.normTableIds.length > 0) {
    const publishedNorms = normsDb.getDefinitions().filter(n => n.isPublished);
    battery.normTableIds.forEach(normId => {
      const norm = publishedNorms.find(n => n.id === normId);
      if (!norm) {
        const msg = `Assigned Norm Table [${normId}] is missing or unpublished.`;
        report.blockers.push(msg);
        report.structuredBlockers.push({ type: 'norm', normId: normId, message: msg });
      }
    });
report.isValid = report.blockers.length === 0;

  return report;
}
}
