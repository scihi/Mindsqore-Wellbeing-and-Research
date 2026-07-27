import express from "express";
import crypto from "node:crypto";
import { authorizeUser, authorizeAdmin } from "../middleware/auth.ts";
import { ResearchProfileRepository } from "../repositories/researchProfile.repository.ts";
import { calculateResearchProfileCompletion, calculateAgeFromDOB } from "../../services/profileCompletionEngine.ts";
import { PROFILE_ASSESSMENT_CATALOG } from "../../services/profileAssessmentCatalog.ts";
import { DatabaseAdapter } from "../db/adapter.ts";
import { ResearchProfile, ResearchVariableDefinition } from "../../types/researchProfile.ts";

export const researchProfileRouter = express.Router();

/**
 * GET /api/research/profile
 * Retrieves participant research profile, completion metrics, assessment history & configs.
 */
researchProfileRouter.get("/profile", authorizeUser, (req: any, res) => {
  try {
    const userId = req.user.id;
    let profile = ResearchProfileRepository.getProfile(userId);

    // Get live participation stats from system database
    const sessionCount = (DatabaseAdapter.get("SELECT COUNT(*) as count FROM participant_sessions WHERE participant_id = ?", userId) as any)?.count || 0;
    const completedSessionCount = (DatabaseAdapter.get("SELECT COUNT(*) as count FROM participant_sessions WHERE participant_id = ? AND status = 'completed'", userId) as any)?.count || 0;
    const completedAssessments = ResearchProfileRepository.getParticipantAssessments(userId);
    
    const lastSess = DatabaseAdapter.get("SELECT last_activity_at FROM participant_sessions WHERE participant_id = ? ORDER BY last_activity_at DESC LIMIT 1", userId) as any;

    const stats = {
      studiesJoined: sessionCount,
      studiesCompleted: completedSessionCount,
      assessmentsCompleted: completedAssessments.length,
      completionRate: sessionCount > 0 ? Math.round((completedSessionCount / sessionCount) * 100) : 100,
      lastParticipationDate: lastSess?.last_activity_at || null,
      accountCreatedDate: req.user.createdAt || new Date().toISOString()
    };

    if (!profile) {
      profile = ResearchProfileRepository.upsertProfile(userId, {
        basicInfo: {
          username: req.user.username || req.user.email || 'participant',
          firstName: req.user.name ? req.user.name.split(' ')[0] : '',
          lastName: req.user.name && req.user.name.split(' ').length > 1 ? req.user.name.split(' ').slice(1).join(' ') : '',
          preferredName: '',
          dob: '',
          age: null,
          biologicalSex: '',
          gender: '',
          primaryLanguage: 'English',
          nationality: '',
          email: req.user.email || '',
          phoneNumber: ''
        },
        participationStats: stats
      });
    } else {
      // Update calculated stats and age
      if (profile.basicInfo && profile.basicInfo.dob) {
        profile.basicInfo.age = calculateAgeFromDOB(profile.basicInfo.dob);
      }
      profile.participationStats = stats;
    }

    const configs = ResearchProfileRepository.getAssessmentConfigs();
    const metrics = calculateResearchProfileCompletion(profile, completedAssessments, configs);

    const history = ResearchProfileRepository.getHistory(userId);

    return res.json({
      success: true,
      profile,
      metrics,
      assessmentConfigs: configs,
      completedAssessments,
      history
    });
  } catch (err: any) {
    console.error("GET /api/research/profile Error:", err);
    return res.status(500).json({ error: err.message || "Failed to retrieve research profile." });
  }
});

/**
 * PUT /api/research/profile
 * Updates participant research profile sections and logs history entries.
 */
researchProfileRouter.put("/profile", authorizeUser, (req: any, res) => {
  try {
    const userId = req.user.id;
    const existing = ResearchProfileRepository.getProfile(userId);

    const {
      basicInfo,
      education,
      occupation,
      demographics,
      lifestyle,
      medical,
      researchPreferences,
      sharingConsent
    } = req.body;

    // Audit and track changed fields
    const updatedBy = req.user.name || req.user.email || 'Participant';
    
    if (existing) {
      const checkAndLogChanges = (sectionName: string, prevObj: any, newObj: any) => {
        if (!newObj) return;
        Object.keys(newObj).forEach(key => {
          const prevVal = prevObj ? String(prevObj[key] ?? '') : '';
          const newVal = String(newObj[key] ?? '');
          if (prevVal !== newVal && (prevVal !== '' || newVal !== '')) {
            ResearchProfileRepository.addHistoryEntry(userId, `${sectionName}.${key}`, prevVal, newVal, updatedBy);
          }
        });
      };

      checkAndLogChanges('basicInfo', existing.basicInfo, basicInfo);
      checkAndLogChanges('education', existing.education, education);
      checkAndLogChanges('occupation', existing.occupation, occupation);
      checkAndLogChanges('demographics', existing.demographics, demographics);
      checkAndLogChanges('lifestyle', existing.lifestyle, lifestyle);
      checkAndLogChanges('medical', existing.medical, medical);
      checkAndLogChanges('researchPreferences', existing.researchPreferences, researchPreferences);
    }

    // Automatically re-compute age if DOB provided
    if (basicInfo && basicInfo.dob) {
      basicInfo.age = calculateAgeFromDOB(basicInfo.dob);
    }

    const updatedProfile = ResearchProfileRepository.upsertProfile(userId, {
      basicInfo,
      education,
      occupation,
      demographics,
      lifestyle,
      medical,
      researchPreferences,
      sharingConsent
    });

    const configs = ResearchProfileRepository.getAssessmentConfigs();
    const completedAssessments = ResearchProfileRepository.getParticipantAssessments(userId);
    const metrics = calculateResearchProfileCompletion(updatedProfile, completedAssessments, configs);
    const history = ResearchProfileRepository.getHistory(userId);

    return res.json({
      success: true,
      profile: updatedProfile,
      metrics,
      history
    });
  } catch (err: any) {
    console.error("PUT /api/research/profile Error:", err);
    return res.status(500).json({ error: err.message || "Failed to update research profile." });
  }
});

/**
 * POST /api/research/profile/consent
 * Updates participant profile sharing consent preference.
 */
researchProfileRouter.post("/profile/consent", authorizeUser, (req: any, res) => {
  try {
    const userId = req.user.id;
    const { sharingConsent } = req.body;

    if (!['Always Share', 'Ask Every Study', 'Never Share'].includes(sharingConsent)) {
      return res.status(400).json({ error: "Invalid sharing consent value." });
    }

    const updated = ResearchProfileRepository.upsertProfile(userId, { sharingConsent });
    ResearchProfileRepository.addHistoryEntry(userId, 'sharingConsent', '', sharingConsent, req.user.name || 'Participant');

    return res.json({ success: true, sharingConsent: updated.sharingConsent });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/research/profile/assessments/:assessmentId/submit
 * Completes a standardized profile assessment (PHQ-9, GAD-7, WHO-5, PSS-10, Big Five, etc.).
 */
researchProfileRouter.post("/profile/assessments/:assessmentId/submit", authorizeUser, (req: any, res) => {
  try {
    const userId = req.user.id;
    const { assessmentId } = req.params;
    const { answers } = req.body; // Map of questionId -> numeric score

    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ error: "Answers object is required." });
    }

    const assessmentDef = PROFILE_ASSESSMENT_CATALOG.find(a => a.id === assessmentId);
    if (!assessmentDef) {
      return res.status(404).json({ error: "Profile assessment catalog definition not found." });
    }

    const result = assessmentDef.calculateResult(answers);
    const now = new Date().toISOString();
    const recordId = "ppa-" + crypto.randomUUID().substring(0, 8);

    const record = {
      id: recordId,
      participantId: userId,
      assessmentId,
      score: result.score,
      resultBand: result.matchedBand.label,
      details: {
        maxPossible: result.maxPossible,
        matchedBand: result.matchedBand,
        subscaleScores: result.subscaleScores || {},
        answers
      },
      completedAt: now
    };

    ResearchProfileRepository.recordParticipantAssessment(record);
    ResearchProfileRepository.addHistoryEntry(userId, `assessment.${assessmentDef.abbreviation}`, '', `${result.score} (${result.matchedBand.label})`, req.user.name || 'Participant');

    // Fetch updated completion state
    const profile = ResearchProfileRepository.getProfile(userId);
    const configs = ResearchProfileRepository.getAssessmentConfigs();
    const completedAssessments = ResearchProfileRepository.getParticipantAssessments(userId);
    const metrics = profile ? calculateResearchProfileCompletion(profile, completedAssessments, configs) : null;

    return res.json({
      success: true,
      record,
      metrics
    });
  } catch (err: any) {
    console.error("Submit Profile Assessment Error:", err);
    return res.status(500).json({ error: err.message || "Failed to record profile assessment." });
  }
});

/**
 * GET /api/admin/profile-assessments
 * Admin endpoint: Fetch all profile assessment configurations.
 */
researchProfileRouter.get("/admin/profile-assessments", authorizeAdmin, (req: any, res) => {
  try {
    const configs = ResearchProfileRepository.getAssessmentConfigs();
    return res.json({ success: true, configs });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

/**
 * PUT /api/admin/profile-assessments/:assessmentId
 * Admin endpoint: Update profile assessment status (published, required, suggested, hidden, etc.), display order, and reassessment interval.
 */
researchProfileRouter.put("/admin/profile-assessments/:assessmentId", authorizeAdmin, (req: any, res) => {
  try {
    const { assessmentId } = req.params;
    const { status, displayOrder, reassessmentIntervalDays } = req.body;

    const catalogDef = PROFILE_ASSESSMENT_CATALOG.find(a => a.id === assessmentId);
    if (!catalogDef) {
      return res.status(404).json({ error: "Assessment catalog item not found." });
    }

    const config = {
      id: assessmentId,
      title: catalogDef.title,
      abbreviation: catalogDef.abbreviation,
      description: catalogDef.description,
      status: status || 'published',
      displayOrder: typeof displayOrder === 'number' ? displayOrder : 1,
      reassessmentIntervalDays: typeof reassessmentIntervalDays === 'number' ? reassessmentIntervalDays : 30
    };

    ResearchProfileRepository.upsertAssessmentConfig(config);
    return res.json({ success: true, config });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/research/variables/available
 * Researcher endpoint: Returns reusable profile research variables mapping for study creation.
 */
researchProfileRouter.get("/variables/available", (req: any, res) => {
  const variables: ResearchVariableDefinition[] = [
    { variableId: 'profile_age', name: 'Age (Years)', category: 'Demographic', type: 'numeric', description: 'Participant age computed from date of birth.', availableFromProfile: true },
    { variableId: 'profile_sex', name: 'Biological Sex', category: 'Demographic', type: 'categorical', description: 'Biological sex registered in participant profile.', availableFromProfile: true },
    { variableId: 'profile_gender', name: 'Gender Identity', category: 'Demographic', type: 'categorical', description: 'Self-reported gender identity.', availableFromProfile: true },
    { variableId: 'profile_language', name: 'Primary Language', category: 'Demographic', type: 'categorical', description: 'Primary spoken language.', availableFromProfile: true },
    { variableId: 'profile_nationality', name: 'Nationality', category: 'Demographic', type: 'categorical', description: 'Country of citizenship or nationality.', availableFromProfile: true },
    { variableId: 'profile_education', name: 'Highest Qualification', category: 'Education', type: 'categorical', description: 'Highest completed level of education.', availableFromProfile: true },
    { variableId: 'profile_student_status', name: 'Student Status', category: 'Education', type: 'categorical', description: 'Current enrollment status in education.', availableFromProfile: true },
    { variableId: 'profile_employment', name: 'Employment Status', category: 'Occupation', type: 'categorical', description: 'Current employment status.', availableFromProfile: true },
    { variableId: 'profile_occupation', name: 'Occupation Title', category: 'Occupation', type: 'text', description: 'Primary occupation title.', availableFromProfile: true },
    { variableId: 'profile_industry', name: 'Industry Sector', category: 'Occupation', type: 'categorical', description: 'Industry or professional sector.', availableFromProfile: true },
    { variableId: 'profile_country', name: 'Country of Residence', category: 'Demographic', type: 'categorical', description: 'Current country of residence.', availableFromProfile: true },
    { variableId: 'profile_setting', name: 'Urban / Rural Setting', category: 'Demographic', type: 'categorical', description: 'Residential environment classification.', availableFromProfile: true },
    { variableId: 'profile_marital_status', name: 'Marital Status', category: 'Demographic', type: 'categorical', description: 'Marital status.', availableFromProfile: true },
    { variableId: 'profile_smoking', name: 'Smoking Frequency', category: 'Lifestyle', type: 'categorical', description: 'Tobacco or smoking habits.', availableFromProfile: true },
    { variableId: 'profile_alcohol', name: 'Alcohol Frequency', category: 'Lifestyle', type: 'categorical', description: 'Alcohol consumption frequency.', availableFromProfile: true },
    { variableId: 'profile_exercise', name: 'Exercise Frequency', category: 'Lifestyle', type: 'categorical', description: 'Weekly physical exercise frequency.', availableFromProfile: true },
    { variableId: 'profile_sleep', name: 'Average Sleep (Hours)', category: 'Lifestyle', type: 'numeric', description: 'Self-reported average nocturnal sleep duration.', availableFromProfile: true },
    { variableId: 'profile_screen_time', name: 'Daily Screen Time (Hours)', category: 'Lifestyle', type: 'numeric', description: 'Daily recreational/work screen exposure.', availableFromProfile: true },
    { variableId: 'profile_phq9_score', name: 'PHQ-9 Total Score', category: 'Assessment', type: 'numeric', description: 'Latest completed PHQ-9 Depression screening total score.', availableFromProfile: true },
    { variableId: 'profile_gad7_score', name: 'GAD-7 Total Score', category: 'Assessment', type: 'numeric', description: 'Latest completed GAD-7 Anxiety screening total score.', availableFromProfile: true },
    { variableId: 'profile_who5_score', name: 'WHO-5 Well-Being Index (%)', category: 'Assessment', type: 'numeric', description: 'Latest WHO-5 subjective well-being index score (0-100%).', availableFromProfile: true },
    { variableId: 'profile_pss10_score', name: 'PSS-10 Perceived Stress Score', category: 'Assessment', type: 'numeric', description: 'Latest PSS-10 perceived stress total score.', availableFromProfile: true },
    { variableId: 'profile_bigfive_extraversion', name: 'Big Five: Extraversion', category: 'Assessment', type: 'numeric', description: 'Mini-IPIP Extraversion subscale score.', availableFromProfile: true },
    { variableId: 'profile_bigfive_agreeableness', name: 'Big Five: Agreeableness', category: 'Assessment', type: 'numeric', description: 'Mini-IPIP Agreeableness subscale score.', availableFromProfile: true },
    { variableId: 'profile_bigfive_conscientiousness', name: 'Big Five: Conscientiousness', category: 'Assessment', type: 'numeric', description: 'Mini-IPIP Conscientiousness subscale score.', availableFromProfile: true },
    { variableId: 'profile_bigfive_neuroticism', name: 'Big Five: Neuroticism', category: 'Assessment', type: 'numeric', description: 'Mini-IPIP Neuroticism subscale score.', availableFromProfile: true },
    { variableId: 'profile_bigfive_openness', name: 'Big Five: Openness', category: 'Assessment', type: 'numeric', description: 'Mini-IPIP Openness to Experience subscale score.', availableFromProfile: true }
  ];

  return res.json({ success: true, variables });
});
