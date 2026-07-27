import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BrainCircuit, Lock, LayoutDashboard, LogOut, ShieldAlert, Heart, BookOpen } from 'lucide-react';
import { useNavigate, useLocation, Routes, Route } from 'react-router-dom';
import { NavigationProvider, UniversalBackButton } from './components/NavigationContext';

// Import Types
import { 
  hasPortalAccess,
  Category, Questionnaire, AuditLog, SessionResult, User, 
  CompositeAssessment, CompositeAssessmentSession, CompositeVersion, SavedCompositeTestCase,
  ProfileDomain, ProfileMetricOutput, InterpretationRule,
  TestBattery, BatterySession, NormTable, CreativityRubric, BatteryVersion, SavedBatteryTestCase,
  PortalContext, ResearchWorkspace, WorkspaceMembership, ResearchProject
} from './types';
import { ReviewCase } from './features/oversight/types';
import { PublicPaperView } from './components/public/PublicPaperView';
import { PortalSelector } from './components/PortalSelector';

// Import Services & Helpers
import { calculateBatteryResults, getBatterySnapshot } from './services/batteryEngine';
import { evaluateOversightRules } from './features/oversight/oversightEngine';
import { runPortalFoundationMigration, runMilestone2Migration } from './services/migrationEngine';
import { 
  getLocalStorage, 
  saveLocalStorage, 
  INITIAL_CATEGORIES, 
  INITIAL_QUESTIONNAIRES, 
  INITIAL_AUDIT_LOGS, 
  INITIAL_SESSIONS,
  INITIAL_COMPOSITES,
  INITIAL_COMPOSITE_SESSIONS,
  INITIAL_COMPOSITE_VERSIONS,
  INITIAL_COMPOSITE_TEST_CASES,
  INITIAL_PROFILE_DOMAINS,
  INITIAL_PROFILE_METRIC_OUTPUTS,
  INITIAL_INTERPRETATION_RULES,
  INITIAL_CLIENTS,
  INITIAL_WORKSPACES,
  INITIAL_WORKSPACE_MEMBERSHIPS,
  INITIAL_SOUND_LIBRARIES,
  INITIAL_SOUNDS,
  INITIAL_JOURNAL_ENTRIES
} from './services/database';

import {
  getBatteries,
  saveBatteries,
  fetchBatteriesFromApi,
  saveBatteryToApi,
  getBatterySessions,
  saveBatterySessions,
  getNormTables,
  saveNormTables,
  getCreativityRubrics,
  saveCreativityRubrics,
  getBatteryVersions,
  saveBatteryVersions,
  getBatteryTestCases,
  saveBatteryTestCases,
  INITIAL_BATTERIES,
  INITIAL_BATTERY_NORMS,
  INITIAL_CREATIVITY_RUBRICS
} from './services/batteryEngine';

import { 
  saveUserResponseToFirestore, 
  logUserActivityToFirestore, 
  saveUserProfileToFirestore 
} from './lib/firebase';

// Import Feature Components
import { HubView } from './features/hub/HubView';
import { AssessmentWizard } from './features/assessment/AssessmentWizard';
import { AssessmentLibraryView } from './features/assessment/AssessmentLibraryView';
import { ResultsDashboard } from './features/evaluation/ResultsDashboard';
import { AdminPanel } from './features/admin/AdminPanel';
import { QuestionnaireBuilder } from './features/builder/QuestionnaireBuilder';
import { CompositeAssessmentWizard } from './features/assessment/CompositeAssessmentWizard';
import { UnifiedPersonalityResultView } from './features/evaluation/UnifiedPersonalityResultView';
import { CompositeAdminView } from './features/admin/CompositeAdminView';
import { CompositeBuilderWizard } from './features/admin/CompositeBuilderWizard';
import { AuthModal } from './components/auth/AuthModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ClientDashboard } from './features/client/ClientDashboard';
import { LegalModal } from './components/common/LegalModal';

// Import Battery Components
import { BatteryHubView } from './features/battery/BatteryHubView';
import { BatteryWizard } from './features/battery/BatteryWizard';
import { BatteryResultsView } from './features/battery/BatteryResultsView';
import { BatteryBuilderWizard } from './features/battery/BatteryBuilderWizard';
import { BatteryRaterQueue } from './features/battery/BatteryRaterQueue';

import { ResearchShell } from './features/research/ResearchShell';
import { BecomeResearcher } from './features/research/BecomeResearcher';
import { apiCall } from './services/researchBackend';
import { PublicResearchHome } from './features/research/participant/PublicResearchHome';
import { ParticipantGateway } from './features/research/participant/ParticipantGateway';




export function deriveContextFromRoute(route: string, user: User): PortalContext {
  if (route.includes('admin')) return 'control';
  if (route.includes('research')) return 'research';
  return 'client';
}

export function resolvePostLoginRoute(user: User, redirectIntent?: string | null): string {
  if (redirectIntent) {
    return redirectIntent;
  }
  if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
    return 'admin';
  }
  const portals: PortalContext[] = Array.isArray(user.portals) ? user.portals : ['client'];
  if (user.role === 'administrator' || portals.includes('control')) {
    return 'admin';
  }
  if (portals.includes('research')) {
    return 'research_hub';
  }
  return 'client_dashboard';
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Safe DB State Initialization
  const [categories] = useState<Category[]>(() => {
    const raw = getLocalStorage<Category[]>('ms_categories', INITIAL_CATEGORIES);
    const catMap = new Map(INITIAL_CATEGORIES.map(ic => [ic.id, ic]));
    const updatedRaw = raw.map(c => catMap.has(c.id) ? catMap.get(c.id)! : c);
    INITIAL_CATEGORIES.forEach(initC => {
      if (!updatedRaw.some(c => c.id === initC.id)) {
        updatedRaw.push(initC);
      }
    });
    const seen = new Set<string>();
    return updatedRaw.filter(c => {
      if (!c || !c.id || seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  });
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>(() => {
    const raw = getLocalStorage<Questionnaire[]>('ms_questionnaires', INITIAL_QUESTIONNAIRES);
    
    // Map of current built-in initial questionnaires
    const initialMap = new Map(INITIAL_QUESTIONNAIRES.map(iq => [iq.id, iq]));
    
    // Filter out removed built-in ones like q-dass21d and update built-in ones with fresh INITIAL_QUESTIONNAIRES definitions
    const updatedRaw = raw
      .filter(q => q.id !== 'q-dass21d')
      .map(q => initialMap.has(q.id) ? initialMap.get(q.id)! : q);

    INITIAL_QUESTIONNAIRES.forEach(initQ => {
      if (!updatedRaw.some(q => q.id === initQ.id)) {
        updatedRaw.push(initQ);
      }
    });

    const seen = new Set<string>();
    return updatedRaw.filter(q => {
      if (!q || !q.id || seen.has(q.id)) return false;
      seen.add(q.id);
      return true;
    });
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => 
    getLocalStorage<AuditLog[]>('ms_audit_logs', INITIAL_AUDIT_LOGS)
  );
  const [sessions, setSessions] = useState<SessionResult[]>(() => 
    getLocalStorage<SessionResult[]>('ms_sessions', INITIAL_SESSIONS)
  );
  const [currentUser, setCurrentUser] = useState<User | null>(() => 
    getLocalStorage<User | null>('ms_user', null)
  );

  // Composite states
  const [composites, setComposites] = useState<CompositeAssessment[]>(() => {
    const raw = getLocalStorage<CompositeAssessment[]>('ms_composites', INITIAL_COMPOSITES);
    const seen = new Set<string>();
    const filtered = raw.filter(c => {
      if (!c || !c.id || seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });

    return filtered.map(c => {
      let updated = false;
      const cleanComponents = c.components.filter(comp => {
        if (comp.scaleId === 'q-ext-demo' || comp.scaleId === 'q-emores-demo') {
          updated = true;
          return false;
        }
        return true;
      });

      const cleanDomains = c.domains.map(dom => {
        const cleanComponentScaleIds = dom.componentScaleIds.filter(id => {
          if (id === 'q-ext-demo' || id === 'q-emores-demo') {
            updated = true;
            return false;
          }
          return true;
        });
        return {
          ...dom,
          componentScaleIds: cleanComponentScaleIds
        };
      });

      if (updated) {
        return {
          ...c,
          components: cleanComponents,
          domains: cleanDomains
        };
      }
      return c;
    });
  });
  const [compositeSessions, setCompositeSessions] = useState<CompositeAssessmentSession[]>(() =>
    getLocalStorage<CompositeAssessmentSession[]>('ms_composite_sessions', INITIAL_COMPOSITE_SESSIONS)
  );
  const [compositeVersions, setCompositeVersions] = useState<CompositeVersion[]>(() =>
    getLocalStorage<CompositeVersion[]>('ms_composite_versions', INITIAL_COMPOSITE_VERSIONS)
  );
  const [compositeTestCases, setCompositeTestCases] = useState<SavedCompositeTestCase[]>(() =>
    getLocalStorage<SavedCompositeTestCase[]>('ms_composite_test_cases', INITIAL_COMPOSITE_TEST_CASES)
  );

  // Psychological status / Client profile states
  const [profileDomains, setProfileDomains] = useState<ProfileDomain[]>(() => {
    const raw = getLocalStorage<ProfileDomain[]>('ms_profile_domains', INITIAL_PROFILE_DOMAINS);
    const seen = new Set<string>();
    return raw.filter(d => {
      if (!d || !d.id || seen.has(d.id)) return false;
      seen.add(d.id);
      return true;
    });
  });
  const [profileMetrics, setProfileMetrics] = useState<ProfileMetricOutput[]>(() => {
    const raw = getLocalStorage<ProfileMetricOutput[]>('ms_profile_metrics', INITIAL_PROFILE_METRIC_OUTPUTS);
    const seen = new Set<string>();
    return raw.filter(m => {
      if (!m || !m.id || seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });
  });
  const [interpretationRules, setInterpretationRules] = useState<InterpretationRule[]>(() => {
    const raw = getLocalStorage<InterpretationRule[]>('ms_interpretation_rules', INITIAL_INTERPRETATION_RULES);
    const seen = new Set<string>();
    return raw.filter(r => {
      if (!r || !r.id || seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  });

  const [workspaces, setWorkspaces] = useState<ResearchWorkspace[]>(() => {
    const raw = getLocalStorage<ResearchWorkspace[]>('ms_research_workspaces', INITIAL_WORKSPACES);
    if (!raw.some(w => w.id === 'w-demo-workspace')) {
      return [...INITIAL_WORKSPACES, ...raw];
    }
    return raw;
  });
  const [workspaceMemberships, setWorkspaceMemberships] = useState<WorkspaceMembership[]>(() => {
    const raw = getLocalStorage<WorkspaceMembership[]>('ms_workspace_memberships', INITIAL_WORKSPACE_MEMBERSHIPS);
    if (!raw.some(m => m.workspaceId === 'w-demo-workspace' && (m.userId === 'u-demo-researcher' || m.userId === 'demo.researcher@mindsquore.com'))) {
      return [...INITIAL_WORKSPACE_MEMBERSHIPS, ...raw];
    }
    return raw;
  });
  const [researchProjects, setResearchProjects] = useState<ResearchProject[]>(() =>
    getLocalStorage<ResearchProject[]>('ms_research_projects', [])
  );

  const [projectMemberships, setProjectMemberships] = useState<any[]>(() =>
    getLocalStorage<any[]>('ms_project_memberships', [])
  );
  const [workspaceInvitations, setWorkspaceInvitations] = useState<any[]>(() =>
    getLocalStorage<any[]>('ms_workspace_invitations', [])
  );
  const [researchActivityEvents, setResearchActivityEvents] = useState<any[]>(() =>
    getLocalStorage<any[]>('ms_research_activity', [])
  );

  const [researchInstruments, setResearchInstruments] = useState<any[]>(() =>
    getLocalStorage<any[]>('ms_research_instruments', [])
  );
  const [instrumentVersions, setInstrumentVersions] = useState<any[]>(() =>
    getLocalStorage<any[]>('ms_instrument_versions', [])
  );

  const [researchPublications, setResearchPublications] = useState<any[]>(() =>
    getLocalStorage<any[]>('ms_research_publications', [])
  );
  const [participantSessions, setParticipantSessions] = useState<any[]>(() =>
    getLocalStorage<any[]>('ms_participant_sessions', [])
  );
  const [rawSubmissions, setRawSubmissions] = useState<any[]>(() =>
    getLocalStorage<any[]>('ms_raw_submissions', [])
  );



  const [activePortalContext, setActivePortalContext] = useState<PortalContext | null>(null);
  const [portalSelectorOpen, setPortalSelectorOpen] = useState(false);
  const [migrationReport, setMigrationReport] = useState<any>(null);
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);

  const [registeredUsers, setRegisteredUsers] = useState<User[]>(() => {
    const raw = getLocalStorage<User[]>('ms_registered_users', INITIAL_CLIENTS);
    const seen = new Set<string>();
    return raw.filter(u => {
      const ukey = u?.id || u?.username;
      if (!ukey || seen.has(ukey)) return false;
      seen.add(ukey);
      return true;
    });
  });

  const [soundLibraries, setSoundLibraries] = useState<any[]>(() => 
    getLocalStorage<any[]>('ms_sound_libraries', INITIAL_SOUND_LIBRARIES)
  );

  const [sounds, setSounds] = useState<any[]>(() => 
    getLocalStorage<any[]>('ms_sounds', INITIAL_SOUNDS)
  );

  const [journalEntries, setJournalEntries] = useState<any[]>(() => 
    getLocalStorage<any[]>('ms_journal_entries', INITIAL_JOURNAL_ENTRIES)
  );

  // Advanced Test Batteries States
  const [batteries, setBatteries] = useState<TestBattery[]>(() => 
    getLocalStorage<TestBattery[]>('ms_batteries', INITIAL_BATTERIES)
  );
  const [batteryVersions, setBatteryVersions] = useState<BatteryVersion[]>(() => 
    getLocalStorage<BatteryVersion[]>('mindscore_battery_versions', [])
  );
  const [batterySessions, setBatterySessions] = useState<BatterySession[]>(() => 
    getLocalStorage<BatterySession[]>('ms_battery_sessions', [])
  );
  const [creativityRubrics, setCreativityRubrics] = useState<CreativityRubric[]>(() => 
    getLocalStorage<CreativityRubric[]>('ms_creativity_rubrics', INITIAL_CREATIVITY_RUBRICS)
  );

  const [reviewCases, setReviewCases] = useState<ReviewCase[]>(() =>
    getLocalStorage<ReviewCase[]>('ms_review_cases', [])
  );

  const [activeBatteryId, setActiveBatteryId] = useState<string | null>(null);
  const [activeBatterySession, setActiveBatterySession] = useState<BatterySession | null>(null);
  const [editingBatteryId, setEditingBatteryId] = useState<string | null>(null);

  const [activePublicationId, setActivePublicationId] = useState<string | null>(null);


  const [guestSessionId] = useState<string>('g-transient');

  // App Routing States: 'hub' | 'assessment' | 'results' | 'login' | 'admin' | 'builder' | 'composite_assessment' | 'composite_results' | 'composite_admin' | 'composite_builder' | 'client_dashboard'
  const [currentView, setCurrentView] = useState<string>('hub');
  const [pendingRedirectUrl, setPendingRedirectUrl] = useState<string | null>(null);

  // Route URL Synchronization
  useEffect(() => {
    if (location.pathname.startsWith('/research')) {
      if (currentView !== 'research_hub') setCurrentView('research_hub');
    } else if (location.pathname.startsWith('/study/')) {
      const publicId = location.pathname.split('/')[2];
      if (publicId) {
        setActivePublicationId(publicId);
        if (currentView !== 'participant_gateway') setCurrentView('participant_gateway');
      }
    } else if (location.pathname === '/public-studies') {
      if (currentView !== 'public_research_home') setCurrentView('public_research_home');
    } else if (location.pathname === '/assessments') {
      if (currentView !== 'assessment_library') setCurrentView('assessment_library');
    } else if (location.pathname === '/become-researcher') {
      if (currentView !== 'become_researcher') setCurrentView('become_researcher');
    } else if (location.pathname === '/login') {
      if (currentView !== 'login') setCurrentView('login');
    } else if (location.pathname === '/client') {
      if (currentView !== 'client_dashboard') setCurrentView('client_dashboard');
    } else if (location.pathname === '/admin') {
      if (currentView !== 'admin') setCurrentView('admin');
    } else if (location.pathname === '/') {
      const routeMappedViews = ['research_hub', 'public_research_home', 'become_researcher', 'login', 'client_dashboard', 'admin', 'assessment_library'];
      if (routeMappedViews.includes(currentView)) {
        setCurrentView('hub');
      }
    }
  }, [location.pathname]);

  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Selected state indices
  const [activeQuestionnaireId, setActiveQuestionnaireId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<SessionResult | null>(null);
  const [editingQuestionnaireId, setEditingQuestionnaireId] = useState<string | null>(null);
  
  const [activeCompositeId, setActiveCompositeId] = useState<string | null>(null);
  const [activeCompositeSession, setActiveCompositeSession] = useState<CompositeAssessmentSession | null>(null);
  const [editingCompositeId, setEditingCompositeId] = useState<string | null>(null);
  
  const [activeAdminTab, setActiveAdminTab] = useState<string>('overview');
  const [activeMindSpaceTab, setActiveMindSpaceTab] = useState<string>('journal');

  const navigateRef = useRef<(view: string, options?: any) => void>(null as any);

  // Persistence hooks
  useEffect(() => {
    fetchBatteriesFromApi().then(remoteBatteries => {
      if (remoteBatteries && remoteBatteries.length > 0) {
        setBatteries(remoteBatteries);
      }
    });
  }, []);

  useEffect(() => {
    saveLocalStorage('ms_categories', categories);
  }, [categories]);

  useEffect(() => {
    saveLocalStorage('ms_questionnaires', questionnaires);
  }, [questionnaires]);

  useEffect(() => {
    saveLocalStorage('ms_audit_logs', auditLogs);
  }, [auditLogs]);

  useEffect(() => {
    saveLocalStorage('ms_sessions', sessions);
  }, [sessions]);

  const [isRehydrating, setIsRehydrating] = useState<boolean>(true);

  // Session Rehydration Effect on App Boot
  useEffect(() => {
    const rehydrateSession = async () => {
      const savedUserId = localStorage.getItem('ms_user_id') || localStorage.getItem('ms_auth_user_id');
      const savedToken = localStorage.getItem('ms_auth_token');

      if (!savedUserId && !savedToken) {
        setIsRehydrating(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          headers: {
            'Content-Type': 'application/json',
            'X-User-Id': savedUserId || '',
            'Authorization': `Bearer ${savedToken || savedUserId || ''}`
          }
        });

        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setCurrentUser(data.user);
            if (data.workspaces && data.workspaces.length > 0) {
              setWorkspaces(data.workspaces);
            }
            // Restore portal view based on user context
            const restoredView = resolvePostLoginRoute(data.user);
            setCurrentView(restoredView);
            const resolvedContext = deriveContextFromRoute(restoredView, data.user);
            setActivePortalContext(resolvedContext);
            localStorage.setItem('ms_last_active_portal', resolvedContext);
          } else {
            throw new Error('User payload missing in rehydration response');
          }
        } else {
          // Token expired or invalid session - clear storage
          localStorage.removeItem('ms_user_id');
          localStorage.removeItem('ms_auth_user_id');
          localStorage.removeItem('ms_auth_token');
          localStorage.removeItem('ms_user');
          setCurrentUser(null);
        }
      } catch (error) {
        console.error('Session rehydration failed:', error);
        localStorage.removeItem('ms_user_id');
        localStorage.removeItem('ms_auth_user_id');
        localStorage.removeItem('ms_auth_token');
        localStorage.removeItem('ms_user');
        setCurrentUser(null);
      } finally {
        setIsRehydrating(false);
      }
    };

    rehydrateSession();
  }, []);

  useEffect(() => {
    saveLocalStorage('ms_user', currentUser);
    if (currentUser) {
      const uid = currentUser.id || currentUser.username;
      localStorage.setItem('ms_user_id', uid);
      localStorage.setItem('ms_auth_user_id', uid);
      if (!localStorage.getItem('ms_auth_token')) {
        localStorage.setItem('ms_auth_token', `token-${uid}`);
      }
    } else {
      localStorage.removeItem('ms_user_id');
      localStorage.removeItem('ms_auth_user_id');
      localStorage.removeItem('ms_auth_token');
    }
  }, [currentUser]);

  useEffect(() => {
    saveLocalStorage('ms_profile_domains', profileDomains);
  }, [profileDomains]);

  useEffect(() => {
    saveLocalStorage('ms_profile_metrics', profileMetrics);
  }, [profileMetrics]);

  useEffect(() => {
    saveLocalStorage('ms_interpretation_rules', interpretationRules);
  }, [interpretationRules]);

  useEffect(() => {
    saveLocalStorage('ms_registered_users', registeredUsers);
  }, [registeredUsers]);

  useEffect(() => {
    const { migratedUsers, report } = runPortalFoundationMigration(registeredUsers, workspaces, workspaceMemberships);
    if (report.usersMigrated > 0) {
      setRegisteredUsers(migratedUsers);
      setMigrationReport(report);
      console.log('Migration Applied:', report);
    }
    
    // M2 Migration
    const m2 = runMilestone2Migration(workspaces, researchProjects, workspaceMemberships);
    if (m2.report.workspacesMigrated > 0 || m2.report.projectsMigrated > 0 || m2.report.membershipsMigrated > 0) {
      setWorkspaces(m2.migratedWorkspaces);
      setResearchProjects(m2.migratedProjects);
      setWorkspaceMemberships(m2.migratedMemberships);
      console.log('M2 Migration Applied:', m2.report);
    }

  }, []);

  // Synchronize public publications from the database on startup
  useEffect(() => {
    fetch('/api/research/public/publications')
      .then(res => {
        if (!res.ok) throw new Error('Failed to fetch public studies');
        return res.json();
      })
      .then(data => {
        setResearchPublications(prev => {
          const serverPubIds = new Set(data.map((p: any) => p.id));
          // Filter out public/active publications that are no longer in the server's response.
          // This keeps any draft/private ones for researchers/admins while purging stale public ones.
          const filteredPrev = prev.filter(p => {
            const isPublic = p.mode === 'public' || p.accessPolicy === 'public';
            const isActive = p.status === 'active';
            if (isPublic && isActive) {
              return serverPubIds.has(p.id);
            }
            return true;
          });

          const merged = [...filteredPrev];
          data.forEach((pub: any) => {
            if (!merged.some(p => p.id === pub.id)) {
              merged.push(pub);
            }
          });
          return merged;
        });
      })
      .catch(err => {
        console.warn('Could not synchronize public publications from SQLite backend:', err);
      });
  }, []);

  // Synchronize entire research state from database
  useEffect(() => {
    fetch('/api/research/sync-state', {
      headers: { 'x-user-id': currentUser?.id || 'u-admin' }
    })
      .then(res => res.json())
      .then(data => {
        if (data.workspaces && data.workspaces.length > 0) setWorkspaces(data.workspaces);
        if (data.workspaceMemberships && data.workspaceMemberships.length > 0) setWorkspaceMemberships(data.workspaceMemberships);
        if (data.projects && data.projects.length > 0) setResearchProjects(data.projects);
        if (data.projectMemberships && data.projectMemberships.length > 0) setProjectMemberships(data.projectMemberships);
        if (data.instruments && data.instruments.length > 0) setResearchInstruments(data.instruments);
        if (data.instrumentVersions && data.instrumentVersions.length > 0) setInstrumentVersions(data.instrumentVersions);
        if (data.publications && data.publications.length > 0) setResearchPublications(data.publications);
        if (data.sessions) setParticipantSessions(data.sessions);
        if (data.rawSubmissions) setRawSubmissions(data.rawSubmissions);
        console.log('Successfully synchronized research database state');
      })
      .catch(err => {
        console.warn('Could not synchronize research database state:', err);
      });
  }, [currentUser]);

  useEffect(() => {
    saveLocalStorage('ms_research_workspaces', workspaces);
  }, [workspaces]);
  useEffect(() => {
    saveLocalStorage('ms_workspace_memberships', workspaceMemberships);
  }, [workspaceMemberships]);
  useEffect(() => {
    saveLocalStorage('ms_research_projects', researchProjects);
  }, [researchProjects]);
  useEffect(() => {
    saveLocalStorage('ms_project_memberships', projectMemberships);
  }, [projectMemberships]);
  useEffect(() => {
    saveLocalStorage('ms_workspace_invitations', workspaceInvitations);
  }, [workspaceInvitations]);
  useEffect(() => {
    if (currentUser) {
      const uId = currentUser.id || currentUser.username;
      saveLocalStorage('ms_research_activity', researchActivityEvents.filter(e => e.userId === uId));
    } else {
      localStorage.removeItem('ms_research_activity');
    }
  }, [researchActivityEvents, currentUser]);

  useEffect(() => {
    saveLocalStorage('ms_research_instruments', researchInstruments);
  }, [researchInstruments]);
  useEffect(() => {
    saveLocalStorage('ms_instrument_versions', instrumentVersions);
  }, [instrumentVersions]);

  useEffect(() => {
    saveLocalStorage('ms_research_publications', researchPublications);
  }, [researchPublications]);

  useEffect(() => {
    if (currentUser) {
      const uId = currentUser.id || currentUser.username;
      saveLocalStorage('ms_participant_sessions', participantSessions.filter(s => s.participantId === uId));
    } else {
      localStorage.removeItem('ms_participant_sessions');
    }
  }, [participantSessions, currentUser]);

  useEffect(() => {
    if (currentUser) {
      saveLocalStorage('ms_raw_submissions', rawSubmissions);
    } else {
      localStorage.removeItem('ms_raw_submissions');
    }
  }, [rawSubmissions, currentUser]);

  useEffect(() => {
    saveLocalStorage('ms_composites', composites);
  }, [composites]);

  useEffect(() => {
    saveLocalStorage('ms_sound_libraries', soundLibraries);
  }, [soundLibraries]);

  useEffect(() => {
    saveLocalStorage('ms_sounds', sounds);
  }, [sounds]);

  useEffect(() => {
    if (currentUser) {
      const uId = currentUser.id || currentUser.username;
      saveLocalStorage('ms_journal_entries', journalEntries.filter(e => e.userId === uId));
    } else {
      localStorage.removeItem('ms_journal_entries');
    }
  }, [journalEntries, currentUser]);

  useEffect(() => {
    saveLocalStorage('ms_batteries', batteries);
  }, [batteries]);
  useEffect(() => {
    saveLocalStorage('mindscore_battery_versions', batteryVersions);
  }, [batteryVersions]);

  useEffect(() => {
    if (currentUser) {
      const uId = currentUser.id || currentUser.username;
      saveLocalStorage('ms_battery_sessions', batterySessions.filter(s => s.userId === uId));
      saveLocalStorage('mindscore_battery_sessions', batterySessions.filter(s => s.userId === uId));
    } else {
      localStorage.removeItem('ms_battery_sessions');
      localStorage.removeItem('mindscore_battery_sessions');
    }
  }, [batterySessions, currentUser]);

  useEffect(() => {
    if (currentUser) {
      const uId = currentUser.id || currentUser.username;
      saveLocalStorage('ms_sessions', sessions.filter(s => s.userId === uId));
    } else {
      localStorage.removeItem('ms_sessions');
    }
  }, [sessions, currentUser]);

  useEffect(() => {
    saveLocalStorage('ms_creativity_rubrics', creativityRubrics);
  }, [creativityRubrics]);

  useEffect(() => {
    if (currentUser) {
      const uId = currentUser.id || currentUser.username;
      saveLocalStorage('ms_composite_sessions', compositeSessions.filter(s => s.userId === uId));
    } else {
      localStorage.removeItem('ms_composite_sessions');
    }
  }, [compositeSessions, currentUser]);

  useEffect(() => {
    saveLocalStorage('ms_composite_versions', compositeVersions);
  }, [compositeVersions]);

  useEffect(() => {
    saveLocalStorage('ms_composite_test_cases', compositeTestCases);
  }, [compositeTestCases]);

  useEffect(() => {
    if (currentUser) {
      saveLocalStorage('ms_review_cases', reviewCases);
    } else {
      localStorage.removeItem('ms_review_cases');
    }
  }, [reviewCases, currentUser]);

  const triggerNotification = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleLogAction = (user: string, action: string, details: string) => {
    const log: AuditLog = {
      id: 'log-' + Date.now() + Math.random().toString(36).substring(2, 6),
      timestamp: new Date().toISOString(),
      user: user || 'Anonymous',
      action,
      details
    };
    setAuditLogs(prev => [log, ...prev]);
  };

  const handleLogin = (username: string, password: string): boolean => {
    if (username === 'admin' && password === 'mindsquore2026') {
      const userObj: User = { 
        username, 
        role: 'administrator', 
        portals: ['control', 'research'],
        researcherProfile: {
          displayName: 'System Administrator',
          organization: 'MindSqore Labs',
          intendedUse: 'System Administration and Demo',
          acceptedTermsAt: new Date().toISOString()
        }
      };
      setActivePortalContext('control');
      setCurrentUser(userObj);
      handleLogAction('admin', 'USER_LOGIN', 'Administrator logged in successfully.');
      triggerNotification('Logged in as administrator');
      setCurrentView('admin');
      return true;
    }
    return false;
  };

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    // Will set context below based on target view
    handleLogAction(user.username, 'USER_LOGIN', `Client user "${user.username}" logged in successfully.`);
    triggerNotification(`Welcome back, ${user.name || user.username}!`);
    
    // Result claiming logic
    let claimedCount = 0;
    setSessions(prev => prev.map(s => {
      if (s.guestSessionId === guestSessionId && !s.userId) {
        claimedCount++;
        return { ...s, userId: user.id || user.username };
      }
      return s;
    }));

    setCompositeSessions(prev => prev.map(s => {
      if (s.guestSessionId === guestSessionId && !s.userId) {
        claimedCount++;
        return { ...s, userId: user.id || user.username };
      }
      return s;
    }));

    if (claimedCount > 0) {
      handleLogAction(user.username, 'CLAIM_SESSIONS', `Merged ${claimedCount} guest session results into client account.`);
      triggerNotification(`Linked ${claimedCount} guest assessments to your account!`, 'info');
    }

    const targetView = resolvePostLoginRoute(user, pendingRedirectUrl);
    const resolvedContext = deriveContextFromRoute(targetView, user);
    setActivePortalContext(resolvedContext);
    localStorage.setItem('ms_last_active_portal', resolvedContext);
    
    navigateTo(targetView);
    setPendingRedirectUrl(null);
  };

  const handleRegisterUser = (newUser: User) => {
    setRegisteredUsers(prev => [...prev, newUser]);
    handleLogAction(newUser.username, 'CREATE_CLIENT', `New client registration: "${newUser.username}".`);
    handleAuthSuccess(newUser);
  };

  const handleLogout = () => {
    const activeName = currentUser?.username || 'admin';
    handleLogAction(activeName, 'USER_LOGOUT', 'User session closed.');
    setCurrentUser(null);
    triggerNotification('Logged out successfully', 'info');
    setCurrentView('hub');
  };

  const navigateTo = (view: string, options?: any) => {
    if (view === 'research_hub') {
      navigate('/research');
    } else if (view === 'public_research_home') {
      navigate('/public-studies');
    } else if (view === 'assessment_library') {
      navigate('/assessments');
    } else if (view === 'become_researcher') {
      navigate('/become-researcher');
    } else if (view === 'login') {
      navigate('/login');
    } else if (view === 'client_dashboard') {
      navigate('/client');
    } else if (view === 'admin') {
      navigate('/admin');
    } else if (view === 'participant_gateway' && options?.publicId) {
      navigate(`/study/${options.publicId}`);
    } else {
      navigate('/');
    }
    if (navigateRef.current) {
      navigateRef.current(view, options);
    } else {
      setCurrentView(view);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (isRehydrating) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white font-sans">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4 text-center max-w-sm"
        >
          <div className="w-12 h-12 rounded-2xl bg-sky-600/20 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <BrainCircuit className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100 font-sans">MindSqore</h2>
            <p className="text-xs text-slate-400 mt-1">Restoring your session...</p>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <NavigationProvider
      currentUser={currentUser}
      questionnaires={questionnaires}
      composites={composites}
      currentView={currentView}
      setAppView={setCurrentView}
      activeQuestionnaireId={activeQuestionnaireId}
      setActiveQuestionnaireId={setActiveQuestionnaireId}
      activeCompositeId={activeCompositeId}
      setActiveCompositeId={setActiveCompositeId}
      activeSession={activeSession}
      setActiveSession={setActiveSession}
      activeCompositeSession={activeCompositeSession}
      setActiveCompositeSession={setActiveCompositeSession}
      editingQuestionnaireId={editingQuestionnaireId}
      setEditingQuestionnaireId={setEditingQuestionnaireId}
      editingCompositeId={editingCompositeId}
      setEditingCompositeId={setEditingCompositeId}
      activeAdminTab={activeAdminTab}
      setActiveAdminTab={setActiveAdminTab}
      activeMindSpaceTab={activeMindSpaceTab}
      setActiveMindSpaceTab={setActiveMindSpaceTab}
      onLogSessionCompletion={(mode, duration, details) => {
        handleLogAction(
          currentUser?.username || 'client',
          `COMPLETE_${mode.toUpperCase()}_SESSION`,
          `User completed ${Math.round(duration/60)}m ${mode} session. Intention: "${details.intention || 'None'}".`
        );
      }}
      triggerNotification={triggerNotification}
    >
      <div className="flex flex-col min-h-screen bg-gradient-to-br from-indigo-100 via-sky-50 to-emerald-100 text-slate-800 font-sans antialiased">
        
        {/* FLOATING NOTIFICATION BANNER */}
        <AnimatePresence>
          {notification && (
            <motion.div 
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={`fixed top-4 right-4 z-50 p-4 rounded-2xl shadow-xl border text-sm flex items-center gap-2 max-w-sm backdrop-blur-xl ${
                notification.type === 'error' ? 'bg-rose-50/70 border-rose-200 text-rose-800' : 
                notification.type === 'info' ? 'bg-sky-50/70 border-sky-200 text-sky-800' : 
                'bg-emerald-50/70 border-emerald-200 text-emerald-800'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${
                notification.type === 'error' ? 'bg-rose-500' :
                notification.type === 'info' ? 'bg-sky-500' : 'bg-emerald-500'
              }`}></span>
              <span className="font-medium">{notification.text}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* HEADER BAR */}
        <header className="bg-white/40 backdrop-blur-md border-b border-white/20 sticky top-0 z-40 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <UniversalBackButton />
              <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => navigateTo('hub')}>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-sky-200/50">
                  <BrainCircuit className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-1.5 font-sans">
                    Mind<span className="text-sky-600 font-extrabold">Sqore</span>
                  </h1>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 block -mt-1 font-sans">
                    Well-Being Hub
                  </span>
                </div>
              </div>
            </div>

          <nav className="hidden md:flex items-center gap-1 bg-slate-100/60 p-1 rounded-xl border border-slate-200/50">
            <button 
              onClick={() => navigateTo('hub')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentView === 'hub' ? 'bg-white text-sky-700 shadow-sm border border-slate-200/60' : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
              }`}
            >
              Home
            </button>
            <button 
              onClick={() => navigateTo('assessment_library')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentView === 'assessment_library' ? 'bg-white text-sky-700 shadow-sm border border-slate-200/60' : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
              }`}
            >
              Assessment Library
            </button>
            <button 
              onClick={() => navigateTo('public_research_home')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentView === 'public_research_home' ? 'bg-white text-purple-700 shadow-sm border border-slate-200/60' : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
              }`}
            >
              Public Studies
            </button>
            {currentUser && hasPortalAccess(currentUser, 'research') && (
              <button 
                onClick={() => navigateTo('research_hub')} 
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  currentView === 'research_hub' ? 'bg-white text-purple-700 shadow-sm border border-slate-200/60' : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
                }`}
              >
                Research Workshop
              </button>
            )}
            {currentUser && !currentUser.portals?.includes('research') && (
              <button 
                onClick={() => navigateTo('become_researcher')} 
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentView === 'become_researcher' ? 'bg-white text-purple-700 shadow-sm border border-slate-200/60' : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Become a Researcher
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <PortalSelector
                  currentUser={currentUser}
                  activeContext={activePortalContext}
                  isOpen={portalSelectorOpen}
                  setIsOpen={setPortalSelectorOpen}
                  onSelectContext={(ctx) => {
                    setActivePortalContext(ctx);
                    localStorage.setItem('ms_last_active_portal', ctx);
                    if (ctx === 'control') navigateTo('admin');
                    else if (ctx === 'research') navigateTo('research_hub');
                    else navigateTo('client_dashboard');
                  }}
                />
                {hasPortalAccess(currentUser, 'control') ? (
                  <button 
                    onClick={() => { setActiveAdminTab('overview'); navigateTo('admin'); }} 
                    className={`text-sm font-semibold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                      currentView === 'admin' || currentView === 'builder'
                        ? 'bg-sky-600/10 text-sky-700 border border-sky-200/30' 
                        : 'bg-white/50 backdrop-blur-sm border border-white/40 hover:bg-white/80 text-slate-700'
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4 text-slate-500" />
                    <span className="hidden sm:inline">Admin Panel</span>
                  </button>
                ) : (
                  <button 
                    onClick={() => navigateTo('client_dashboard')} 
                    className={`text-sm font-semibold px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                      currentView === 'client_dashboard'
                        ? 'bg-indigo-600/10 text-indigo-700 border border-indigo-200/30' 
                        : 'bg-white/50 backdrop-blur-sm border border-white/40 hover:bg-white/80 text-slate-700'
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4 text-indigo-500" />
                    <span className="hidden sm:inline">My Profile</span>
                  </button>
                )}
                <button 
                  onClick={handleLogout} 
                  className="text-sm font-semibold border border-white/40 bg-white/40 backdrop-blur-sm hover:bg-white/80 text-slate-500 hover:text-slate-800 px-3.5 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1"
                  title="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <button 
                onClick={() => navigateTo('login')} 
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-700 bg-white/40 backdrop-blur-sm hover:bg-white/80 border border-white/40 px-3.5 py-2 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                <span>Portal Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* CORE ROUTED CONTENT AREA */}
      <main className="flex-grow">
        <ErrorBoundary fallbackTitle="View Rendering Error" onReset={() => navigateTo('hub')}>
        {currentView === 'public_paper' && (
           <PublicPaperView />
        )}
        <AnimatePresence mode="wait">
          {currentView === 'hub' && (
            <HubView 
              categories={categories} 
              questionnaires={questionnaires} 
              onSelect={(id) => { 
                const quest = questionnaires.find(q => q.id === id);
                if (quest?.accessPolicy === 'account_required' && !currentUser) {
                  triggerNotification('Registration or login is required to start this premium assessment.', 'error');
                  navigateTo('login');
                  return;
                }
                setActiveQuestionnaireId(id); 
                navigateTo('assessment'); 
              }} 
              composites={composites}
              onSelectComposite={(id) => {
                const comp = composites.find(c => c.id === id);
                if (comp?.accessPolicy === 'account_required' && !currentUser) {
                  triggerNotification('Registration or login is required to start this premium composite profile.', 'error');
                  navigateTo('login');
                  return;
                }
                setActiveCompositeId(id);
                navigateTo('composite_assessment');
              }}
              onNavigateToBatteryHub={() => navigateTo('battery_hub')}
              onNavigateToResearchPortal={() => {
                if (currentUser) {
                  if (hasPortalAccess(currentUser, 'research')) {
                    navigateTo('research_hub');
                  } else {
                    navigateTo('become_researcher');
                  }
                } else {
                  navigateTo('login');
                }
              }}
              onNavigateToAssessmentLibrary={() => navigateTo('assessment_library')}
            />
          )}

          {currentView === 'assessment_library' && (
            <AssessmentLibraryView
              categories={categories}
              questionnaires={questionnaires}
              onSelect={(id) => {
                const quest = questionnaires.find(q => q.id === id);
                if (quest?.accessPolicy === 'account_required' && !currentUser) {
                  triggerNotification('Registration or login is required to start this premium assessment.', 'error');
                  navigateTo('login');
                  return;
                }
                setActiveQuestionnaireId(id);
                navigateTo('assessment');
              }}
              onBackToHome={() => navigateTo('hub')}
            />
          )}

          {currentView === 'assessment' && (
            <AssessmentWizard 
              questionnaire={questionnaires.find(q => q.id === activeQuestionnaireId)} 
              onCancel={() => navigateTo('hub')} 
              onSubmit={(sessionData) => {
                const completeSession = {
                  ...sessionData,
                  userId: currentUser ? (currentUser.id || currentUser.username) : undefined,
                  guestSessionId: guestSessionId
                };
                setSessions(prev => [completeSession, ...prev]);
                setActiveSession(completeSession);
                navigateTo('results');

                if (currentUser?.id) {
                  const qTitle = questionnaires.find(q => q.id === activeQuestionnaireId)?.title || 'Screening Scale';
                  saveUserResponseToFirestore(currentUser.id, completeSession);
                  logUserActivityToFirestore(currentUser.id, {
                    type: 'ASSESSMENT_COMPLETED',
                    title: `Completed ${qTitle}`,
                    description: `Score result: ${completeSession.results?.score || 0} (${completeSession.results?.matchedBand?.label || 'Completed'})`
                  });
                }
              }} 
            />
          )}

          {currentView === 'results' && (
            <ResultsDashboard 
              session={activeSession} 
              questionnaire={questionnaires.find(q => q.id === activeSession?.questionnaireId)}
              onClose={() => navigateTo('hub')} 
              currentUser={currentUser}
              onNavigateToAuth={() => navigateTo('login')}
            />
          )}

          {currentView === 'client_dashboard' && currentUser && (
            <ClientDashboard 
              currentUser={currentUser}
              sessions={sessions}
              compositeSessions={compositeSessions}
              questionnaires={questionnaires}
              composites={composites}
              domains={profileDomains}
              metrics={profileMetrics}
              rules={interpretationRules}
              savedProgress={{}}
              soundLibraries={soundLibraries}
              sounds={sounds}
              journalEntries={journalEntries}
              onSaveJournalEntries={setJournalEntries}
              onLogSessionCompletion={(mode, duration, details) => {
                handleLogAction(
                  currentUser.username || 'client',
                  `COMPLETE_${mode.toUpperCase()}_SESSION`,
                  `User completed ${Math.round(duration/60)}m ${mode} session. Intention: "${details.intention || 'None'}".`
                );
              }}
              triggerNotification={triggerNotification}
              onStartAssessment={(id) => {
                const quest = questionnaires.find(q => q.id === id);
                if (quest?.accessPolicy === 'account_required' && !currentUser) {
                  triggerNotification('Registration or login is required to start this premium assessment.', 'error');
                  navigateTo('login');
                  return;
                }
                setActiveQuestionnaireId(id);
                navigateTo('assessment');
              }}
              onStartComposite={(id) => {
                const comp = composites.find(c => c.id === id);
                if (comp?.accessPolicy === 'account_required' && !currentUser) {
                  triggerNotification('Registration or login is required to start this premium composite assessment.', 'error');
                  navigateTo('login');
                  return;
                }
                setActiveCompositeId(id);
                navigateTo('composite_assessment');
              }}
              onViewResults={(session) => {
                setActiveSession(session);
                navigateTo('results');
              }}
              onViewCompositeResults={(session) => {
                setActiveCompositeSession(session);
                navigateTo('composite_results');
              }}
              onResumeAssessment={(id, answers) => {
                setActiveQuestionnaireId(id);
                navigateTo('assessment');
              }}
              batterySessions={batterySessions}
              batteries={batteries}
              onStartBattery={(batteryId) => {
                setActiveBatteryId(batteryId);
                navigateTo('battery_wizard');
              }}
              onViewBatteryResults={(session) => {
                setActiveBatterySession(session);
                navigateTo('battery_results');
              }}
            />
          )}

          {currentView === 'login' && (
            <AuthModal 
              onAuthenticate={handleAuthSuccess}
              registeredUsers={registeredUsers}
              onRegisterUser={handleRegisterUser}
              onCancel={() => navigateTo('hub')}
              triggerNotification={triggerNotification}
            />
          )}

          
          {currentView === 'become_researcher' && currentUser && (
            <BecomeResearcher
              currentUser={currentUser}
              onUpgrade={(updatedUser) => {
                setRegisteredUsers(prev => prev.map(u => u.username === updatedUser.username ? updatedUser : u));
                setCurrentUser(updatedUser);
                setActivePortalContext('research');
                handleLogAction(updatedUser.username, 'RESEARCHER_UPGRADE', 'User activated Research Portal access.');
                triggerNotification('Welcome to the Research Portal!', 'success');
                setCurrentView('research_hub');
              }}
              onCancel={() => navigateTo('client_dashboard')}
            />
          )}

          {currentView === 'research_hub' && (
            <Routes>
              <Route path="/research/*" element={
                <ResearchShell
                  currentUser={currentUser}
                  users={registeredUsers}
                  workspaces={workspaces}
                  setWorkspaces={setWorkspaces}
                  projects={researchProjects}
                  setProjects={setResearchProjects}
                  workspaceMemberships={workspaceMemberships}
                  setWorkspaceMemberships={setWorkspaceMemberships}
                  projectMemberships={projectMemberships}
                  setProjectMemberships={setProjectMemberships}
                  invitations={workspaceInvitations}
                  setInvitations={setWorkspaceInvitations}
                  events={researchActivityEvents}
                  setEvents={setResearchActivityEvents}
                  instruments={researchInstruments}
                  setInstruments={setResearchInstruments}
                  versions={instrumentVersions}
                  setVersions={setInstrumentVersions}
                  publications={researchPublications}
                  setPublications={setResearchPublications}
                  participantSessions={participantSessions}
                  setParticipantSessions={setParticipantSessions}
                  rawSubmissions={rawSubmissions}
                  setRawSubmissions={setRawSubmissions}
                  questionnaires={questionnaires}
                  triggerNotification={triggerNotification}
                />
              } />
            </Routes>
          )}

          {currentView === 'admin' && (
            currentUser && hasPortalAccess(currentUser, 'control') ? (
              <AdminPanel 
                questionnaires={questionnaires} 
                categories={categories}
                sessions={sessions}
                auditLogs={auditLogs}
                activeTab={activeAdminTab}
                setActiveTab={setActiveAdminTab}
                soundLibraries={soundLibraries}
                sounds={sounds}
                onSaveSoundLibraries={setSoundLibraries}
                onSaveSounds={setSounds}
                onLogAdminAction={handleLogAction}
                triggerNotification={triggerNotification}
                onEditQuestionnaire={(id) => { 
                  setEditingQuestionnaireId(id); 
                  navigateTo('builder'); 
                }}
                onDeleteQuestionnaire={(id) => {
                  const title = questionnaires.find(q => q.id === id)?.title || id;
                  setQuestionnaires(prev => prev.filter(q => q.id !== id));
                  handleLogAction(currentUser?.username || 'admin', 'DELETE_SURVEY', `Deleted survey "${title}".`);
                  triggerNotification('Questionnaire deleted successfully');
                }}
                onToggleActive={(id) => {
                  setQuestionnaires(prev => prev.map(q => {
                    if (q.id === id) {
                      const updatedState = !q.active;
                      handleLogAction(
                        currentUser?.username || 'admin', 
                        updatedState ? 'PUBLISH_SURVEY' : 'UNPUBLISH_SURVEY', 
                        `Changed activity status for "${q.title}" to ${updatedState}.`
                      );
                      return { ...q, active: updatedState };
                    }
                    return q;
                  }));
                }}
                onCreateNew={() => { 
                  setEditingQuestionnaireId(null); 
                  navigateTo('builder'); 
                }}
                
                // Composites states and handlers
                composites={composites}
                compositeSessions={compositeSessions}
                compositeVersions={compositeVersions}
                compositeTestCases={compositeTestCases}
                onEditComposite={(id) => {
                  setEditingCompositeId(id);
                  navigateTo('composite_builder');
                }}
                onDuplicateComposite={(id) => {
                  const orig = composites.find(c => c.id === id);
                  if (orig) {
                    const copy: CompositeAssessment = {
                      ...orig,
                      id: 'c-' + Date.now(),
                      title: `${orig.title} (Copy)`,
                      active: false
                    };
                    setComposites(prev => [...prev, copy]);
                    handleLogAction(currentUser?.username || 'admin', 'DUPLICATE_COMPOSITE', `Duplicated composite "${orig.title}" to "${copy.title}".`);
                    triggerNotification('Composite assessment duplicated');
                  }
                }}
                onDeleteComposite={(id) => {
                  const title = composites.find(c => c.id === id)?.title || id;
                  setComposites(prev => prev.filter(c => c.id !== id));
                  handleLogAction(currentUser?.username || 'admin', 'DELETE_COMPOSITE', `Deleted composite "${title}".`);
                  triggerNotification('Composite assessment deleted');
                }}
                onToggleCompositeActive={(id) => {
                  setComposites(prev => prev.map(c => {
                    if (c.id === id) {
                      const updatedState = !c.active;
                      handleLogAction(
                        currentUser?.username || 'admin',
                        updatedState ? 'PUBLISH_COMPOSITE' : 'UNPUBLISH_COMPOSITE',
                        `Changed active status for composite "${c.title}" to ${updatedState}.`
                      );
                      return { ...c, active: updatedState };
                    }
                    return c;
                  }));
                  triggerNotification('Composite status updated');
                }}
                onCreateNewComposite={() => {
                  setEditingCompositeId(null);
                  navigateTo('composite_builder');
                }}
                onAddTestCase={(tc) => {
                  setCompositeTestCases(prev => [...prev, tc]);
                  handleLogAction(currentUser?.username || 'admin', 'CREATE_TESTCASE', `Created regression test case "${tc.name}".`);
                  triggerNotification('Regression test case added');
                }}
  
                // Profile props
                domains={profileDomains}
                metrics={profileMetrics}
                rules={interpretationRules}
                onSaveDomains={setProfileDomains}
                onSaveMetrics={setProfileMetrics}
                onSaveRules={setInterpretationRules}
                
                reviewCases={reviewCases}
                onUpdateReviewCase={(updatedCase) => setReviewCases(prev => prev.map(c => c.id === updatedCase.id ? updatedCase : c))}
                onAddReviewCases={(newCases) => setReviewCases(prev => [...newCases, ...prev])}
  
                // Battery props
                batteries={batteries}
                batterySessions={batterySessions}
                onEditBattery={(id) => {
                  setEditingBatteryId(id);
                  navigateTo('battery_builder');
                }}
                onDeleteBattery={(id) => {
                  const title = batteries.find(b => b.id === id)?.title || id;
                  setBatteries(prev => prev.filter(b => b.id !== id));
                  handleLogAction(currentUser?.username || 'admin', 'DELETE_BATTERY', `Deleted test battery "${title}".`);
                  triggerNotification('Test Battery deleted successfully');
                }}
                onToggleBatteryActive={(id) => {
                  setBatteries(prev => prev.map(b => {
                    if (b.id === id) {
                      const updatedState = !b.active;
                      handleLogAction(
                        currentUser?.username || 'admin',
                        updatedState ? 'PUBLISH_BATTERY' : 'UNPUBLISH_BATTERY',
                        `Changed active status for battery "${b.title}" to ${updatedState}.`
                      );
                      return { ...b, active: updatedState };
                    }
                    return b;
                  }));
                  triggerNotification('Battery status updated');
                }}
                onCreateNewBattery={() => {
                  setEditingBatteryId(null);
                  navigateTo('battery_builder');
                }}
                onUpdateBatterySession={(updatedSession) => {
                  setBatterySessions(prev => prev.map(s => s.id === updatedSession.id ? updatedSession : s));
                }}
                currentUser={currentUser}
              />
            ) : (
              <div className="min-h-[70vh] flex flex-col items-center justify-center p-6">
                <div className="max-w-md w-full bg-white/70 backdrop-blur-xl border border-white/40 rounded-3xl p-10 shadow-2xl shadow-slate-200/50 text-center flex flex-col items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Access Denied</h2>
                    <p className="text-sm text-slate-500 mt-2 font-medium">Control portal authorization required. Your account does not have permission to view this resource.</p>
                  </div>
                  <button 
                    onClick={() => navigateTo('hub')}
                    className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm rounded-2xl transition shadow-lg shadow-indigo-150 cursor-pointer animate-pulse"
                  >
                    Return to Home
                  </button>
                </div>
              </div>
            )
          )}

          {currentView === 'builder' && (
            <QuestionnaireBuilder 
              questionnaireId={editingQuestionnaireId} 
              questionnaires={questionnaires}
              categories={categories}
              onSave={(updatedQ, isNew) => {
                if (isNew) {
                  setQuestionnaires(prev => [...prev, updatedQ]);
                  handleLogAction(currentUser?.username || 'admin', 'CREATE_SURVEY', `Created new survey "${updatedQ.title}".`);
                } else {
                  setQuestionnaires(prev => prev.map(q => q.id === updatedQ.id ? updatedQ : q));
                  handleLogAction(currentUser?.username || 'admin', 'UPDATE_SURVEY', `Updated contents and configuration for "${updatedQ.title}".`);
                }
                triggerNotification('Configuration successfully saved and versioned');
                setActiveAdminTab('questionnaires');
                navigateTo('admin');
              }}
              onCancel={() => {
                setActiveAdminTab('questionnaires');
                navigateTo('admin');
              }}
            />
          )}

          {currentView === 'composite_assessment' && (
            <CompositeAssessmentWizard 
              composite={composites.find(c => c.id === activeCompositeId)}
              questionnaires={questionnaires}
              onCancel={() => navigateTo('hub')}
              onSubmit={(sessionData) => {
                const completeSession = {
                  ...sessionData,
                  userId: currentUser ? (currentUser.id || currentUser.username) : undefined,
                  guestSessionId: guestSessionId
                };
                setCompositeSessions(prev => [completeSession, ...prev]);
                setActiveCompositeSession(completeSession);
                navigateTo('composite_results');
              }}
            />
          )}

          {currentView === 'composite_results' && (
            <UnifiedPersonalityResultView 
              session={activeCompositeSession}
              composite={composites.find(c => c.id === activeCompositeSession?.compositeId)}
              questionnaires={questionnaires}
              onClose={() => navigateTo('hub')}
              currentUser={currentUser}
              onNavigateToAuth={() => navigateTo('login')}
            />
          )}

          {currentView === 'composite_builder' && (
            <CompositeBuilderWizard 
              compositeId={editingCompositeId}
              composites={composites}
              questionnaires={questionnaires}
              onSave={(updatedC, isNew) => {
                if (isNew) {
                  setComposites(prev => [...prev, updatedC]);
                  handleLogAction(currentUser?.username || 'admin', 'CREATE_COMPOSITE', `Created new composite assessment "${updatedC.title}".`);
                } else {
                  setComposites(prev => prev.map(c => c.id === updatedC.id ? updatedC : c));
                  handleLogAction(currentUser?.username || 'admin', 'UPDATE_COMPOSITE', `Updated composite configuration for "${updatedC.title}".`);
                }
                
                // Add version snapshot automatically
                const newVersionRecord: CompositeVersion = {
                  id: `${updatedC.id}-${updatedC.version}`,
                  compositeId: updatedC.id,
                  version: updatedC.version,
                  snapshot: updatedC,
                  publishedAt: new Date().toISOString(),
                  publishedBy: currentUser?.username || 'admin'
                };
                setCompositeVersions(prev => [newVersionRecord, ...prev]);
                
                triggerNotification('Composite assessment successfully saved and versioned');
                setActiveAdminTab('composites');
                navigateTo('admin');
              }}
              onCancel={() => {
                setActiveAdminTab('composites');
                navigateTo('admin');
              }}
            />
          )}

          {currentView === 'battery_hub' && (
            <BatteryHubView
              batteries={batteries}
              sessions={batterySessions}
              currentUser={currentUser}
              onStartBattery={(batteryId) => {
                setActiveBatteryId(batteryId);
                setActiveBatterySession(null); // Reset session to start clean
                navigateTo('battery_wizard');
              }}
              onResumeBattery={(session) => {
                setActiveBatteryId(session.batteryId);
                setActiveBatterySession(session);
                navigateTo('battery_wizard');
              }}
              onViewResults={(session) => {
                setActiveBatterySession(session);
                navigateTo('battery_results');
              }}
              onNavigateToAuth={() => navigateTo('login')}
              onBack={() => navigateTo('hub')}
            />
          )}

          {currentView === 'battery_wizard' && (
            (() => {
              const targetBattery = batteries.find(b => b.id === activeBatteryId);
              if (!targetBattery) {
                return (
                  <div className="p-8 text-center text-slate-600 dark:text-slate-400">
                    <p>Assessment battery not found.</p>
                    <button 
                      onClick={() => navigateTo('battery_hub')}
                      className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
                    >
                      Return to Battery Hub
                    </button>
                  </div>
                );
              }
              return (
                <BatteryWizard
                  battery={targetBattery}
                  currentUser={currentUser}
                  onCancel={() => navigateTo('battery_hub')}
                  onSubmitSession={(session) => {
                    let updatedSession = { ...session };
                    let battery = getBatterySnapshot(session.batteryId, session.batteryVersion);
                    
                    if (battery && (session.status === 'awaiting_human_scoring' || session.status === 'completed')) {
                       // Calculate preliminary results
                       const preliminaryResults = calculateBatteryResults(battery, session);
                       
                       // Evaluate oversight rules
                       const newReviewCase = evaluateOversightRules(battery, session, preliminaryResults.componentResults);
                       
                       if (newReviewCase) {
                         updatedSession.status = 'awaiting_human_scoring';
                         setReviewCases(prev => [newReviewCase, ...prev]);
                       } else {
                         updatedSession.status = 'completed';
                         updatedSession.results = preliminaryResults;
                       }
                    }

                    setBatterySessions(prev => {
                      const exists = prev.some(s => s.id === updatedSession.id);
                      if (exists) {
                        return prev.map(s => s.id === updatedSession.id ? updatedSession : s);
                      }
                      return [updatedSession, ...prev];
                    });
                    setActiveBatterySession(updatedSession);
                    navigateTo('battery_results');
                    triggerNotification('Assessment Battery submitted successfully!');
                  }}
                />
              );
            })()
          )}

          {currentView === 'battery_results' && (
            (() => {
              if (!activeBatterySession) {
                return (
                  <div className="p-8 text-center text-slate-600 dark:text-slate-400">
                    <p>No active assessment session found.</p>
                    <button 
                      onClick={() => navigateTo('battery_hub')}
                      className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
                    >
                      Return to Battery Hub
                    </button>
                  </div>
                );
              }
              const targetBattery = getBatterySnapshot(activeBatterySession.batteryId || '', activeBatterySession.batteryVersion);
              if (!targetBattery) {
                return (
                  <div className="p-8 text-center text-slate-600 dark:text-slate-400">
                    <p>Battery definition not found for this session.</p>
                    <button 
                      onClick={() => {
                        setActiveBatterySession(null);
                        navigateTo('battery_hub');
                      }}
                      className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
                    >
                      Return to Battery Hub
                    </button>
                  </div>
                );
              }
              return (
                <BatteryResultsView
                  session={activeBatterySession}
                  battery={targetBattery}
                  currentUser={currentUser}
                  onClose={() => {
                    setActiveBatterySession(null);
                    navigateTo('battery_hub');
                  }}
                />
              );
            })()
          )}

          
          {currentView === 'public_research_home' && (
             <PublicResearchHome 
                publications={researchPublications}
                instruments={researchInstruments}
                versions={instrumentVersions}
                onParticipate={(pubId) => {
                   setActivePublicationId(pubId);
                   const pub = researchPublications.find(p => p.id === pubId);
                   navigateTo('participant_gateway', { publicId: pub?.publicId || pubId });
                }}
             />
          )}
          {currentView === 'participant_gateway' && activePublicationId && (
             <ParticipantGateway
                publicationId={activePublicationId}
                publications={researchPublications}
                instruments={researchInstruments}
                versions={instrumentVersions}
                sessions={participantSessions}
                setSessions={setParticipantSessions}
                rawSubmissions={rawSubmissions}
                setRawSubmissions={setRawSubmissions}
                currentUser={currentUser}
                onExit={() => navigateTo('public_research_home')}
             />
          )}

          {currentView === 'battery_builder' && (
            <BatteryBuilderWizard
              batteryId={editingBatteryId}
              batteries={batteries}
              onSave={(updatedBattery, isNew) => {
                const now = new Date().toISOString();
                saveBatteryToApi(updatedBattery);
                if (isNew) {
                  setBatteries(prev => [...prev, updatedBattery]);
                  setBatteryVersions(prev => [...prev, {
                    id: `${updatedBattery.id}-${updatedBattery.version}`,
                    batteryId: updatedBattery.id,
                    version: updatedBattery.version,
                    snapshot: updatedBattery,
                    publishedAt: now,
                    publishedBy: currentUser?.username || 'admin'
                  }]);
                  handleLogAction(currentUser?.username || 'admin', 'CREATE_BATTERY', `Created test battery "${updatedBattery.title}".`);
                  triggerNotification('Test Battery created successfully');
                } else {
                  setBatteries(prev => prev.map(b => b.id === updatedBattery.id ? updatedBattery : b));
                  
                  // if version changed (it increments on publish), save new snapshot
                  setBatteryVersions(prev => {
                    if (!prev.some(v => v.id === `${updatedBattery.id}-${updatedBattery.version}`)) {
                      return [...prev, {
                        id: `${updatedBattery.id}-${updatedBattery.version}`,
                        batteryId: updatedBattery.id,
                        version: updatedBattery.version,
                        snapshot: updatedBattery,
                        publishedAt: now,
                        publishedBy: currentUser?.username || 'admin'
                      }];
                    }
                    return prev;
                  });

                  handleLogAction(currentUser?.username || 'admin', 'UPDATE_BATTERY', `Updated test battery "${updatedBattery.title}".`);
                  triggerNotification('Test Battery updated successfully');
                }
                navigateTo('admin');
                setActiveAdminTab('batteries');
              }}
              onCancel={() => {
                navigateTo('admin');
                setActiveAdminTab('batteries');
              }}
            />
          )}
        </AnimatePresence>
        </ErrorBoundary>
      </main>

      {/* COMPREHENSIVE CLINICAL FOOTER */}
      <footer className="bg-slate-900/90 backdrop-blur-xl text-slate-400 py-12 border-t border-slate-800" id="disclaimer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center gap-2 text-white mb-4">
                <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center">
                  <BrainCircuit className="w-5 h-5 text-white" />
                </div>
                <span className="font-bold text-lg font-sans">MindSqore</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-400 font-sans">
                A scientific screening framework dedicated to making clinical self-evaluation approachable, clean, and highly private.
              </p>
            </div>
            <div className="md:col-span-2">
              <h3 className="text-slate-200 font-semibold text-xs uppercase tracking-wider mb-3 flex items-center gap-2 font-sans">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                <span>Important Screening Disclaimer</span>
              </h3>
              <p className="text-xs leading-relaxed text-slate-400 font-sans">
                The questionnaires provided on MindSqore are evidence-based self-report screening scales designed for educational and informative purposes only. They do not constitute formal psychiatric, psychological, or medical diagnoses, nor do they replace the direct guidance of a licensed mental health professional or primary care physician. If you are experiencing acute distress, thoughts of self-harm, or psychological emergencies, please contact your local clinical emergency services or dial emergency crisis helplines immediately.
              </p>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center text-xs">
            <span className="flex items-center gap-1">
              <span>&copy; 2026 MindSqore. All rights reserved. Built with</span>
              <Heart className="w-3 h-3 text-rose-500 fill-current inline" />
            </span>
            <div className="flex gap-4 mt-4 sm:mt-0 font-medium">
              <button 
                onClick={() => setLegalModalType('privacy')}
                className="hover:text-white transition cursor-pointer text-left"
              >
                Privacy Safeguard Policy
              </button>
              <button 
                onClick={() => setLegalModalType('terms')}
                className="hover:text-white transition cursor-pointer text-left"
              >
                Terms of Screening Service
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* LEGAL & PRIVACY POPUP MODAL */}
      <LegalModal 
        isOpen={!!legalModalType} 
        onClose={() => setLegalModalType(null)} 
        type={legalModalType} 
      />
    </div>
    </NavigationProvider>
  );
}
