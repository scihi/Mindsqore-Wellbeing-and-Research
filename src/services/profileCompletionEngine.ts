import {
  ResearchProfile,
  ProfileCompletionMetrics,
  ProfileReadinessStatus,
  ParticipantProfileAssessmentRecord,
  ProfileAssessmentConfig,
  BasicInformation,
  EducationInformation,
  OccupationInformation,
  DemographicsInformation,
  LifestyleInformation,
  MedicalInformation,
  ResearchPreferences
} from '../types/researchProfile';

/**
 * Calculates participant age dynamically from date of birth (YYYY-MM-DD).
 */
export function calculateAgeFromDOB(dob: string): number | null {
  if (!dob) return null;
  const birthDate = new Date(dob);
  if (isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

/**
 * Calculates section-by-section and overall profile completion metrics.
 */
export function calculateResearchProfileCompletion(
  profile: ResearchProfile,
  assessments: ParticipantProfileAssessmentRecord[] = [],
  assessmentConfigs: ProfileAssessmentConfig[] = []
): ProfileCompletionMetrics {
  const missingRequiredFields: { section: string; field: string }[] = [];

  // 1. Basic Info Section
  const basic = (profile.basicInfo || {}) as BasicInformation;
  const basicFields = [
    { key: 'firstName', name: 'First Name', val: basic.firstName },
    { key: 'lastName', name: 'Last Name', val: basic.lastName },
    { key: 'dob', name: 'Date of Birth', val: basic.dob },
    { key: 'biologicalSex', name: 'Biological Sex', val: basic.biologicalSex },
    { key: 'primaryLanguage', name: 'Primary Language', val: basic.primaryLanguage },
    { key: 'nationality', name: 'Nationality', val: basic.nationality },
    { key: 'email', name: 'Email Address', val: basic.email },
    { key: 'phoneNumber', name: 'Phone Number', val: basic.phoneNumber }
  ];
  let basicFilled = 0;
  basicFields.forEach(f => {
    if (f.val && String(f.val).trim().length > 0) {
      basicFilled++;
    } else {
      missingRequiredFields.push({ section: 'Basic Information', field: f.name });
    }
  });
  const basicInfoScore = Math.round((basicFilled / basicFields.length) * 100);

  // 2. Education Section
  const edu = (profile.education || {}) as EducationInformation;
  const eduFields = [
    { key: 'highestQualification', name: 'Highest Qualification', val: edu.highestQualification },
    { key: 'fieldOfStudy', name: 'Field of Study', val: edu.fieldOfStudy },
    { key: 'currentStudentStatus', name: 'Current Student Status', val: edu.currentStudentStatus }
  ];
  let eduFilled = 0;
  eduFields.forEach(f => {
    if (f.val && String(f.val).trim().length > 0) {
      eduFilled++;
    } else {
      missingRequiredFields.push({ section: 'Education', field: f.name });
    }
  });
  const eduScore = Math.round((eduFilled / eduFields.length) * 100);

  // 3. Occupation Section
  const occ = (profile.occupation || {}) as OccupationInformation;
  const occFields = [
    { key: 'employmentStatus', name: 'Employment Status', val: occ.employmentStatus },
    { key: 'occupation', name: 'Occupation', val: occ.occupation },
    { key: 'industry', name: 'Industry', val: occ.industry }
  ];
  let occFilled = 0;
  occFields.forEach(f => {
    if (f.val && String(f.val).trim().length > 0) {
      occFilled++;
    } else {
      missingRequiredFields.push({ section: 'Occupation', field: f.name });
    }
  });
  const occScore = Math.round((occFilled / occFields.length) * 100);

  // 4. Demographics Section
  const demo = (profile.demographics || {}) as DemographicsInformation;
  const demoFields = [
    { key: 'country', name: 'Country', val: demo.country },
    { key: 'state', name: 'State / Region', val: demo.state },
    { key: 'city', name: 'City', val: demo.city },
    { key: 'urbanRural', name: 'Urban / Rural Setting', val: demo.urbanRural },
    { key: 'maritalStatus', name: 'Marital Status', val: demo.maritalStatus }
  ];
  let demoFilled = 0;
  demoFields.forEach(f => {
    if (f.val && String(f.val).trim().length > 0) {
      demoFilled++;
    } else {
      missingRequiredFields.push({ section: 'Demographics', field: f.name });
    }
  });
  const demoScore = Math.round((demoFilled / demoFields.length) * 100);

  // 5. Lifestyle Section
  const life = (profile.lifestyle || {}) as LifestyleInformation;
  const lifeFields = [
    { key: 'smoking', name: 'Smoking Habits', val: life.smoking },
    { key: 'alcohol', name: 'Alcohol Consumption', val: life.alcohol },
    { key: 'exerciseFrequency', name: 'Exercise Frequency', val: life.exerciseFrequency },
    { key: 'averageSleepHours', name: 'Average Sleep Hours', val: life.averageSleepHours },
    { key: 'screenTimeHours', name: 'Daily Screen Time', val: life.screenTimeHours }
  ];
  let lifeFilled = 0;
  lifeFields.forEach(f => {
    if (f.val !== null && f.val !== undefined && String(f.val).trim().length > 0) {
      lifeFilled++;
    } else {
      missingRequiredFields.push({ section: 'Lifestyle', field: f.name });
    }
  });
  const lifeScore = Math.round((lifeFilled / lifeFields.length) * 100);

  // 6. Medical Section
  const med = (profile.medical || {}) as MedicalInformation;
  const medFields = [
    { key: 'visionStatus', name: 'Vision Status', val: med.visionStatus },
    { key: 'hearingStatus', name: 'Hearing Status', val: med.hearingStatus }
  ];
  let medFilled = 0;
  medFields.forEach(f => {
    if (f.val && String(f.val).trim().length > 0) {
      medFilled++;
    } else {
      missingRequiredFields.push({ section: 'Medical Information', field: f.name });
    }
  });
  const medScore = Math.round((medFilled / medFields.length) * 100);

  // 7. Research Preferences Section
  const pref = (profile.researchPreferences || {}) as ResearchPreferences;
  const prefFields = [
    { key: 'preferredStudyTypes', name: 'Preferred Study Types', val: pref.preferredStudyTypes },
    { key: 'participationFrequency', name: 'Participation Frequency', val: pref.participationFrequency },
    { key: 'compensationPreference', name: 'Compensation Preference', val: pref.compensationPreference }
  ];
  let prefFilled = 0;
  prefFields.forEach(f => {
    if (Array.isArray(f.val) ? f.val.length > 0 : (f.val && String(f.val).trim().length > 0)) {
      prefFilled++;
    } else {
      missingRequiredFields.push({ section: 'Research Preferences', field: f.name });
    }
  });
  const prefScore = Math.round((prefFilled / prefFields.length) * 100);

  // 8. Profile Assessments Section
  const requiredOrSuggestedConfigs = assessmentConfigs.filter(
    c => c.status === 'required' || c.status === 'suggested' || c.status === 'published'
  );
  let completedAssessmentCount = 0;
  requiredOrSuggestedConfigs.forEach(cfg => {
    const isDone = assessments.some(a => a.assessmentId === cfg.id);
    if (isDone) {
      completedAssessmentCount++;
    } else if (cfg.status === 'required') {
      missingRequiredFields.push({ section: 'Profile Assessments', field: `Required Assessment: ${cfg.title}` });
    }
  });
  const assessmentScore = requiredOrSuggestedConfigs.length > 0
    ? Math.round((completedAssessmentCount / requiredOrSuggestedConfigs.length) * 100)
    : 100;

  // Weighted overall calculation
  const totalWeightScore = (
    basicInfoScore * 0.25 +
    eduScore * 0.10 +
    occScore * 0.10 +
    demoScore * 0.15 +
    lifeScore * 0.10 +
    medScore * 0.10 +
    prefScore * 0.10 +
    assessmentScore * 0.10
  );

  const completionPercentage = Math.min(100, Math.round(totalWeightScore));

  let status: ProfileReadinessStatus = 'Incomplete';
  if (completionPercentage >= 90) {
    status = 'Fully Complete';
  } else if (completionPercentage >= 65) {
    status = 'Research Ready';
  } else if (completionPercentage >= 35) {
    status = 'Basic';
  } else {
    status = 'Incomplete';
  }

  return {
    completionPercentage,
    status,
    sectionCompletion: {
      basicInfo: basicInfoScore,
      education: eduScore,
      occupation: occScore,
      demographics: demoScore,
      lifestyle: lifeScore,
      medical: medScore,
      preferences: prefScore,
      assessments: assessmentScore
    },
    missingRequiredFields
  };
}
