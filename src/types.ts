import { HumanOversightRule, ValidationStatus } from './features/oversight/types';

export interface Option {
  label: string;
  value: string;
  score: number;
}

export interface Question {
  id: string;
  text: string;
  type: string; // e.g. 'likert'
  required: boolean;
  reverseScored?: boolean;
  subscaleId?: string;
  isSafetyItem?: boolean;
  options: Option[];
  validation?: QuestionValidation;
  humanReviewRule?: HumanOversightRule;
  variableName?: string;
  correctAnswerKey?: string;
  isReverseCoded?: boolean;
  sphereTag?: string;
}

export interface Subscale {
  id: string;
  name: string;
  description: string;
  questionIds?: string[];
}

export interface ScoreRange {
  min: number;
  max: number;
  label: string;
  color: string;
  severity: string;
  message: string;
}

export interface Questionnaire {
  id: string;
  title: string;
  description: string;
  instructions?: string;
  categoryId: string;
  active: boolean;
  version: number;
  estTime: string;
  questions: Question[];
  subscales: Subscale[];
  scoreRanges: ScoreRange[];
  accessPolicy?: 'guest_allowed' | 'account_required' | 'account_required_results';
  retakePolicy?: RetakePolicy;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  details: string;
}

export interface SessionResult {
  id: string;
  questionnaireId: string;
  version: number;
  startedAt: string;
  completedAt: string;
  answers: Record<string, string>;
  results: {
    score: number;
    subscaleScores?: Record<string, {
      name: string;
      score: number;
      maxScore: number;
    }>;
    matchedBand: ScoreRange;
  };
  userId?: string;
  guestSessionId?: string;
  isSavedProgress?: boolean;
}

export type PortalContext = 'client' | 'research' | 'control' | 'organization' | 'reviewer';

export interface User {
  id?: string;
  username: string;
  email?: string;
  role: string; // legacy support
  name?: string;
  createdAt?: string;
  verified?: boolean;
  passwordHash?: string;
  
  // Milestone 1: Multi-context identity
  portals: PortalContext[];
  researcherProfile?: {
    displayName: string;
    organization?: string;
    intendedUse?: string;
    acceptedTermsAt?: string;
  };
}

// ==========================================
// RESEARCH WORKSPACE & PROJECT TYPES
// ==========================================
export type WorkspaceRole = 'owner' | 'admin' | 'researcher' | 'research_assistant' | 'data_analyst' | 'viewer';
export type ProjectRole = 'project_owner' | 'principal_researcher' | 'researcher' | 'research_assistant' | 'data_analyst' | 'viewer';

export interface WorkspaceMembership {
  id: string;
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
}

export interface ProjectMembership {
  id: string;
  projectId: string;
  userId: string;
  role: ProjectRole;
  joinedAt: string;
}

export type WorkspaceStatus = 'active' | 'suspended' | 'archived';

export interface ResearchWorkspace {
  id: string;
  name: string;
  slug: string;
  description?: string;
  organization?: string;
  researchFocus?: string;
  defaultTimezone?: string;
  defaultLocale?: string;
  contactEmail?: string;
  ownerId: string; // The user ID of the workspace owner
  status: WorkspaceStatus;
  createdAt: string;
  updatedAt: string;
}

export type ProjectLifecycleStatus = 
  | 'draft' 
  | 'setup' 
  | 'ready_for_collection' 
  | 'collecting' 
  | 'paused' 
  | 'collection_closed' 
  | 'analysis' 
  | 'completed' 
  | 'archived';

export type ProjectVisibility = 'private' | 'unlisted' | 'public';
export type ParticipantAccessMode = 'open_link' | 'access_code' | 'invitation_only' | 'authenticated_users' | 'custom_rules';
export type EthicsReviewStatus = 'not_specified' | 'not_submitted' | 'under_review' | 'approved' | 'exempt' | 'rejected' | 'expired';
export type DataSensitivityLevel = 'standard' | 'sensitive' | 'highly_sensitive';

export interface ProjectEthicsMetadata {
  reviewStatus: EthicsReviewStatus;
  reviewingBody?: string;
  approvalReference?: string;
  approvalDate?: string;
  expirationDate?: string;
  isExempt: boolean;
  requiresInformedConsent: boolean;
  requiresGuardianConsent: boolean;
  minimumAge?: number;
  researcherNotes?: string;
}

export interface ProjectDataGovernance {
  sensitivityLevel: DataSensitivityLevel;
  retentionPeriodDays?: number;
  participantWithdrawalPolicy?: string;
  anonymizationIntent?: string;
  allowAccountLinkageRequest: boolean;
  collectDeviceMetadata: boolean;
  allowDirectIdentifierExport: boolean;
}

export interface ResearchProject {
  id: string;
  workspaceId: string;
  ownerId: string;
  title: string;
  shortDescription: string;
  fullDescription?: string;
  researchPurpose?: string;
  researchQuestions?: string[];
  hypotheses?: string[];
  studyType?: string;
  researchField?: string;
  targetPopulation?: string;
  estimatedSampleTarget?: number;
  expectedStartDate?: string;
  expectedEndDate?: string;
  timezone?: string;
  language?: string;
  visibility: ProjectVisibility;
  participantAccessMode: ParticipantAccessMode;
  ethicsMetadata: ProjectEthicsMetadata;
  dataGovernance: ProjectDataGovernance;
  status: ProjectLifecycleStatus;
  createdAt: string;
  updatedAt: string;
  autoPipelineEnabled?: boolean;
}

export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'expired' | 'revoked';

export interface WorkspaceInvitation {
  id: string;
  workspaceId: string;
  invitedEmail?: string;
  invitedUserId?: string;
  proposedRole: WorkspaceRole;
  invitedBy: string;
  status: InvitationStatus;
  createdAt: string;
  expiresAt: string;
  acceptedAt?: string;
  revokedAt?: string;
}

export interface ResearchActivityEvent {
  id: string;
  workspaceId: string;
  projectId?: string; // Optional if workspace-level event
  userId: string;
  action: string;
  resourceType: 'workspace' | 'project' | 'membership' | 'invitation';
  resourceId: string;
  details: string;
  timestamp: string;
}

// ==========================================

// ==========================================
// RESEARCH INSTRUMENT TYPES
// ==========================================
export type InstrumentType = 'survey' | 'questionnaire';
export type InstrumentLifecycleStatus = 'draft' | 'ready_for_review' | 'published' | 'unpublished' | 'archived';
export type InstrumentVersionStatus = 'draft' | 'validation_failed' | 'ready_for_review' | 'published' | 'superseded' | 'archived';
export type QuestionType = 'short_text' | 'long_text' | 'single_choice' | 'multiple_choice' | 'dropdown' | 'linear_scale' | 'numeric' | 'date' | 'time' | 'yes_no' | 'matrix_single' | 'matrix_multiple' | 'ranking' | 'instruction';

export interface ResearchInstrument {
  id: string;
  workspaceId: string;
  projectId: string;
  creatorId: string;
  title: string;
  description?: string;
  type: InstrumentType;
  language: string;
  status: InstrumentLifecycleStatus;
  sections?: InstrumentSection[];
  settings?: InstrumentSettings;
  questions?: any[]; // Legacy support
  subscales?: any[]; // Legacy support
  scoreRanges?: any[]; // Legacy support
  activeDraftVersionId?: string;
  latestPublishedVersionId?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface InstrumentVersion {
  id: string;
  instrumentId: string;
  versionNumber: number;
  status: InstrumentVersionStatus;
  titleSnapshot: string;
  descriptionSnapshot?: string;
  sections: InstrumentSection[];
  settings: InstrumentSettings;
  configHash?: string;
  createdBy: string;
  createdAt: string;
  publishedAt?: string;
}

export interface InstrumentSection {
  id: string;
  title: string;
  description?: string;
  order: number;
  questions: InstrumentQuestion[];
}

export interface InstrumentQuestion {
  id: string;
  variableName: string;
  title: string;
  description?: string;
  type: QuestionType;
  required: boolean;
  order: number;
  isSafetyItem?: boolean;
  options?: QuestionOption[];
  validation?: QuestionValidation;
  logic?: QuestionLogic[];
  coding?: QuestionCoding;
  scaleMin?: number;
  scaleMax?: number;
  minLabel?: string;
  maxLabel?: string;
}

export interface QuestionOption {
  id: string;
  code: string;
  label: string;
  order: number;
  isOther?: boolean;
  otherRequiresText?: boolean;
  isPreferNotToAnswer?: boolean;
}

export interface QuestionValidation {
  status?: ValidationStatus;
  expectedScore?: number;
  expectedOutput?: string;
  testResult?: any;
  lastVerifiedAt?: string;
  verifiedBy?: string;
  notes?: string;
  humanReviewRule?: HumanOversightRule;
  minLength?: number;
  maxLength?: number;
  minNum?: number;
  maxNum?: number;
  integerOnly?: boolean;
  decimalPrecision?: number;
  minSelections?: number;
  maxSelections?: number;
  exactSelections?: number;
  regex?: string;
  customErrorMessage?: string;
  dateMin?: string;
  dateMax?: string;
  timeMin?: string;
  timeMax?: string;
}

export type LogicConditionType = 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty';
export type LogicActionType = 'show_question' | 'hide_question' | 'skip_to_section' | 'end_survey' | 'show_section';

export interface QuestionLogic {
  id: string;
  targetId?: string; // ID of question or section to show/hide/skip to
  action: LogicActionType;
  matchType: 'all' | 'any';
  conditions: {
    sourceQuestionId: string;
    operator: LogicConditionType;
    value: string | number | string[];
  }[];
}

export interface QuestionCoding {
  missingValueCode?: string | number;
  notApplicableCode?: string | number;
  preferNotToAnswerCode?: string | number;
  variableLabel?: string;
}

export interface InstrumentSettings {
  defaultLanguage: string;
  confirmationMessage?: string;
  showProgressIndicator: boolean;
  showQuestionNumbers: boolean;
  presentationMode: 'one_at_a_time' | 'section_by_section' | 'all_at_once';
  randomizeQuestionOrder: boolean;
  randomizeOptionOrder: boolean;
  allowResponseEditing: boolean;
  allowSaveAndResume: boolean;
  isAnonymous: boolean;
  requiresAuthentication: boolean;
  estimatedCompletionTimeMinutes?: number;
  accessibilityNotes?: string;
  contactEmail?: string;
}


// ==========================================
// RESEARCH PUBLICATION & COLLECTION TYPES
// ==========================================
export type PublicationMode = 'private' | 'unlisted' | 'public';
export type PublicationStatus = 'draft' | 'ready' | 'active' | 'paused' | 'closed' | 'archived';
export type DuplicateParticipationPolicy = 'allow_multiple' | 'one_per_account' | 'one_per_token' | 'anonymous_best_effort';
export type SessionStatus = 'created' | 'awaiting_consent' | 'awaiting_eligibility' | 'in_progress' | 'paused' | 'submitted' | 'expired' | 'withdrawn' | 'invalidated';

export interface ResearchPublication {
  id: string;
  publicId?: string;
  workspaceId: string;
  projectId: string;
  instrumentId: string;
  instrumentVersionId: string; // The EXACT immutable version being administered
  creatorId: string;
  
  mode: PublicationMode;
  status: PublicationStatus;
  
  // Participant-facing Metadata
  title: string;
  description: string;
  
  // Configuration
  recruitmentSlug?: string;
  collectionWindowStart?: string;
  collectionWindowEnd?: string;
  timezone?: string;
  maxResponses?: number;
  maxActiveSessions?: number;
  duplicatePolicy: DuplicateParticipationPolicy;
  requiresAuthentication: boolean;
  allowAnonymous: boolean;
  
  // Gateway Policies
  requireConsent: boolean;
  consentConfiguration?: ConsentConfiguration;
  requireEligibility: boolean;
  eligibilityConfiguration?: EligibilityConfiguration;
  
  // Session Behavior
  allowSaveAndResume: boolean;
  sessionExpirationMinutes?: number;
  inactivityTimeoutMinutes?: number;
  
  // Post-submission
  completionMessage?: string;
  safeRedirectUrl?: string;
  allowResponseEditing: boolean; // Amendment foundation
  
  // Public Discovery (Only applicable if mode === 'public')
  publicDiscovery?: PublicDiscoveryConfiguration;

  sessionConfig?: SessionConfiguration;
  
  // Lifecycle timestamps
  createdAt: string;
  activatedAt?: string;
  closedAt?: string;
  archivedAt?: string;
}

export interface SessionConfiguration {
  maxDurationSeconds?: number;
  allowSessionRestarts?: boolean; // NEW: Controls whether active/abandoned sessions can be restarted
  showProgressBar?: boolean;
  autoSaveIntervalSeconds?: number;
}

export interface ConsentConfiguration {
  purpose: string;
  procedures: string;
  estimatedTime: string;
  risksAndDiscomforts: string;
  benefits: string;
  confidentiality: string;
  voluntaryStatement: string;
  withdrawalInstructions: string;
  researcherContact: string;
  ethicsReviewInfo?: string;
}

export interface EligibilityConfiguration {
  conditions: EligibilityCondition[];
  matchType: 'all' | 'any';
}

export interface EligibilityCondition {
  id: string;
  type: 'age' | 'location' | 'yes_no' | 'multiple_choice';
  questionText: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'in' | 'not_in';
  targetValue: any;
  options?: string[]; // For multiple choice
}

export interface PublicDiscoveryConfiguration {
  appearInDiscovery: boolean;
  category: string;
  tags: string[];
  language: string;
  researcherDisplayName: string;
  contactPreference: string;
  participantRequirementsSummary: string;
  discoveryStartDate?: string;
  discoveryEndDate?: string;
}

export interface ProjectParticipant {
  id: string; // Project-scoped ID
  projectId: string;
  clientId?: string; // Optional link to Mind Sqore user
  isAnonymous: boolean;
  createdAt: string;
}

export interface ParticipantSession {
  id: string;
  publicationId: string;
  instrumentVersionId: string;
  projectId: string;
  workspaceId: string;
  participantId: string;
  
  status: SessionStatus;
  
  startedAt: string;
  lastActivityAt: string;
  expiresAt?: string;
  
  consentState?: 'pending' | 'accepted' | 'declined';
  consentTimestamp?: string;
  
  eligibilityState?: 'pending' | 'passed' | 'failed';
  
  currentSectionIndex: number;
  saveAndResumeToken?: string;
  
  submittedAt?: string;
  invalidatedAt?: string;
  invalidationReason?: string;
  responses?: Record<string, any>;
}

export interface IncrementalResponse {
  sessionId: string;
  questionId: string;
  variableName: string;
  value: any;
  status: 'draft' | 'valid' | 'invalid';
  firstAnsweredAt: string;
  lastUpdatedAt: string;
}

export interface RawSubmissionSnapshot {
  id: string;
  sessionId: string;
  publicationId: string;
  instrumentId: string;
  instrumentVersionId: string;
  workspaceId: string;
  projectId: string;
  participantId: string;
  
  submittedAt: string;
  
  consentReference?: string;
  eligibilityReference?: string;
  
  responses: ImmutableResponseRecord[];
  
  processingStatus: 'raw' | 'processed' | 'flagged';
  dataQualityFlags?: string[];
}

export interface ResponseAmendment {
  id: string;
  originalSubmissionId: string;
  sessionId: string;
  publicationId: string;
  projectId: string;
  workspaceId: string;
  requestedById: string;
  requestedByRole: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'applied';
  createdAt: string;
  updatedAt: string;
  replacementSubmissionId?: string;
}

export interface ImmutableResponseRecord {
  questionId: string;
  variableName: string;
  value: any;
  codedValue?: any;
}

export interface RecruitmentLink {
  id: string;
  publicationId: string;
  slug: string;
  token?: string; // For unlisted/private secure links
  type: 'public_slug' | 'secure_token';
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  revokedAt?: string;
}

// COMPOSITE ASSESSMENT DOMAIN TYPES
// ==========================================

export type NormalizationMethod = 
  | 'min_max' 
  | 'reverse_min_max' 
  | 'percentile' 
  | 'formula' 
  | 'already_normalized';

export interface NormalizationRule {
  method: NormalizationMethod;
  minScore: number;
  maxScore: number;
  direction: 'positive' | 'negative'; // 'positive' means higher is more of trait, 'negative' means lower is more of trait
  percentileTable?: { raw: number; percentile: number }[];
  customFormula?: string;
  sourceOutput: string; // e.g., 'raw' or 'subscale' or specific formula
  version: number;
}

export interface CompositeComponent {
  scaleId: string; // references Questionnaire ID
  scaleVersion: number;
  weight: number;
  normalization: NormalizationRule;
}

export interface CompositeDomain {
  id: string;
  name: string;
  description: string;
  componentScaleIds: string[]; // references scaleIds belonging to this domain
}

export interface CompositeInterpretationRange {
  min: number; // 0-100
  max: number; // 0-100
  label: string;
  message: string; // Detailed interpretation
  strengths: string;
  challenges: string;
  nextSteps: string;
  disclaimer?: string;
}

export interface VisibilitySettings {
  showScaleNames: boolean;
  showScaleBoundaries: boolean;
  showDomains: boolean;
  showComponentScores: boolean;
}

export interface MissingDataRule {
  minComponentsRequired: number;
  exclusionPolicy: 'exclude_incomplete' | 'allow_incomplete';
}

export interface CompositeAssessment {
  id: string;
  title: string;
  description: string;
  active: boolean;
  version: number;
  estTime: string;
  purpose: string;
  instructions: string;
  consentText: string;
  components: CompositeComponent[];
  domains: CompositeDomain[];
  scoreRanges: CompositeInterpretationRange[];
  visibilitySettings: VisibilitySettings;
  missingDataRule: MissingDataRule;
  accessPolicy?: 'guest_allowed' | 'account_required' | 'account_required_results';
  retakePolicy?: RetakePolicy;
}

// Saved regression test cases
export interface SavedCompositeTestCase {
  id: string;
  compositeId: string;
  name: string;
  answers: Record<string, string>;
  expectedScore?: number;
  expectedBand?: string;
}

// Admin approvals
export interface CompositeApprovalRecord {
  id: string;
  compositeId: string;
  version: number;
  approvedBy: string;
  approvedAt: string;
  comments: string;
}

// Immutable published versions
export interface CompositeVersion {
  id: string; // compositeId-version
  compositeId: string;
  version: number;
  snapshot: CompositeAssessment;
  publishedAt: string;
  publishedBy: string;
}

// ==========================================
// COMPOSITE ASSESSMENT SESSION RESULTS
// ==========================================

export interface ComponentScoringDetail {
  scaleId: string;
  scaleTitle: string;
  version: number;
  rawScore: number;
  minScore: number;
  maxScore: number;
  normalizedScore: number;
  matchedBandLabel: string;
  matchedBandMessage: string;
  subscaleScores?: Record<string, {
    name: string;
    score: number;
    maxScore: number;
  }>;
  trace: string[];
}

export interface CompositeCalculationTrace {
  step: string;
  details: string;
  timestamp: string;
}

export interface CompositeSessionResult {
  compositeScore: number;
  matchedBand: CompositeInterpretationRange;
  componentResults: Record<string, ComponentScoringDetail>; // scaleId -> detail
  domainResults: Record<string, {
    id: string;
    name: string;
    score: number; // domain normalized average
  }>;
  calculationTrace: CompositeCalculationTrace[];
  validationResult: {
    valid: boolean;
    errors: string[];
    warnings: string[];
  };
}

export interface CompositeAssessmentSession {
  id: string;
  compositeId: string;
  version: number;
  startedAt: string;
  completedAt: string;
  answers: Record<string, string>;
  results: CompositeSessionResult;
  userId?: string;
  guestSessionId?: string;
  isSavedProgress?: boolean;
}

// ==========================================
// CLIENT SPECIFIC PROFILE & INTERPRETATION TYPES
// ==========================================

export interface RetakePolicy {
  allowRetake: boolean;
  minIntervalDays: number;
  multipleAttemptsVisible: boolean;
  attemptSelectionRule: 'latest' | 'highest' | 'lowest' | 'average';
}

export interface ProfileDomain {
  id: string;
  name: string;
  description: string;
}

export interface ProfileMetricOutput {
  id: string;
  name: string;
  sourceScaleId: string; // references Questionnaire.id
  sourceType: 'raw' | 'subscale';
  sourceSubscaleId?: string;
  normalizationMethod: NormalizationMethod;
  scoreDirection: 'positive' | 'negative'; // 'positive' -> higher is better psychological status, 'negative' -> lower is better
  domainId: string; // references ProfileDomain.id
  contributionWeight: number;
  validityDays: number;
  minimumCompletenessRequired: boolean;
  eligibleForOverall: boolean;
}

export interface DomainScoreSnapshot {
  domainId: string;
  domainName: string;
  score: number;
  contributingMetricsCount: number;
  contributingScores: { metricName: string; rawValue: number; normalizedValue: number; weight: number }[];
}

export interface ProfileSnapshot {
  id: string;
  userId: string;
  createdAt: string;
  domainScores: Record<string, DomainScoreSnapshot>;
  overallScore?: number;
  matchedInterpretation: MatchedInterpretation | null;
  calculationTrace: string[];
}

export interface MatchedInterpretation {
  ruleId: string;
  title: string;
  summary: string;
  message: string;
  strengths: string;
  challenges: string;
  nextSteps: string;
  disclaimer?: string;
}

export interface InterpretationRule {
  id: string;
  name: string;
  priority: number; // For tie-breaking / fallback logic
  domainCriteria: Record<string, { min: number; max: number }>; // domainId -> range
  overallRange?: { min: number; max: number };
  title: string;
  summary: string;
  message: string;
  strengths: string;
  challenges: string;
  nextSteps: string;
  disclaimer?: string;
}

// ==========================================
// MIND SPACE TYPES
// ==========================================

export interface JournalEntry {
  id: string;
  userId: string; // Ownership restriction
  title: string;
  body: string;
  createdAt: string;
  lastEditedAt: string;
  tags: string[];
  moodCheckIn?: 'great' | 'good' | 'neutral' | 'anxious' | 'sad' | 'tired' | null;
  isPinned?: boolean;
  isArchived?: boolean;
  durationMinutes?: number;
}

export type MindModeType = 'focus' | 'zen' | 'detox' | 'study';

export interface MindSessionConfig {
  durationSeconds: number;
  focusDurationSeconds?: number;
  breakDurationSeconds?: number;
  cycles?: number;
  backgroundSoundId?: string;
  intention?: string;
  breakReminder?: boolean;
  taskName?: string;
  notes?: string;
}

export interface MindSession {
  id: string;
  userId: string;
  modeType: MindModeType;
  status: 'running' | 'paused' | 'completed' | 'ended_early';
  config: MindSessionConfig;
  startTime: string; // ISO string
  elapsedSeconds: number;
  remainingSeconds: number;
  pausedAt?: string | null; // ISO string
  completedCycles?: number;
  createdAt: string;
  endedAt?: string;
}

export interface SoundCategory {
  id: string;
  name: string; // Nature, Rain, Ocean, Forest, White Noise, etc.
}

export interface Sound {
  id: string;
  libraryId: string;
  title: string;
  description: string;
  audioUrl: string; // standard file link or synth reference
  coverImage?: string;
  durationSeconds: number;
  category: string;
  tags: string[];
  creator: string;
  licensing: string;
  attribution: string;
  loopSuitable: boolean;
  supportedModes: MindModeType[];
  isPublished: boolean;
  isArchived: boolean;
  displayOrder: number;
}

export interface SoundLibrary {
  id: string;
  name: string;
  description: string;
  coverImage?: string;
  category: string;
  displayOrder: number;
  isVisible: boolean;
  isPublished: boolean;
  isArchived: boolean;
  supportedModes: MindModeType[];
}

export interface ClientPreferences {
  favoriteSoundIds: string[];
  recentSoundIds: string[];
  savedMixes: SavedMix[];
  journalLockEnabled?: boolean;
}

export interface SavedMixTrack {
  soundId: string;
  volume: number; // 0 to 1
}

export interface SavedMix {
  id: string;
  userId: string;
  name: string;
  tracks: SavedMixTrack[];
  createdAt: string;
}

export interface SoundAuditLog {
  id: string;
  timestamp: string;
  adminUser: string;
  action: string;
  details: string;
}

// ==========================================
// ASSESSMENT BATTERY SYSTEM TYPES
// ==========================================

export type BatteryComponentType = 
  | 'questionnaire'
  | 'timed_cognitive_task'
  | 'untimed_cognitive_task'
  | 'numeric_response'
  | 'text_response'
  | 'ranking'
  | 'pattern_reasoning'
  | 'verbal_reasoning'
  | 'quantitative_reasoning'
  | 'spatial_reasoning'
  | 'memory'
  | 'attention'
  | 'divergent_thinking'
  | 'creativity_prompt'
  | 'social_scenario_judgment'
  | 'interpersonal_style';

export interface BatteryComponent {
  id: string;
  type: BatteryComponentType;
  title: string;
  description: string;
  timeLimitSeconds?: number;
  itemTimeLimitSeconds?: number;
  randomizeItems: boolean;
  randomizeOptions: boolean;
  itemPoolSize?: number;
  selectCount?: number;
  questions?: Question[]; // inline items or subtest questions
  questionsRefId?: string; // references Questionnaire ID if using existing questionnaire
  instructions?: string;
  warningThresholdSeconds?: number;
  allowPause?: boolean;
  breakAfterSeconds?: number;
  humanReviewRule?: HumanOversightRule;
  validationStatus?: ValidationStatus;
}

export interface BatteryDomain {
  id: string;
  name: string;
  description: string;
  componentWeights: Record<string, number>; // componentId -> weight
  minComponentsRequired: number;
  missingComponentPolicy: 'exclude' | 'average' | 'safe_formula';
}

export interface BatteryCompositeCalculation {
  id: string;
  name: string;
  formula: string; // e.g., 'average' or customized formula
  domainWeights: Record<string, number>; // domainId -> weight
}

export interface NormRow {
  rawScore: number;
  standardScore?: number;
  percentile?: number;
  zScore?: number;
  tScore?: number;
  stanine?: number;
  scaledScore?: number;
  confidenceIntervalLower?: number;
  confidenceIntervalUpper?: number;
}

export interface NormTable {
  id: string;
  name: string;
  version: number;
  groupingVariables: Record<string, string | number>; // e.g. { ageBand: '18-24' }
  rows: NormRow[];
  sourceReference?: string;
  published: boolean;
  isArchived?: boolean;
}

export type CreativityDimension = 
  | 'fluency' 
  | 'flexibility' 
  | 'originality' 
  | 'elaboration' 
  | 'openness' 
  | 'divergent_thinking';

export interface CreativityRubric {
  id: string;
  dimension: CreativityDimension;
  criteria: string;
  minRating: number;
  maxRating: number;
  anchorDescriptions: Record<number, string>;
  requiredRatersCount: number;
  disagreementThreshold: number;
  instructions?: string;
}

export interface HumanRating {
  id: string;
  sessionId: string;
  componentId: string;
  questionId: string;
  raterId: string;
  dimension: CreativityDimension;
  score: number;
  comments?: string;
  ratedAt: string;
}

export interface AdjudicationRecord {
  id: string;
  sessionId: string;
  componentId: string;
  questionId: string;
  adjudicatorId: string;
  finalScore: number;
  reasoning: string;
  adjudicatedAt: string;
}

export interface BatteryInterpretation {
  id: string;
  targetId?: string; // which component, domain, or composite to evaluate. Empty = whole battery raw score or primary composite.
  scoreType?: 'raw' | 'percentile' | 'standard_score' | 't_score' | 'z_score' | 'stanine' | 'scaled_score';
  minScore: number;
  maxScore: number;
  title: string;
  summary: string;
  message: string;
  strengths: string;
  limitations: string;
  nextSteps: string;
  disclaimer?: string;
  displayPriority?: number;
  fallbackBehavior?: 'hide' | 'show_raw' | 'error';
  clientVisibility?: boolean;
  adminVisibility?: boolean;
  visibilityRules: {
    showComponentScores: boolean;
    showDomainScores: boolean;
    showCompositeScores: boolean;
    showDetailedInterpretation: boolean;
  };
}

export interface TestBattery {
  id: string;
  title: string;
  abbreviation: string;
  description: string;
  purpose: string;
  intendedPopulation: string;
  ageRange?: string;
  instructions: string;
  estTime: string;
  sourceReference?: string;
  administrationRequirements?: string;
  disclaimer: string;
  category: string;
  active: boolean;
  version: number;
  components: BatteryComponent[];
  domains: BatteryDomain[];
  compositeCalculations: BatteryCompositeCalculation[];
  interpretationRules: BatteryInterpretation[];
  normTableIds?: string[];
  isArchived?: boolean;
  validityPeriodDays?: number;
  randomizationSeed?: string;
  normMean?: number;
  normSd?: number;
  iqMean?: number;
  iqSd?: number;
  visibilitySettings: {
    showComponentNames: boolean;
    showSectionBoundaries: boolean;
    showProgressByItem: boolean;
    showProgressBySection: boolean;
    showRemainingTime: boolean;
    showBreaks: boolean;
    showIntermediateResults: boolean;
  };
  humanReviewRule?: HumanOversightRule;
  validationStatus?: ValidationStatus;
}

export interface TimingEvent {
  type: 
    | 'start_battery' 
    | 'start_component' 
    | 'end_component' 
    | 'item_view' 
    | 'item_answer' 
    | 'pause' 
    | 'resume' 
    | 'break_start' 
    | 'break_end' 
    | 'heartbeat';
  timestamp: string;
  componentId?: string;
  questionId?: string;
  durationMs?: number;
}

export interface BatteryComponentResult {
  componentId: string;
  rawScore: number;
  maxScore: number;
  normalizedScore: number; // 0 to 100
  correctCount?: number;
  incorrectCount?: number;
  speedMs?: number;
  accuracyPercent?: number;
  efficiencyMetric?: number;
  isHumanScoredPending: boolean;
  trace: string[];
}

export interface NormReferencedResult {
  sourceId: string; // domainId or compositeId or componentId
  rawScore: number;
  standardScore?: number;
  percentile?: number;
  zScore?: number;
  tScore?: number;
  scaledScore?: number;
  stanine?: number;
  confidenceInterval?: [number, number];
}

export interface BatteryResults {
  componentResults: Record<string, BatteryComponentResult>;
  domainResults: Record<string, number>; // domainId -> normalized domain score
  compositeResults: Record<string, number>; // compositeId -> composite score
  normReferencedResults?: Record<string, NormReferencedResult>;
  calculationTrace: string[];
  selectedInterpretation?: BatteryInterpretation;
}

export interface BatterySession {
  id: string;
  batteryId: string;
  batteryVersion: number;
  userId?: string;
  guestSessionId?: string;
  startedAt: string;
  completedAt?: string;
  status: 'not_started' | 'in_progress' | 'awaiting_human_scoring' | 'results_pending_review' | 'completed' | 'archived';
  timeAccommodationsPercent?: number; // e.g. 50 for +50% time
  randomizationSeedUsed: string;
  randomizedComponentOrder: string[];
  randomizedItemOrderMap: Record<string, string[]>; // componentId -> item IDs
  randomizedOptionOrderMap: Record<string, Record<string, string[]>>; // componentId -> itemId -> option values
  timingEvents: TimingEvent[];
  answers: Record<string, Record<string, any>>; // componentId -> questionId -> answer object (value, timeElapsed, etc.)
  humanRatings?: HumanRating[];
  adjudications?: AdjudicationRecord[];
  results?: BatteryResults;
}

export interface SavedBatteryTestCase {
  id: string;
  batteryId: string;
  name: string;
  answers: Record<string, Record<string, any>>;
  expectedDomainScores?: Record<string, number>;
  expectedCompositeScores?: Record<string, number>;
}

export interface BatteryApprovalRecord {
  id: string;
  batteryId: string;
  version: number;
  approvedBy: string;
  approvedAt: string;
  comments: string;
}

export interface BatteryVersion {
  id: string; // batteryId-version
  batteryId: string;
  version: number;
  snapshot: TestBattery;
  publishedAt: string;
  publishedBy: string;
}




export function hasPortalAccess(user: User | null | undefined, portal: PortalContext): boolean {
  if (!user) return false;
  if (user.role === 'administrator') return true;
  return Array.isArray(user.portals) && user.portals.includes(portal);
}
