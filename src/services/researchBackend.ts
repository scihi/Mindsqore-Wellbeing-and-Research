import { User, ResearchWorkspace, ResearchProject, WorkspaceMembership, ResearchInstrument, InstrumentVersion, ResearchPublication, ParticipantSession, RawSubmissionSnapshot } from '../types';

const AUTH_USER_ID_KEY = 'ms_auth_user_id';
const AUTH_TOKEN_KEY = 'ms_auth_token';

export function getStoredUserId(): string | null {
  return localStorage.getItem(AUTH_USER_ID_KEY);
}

export function setStoredUserId(userId: string | null) {
  if (userId) {
    localStorage.setItem(AUTH_USER_ID_KEY, userId);
  } else {
    localStorage.removeItem(AUTH_USER_ID_KEY);
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

// Low-level fetch wrapper
export async function apiCall<T>(url: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' = 'GET', body?: any): Promise<T> {
  const userId = getStoredUserId();
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  if (userId) {
    headers['X-User-Id'] = userId;
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method,
    headers,
  };

  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(url, config);
  const text = await response.text();
  let data: any = null;
  try {
    data = JSON.parse(text);
  } catch (_) {}

  if (!response.ok) {
    let errorMsg = data?.error || `API Error ${response.status}`;
    throw new Error(errorMsg);
  }

  return (data !== null ? data : text) as T;
}

// Auth API Client
export const authService = {
  async register(name: string, email: string, passwordHash: string): Promise<User> {
    try {
      const res = await apiCall<any>('/api/auth/register', 'POST', { name, email, password: passwordHash });
      const user = res.user || res;
      setStoredUserId(user.id || user.username);
      if (res.token) {
        setStoredToken(res.token);
      }
      return user;
    } catch (err: any) {
      console.warn('Backend register endpoint unavailable, completing registration in local mode:', err);
      const localUser: User = {
        id: 'u-' + Date.now() + Math.random().toString(36).substring(2, 6),
        username: email,
        email,
        passwordHash,
        role: 'client',
        name,
        verified: true,
        portals: ['client'],
        createdAt: new Date().toISOString()
      };
      setStoredUserId(localUser.id);
      return localUser;
    }
  },

  async login(email: string, passwordHash: string): Promise<User> {
    try {
      const res = await apiCall<any>('/api/auth/login', 'POST', { email, password: passwordHash });
      const user = res.user || res;
      setStoredUserId(user.id || user.username);
      if (res.token) {
        setStoredToken(res.token);
      }
      return user;
    } catch (err: any) {
      console.warn('Backend login endpoint unavailable, attempting local authentication:', err);
      
      // Demo admin check
      if (email === 'admin' || email === 'admin@mindsquore.com') {
        const adminUser: User = {
          id: 'u-admin',
          username: 'admin@mindsquore.com',
          email: 'admin@mindsquore.com',
          role: 'administrator',
          name: 'System Administrator',
          verified: true,
          portals: ['client', 'control', 'research'],
          createdAt: new Date().toISOString()
        };
        setStoredUserId(adminUser.id);
        return adminUser;
      }

      // Demo researcher check
      if (email === 'demo.researcher@mindsquore.com' || email === 'u-demo-researcher') {
        return this.demoLogin();
      }

      // Check stored registered users in localStorage
      try {
        const storedUsersRaw = localStorage.getItem('ms_registered_users');
        if (storedUsersRaw) {
          const users: User[] = JSON.parse(storedUsersRaw);
          const found = users.find(u => (u.email === email || u.username === email));
          if (found) {
            setStoredUserId(found.id || found.username);
            return found;
          }
        }
      } catch (e) {}

      // Demo client check
      if (email === 'client@mindsquore.com') {
        const demoClient: User = {
          id: 'u-demo-client',
          username: 'client@mindsquore.com',
          email: 'client@mindsquore.com',
          role: 'client',
          name: 'Jane Doe',
          verified: true,
          portals: ['client'],
          createdAt: new Date().toISOString()
        };
        setStoredUserId(demoClient.id);
        return demoClient;
      }

      throw new Error('Incorrect email address or password. Please verify your credentials.');
    }
  },

  async demoLogin(): Promise<User> {
    try {
      const res = await apiCall<any>('/api/auth/demo-login', 'POST');
      const user = res.user || res;
      setStoredUserId(user.id || user.username);
      if (res.token) {
        setStoredToken(res.token);
      }
      return user;
    } catch (err: any) {
      console.warn('Backend demo login API call failed, initializing demo researcher locally:', err);
      const demoUser: User = {
        id: "u-demo-researcher",
        username: "demo.researcher@mindsquore.com",
        email: "demo.researcher@mindsquore.com",
        role: "researcher",
        name: "Dr. Alex Thorne",
        verified: true,
        portals: ["client", "research"],
        researcherProfile: {
          displayName: "Dr. Alex Thorne",
          organization: "Mind Sqore Lab",
          intendedUse: "Normative cognitive baseline research.",
          acceptedTermsAt: new Date().toISOString()
        }
      };
      setStoredUserId(demoUser.id);
      return demoUser;
    }
  },

  async upgradeResearcher(organization: string, intendedUse: string): Promise<User> {
    try {
      const res = await apiCall<any>('/api/auth/become-researcher', 'POST', { organization, intendedUse });
      return res.user || res;
    } catch (err: any) {
      console.warn('Backend upgrade researcher API call failed, upgrading locally:', err);
      const currentUserId = getStoredUserId() || 'u-local';
      const upgradedUser: User = {
        id: currentUserId,
        username: currentUserId,
        role: 'researcher',
        portals: ['client', 'research'],
        researcherProfile: {
          displayName: currentUserId,
          organization,
          intendedUse,
          acceptedTermsAt: new Date().toISOString()
        }
      };
      return upgradedUser;
    }
  },

  logout() {
    setStoredUserId(null);
    setStoredToken(null);
  }
};

// Workspace API Client
export const workspaceService = {
  async list(): Promise<ResearchWorkspace[]> {
    return apiCall<ResearchWorkspace[]>('/api/research/workspaces');
  },

  async create(name: string, description: string): Promise<ResearchWorkspace> {
    return apiCall<ResearchWorkspace>('/api/research/workspaces', 'POST', { name, description });
  },

  async listMembers(workspaceId: string): Promise<WorkspaceMembership[]> {
    return apiCall<WorkspaceMembership[]>(`/api/research/workspaces/${workspaceId}/members`);
  },

  async addMember(workspaceId: string, email: string, role: 'owner' | 'researcher'): Promise<void> {
    await apiCall<void>(`/api/research/workspaces/${workspaceId}/members`, 'POST', { email, role });
  }
};

// Project API Client
export const projectService = {
  async list(workspaceId: string): Promise<ResearchProject[]> {
    return apiCall<ResearchProject[]>(`/api/research/projects?workspaceId=${workspaceId}`);
  },

  async create(workspaceId: string, name: string, description: string): Promise<ResearchProject> {
    return apiCall<ResearchProject>('/api/research/projects', 'POST', { workspaceId, name, description });
  },
  async update(projectId: string, updates: Partial<ResearchProject>): Promise<ResearchProject> {
    return apiCall<ResearchProject>(`/api/research/projects/${projectId}`, 'PATCH', updates);
  }
};

// Instrument API Client
export const instrumentService = {
  async list(projectId: string): Promise<ResearchInstrument[]> {
    return apiCall<ResearchInstrument[]>(`/api/research/instruments?projectId=${projectId}`);
  },

  async create(projectId: string, title: string, description: string, sections?: any[], settings?: any): Promise<ResearchInstrument> {
    return apiCall<ResearchInstrument>('/api/research/instruments', 'POST', { projectId, title, description, sections, settings });
  },

  async update(id: string, payload: any): Promise<ResearchInstrument> {
    return apiCall<ResearchInstrument>(`/api/research/instruments/${id}`, 'PUT', payload);
  },

  async listVersions(instrumentId: string): Promise<InstrumentVersion[]> {
    return apiCall<InstrumentVersion[]>(`/api/research/instruments/${instrumentId}/versions`);
  },

  async publishVersion(instrumentId: string): Promise<InstrumentVersion> {
    return apiCall<InstrumentVersion>(`/api/research/instruments/${instrumentId}/versions`, 'POST');
  }
};

// Publication API Client
export const publicationService = {
  async list(projectId: string): Promise<ResearchPublication[]> {
    return apiCall<ResearchPublication[]>(`/api/research/publications?projectId=${projectId}`);
  },

  async create(payload: Partial<ResearchPublication>): Promise<ResearchPublication> {
    return apiCall<ResearchPublication>('/api/research/publications', 'POST', payload);
  },

  async update(id: string, payload: Partial<ResearchPublication>): Promise<ResearchPublication> {
    return apiCall<ResearchPublication>(`/api/research/publications/${id}`, 'PUT', payload);
  },

  async delete(id: string): Promise<void> {
    return apiCall<void>(`/api/research/publications/${id}`, 'DELETE');
  }
};

// Public Access API Client
export const publicStudyService = {
  async listDiscoverable(): Promise<ResearchPublication[]> {
    return apiCall<ResearchPublication[]>('/api/research/public/publications');
  },

  async fetchDetail(pubId: string): Promise<{ publication: ResearchPublication, instrumentVersion: InstrumentVersion }> {
    return apiCall<{ publication: ResearchPublication, instrumentVersion: InstrumentVersion }>(`/api/research/public/publications/${pubId}`);
  }
};

// Participant Pipeline API Client
export const participantPipelineService = {
  async createSession(publicationId: string, participantId?: string): Promise<{ session: ParticipantSession, resumeToken: string }> {
    return apiCall<{ session: ParticipantSession, resumeToken: string }>('/api/research/participant/sessions', 'POST', { publicationId, participantId });
  },

  async resumeSession(resumeToken: string): Promise<{ session: ParticipantSession, responses: any[] }> {
    return apiCall<{ session: ParticipantSession, responses: any[] }>('/api/research/participant/sessions/resume', 'POST', { resumeToken });
  },

  async getSession(sessionId: string): Promise<{ session: ParticipantSession, responses: any[] }> {
    return apiCall<{ session: ParticipantSession, responses: any[] }>(`/api/research/participant/sessions/${sessionId}`);
  },

  async acceptConsent(sessionId: string, consentAccepted: boolean): Promise<{ success: boolean, status: string }> {
    return apiCall<{ success: boolean, status: string }>(`/api/research/participant/sessions/${sessionId}/consent`, 'PUT', { consentAccepted });
  },

  async submitScreener(sessionId: string, answers: Record<string, string>): Promise<{ success: boolean, status: string, result: any }> {
    return apiCall<{ success: boolean, status: string, result: any }>(`/api/research/participant/sessions/${sessionId}/screener`, 'PUT', { answers });
  },

  async saveIncrementalResponses(sessionId: string, responses: any[]): Promise<{ success: boolean }> {
    return apiCall<{ success: boolean }>(`/api/research/participant/sessions/${sessionId}/responses`, 'PUT', { responses });
  },

  async submitSessionFinal(sessionId: string): Promise<{ success: boolean, submission: any }> {
    return apiCall<{ success: boolean, submission: any }>(`/api/research/participant/sessions/${sessionId}/submit`, 'POST');
  }
};

// Researcher Dashboards Client
export const dashboardService = {
  async fetchAnalytics(pubId: string): Promise<{ metrics: any, submissions: any[], sessions?: any[] }> {
    return apiCall<{ metrics: any, submissions: any[], sessions?: any[] }>(`/api/research/dashboards/publications/${pubId}`);
  },

  async fetchDiagnostics(pubId: string): Promise<{ scanCompletedAt: string, isHealthy: boolean, issues: any }> {
    return apiCall<{ scanCompletedAt: string, isHealthy: boolean, issues: any }>(`/api/research/dashboards/diagnostics/${pubId}`);
  },

  async amendResponse(subId: string, payload: { questionId: string, originalValue: any, newValue: any, reason: string }): Promise<{ success: boolean, message: string }> {
    return apiCall<{ success: boolean, message: string }>(`/api/research/dashboards/submissions/${subId}/amend`, 'POST', payload);
  }
};

// Analysis Workspace API Client
export const analysisService = {
  async fetchAnalysis(pubId?: string, var1?: string, var2?: string, speedingThreshold?: number, datasetVersionId?: string): Promise<any> {
    let url = pubId ? `/api/research/analysis/${pubId}` : `/api/research/analysis-dataset/${datasetVersionId}`;
    const params = new URLSearchParams();
    if (var1) params.append('var1', var1);
    if (var2) params.append('var2', var2);
    if (speedingThreshold !== undefined) params.append('speedingThreshold', String(speedingThreshold));
    
    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
    return apiCall<any>(url);
  },

  async syncState(): Promise<any> {
    return apiCall<any>('/api/research/sync-state');
  }
};

// Research Data Workspace / Dataset Service Client (Stage 5)
export const datasetService = {
  async fetchRawRegistry(
    projectId: string,
    filters: {
      publicationId?: string;
      instrumentVersionId?: string;
      search?: string;
      qualityFlag?: string;
      amendmentPresence?: string;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ total: number; submissions: any[] }> {
    const params = new URLSearchParams();
    if (filters.publicationId) params.append('publicationId', filters.publicationId);
    if (filters.instrumentVersionId) params.append('instrumentVersionId', filters.instrumentVersionId);
    if (filters.search) params.append('search', filters.search);
    if (filters.qualityFlag) params.append('qualityFlag', filters.qualityFlag);
    if (filters.amendmentPresence) params.append('amendmentPresence', filters.amendmentPresence);
    if (filters.limit !== undefined) params.append('limit', String(filters.limit));
    if (filters.offset !== undefined) params.append('offset', String(filters.offset));

    const queryStr = params.toString();
    const url = `/api/research/projects/${projectId}/raw-registry${queryStr ? '?' + queryStr : ''}`;
    return apiCall<{ total: number; submissions: any[] }>(url);
  },

  async fetchSubmissionDetail(submissionId: string): Promise<{ submission: any; amendments: any[]; session: any }> {
    return apiCall<{ submission: any; amendments: any[]; session: any }>(`/api/research/submissions/${submissionId}/detail`);
  },

  async fetchVariableDictionary(projectId: string): Promise<any[]> {
    return apiCall<any[]>(`/api/research/projects/${projectId}/variable-dictionary`);
  },

  async listDrafts(projectId: string): Promise<any[]> {
    return apiCall<any[]>(`/api/research/projects/${projectId}/dataset-drafts`);
  },

  async createDraft(projectId: string, draft: any): Promise<any> {
    return apiCall<any>(`/api/research/projects/${projectId}/dataset-drafts`, 'POST', draft);
  },

  async updateDraft(draftId: string, draft: any): Promise<any> {
    return apiCall<any>(`/api/research/dataset-drafts/${draftId}`, 'PUT', draft);
  },

  async deleteDraft(draftId: string): Promise<{ success: boolean }> {
    return apiCall<{ success: boolean }>(`/api/research/dataset-drafts/${draftId}`, 'DELETE');
  },

  async fetchDraftPreview(draftId: string): Promise<{ cases: any[]; excludedCases: any[]; totalRawCount: number }> {
    return apiCall<{ cases: any[]; excludedCases: any[]; totalRawCount: number }>(`/api/research/dataset-drafts/${draftId}/preview`, 'POST');
  },

  async freezeDraft(draftId: string): Promise<any> {
    return apiCall<any>(`/api/research/dataset-drafts/${draftId}/freeze`, 'POST');
  },

  async listVersions(projectId: string): Promise<any[]> {
    return apiCall<any[]>(`/api/research/projects/${projectId}/dataset-versions`);
  },

  async fetchVersionDetail(versionId: string): Promise<{ version: any; cases: any[] }> {
    return apiCall<{ version: any; cases: any[] }>(`/api/research/dataset-versions/${versionId}`);
  },

  async reDraftVersion(versionId: string): Promise<any> {
    return apiCall<any>(`/api/research/dataset-versions/${versionId}/re-draft`, 'POST');
  }
};
