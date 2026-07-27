import { apiCall } from './researchBackend';

export const scoringService = {
  listDrafts: async (projectId: string) => {
    return apiCall<any[]>(`/api/research/projects/${projectId}/scoring-drafts`);
  },
  
  createDraft: async (projectId: string, name: string, description: string, instrumentVersionId: string) => {
    return apiCall<{ id: string }>(`/api/research/projects/${projectId}/scoring-drafts`, 'POST', { name, description, instrumentVersionId });
  },
  
  getDraft: async (draftId: string) => {
    return apiCall<any>(`/api/research/scoring-drafts/${draftId}`);
  },
  
  updateDraft: async (draftId: string, payload: any) => {
    return apiCall<any>(`/api/research/scoring-drafts/${draftId}`, 'PUT', payload);
  },
  
  testDraft: async (draftId: string, cases: any[]) => {
    return apiCall<any>(`/api/research/scoring-drafts/${draftId}/test`, 'POST', { cases });
  },
  
  publishDraft: async (draftId: string) => {
    return apiCall<{ id: string }>(`/api/research/scoring-drafts/${draftId}/publish`, 'POST');
  },
  
  listVersions: async (projectId: string) => {
    return apiCall<any[]>(`/api/research/projects/${projectId}/scoring-versions`);
  },
  
  getVersion: async (versionId: string) => {
    return apiCall<any>(`/api/research/scoring-versions/${versionId}`);
  },
  
  computeRun: async (versionId: string, datasetVersionId: string) => {
    return apiCall<{ id: string }>(`/api/research/scoring-versions/${versionId}/compute`, 'POST', { datasetVersionId });
  },
  
  listResults: async (projectId: string) => {
    return apiCall<any[]>(`/api/research/projects/${projectId}/computation-results`);
  },
  
  getResult: async (resultId: string) => {
    return apiCall<any>(`/api/research/computation-results/${resultId}`);
  }
};
