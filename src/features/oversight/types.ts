export type HumanOversightRule = 
  | 'always' 
  | 'never_if_valid' 
  | 'fail_only' 
  | 'low_confidence' 
  | 'open_ended' 
  | 'invalid' 
  | 'outlier' 
  | 'conflict' 
  | 'random_sample' 
  | 'norm_failure' 
  | 'custom'
  | 'default'
  | 'inherited';

export type ReviewCaseSeverity = 'info' | 'low' | 'medium' | 'high' | 'critical';

export type ReviewCaseStatus = 
  | 'new'
  | 'unassigned'
  | 'assigned'
  | 'resolved'
  | 'escalated'
  | 'archived';

export interface ReviewTrigger {
  code: string;
  reason: string;
  details?: string;
  componentId?: string;
  questionId?: string;
}

export interface ReviewCase {
  id: string;
  sessionId: string;
  userId?: string;
  guestSessionId?: string;
  batteryId: string;
  batteryVersion: number;
  resultId?: string;
  scoringPipelineVersion: string;
  triggers: ReviewTrigger[];
  severity: ReviewCaseSeverity;
  confidence?: number;
  automatedScore?: number;
  automatedResult?: string;
  createdAt: string;
  status: ReviewCaseStatus;
  assignedReviewerId?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  auditHistory: ReviewAuditLog[];
}

export interface ReviewAuditLog {
  id: string;
  timestamp: string;
  reviewerId: string;
  action: 'created' | 'assigned' | 'status_changed' | 'approved' | 'score_overridden' | 'reprocessed' | 'escalated' | 'resolved' | 'archived' | 'note_added';
  previousValue?: string;
  newValue?: string;
  reasonCode?: string;
  justification?: string;
}

export type ValidationStatus = 
  | 'unconfigured' 
  | 'missing_key' 
  | 'invalid_rule' 
  | 'needs_verification' 
  | 'verified' 
  | 'validation_failed' 
  | 'ready' 
  | 'human_review_required' 
  | 'disabled';

export interface ValidationTestResult {
  status: 'passed' | 'failed' | 'untested';
  message?: string;
}

export interface QuestionValidation {
  status: ValidationStatus;
  expectedScore?: number;
  expectedOutput?: string;
  testResult?: ValidationTestResult;
  lastVerifiedAt?: string;
  verifiedBy?: string;
  notes?: string;
  humanReviewRule?: HumanOversightRule;
}
