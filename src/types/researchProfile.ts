export type BiologicalSex = 'male' | 'female' | 'intersex' | 'prefer_not_to_say' | '';
export type StudentStatus = 'Full-time Student' | 'Part-time Student' | 'Not a Student' | 'Other' | '';
export type EmploymentStatus = 'Employed Full-time' | 'Employed Part-time' | 'Self-employed' | 'Unemployed' | 'Student' | 'Retired' | 'Other' | '';
export type UrbanRural = 'Urban' | 'Suburban' | 'Rural' | '';
export type MaritalStatus = 'Single' | 'Married' | 'Civil Partnership' | 'Divorced' | 'Widowed' | 'Prefer not to say' | '';
export type SmokingHabit = 'Never' | 'Former' | 'Occasional' | 'Daily' | '';
export type AlcoholHabit = 'Never' | 'Rarely' | 'Socially' | 'Frequently' | '';
export type ExerciseFreq = 'None' | '1-2 times/week' | '3-4 times/week' | '5+ times/week' | '';
export type VisionStatus = 'Normal / Corrected' | 'Impaired' | 'Prefer not to say' | '';
export type HearingStatus = 'Normal / Corrected' | 'Impaired' | 'Prefer not to say' | '';
export type ParticipationFreq = 'Weekly' | 'Bi-weekly' | 'Monthly' | 'As Needed' | '';
export type CompensationPref = 'Gift Cards' | 'Bank Transfer' | 'Charity Donation' | 'Volunteer / None' | '';

export type ProfileSharingConsent = 'Always Share' | 'Ask Every Study' | 'Never Share';
export type ProfileReadinessStatus = 'Incomplete' | 'Basic' | 'Research Ready' | 'Fully Complete';

export type AssessmentAdminStatus = 'published' | 'suggested' | 'required' | 'hidden' | 'archived' | 'disabled';

export interface BasicInformation {
  username: string;
  firstName: string;
  lastName: string;
  preferredName: string;
  dob: string; // YYYY-MM-DD
  age: number | null; // Calculated automatically
  biologicalSex: BiologicalSex;
  gender?: string;
  primaryLanguage: string;
  nationality: string;
  email: string;
  phoneNumber: string;
}

export interface EducationInformation {
  highestQualification: string;
  currentQualification: string;
  institution: string;
  fieldOfStudy: string;
  currentStudentStatus: StudentStatus;
}

export interface OccupationInformation {
  employmentStatus: EmploymentStatus;
  occupation: string;
  industry: string;
  yearsOfExperience: number | null;
}

export interface DemographicsInformation {
  country: string;
  state: string;
  city: string;
  urbanRural: UrbanRural;
  maritalStatus: MaritalStatus;
  householdSize: number | null;
}

export interface LifestyleInformation {
  smoking: SmokingHabit;
  alcohol: AlcoholHabit;
  exerciseFrequency: ExerciseFreq;
  averageSleepHours: number | null;
  screenTimeHours: number | null;
}

export interface MedicalInformation {
  psychologicalDiagnoses: string[];
  neurologicalDiagnoses: string[];
  currentMedications: string[];
  visionStatus: VisionStatus;
  hearingStatus: HearingStatus;
}

export interface ResearchPreferences {
  preferredStudyTypes: string[];
  preferredLanguages: string[];
  notificationPreferences: string[];
  participationFrequency: ParticipationFreq;
  compensationPreference: CompensationPref;
}

export interface VerificationStatus {
  emailVerified: boolean;
  phoneVerified: boolean;
  identityVerified: boolean;
}

export interface ParticipationStatistics {
  studiesJoined: number;
  studiesCompleted: number;
  assessmentsCompleted: number;
  completionRate: number; // 0-100%
  lastParticipationDate: string | null;
  accountCreatedDate: string;
}

export interface ProfileAssessmentConfig {
  id: string; // e.g. 'phq9', 'gad7', 'who5', 'pss', 'bigfive', 'bdi', 'ucla_loneliness'
  title: string;
  abbreviation: string;
  description: string;
  status: AssessmentAdminStatus;
  displayOrder: number;
  reassessmentIntervalDays: number;
  updatedAt?: string;
}

export interface ParticipantProfileAssessmentRecord {
  id: string;
  participantId: string;
  assessmentId: string;
  score: number;
  resultBand: string;
  details?: any; // JSON object with subscales, answers
  completedAt: string;
}

export interface ProfileHistoryEntry {
  id: string;
  participantId: string;
  fieldName: string;
  previousValue: string;
  newValue: string;
  updatedBy: string;
  timestamp: string;
}

export interface ResearchProfile {
  participantId: string;
  basicInfo: BasicInformation;
  education: EducationInformation;
  occupation: OccupationInformation;
  demographics: DemographicsInformation;
  lifestyle: LifestyleInformation;
  medical: MedicalInformation;
  researchPreferences: ResearchPreferences;
  verification: VerificationStatus;
  participationStats: ParticipationStatistics;
  sharingConsent: ProfileSharingConsent;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileCompletionMetrics {
  completionPercentage: number;
  status: ProfileReadinessStatus;
  sectionCompletion: {
    basicInfo: number;
    education: number;
    occupation: number;
    demographics: number;
    lifestyle: number;
    medical: number;
    preferences: number;
    assessments: number;
  };
  missingRequiredFields: { section: string; field: string }[];
}

export interface ResearchVariableDefinition {
  variableId: string;
  name: string;
  category: 'Demographic' | 'Basic' | 'Education' | 'Occupation' | 'Lifestyle' | 'Medical' | 'Assessment' | 'Preference';
  type: 'numeric' | 'categorical' | 'boolean' | 'text';
  description: string;
  availableFromProfile: boolean;
  currentValue?: any;
}
