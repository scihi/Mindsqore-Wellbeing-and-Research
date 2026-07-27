import { TestBattery, BatteryComponent, Question, BatterySession, BatteryComponentResult } from '../../types';
import { ReviewCase, ReviewTrigger, HumanOversightRule } from './types';

export function evaluateOversightRules(
  battery: TestBattery,
  session: BatterySession,
  results: Record<string, BatteryComponentResult>
): ReviewCase | null {
  const triggers: ReviewTrigger[] = [];
  
  // Base rule from battery
  const batteryRule = battery.humanReviewRule || 'default';
  
  battery.components.forEach(comp => {
    const compRule = comp.humanReviewRule || batteryRule;
    const compResult = results[comp.id];
    
    // Check component level rules
    if (compRule === 'always') {
      triggers.push({ code: 'COMP_ALWAYS', reason: 'Component marked for always review', componentId: comp.id });
    }
    
    if (comp.type === 'creativity_prompt' || comp.type === 'divergent_thinking' || compRule === 'open_ended') {
      triggers.push({ code: 'OPEN_ENDED', reason: 'Open ended response requires review', componentId: comp.id });
    }
    
    // Check individual questions if available
    if (comp.questions) {
      comp.questions.forEach(q => {
        const qRule = q.humanReviewRule || compRule;
        const answer = session.answers[comp.id]?.[q.id];
        
        if (qRule === 'always') {
          triggers.push({ code: 'Q_ALWAYS', reason: 'Question marked for always review', componentId: comp.id, questionId: q.id });
        }
        
        if (qRule === 'fail_only') {
          // If there's an answer, and it scored 0, it's a fail
          if (answer !== undefined && answer !== null && answer !== '') {
            const option = q.options?.find(o => o.value === answer);
            const score = option ? Number(option.score || 0) : 0;
            if (score === 0) {
              triggers.push({ code: 'INVALID_RESPONSE', reason: 'Failed or invalid response requires review', componentId: comp.id, questionId: q.id });
            }
          } else {
             // Missing answer
             triggers.push({ code: 'INVALID_RESPONSE', reason: 'Missing response requires review', componentId: comp.id, questionId: q.id });
          }
        }
        
        if (qRule === 'open_ended' && q.type === 'text_response') {
           triggers.push({ code: 'OPEN_ENDED', reason: 'Open ended text requires review', componentId: comp.id, questionId: q.id });
        }
      });
    }
    
    // Fallbacks based on results validation (e.g., confidence low, missing scoring rules, processing failed)
    if (compResult?.isHumanScoredPending) { 
       // Just to ensure we capture ones that were manually set to pending
       if (!triggers.some(t => t.componentId === comp.id)) {
           triggers.push({ code: 'SCORING_PENDING', reason: 'Automated scoring failed or pending', componentId: comp.id });
       }
    }
    
    // Check processing failure
    if (compResult && (compResult.rawScore === undefined || Number.isNaN(compResult.rawScore))) {
       triggers.push({ code: 'PROCESSING_FAILURE', reason: 'Score calculation resulted in NaN or undefined', componentId: comp.id });
    }
  });

  if (triggers.length === 0) {
    return null;
  }

  const reviewCase: ReviewCase = {
    id: `rev-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    sessionId: session.id,
    userId: session.userId || 'guest',
    guestSessionId: session.guestSessionId,
    batteryId: battery.id,
    batteryVersion: battery.version,
    scoringPipelineVersion: '1.0',
    triggers,
    severity: 'medium', // Can be calculated based on triggers
    createdAt: new Date().toISOString(),
    status: 'new',
    priority: 'medium',
    auditHistory: [
      {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        reviewerId: 'system',
        action: 'created',
        reasonCode: triggers[0].code
      }
    ]
  };

  return reviewCase;
}
