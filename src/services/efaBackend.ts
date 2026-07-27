import { apiCall } from './researchBackend';

export const efaAPI = {
  getDrafts: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/efa-drafts`),
  getVersions: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/efa-versions`),
  getResults: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/efa-results`),
  
  createDraft: (projectId: string, payload: any) => apiCall<any>(`/api/research/projects/${projectId}/efa-drafts`, 'POST', payload),
  getDraft: (draftId: string) => apiCall<any>(`/api/research/efa-drafts/${draftId}`),
  updateDraft: (draftId: string, payload: any) => apiCall<any>(`/api/research/efa-drafts/${draftId}`, 'PUT', payload),
  deleteDraft: (draftId: string) => apiCall<any>(`/api/research/efa-drafts/${draftId}`, 'DELETE'),
  
  publishDraft: (draftId: string) => apiCall<any>(`/api/research/efa-drafts/${draftId}/publish`, 'POST'),
  runVersion: (versionId: string) => apiCall<any>(`/api/research/efa-versions/${versionId}/run`, 'POST'),
  
  testDraft: (draftId: string) => apiCall<any>(`/api/research/efa-drafts/${draftId}/test`, 'POST'),
  
  getVersion: (versionId: string) => apiCall<any>(`/api/research/efa-versions/${versionId}`),
  getResult: (resultId: string) => apiCall<any>(`/api/research/efa-results/${resultId}`),
  
  getDatasets: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/dataset-versions`),
  getComputationResults: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/computation-results`)
};
