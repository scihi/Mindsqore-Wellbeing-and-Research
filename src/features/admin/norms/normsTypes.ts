export type NormTargetType = 'scale' | 'subscale' | 'composite' | 'composite_domain' | 'battery' | 'battery_subtest';

export interface NormTarget {
  id: string; // e.g. 'q-gad7' or 'anx-cognitive'
  name: string;
  type: NormTargetType;
  parentName?: string; // parent scale name or battery name
  rawMin: number;
  rawMax: number;
  scoreDirection: 'positive' | 'negative';
  scoringMethodology: string;
  intendedPopulation: string;
  ageRange?: string;
  language: string;
  administrationMode: string;
  timingRules: string;
  interpretationMethod: string;
}

export type SourceQualityRating = 'high' | 'medium' | 'low';

export type CompatibilityLevel = 
  | 'Exact Match' 
  | 'Strong Match' 
  | 'Partial Match' 
  | 'Research Reference Only' 
  | 'Incompatible' 
  | 'Requires Expert Review';

export interface CandidateSource {
  id: string;
  title: string;
  authors: string;
  publicationYear: number;
  publisherOrRepository: string;
  doi?: string;
  url?: string;
  accessDate: string;
  licenseStatus: string;
  instrumentName: string;
  instrumentVersion: string;
  language: string;
  countryRegion: string;
  populationDescription: string;
  recruitmentMethod?: string;
  sampleSize: number;
  ageRange: string;
  sexGenderComposition?: string;
  educationStratification?: string;
  administrationMode: string;
  scoringMethodology: string;
  descriptiveStats?: {
    mean?: number;
    median?: number;
    sd?: number;
    variance?: number;
    min?: number;
    max?: number;
  };
  limitations: string;
  compatibilityNotes: string;
  evidenceQuality: SourceQualityRating;
  createdAt: string;
}

export interface CompatibilityReview {
  id: string;
  sourceId: string;
  targetId: string;
  targetType: NormTargetType;
  reviewer: string;
  reviewedAt: string;
  level: CompatibilityLevel;
  notes: string;
  approvedForNormCreation: boolean;
}

export type NormType = 'percentile' | 'standard_score' | 't_score' | 'z_score' | 'scaled_score' | 'stanine';
export type NormSourceType = 'external_research' | 'local_clinical' | 'crowd_reference';
export type OutOfRangePolicy = 'clamp' | 'extrapolate' | 'error';

export interface NormLookupRow {
  rawScore: number;
  normValue: number; // percentile, standard score, etc.
  confidenceMin?: number;
  confidenceMax?: number;
  interpretationLabel?: string;
}

export interface NormDefinition {
  id: string;
  name: string;
  description: string;
  version: number;
  active: boolean;
  isPublished: boolean;
  isArchived: boolean;
  normType: NormType;
  sourceType: NormSourceType;
  targetId: string; // targets scale/subscale/etc.
  targetType: NormTargetType;
  sourceId?: string; // link to CandidateSource
  population: string;
  geography: string;
  language: string;
  sampleSize: number;
  collectionDates?: string;
  inclusionExclusionCriteria?: string;
  administrationConditions?: string;
  stratificationVariables?: string;
  scoringInputs?: string;
  conversionMethod: string;
  statisticalParameters?: {
    mean?: number;
    sd?: number;
    standardErrorOfMeasurement?: number;
  };
  rows: NormLookupRow[];
  outOfRangePolicy: OutOfRangePolicy;
  unsupportedExtrapolationBehavior?: string;
  licenseTerms: string;
  createdBy: string;
  createdAt: string;
  approvedBy?: string;
  approvedAt?: string;
}

export type CrowdReferenceStatus = 
  | 'Insufficient Data' 
  | 'Collecting Data' 
  | 'Eligible for Calculation' 
  | 'Draft Reference' 
  | 'Under Review' 
  | 'Published Crowd Reference' 
  | 'Superseded' 
  | 'Archived';

export interface CrowdEligibilityRules {
  id: string;
  targetId: string;
  targetType: NormTargetType;
  minSampleSize: number;
  excludeAdmins: boolean;
  excludeSandbox: boolean;
  excludeIncomplete: boolean;
  excludeManuallyFlagged: boolean;
  allowedVersions: number[]; // immutable versions allowed to pool
  minSubgroupSize: number; // privacy control
  enablePrivacyControls: boolean;
}

export interface CrowdReferenceVersion {
  id: string;
  targetId: string;
  targetType: NormTargetType;
  versionNumber: number;
  status: CrowdReferenceStatus;
  eligibleSampleSize: number;
  calculatedAt: string;
  publishedAt?: string;
  publishedBy?: string;
  stats: {
    mean: number;
    median: number;
    sd: number;
    variance: number;
    min: number;
    max: number;
    iqr: number;
    trimmedMean?: number;
  };
  percentiles: { percentile: number; rawScore: number }[];
  rulesApplied: CrowdEligibilityRules;
}

export interface NormSelectionPolicy {
  id: string; // matches targetId
  targetId: string;
  targetType: NormTargetType;
  priorityOrder: NormSourceType[]; // e.g. ['external_research', 'local_clinical', 'crowd_reference']
  fallbackToRawOnly: boolean;
}

export interface NormAuditEvent {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  targetId: string;
  targetType: string;
  details: string;
}
