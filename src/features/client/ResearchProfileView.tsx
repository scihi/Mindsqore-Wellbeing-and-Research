import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User as UserIcon,
  GraduationCap,
  Briefcase,
  Globe,
  Heart,
  Activity,
  Sliders,
  CheckCircle,
  AlertCircle,
  Shield,
  History as HistoryIcon,
  Save,
  Check,
  ChevronRight,
  ClipboardList,
  Lock,
  Sparkles,
  Info,
  Calendar,
  Layers,
  BarChart2,
  X,
  FileText,
  Play
} from 'lucide-react';
import { SafetyCrisisNotice, isSafetyItemTriggered } from '../../components/common/SafetyCrisisNotice';
import {
  ResearchProfile,
  ProfileCompletionMetrics,
  ProfileAssessmentConfig,
  ParticipantProfileAssessmentRecord,
  ProfileHistoryEntry,
  ProfileSharingConsent
} from '../../types/researchProfile';
import { PROFILE_ASSESSMENT_CATALOG, ProfileAssessmentDefinition } from '../../services/profileAssessmentCatalog';
import { calculateAgeFromDOB, calculateResearchProfileCompletion } from '../../services/profileCompletionEngine';

interface ResearchProfileViewProps {
  currentUser: any;
  triggerNotification?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function ResearchProfileView({ currentUser, triggerNotification }: ResearchProfileViewProps) {
  const [profile, setProfile] = useState<ResearchProfile | null>(null);
  const [metrics, setMetrics] = useState<ProfileCompletionMetrics | null>(null);
  const [configs, setConfigs] = useState<ProfileAssessmentConfig[]>([]);
  const [completedAssessments, setCompletedAssessments] = useState<ParticipantProfileAssessmentRecord[]>([]);
  const [history, setHistory] = useState<ProfileHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'profile' | 'assessments' | 'history'>('profile');
  const [activeSubSection, setActiveSubSection] = useState<'basic' | 'education' | 'occupation' | 'demographics' | 'lifestyle' | 'medical' | 'preferences'>('basic');

  // Assessment Runner Modal State
  const [activeAssessmentRunner, setActiveAssessmentRunner] = useState<ProfileAssessmentDefinition | null>(null);
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, number>>({});
  const [submittingAssessment, setSubmittingAssessment] = useState(false);

  const createDefaultProfile = (user: any): ResearchProfile => {
    return {
      participantId: user?.id || 'demo-participant-1',
      basicInfo: {
        username: user?.username || user?.email || 'participant',
        firstName: user?.name ? user.name.split(' ')[0] : 'Demo',
        lastName: user?.name && user.name.split(' ').length > 1 ? user.name.split(' ').slice(1).join(' ') : 'Participant',
        preferredName: '',
        dob: '1995-06-15',
        age: 31,
        biologicalSex: 'male',
        gender: 'Male',
        primaryLanguage: 'English',
        nationality: 'United States',
        email: user?.email || 'participant@mindsqore.org',
        phoneNumber: ''
      },
      education: {
        highestQualification: "Bachelor's Degree",
        currentQualification: "Bachelor's Degree",
        institution: 'Stanford University',
        fieldOfStudy: 'Cognitive Science',
        currentStudentStatus: 'Not a Student'
      },
      occupation: {
        employmentStatus: 'Employed Full-time',
        occupation: 'Researcher / Analyst',
        industry: 'Biotechnology & Health',
        yearsOfExperience: 5
      },
      demographics: {
        country: 'United States',
        state: 'California',
        city: 'San Francisco',
        urbanRural: 'Urban',
        maritalStatus: 'Single',
        householdSize: 2
      },
      lifestyle: {
        smoking: 'Never',
        alcohol: 'Socially',
        exerciseFrequency: '3-4 times/week',
        averageSleepHours: 7.5,
        screenTimeHours: 6
      },
      medical: {
        psychologicalDiagnoses: [],
        neurologicalDiagnoses: [],
        currentMedications: [],
        visionStatus: 'Normal / Corrected',
        hearingStatus: 'Normal / Corrected'
      },
      researchPreferences: {
        preferredStudyTypes: ['Online Questionnaire', 'Cognitive Task', 'Longitudinal Survey'],
        preferredLanguages: ['English'],
        notificationPreferences: ['Email', 'In-App'],
        participationFrequency: 'Weekly',
        compensationPreference: 'Gift Cards'
      },
      verification: {
        emailVerified: true,
        phoneVerified: false,
        identityVerified: true
      },
      sharingConsent: 'Ask Every Study',
      participationStats: {
        studiesJoined: 4,
        studiesCompleted: 3,
        assessmentsCompleted: 1,
        completionRate: 75,
        lastParticipationDate: new Date().toISOString(),
        accountCreatedDate: user?.createdAt || new Date().toISOString()
      },
      createdAt: user?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  };

  useEffect(() => {
    fetchProfileData();
  }, [currentUser?.id]);

  const fetchProfileData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('ms_session_token') || '';
      const res = await fetch('/api/research/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.profile) {
        setProfile(data.profile);
        setMetrics(data.metrics);
        setConfigs(data.assessmentConfigs || []);
        setCompletedAssessments(data.completedAssessments || []);
        setHistory(data.history || []);
      } else {
        const def = createDefaultProfile(currentUser);
        setProfile(def);
        const defMetrics = calculateResearchProfileCompletion(def, [], []);
        setMetrics(defMetrics);
      }
    } catch (err: any) {
      const def = createDefaultProfile(currentUser);
      setProfile(def);
      const defMetrics = calculateResearchProfileCompletion(def, [], []);
      setMetrics(defMetrics);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('ms_session_token') || '';
      const res = await fetch('/api/research/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(profile)
      });
      const data = await res.json();
      if (data.success) {
        setProfile(data.profile);
        setMetrics(data.metrics);
        setHistory(data.history || []);
        triggerNotification?.("Research Profile updated successfully!", "success");
      } else {
        triggerNotification?.(data.error || "Failed to update profile", "error");
      }
    } catch (err: any) {
      triggerNotification?.("Error saving profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleConsentChange = async (consent: ProfileSharingConsent) => {
    if (!profile) return;
    setProfile(prev => prev ? { ...prev, sharingConsent: consent } : null);
    try {
      const token = localStorage.getItem('ms_session_token') || '';
      await fetch('/api/research/profile/consent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ sharingConsent: consent })
      });
      triggerNotification?.(`Profile sharing consent set to "${consent}"`, "info");
    } catch (e) {}
  };

  const startAssessment = (assessmentId: string) => {
    const catalogItem = PROFILE_ASSESSMENT_CATALOG.find(a => a.id === assessmentId);
    if (!catalogItem) {
      triggerNotification?.("Assessment definition not found", "error");
      return;
    }
    setActiveAssessmentRunner(catalogItem);
    setAssessmentAnswers({});
  };

  const handleSubmitAssessment = async () => {
    if (!activeAssessmentRunner) return;

    // Check if all questions answered
    const missing = activeAssessmentRunner.questions.some(q => assessmentAnswers[q.id] === undefined);
    if (missing) {
      triggerNotification?.("Please answer all questions before submitting.", "error");
      return;
    }

    setSubmittingAssessment(true);
    try {
      const token = localStorage.getItem('ms_session_token') || '';
      const res = await fetch(`/api/research/profile/assessments/${activeAssessmentRunner.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ answers: assessmentAnswers })
      });
      const data = await res.json();
      if (data.success) {
        triggerNotification?.(`Completed ${activeAssessmentRunner.abbreviation} assessment! Score: ${data.record.score}`, "success");
        setActiveAssessmentRunner(null);
        fetchProfileData();
      } else {
        triggerNotification?.(data.error || "Failed to submit assessment", "error");
      }
    } catch (err: any) {
      triggerNotification?.("Error submitting assessment", "error");
    } finally {
      setSubmittingAssessment(false);
    }
  };

  const updateNestedField = (section: keyof ResearchProfile, field: string, value: any) => {
    setProfile(prev => {
      if (!prev) return null;
      const currentSection = (prev[section] as any) || {};
      const updatedSection = { ...currentSection, [field]: value };

      // Calculate age if DOB changes
      if (section === 'basicInfo' && field === 'dob') {
        updatedSection.age = calculateAgeFromDOB(value);
      }

      return {
        ...prev,
        [section]: updatedSection
      };
    });
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 text-sm font-medium">Loading Research Profile & Longitudinal Data...</p>
      </div>
    );
  }

  if (!profile) {
    const def = createDefaultProfile(currentUser);
    setProfile(def);
  }

  const activeProfile = profile || createDefaultProfile(currentUser);
  const calculatedAge = activeProfile.basicInfo?.dob ? calculateAgeFromDOB(activeProfile.basicInfo.dob) : null;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* HEADER HERO CARD */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-white/10 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#38bdf8_1.5px,transparent_1.5px)] [background-size:24px_24px] opacity-10 pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 bg-sky-500/10 border border-sky-400/30 text-sky-300 font-bold text-[10px] uppercase tracking-wider rounded-full flex items-center gap-1.5">
                <Shield className="w-3 h-3 text-sky-400" />
                MindSqore Longitudinal Research Identity
              </span>
              <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                metrics?.status === 'Fully Complete' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                metrics?.status === 'Research Ready' ? 'bg-sky-500/20 text-sky-300 border-sky-500/30' :
                metrics?.status === 'Basic' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' :
                'bg-rose-500/20 text-rose-300 border-rose-500/30'
              }`}>
                {metrics?.status || 'Incomplete'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Research Profile
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Maintain your code-defined participant research identity. Completed profile variables and standardized psychological assessments automatically populate study requests to streamline research participation.
            </p>
          </div>

          {/* COMPLETENESS PROGRESS BADGE */}
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-5 min-w-[280px] space-y-3 shrink-0">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-200">Profile Completeness</span>
              <span className="font-mono font-extrabold text-sky-400 text-base">{metrics?.completionPercentage || 0}%</span>
            </div>

            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-sky-400 via-indigo-400 to-emerald-400"
                initial={{ width: 0 }}
                animate={{ width: `${metrics?.completionPercentage || 0}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>

            <div className="text-[11px] text-slate-300 font-sans flex items-center justify-between pt-1">
              <span>Required Fields Completed</span>
              <span className="font-mono">{metrics?.missingRequiredFields.length === 0 ? 'All Set ✔' : `${metrics?.missingRequiredFields.length} missing`}</span>
            </div>
          </div>
        </div>
      </div>

      {/* CALLOUT BANNER FOR MISSING FIELDS */}
      {metrics && metrics.missingRequiredFields.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-start gap-3 text-amber-900 text-xs">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="font-bold text-amber-950 block">Complete your profile to unlock full research study eligibility</strong>
            <p className="text-amber-800/90 leading-relaxed">
              Missing information: {metrics.missingRequiredFields.slice(0, 4).map(f => `${f.section} (${f.field})`).join(', ')}
              {metrics.missingRequiredFields.length > 4 && ` and ${metrics.missingRequiredFields.length - 4} more.`}
            </p>
          </div>
        </div>
      )}

      {/* TOP LEVEL NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 gap-2">
        {[
          { id: 'profile', label: 'Participant Profile Data', icon: UserIcon },
          { id: 'assessments', label: 'Profile Assessments (PHQ-9, GAD-7, Big 5)', icon: ClipboardList, count: completedAssessments.length },
          { id: 'history', label: 'Audit Trail & Change History', icon: HistoryIcon, count: history.length }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-3 text-xs font-bold transition-all rounded-t-xl cursor-pointer ${
                activeTab === tab.id
                  ? 'text-sky-600 bg-white border border-slate-200 border-b-white -mb-px shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600 font-mono">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PROFILE DATA EDITOR & SECTIONS */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* LEFT SIDEBAR: PROFILE SECTIONS NAV */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">Profile Sections</h3>
            <div className="space-y-1 bg-white border border-slate-200 rounded-2xl p-2 shadow-sm">
              {[
                { id: 'basic', label: 'Basic Information', icon: UserIcon, pct: metrics?.sectionCompletion.basicInfo },
                { id: 'education', label: 'Education', icon: GraduationCap, pct: metrics?.sectionCompletion.education },
                { id: 'occupation', label: 'Occupation', icon: Briefcase, pct: metrics?.sectionCompletion.occupation },
                { id: 'demographics', label: 'Demographics', icon: Globe, pct: metrics?.sectionCompletion.demographics },
                { id: 'lifestyle', label: 'Lifestyle', icon: Activity, pct: metrics?.sectionCompletion.lifestyle },
                { id: 'medical', label: 'Medical Information', icon: Heart, pct: metrics?.sectionCompletion.medical },
                { id: 'preferences', label: 'Research Preferences', icon: Sliders, pct: metrics?.sectionCompletion.preferences }
              ].map(sec => {
                const Icon = sec.icon;
                return (
                  <button
                    key={sec.id}
                    onClick={() => setActiveSubSection(sec.id as any)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      activeSubSection === sec.id
                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                      <span>{sec.label}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 font-medium">{sec.pct || 0}%</span>
                  </button>
                );
              })}
            </div>

            {/* PRIVACY & CONSENT CONTROL CARD */}
            <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3 border border-slate-800 shadow-sm">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-sky-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider">Research Sharing Consent</h4>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Control how study researchers access your profile variables.
              </p>

              <select
                value={profile.sharingConsent || 'Ask Every Study'}
                onChange={(e) => handleConsentChange(e.target.value as ProfileSharingConsent)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-medium focus:ring-2 focus:ring-sky-500 cursor-pointer"
              >
                <option value="Always Share">Always Share Profile Variables</option>
                <option value="Ask Every Study">Ask Every Study Before Sharing</option>
                <option value="Never Share">Never Share Profile Data</option>
              </select>
            </div>
          </div>

          {/* RIGHT AREA: FORM EDITOR */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              {/* SECTION: BASIC INFORMATION */}
              {activeSubSection === 'basic' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <UserIcon className="w-5 h-5 text-sky-600" />
                      Basic Information
                    </h3>
                    <p className="text-slate-500 text-xs mt-0.5">Core identity parameters for normative baseline matching.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Username (Read-Only)</label>
                      <input
                        type="text"
                        disabled
                        value={profile.basicInfo?.username || ''}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Email Address (Read-Only)</label>
                      <input
                        type="text"
                        disabled
                        value={profile.basicInfo?.email || ''}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">First Name</label>
                      <input
                        type="text"
                        value={profile.basicInfo?.firstName || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'firstName', e.target.value)}
                        placeholder="John"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Last Name</label>
                      <input
                        type="text"
                        value={profile.basicInfo?.lastName || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'lastName', e.target.value)}
                        placeholder="Doe"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Preferred Name</label>
                      <input
                        type="text"
                        value={profile.basicInfo?.preferredName || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'preferredName', e.target.value)}
                        placeholder="Johnny"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Date of Birth (YYYY-MM-DD)</label>
                      <input
                        type="date"
                        value={profile.basicInfo?.dob || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'dob', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Age (Calculated Automatically)</label>
                      <div className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 font-bold font-mono">
                        {calculatedAge !== null ? `${calculatedAge} years old` : 'Enter DOB above to calculate'}
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Biological Sex</label>
                      <select
                        value={profile.basicInfo?.biologicalSex || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'biologicalSex', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="intersex">Intersex</option>
                        <option value="prefer_not_to_say">Prefer Not to Say</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Gender Identity (Optional)</label>
                      <input
                        type="text"
                        value={profile.basicInfo?.gender || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'gender', e.target.value)}
                        placeholder="Non-binary / Woman / Man / Self-describe"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Primary Language</label>
                      <input
                        type="text"
                        value={profile.basicInfo?.primaryLanguage || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'primaryLanguage', e.target.value)}
                        placeholder="English"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Nationality</label>
                      <input
                        type="text"
                        value={profile.basicInfo?.nationality || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'nationality', e.target.value)}
                        placeholder="American / Indian / British / etc."
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Phone Number</label>
                      <input
                        type="text"
                        value={profile.basicInfo?.phoneNumber || ''}
                        onChange={(e) => updateNestedField('basicInfo', 'phoneNumber', e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: EDUCATION */}
              {activeSubSection === 'education' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 text-sky-600" />
                      Education Background
                    </h3>
                    <p className="text-slate-500 text-xs mt-0.5">Academic qualifications and field of study.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Highest Qualification</label>
                      <select
                        value={profile.education?.highestQualification || ''}
                        onChange={(e) => updateNestedField('education', 'highestQualification', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="High School / GED">High School / GED</option>
                        <option value="Vocational / Technical">Vocational / Technical</option>
                        <option value="Bachelor's Degree">Bachelor's Degree</option>
                        <option value="Master's Degree">Master's Degree</option>
                        <option value="Doctorate / PhD">Doctorate / PhD</option>
                        <option value="Professional (MD, JD, etc.)">Professional (MD, JD, etc.)</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Current Student Status</label>
                      <select
                        value={profile.education?.currentStudentStatus || ''}
                        onChange={(e) => updateNestedField('education', 'currentStudentStatus', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Full-time Student">Full-time Student</option>
                        <option value="Part-time Student">Part-time Student</option>
                        <option value="Not a Student">Not a Student</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Institution</label>
                      <input
                        type="text"
                        value={profile.education?.institution || ''}
                        onChange={(e) => updateNestedField('education', 'institution', e.target.value)}
                        placeholder="e.g. Stanford University"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Field of Study</label>
                      <input
                        type="text"
                        value={profile.education?.fieldOfStudy || ''}
                        onChange={(e) => updateNestedField('education', 'fieldOfStudy', e.target.value)}
                        placeholder="e.g. Psychology, Computer Science"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: OCCUPATION */}
              {activeSubSection === 'occupation' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-sky-600" />
                      Occupation & Work Experience
                    </h3>
                    <p className="text-slate-500 text-xs mt-0.5">Professional employment status and sector experience.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Employment Status</label>
                      <select
                        value={profile.occupation?.employmentStatus || ''}
                        onChange={(e) => updateNestedField('occupation', 'employmentStatus', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Employed Full-time">Employed Full-time</option>
                        <option value="Employed Part-time">Employed Part-time</option>
                        <option value="Self-employed">Self-employed</option>
                        <option value="Unemployed">Unemployed</option>
                        <option value="Student">Student</option>
                        <option value="Retired">Retired</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Occupation Title</label>
                      <input
                        type="text"
                        value={profile.occupation?.occupation || ''}
                        onChange={(e) => updateNestedField('occupation', 'occupation', e.target.value)}
                        placeholder="Software Engineer / Teacher / Student"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Industry Sector</label>
                      <input
                        type="text"
                        value={profile.occupation?.industry || ''}
                        onChange={(e) => updateNestedField('occupation', 'industry', e.target.value)}
                        placeholder="Information Technology / Healthcare / Education"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Years of Experience</label>
                      <input
                        type="number"
                        min="0"
                        max="60"
                        value={profile.occupation?.yearsOfExperience ?? ''}
                        onChange={(e) => updateNestedField('occupation', 'yearsOfExperience', e.target.value ? Number(e.target.value) : null)}
                        placeholder="e.g. 5"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: DEMOGRAPHICS */}
              {activeSubSection === 'demographics' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Globe className="w-5 h-5 text-sky-600" />
                      Demographic & Regional Settings
                    </h3>
                    <p className="text-slate-500 text-xs mt-0.5">Geographic location and household composition.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Country</label>
                      <input
                        type="text"
                        value={profile.demographics?.country || ''}
                        onChange={(e) => updateNestedField('demographics', 'country', e.target.value)}
                        placeholder="United States / India / United Kingdom"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">State / Province</label>
                      <input
                        type="text"
                        value={profile.demographics?.state || ''}
                        onChange={(e) => updateNestedField('demographics', 'state', e.target.value)}
                        placeholder="California / Karnataka"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">City</label>
                      <input
                        type="text"
                        value={profile.demographics?.city || ''}
                        onChange={(e) => updateNestedField('demographics', 'city', e.target.value)}
                        placeholder="San Francisco / Bengaluru"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Urban / Rural Setting</label>
                      <select
                        value={profile.demographics?.urbanRural || ''}
                        onChange={(e) => updateNestedField('demographics', 'urbanRural', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Urban">Urban</option>
                        <option value="Suburban">Suburban</option>
                        <option value="Rural">Rural</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Marital Status</label>
                      <select
                        value={profile.demographics?.maritalStatus || ''}
                        onChange={(e) => updateNestedField('demographics', 'maritalStatus', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="Civil Partnership">Civil Partnership</option>
                        <option value="Divorced">Divorced</option>
                        <option value="Widowed">Widowed</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Household Size</label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={profile.demographics?.householdSize ?? ''}
                        onChange={(e) => updateNestedField('demographics', 'householdSize', e.target.value ? Number(e.target.value) : null)}
                        placeholder="e.g. 3"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: LIFESTYLE */}
              {activeSubSection === 'lifestyle' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-sky-600" />
                      Lifestyle & Health Habits
                    </h3>
                    <p className="text-slate-500 text-xs mt-0.5">Daily health habits and behavioral patterns.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Smoking Habits</label>
                      <select
                        value={profile.lifestyle?.smoking || ''}
                        onChange={(e) => updateNestedField('lifestyle', 'smoking', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Never">Never</option>
                        <option value="Former">Former</option>
                        <option value="Occasional">Occasional</option>
                        <option value="Daily">Daily</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Alcohol Consumption</label>
                      <select
                        value={profile.lifestyle?.alcohol || ''}
                        onChange={(e) => updateNestedField('lifestyle', 'alcohol', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Never">Never</option>
                        <option value="Rarely">Rarely</option>
                        <option value="Socially">Socially</option>
                        <option value="Frequently">Frequently</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Exercise Frequency</label>
                      <select
                        value={profile.lifestyle?.exerciseFrequency || ''}
                        onChange={(e) => updateNestedField('lifestyle', 'exerciseFrequency', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="None">None</option>
                        <option value="1-2 times/week">1-2 times/week</option>
                        <option value="3-4 times/week">3-4 times/week</option>
                        <option value="5+ times/week">5+ times/week</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Average Nocturnal Sleep (Hours)</label>
                      <input
                        type="number"
                        min="1"
                        max="16"
                        step="0.5"
                        value={profile.lifestyle?.averageSleepHours ?? ''}
                        onChange={(e) => updateNestedField('lifestyle', 'averageSleepHours', e.target.value ? Number(e.target.value) : null)}
                        placeholder="e.g. 7.5"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Daily Screen Time (Hours)</label>
                      <input
                        type="number"
                        min="0"
                        max="24"
                        step="0.5"
                        value={profile.lifestyle?.screenTimeHours ?? ''}
                        onChange={(e) => updateNestedField('lifestyle', 'screenTimeHours', e.target.value ? Number(e.target.value) : null)}
                        placeholder="e.g. 6.0"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: MEDICAL INFORMATION */}
              {activeSubSection === 'medical' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Heart className="w-5 h-5 text-sky-600" />
                      Medical & Sensory Profile
                    </h3>
                    <p className="text-slate-500 text-xs mt-0.5">Sensory capabilities and clinical history context (Extensible architecture).</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Vision Status</label>
                      <select
                        value={profile.medical?.visionStatus || ''}
                        onChange={(e) => updateNestedField('medical', 'visionStatus', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Normal / Corrected">Normal / Corrected</option>
                        <option value="Impaired">Impaired</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Hearing Status</label>
                      <select
                        value={profile.medical?.hearingStatus || ''}
                        onChange={(e) => updateNestedField('medical', 'hearingStatus', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Normal / Corrected">Normal / Corrected</option>
                        <option value="Impaired">Impaired</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-slate-700 font-bold mb-1">Current Medications (Comma Separated)</label>
                      <input
                        type="text"
                        value={Array.isArray(profile.medical?.currentMedications) ? profile.medical.currentMedications.join(', ') : ''}
                        onChange={(e) => updateNestedField('medical', 'currentMedications', e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
                        placeholder="e.g. Multivitamin, Sertraline (None if empty)"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: RESEARCH PREFERENCES */}
              {activeSubSection === 'preferences' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-sky-600" />
                      Research Preferences
                    </h3>
                    <p className="text-slate-500 text-xs mt-0.5">Participation preferences and notification settings.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Participation Frequency</label>
                      <select
                        value={profile.researchPreferences?.participationFrequency || ''}
                        onChange={(e) => updateNestedField('researchPreferences', 'participationFrequency', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Bi-weekly">Bi-weekly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="As Needed">As Needed</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Compensation Preference</label>
                      <select
                        value={profile.researchPreferences?.compensationPreference || ''}
                        onChange={(e) => updateNestedField('researchPreferences', 'compensationPreference', e.target.value)}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 font-medium focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">-- Select --</option>
                        <option value="Gift Cards">Gift Cards</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Charity Donation">Charity Donation</option>
                        <option value="Volunteer / None">Volunteer / None</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* SAVE BUTTON BAR */}
              <div className="border-t border-slate-100 pt-5 flex justify-between items-center flex-wrap gap-4">
                <span className="text-[11px] text-slate-400 font-mono">
                  Last Profile Update: {profile.updatedAt ? new Date(profile.updatedAt).toLocaleString() : 'Not updated yet'}
                </span>

                <button
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-sky-600 text-white font-bold text-xs rounded-xl shadow transition cursor-pointer flex items-center gap-2"
                >
                  {saving ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Save Research Profile</span>
                </button>
              </div>
            </div>

            {/* READ-ONLY PARTICIPATION STATS CARD */}
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-indigo-500" />
                Participation Statistics (Read-Only)
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 text-center">
                  <span className="block text-2xl font-black font-mono text-slate-900">{profile.participationStats?.studiesJoined || 0}</span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Studies Joined</span>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 text-center">
                  <span className="block text-2xl font-black font-mono text-emerald-600">{profile.participationStats?.studiesCompleted || 0}</span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Studies Completed</span>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 text-center">
                  <span className="block text-2xl font-black font-mono text-sky-600">{profile.participationStats?.assessmentsCompleted || 0}</span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Assessments Completed</span>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-4 text-center">
                  <span className="block text-2xl font-black font-mono text-indigo-600">{profile.participationStats?.completionRate || 100}%</span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">Completion Rate</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROFILE ASSESSMENTS (PHQ-9, GAD-7, WHO-5, BIG FIVE) */}
      {activeTab === 'assessments' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">Standardized Profile Assessments</h3>
              <p className="text-slate-500 text-xs mt-0.5">Admin-controlled psychological tools that update your longitudinal profile identity.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {configs.filter(c => c.status !== 'hidden' && c.status !== 'archived').map(cfg => {
              const catalogItem = PROFILE_ASSESSMENT_CATALOG.find(a => a.id === cfg.id);
              if (!catalogItem) return null;

              const completedRecord = completedAssessments.find(a => a.assessmentId === cfg.id);

              return (
                <div key={cfg.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-4 relative overflow-hidden group">
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 font-extrabold text-[10px] uppercase tracking-wider rounded-lg">
                        {cfg.abbreviation}
                      </span>

                      {completedRecord ? (
                        <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px] rounded-full flex items-center gap-1">
                          <Check className="w-3 h-3" />
                          Completed
                        </span>
                      ) : cfg.status === 'required' ? (
                        <span className="px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-700 font-bold text-[10px] rounded-full">
                          Required for Profile
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-600 font-bold text-[10px] rounded-full">
                          Recommended
                        </span>
                      )}
                    </div>

                    <h4 className="text-lg font-bold text-slate-900 tracking-tight leading-snug">
                      {cfg.title}
                    </h4>
                    <p className="text-slate-500 text-xs leading-relaxed">
                      {cfg.description}
                    </p>

                    {completedRecord && (
                      <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-xs space-y-1">
                        <div className="flex justify-between text-slate-600">
                          <span>Latest Score:</span>
                          <strong className="font-mono text-slate-900 font-extrabold">{completedRecord.score}</strong>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Diagnostic Band:</span>
                          <strong className="text-sky-700 font-bold">{completedRecord.resultBand}</strong>
                        </div>
                        <div className="text-[10px] text-slate-400 font-sans pt-1">
                          Completed: {new Date(completedRecord.completedAt).toLocaleDateString()}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <button
                      onClick={() => startAssessment(cfg.id)}
                      className="w-full py-2.5 bg-slate-900 hover:bg-sky-600 text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <span>{completedRecord ? 'Retake Assessment' : 'Launch Assessment'}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PROFILE HISTORY & AUDIT TRAIL */}
      {activeTab === 'history' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight">Audit Trail & Profile Change History</h3>
            <p className="text-slate-500 text-xs mt-0.5">Immutable record of modifications to your research profile fields.</p>
          </div>

          {history.length > 0 ? (
            <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 text-[10px] uppercase font-extrabold tracking-wider">
                    <th className="px-6 py-3.5">Field Changed</th>
                    <th className="px-6 py-3.5">Previous Value</th>
                    <th className="px-6 py-3.5">New Value</th>
                    <th className="px-6 py-3.5">Updated By</th>
                    <th className="px-6 py-3.5 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {history.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {item.fieldName}
                      </td>
                      <td className="px-6 py-4 font-mono text-slate-400">
                        {item.previousValue || '--'}
                      </td>
                      <td className="px-6 py-4 font-mono text-sky-700 font-bold">
                        {item.newValue || '--'}
                      </td>
                      <td className="px-6 py-4 text-slate-600 font-medium">
                        {item.updatedBy}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-400 font-mono text-[11px]">
                        {new Date(item.timestamp).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-16 text-center border border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
              <HistoryIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="font-bold text-slate-700 text-sm">No Profile History Recorded Yet</h4>
              <p className="text-slate-400 text-xs mt-1">Modifications made to your research profile will be recorded here for transparency.</p>
            </div>
          )}
        </div>
      )}

      {/* INTERACTIVE PROFILE ASSESSMENT RUNNER MODAL */}
      <AnimatePresence>
        {activeAssessmentRunner && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 my-8"
            >
              <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                <div>
                  <span className="px-2.5 py-0.5 bg-sky-50 text-sky-700 font-bold text-[10px] uppercase tracking-wider rounded-md">
                    {activeAssessmentRunner.abbreviation}
                  </span>
                  <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                    {activeAssessmentRunner.title}
                  </h3>
                  <p className="text-slate-500 text-xs mt-1">
                    {activeAssessmentRunner.description}
                  </p>
                </div>

                <button
                  onClick={() => setActiveAssessmentRunner(null)}
                  className="p-2 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* QUESTIONS LIST */}
              <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
                {activeAssessmentRunner.questions.map((q, idx) => (
                  <div key={q.id} className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-3">
                    <p className="text-xs font-bold text-slate-900">
                      {idx + 1}. {q.text}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt) => {
                        const isSelected = assessmentAnswers[q.id] === opt.score;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setAssessmentAnswers(prev => ({ ...prev, [q.id]: opt.score }))}
                            className={`p-3 rounded-xl border text-left text-xs font-semibold transition cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? 'bg-sky-600 text-white border-sky-600 shadow'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-sky-300'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    {isSafetyItemTriggered(q, assessmentAnswers[q.id]) && (
                      <SafetyCrisisNotice />
                    )}
                  </div>
                ))}
              </div>

              {/* MODAL FOOTER ACTIONS */}
              <div className="border-t border-slate-100 pt-4 flex justify-between items-center">
                <span className="text-xs text-slate-500 font-medium">
                  {Object.keys(assessmentAnswers).length} of {activeAssessmentRunner.questions.length} answered
                </span>

                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveAssessmentRunner(null)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={handleSubmitAssessment}
                    disabled={submittingAssessment}
                    className="px-6 py-2 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition shadow cursor-pointer flex items-center gap-2"
                  >
                    {submittingAssessment ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                    <span>Submit Assessment</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
