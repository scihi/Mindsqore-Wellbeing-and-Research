import { apiCall } from './researchBackend';

export const psychometricAPI = {
  getDrafts: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/psychometric-drafts`),
  getVersions: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/psychometric-versions`),
  getResults: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/psychometric-results`),
  
  createDraft: (projectId: string, payload: any) => apiCall<any>(`/api/research/projects/${projectId}/psychometric-drafts`, 'POST', payload),
  getDraft: (draftId: string) => apiCall<any>(`/api/research/psychometric-drafts/${draftId}`),
  updateDraft: (draftId: string, payload: any) => apiCall<any>(`/api/research/psychometric-drafts/${draftId}`, 'PUT', payload),
  deleteDraft: (draftId: string) => apiCall<any>(`/api/research/psychometric-drafts/${draftId}`, 'DELETE'),
  
  publishDraft: (draftId: string) => apiCall<any>(`/api/research/psychometric-drafts/${draftId}/publish`, 'POST'),
  runVersion: (versionId: string) => apiCall<any>(`/api/research/psychometric-versions/${versionId}/run`, 'POST'),
  
  testDraft: (draftId: string) => apiCall<any>(`/api/research/psychometric-drafts/${draftId}/test`, 'POST'),
  
  getVersion: (versionId: string) => apiCall<any>(`/api/research/psychometric-versions/${versionId}`),
  getResult: (resultId: string) => apiCall<any>(`/api/research/psychometric-results/${resultId}`),
  
  getDatasets: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/dataset-versions`),
  getComputationResults: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/computation-results`)
};
