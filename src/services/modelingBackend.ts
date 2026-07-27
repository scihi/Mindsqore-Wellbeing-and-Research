import { apiCall } from './researchBackend';

export const modelingAPI = {
  getDrafts: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/model-drafts`),
  getVersions: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/model-versions`),
  getResults: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/model-results`),
  
  createDraft: (projectId: string, payload: any) => apiCall<any>(`/api/research/projects/${projectId}/model-drafts`, 'POST', payload),
  getDraft: (draftId: string) => apiCall<any>(`/api/research/model-drafts/${draftId}`),
  updateDraft: (draftId: string, payload: any) => apiCall<any>(`/api/research/model-drafts/${draftId}`, 'PUT', payload),
  deleteDraft: (draftId: string) => apiCall<any>(`/api/research/model-drafts/${draftId}`, 'DELETE'),
  
  publishDraft: (draftId: string) => apiCall<any>(`/api/research/model-drafts/${draftId}/publish`, 'POST'),
  runVersion: (versionId: string) => apiCall<any>(`/api/research/model-versions/${versionId}/run`, 'POST'),
  
  testDraft: (draftId: string) => apiCall<any>(`/api/research/model-drafts/${draftId}/test`, 'POST'),
  
  getVersion: (versionId: string) => apiCall<any>(`/api/research/model-versions/${versionId}`),
  getResult: (resultId: string) => apiCall<any>(`/api/research/model-results/${resultId}`),
  
  getDatasets: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/dataset-versions`),
  getComputationResults: (projectId: string) => apiCall<any[]>(`/api/research/projects/${projectId}/computation-results`)
};
