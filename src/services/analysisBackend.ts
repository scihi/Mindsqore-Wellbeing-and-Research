import { apiCall } from './researchBackend';

export const analysisAPI = {
  getDrafts: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/analysis-drafts`),
  getVersions: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/analysis-versions`),
  getResults: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/analysis-results`),
  
  createDraft: (projectId: string, payload: any) => apiCall<any>(`/api/research/projects/${projectId}/analysis-drafts`, 'POST', payload),
  getDraft: (draftId: string) => apiCall<any>(`/api/research/analysis-drafts/${draftId}`),
  updateDraft: (draftId: string, payload: any) => apiCall<any>(`/api/research/analysis-drafts/${draftId}`, 'PUT', payload),
  deleteDraft: (draftId: string) => apiCall<any>(`/api/research/analysis-drafts/${draftId}`, 'DELETE'),
  
  publishDraft: (draftId: string) => apiCall<any>(`/api/research/analysis-drafts/${draftId}/publish`, 'POST'),
  runVersion: (versionId: string) => apiCall<any>(`/api/research/analysis-versions/${versionId}/run`, 'POST'),
  
  testDraft: (draftId: string) => apiCall<any>(`/api/research/analysis-drafts/${draftId}/test`, 'POST'),
  
  getVersion: (versionId: string) => apiCall<any>(`/api/research/analysis-versions/${versionId}`),
  getResult: (resultId: string) => apiCall<any>(`/api/research/analysis-results/${resultId}`),
  
  getDatasets: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/dataset-versions`),
  getComputationResults: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/computation-results`)
};
