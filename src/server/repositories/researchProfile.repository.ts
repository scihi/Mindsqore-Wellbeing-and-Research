import { DatabaseAdapter } from '../db/adapter.ts';
import {
  ResearchProfile,
  ProfileHistoryEntry,
  ProfileAssessmentConfig,
  ParticipantProfileAssessmentRecord,
  BasicInformation,
  EducationInformation,
  OccupationInformation,
  DemographicsInformation,
  LifestyleInformation,
  MedicalInformation,
  ResearchPreferences,
  VerificationStatus,
  ParticipationStatistics
} from '../../types/researchProfile.ts';
import { safeParse } from '../../services/serverUtils.ts';
import { PROFILE_ASSESSMENT_CATALOG } from '../../services/profileAssessmentCatalog.ts';

export function initResearchProfileTables() {
  try {
    DatabaseAdapter.exec(`
      CREATE TABLE IF NOT EXISTS research_profiles (
        participant_id TEXT PRIMARY KEY,
        basic_info TEXT,
        education TEXT,
        occupation TEXT,
        demographics TEXT,
        lifestyle TEXT,
        medical TEXT,
        research_preferences TEXT,
        verification TEXT,
        participation_stats TEXT,
        sharing_consent TEXT DEFAULT 'Ask Every Study',
        created_at TEXT,
        updated_at TEXT
      );

      CREATE TABLE IF NOT EXISTS research_profile_history (
        id TEXT PRIMARY KEY,
        participant_id TEXT,
        field_name TEXT,
        previous_value TEXT,
        new_value TEXT,
        updated_by TEXT,
        timestamp TEXT
      );

      CREATE TABLE IF NOT EXISTS profile_assessment_configs (
        id TEXT PRIMARY KEY,
        title TEXT,
        abbreviation TEXT,
        description TEXT,
        status TEXT DEFAULT 'published',
        display_order INTEGER DEFAULT 0,
        reassessment_interval_days INTEGER DEFAULT 30,
        updated_at TEXT
      );

      CREATE TABLE IF NOT EXISTS participant_profile_assessments (
        id TEXT PRIMARY KEY,
        participant_id TEXT,
        assessment_id TEXT,
        score REAL,
        result_band TEXT,
        details TEXT,
        completed_at TEXT
      );
    `);

    // Seed profile assessment configs from catalog if not already present
    PROFILE_ASSESSMENT_CATALOG.forEach((item, index) => {
      const existing = DatabaseAdapter.get("SELECT id FROM profile_assessment_configs WHERE id = ?", item.id) as any;
      if (!existing) {
        DatabaseAdapter.run(`
          INSERT INTO profile_assessment_configs (id, title, abbreviation, description, status, display_order, reassessment_interval_days, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, item.id, item.title, item.abbreviation, item.description, 'published', index + 1, 30, new Date().toISOString());
      }
    });

  } catch (err: any) {
    console.warn("Research Profile Tables Initialization Warning:", err?.message || err);
  }
}

export const ResearchProfileRepository = {
  getProfile: (participantId: string): ResearchProfile | null => {
    initResearchProfileTables();
    const row = DatabaseAdapter.get("SELECT * FROM research_profiles WHERE participant_id = ?", participantId) as any;
    if (!row) return null;

    return {
      participantId: row.participant_id,
      basicInfo: safeParse(row.basic_info, {} as BasicInformation),
      education: safeParse(row.education, {} as EducationInformation),
      occupation: safeParse(row.occupation, {} as OccupationInformation),
      demographics: safeParse(row.demographics, {} as DemographicsInformation),
      lifestyle: safeParse(row.lifestyle, {} as LifestyleInformation),
      medical: safeParse(row.medical, {} as MedicalInformation),
      researchPreferences: safeParse(row.research_preferences, {} as ResearchPreferences),
      verification: safeParse(row.verification, {} as VerificationStatus),
      participationStats: safeParse(row.participation_stats, {} as ParticipationStatistics),
      sharingConsent: row.sharing_consent || 'Ask Every Study',
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  },

  upsertProfile: (participantId: string, profile: Partial<ResearchProfile>): ResearchProfile => {
    initResearchProfileTables();
    const existing = ResearchProfileRepository.getProfile(participantId);
    const now = new Date().toISOString();

    const merged: ResearchProfile = {
      participantId,
      basicInfo: { ...(existing?.basicInfo || {}), ...(profile.basicInfo || {}) } as BasicInformation,
      education: { ...(existing?.education || {}), ...(profile.education || {}) } as EducationInformation,
      occupation: { ...(existing?.occupation || {}), ...(profile.occupation || {}) } as OccupationInformation,
      demographics: { ...(existing?.demographics || {}), ...(profile.demographics || {}) } as DemographicsInformation,
      lifestyle: { ...(existing?.lifestyle || {}), ...(profile.lifestyle || {}) } as LifestyleInformation,
      medical: { ...(existing?.medical || {}), ...(profile.medical || {}) } as MedicalInformation,
      researchPreferences: { ...(existing?.researchPreferences || {}), ...(profile.researchPreferences || {}) } as ResearchPreferences,
      verification: { ...(existing?.verification || { emailVerified: true, phoneVerified: false, identityVerified: false }), ...(profile.verification || {}) } as VerificationStatus,
      participationStats: { ...(existing?.participationStats || { studiesJoined: 0, studiesCompleted: 0, assessmentsCompleted: 0, completionRate: 0, lastParticipationDate: null, accountCreatedDate: now }), ...(profile.participationStats || {}) } as ParticipationStatistics,
      sharingConsent: profile.sharingConsent || existing?.sharingConsent || 'Ask Every Study',
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };

    if (existing) {
      DatabaseAdapter.run(`
        UPDATE research_profiles
        SET basic_info = ?, education = ?, occupation = ?, demographics = ?, lifestyle = ?, medical = ?, research_preferences = ?, verification = ?, participation_stats = ?, sharing_consent = ?, updated_at = ?
        WHERE participant_id = ?
      `,
        JSON.stringify(merged.basicInfo),
        JSON.stringify(merged.education),
        JSON.stringify(merged.occupation),
        JSON.stringify(merged.demographics),
        JSON.stringify(merged.lifestyle),
        JSON.stringify(merged.medical),
        JSON.stringify(merged.researchPreferences),
        JSON.stringify(merged.verification),
        JSON.stringify(merged.participationStats),
        merged.sharingConsent,
        merged.updatedAt,
        participantId
      );
    } else {
      DatabaseAdapter.run(`
        INSERT INTO research_profiles (participant_id, basic_info, education, occupation, demographics, lifestyle, medical, research_preferences, verification, participation_stats, sharing_consent, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        participantId,
        JSON.stringify(merged.basicInfo),
        JSON.stringify(merged.education),
        JSON.stringify(merged.occupation),
        JSON.stringify(merged.demographics),
        JSON.stringify(merged.lifestyle),
        JSON.stringify(merged.medical),
        JSON.stringify(merged.researchPreferences),
        JSON.stringify(merged.verification),
        JSON.stringify(merged.participationStats),
        merged.sharingConsent,
        merged.createdAt,
        merged.updatedAt
      );
    }

    return merged;
  },

  addHistoryEntry: (participantId: string, fieldName: string, previousValue: string, newValue: string, updatedBy: string) => {
    initResearchProfileTables();
    const id = "hist-" + Math.random().toString(36).substring(2, 10);
    const timestamp = new Date().toISOString();

    DatabaseAdapter.run(`
      INSERT INTO research_profile_history (id, participant_id, field_name, previous_value, new_value, updated_by, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, id, participantId, fieldName, previousValue, newValue, updatedBy, timestamp);
  },

  getHistory: (participantId: string): ProfileHistoryEntry[] => {
    initResearchProfileTables();
    const rows = DatabaseAdapter.all("SELECT * FROM research_profile_history WHERE participant_id = ? ORDER BY timestamp DESC LIMIT 50", participantId) as any[];
    return rows.map(r => ({
      id: r.id,
      participantId: r.participant_id,
      fieldName: r.field_name,
      previousValue: r.previous_value,
      newValue: r.new_value,
      updatedBy: r.updated_by,
      timestamp: r.timestamp
    }));
  },

  getAssessmentConfigs: (): ProfileAssessmentConfig[] => {
    initResearchProfileTables();
    const rows = DatabaseAdapter.all("SELECT * FROM profile_assessment_configs ORDER BY display_order ASC") as any[];
    return rows.map(r => ({
      id: r.id,
      title: r.title,
      abbreviation: r.abbreviation,
      description: r.description,
      status: r.status,
      displayOrder: r.display_order,
      reassessmentIntervalDays: r.reassessment_interval_days,
      updatedAt: r.updated_at
    }));
  },

  upsertAssessmentConfig: (config: ProfileAssessmentConfig) => {
    initResearchProfileTables();
    const existing = DatabaseAdapter.get("SELECT id FROM profile_assessment_configs WHERE id = ?", config.id);
    const now = new Date().toISOString();

    if (existing) {
      DatabaseAdapter.run(`
        UPDATE profile_assessment_configs
        SET title = ?, abbreviation = ?, description = ?, status = ?, display_order = ?, reassessment_interval_days = ?, updated_at = ?
        WHERE id = ?
      `, config.title, config.abbreviation, config.description, config.status, config.displayOrder, config.reassessmentIntervalDays, now, config.id);
    } else {
      DatabaseAdapter.run(`
        INSERT INTO profile_assessment_configs (id, title, abbreviation, description, status, display_order, reassessment_interval_days, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, config.id, config.title, config.abbreviation, config.description, config.status, config.displayOrder, config.reassessmentIntervalDays, now);
    }
  },

  getParticipantAssessments: (participantId: string): ParticipantProfileAssessmentRecord[] => {
    initResearchProfileTables();
    const rows = DatabaseAdapter.all("SELECT * FROM participant_profile_assessments WHERE participant_id = ? ORDER BY completed_at DESC", participantId) as any[];
    return rows.map(r => ({
      id: r.id,
      participantId: r.participant_id,
      assessmentId: r.assessment_id,
      score: r.score,
      resultBand: r.result_band,
      details: safeParse(r.details, {}),
      completedAt: r.completed_at
    }));
  },

  recordParticipantAssessment: (record: ParticipantProfileAssessmentRecord) => {
    initResearchProfileTables();
    DatabaseAdapter.run(`
      INSERT INTO participant_profile_assessments (id, participant_id, assessment_id, score, result_band, details, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, record.id, record.participantId, record.assessmentId, record.score, record.resultBand, JSON.stringify(record.details || {}), record.completedAt);
  }
};
