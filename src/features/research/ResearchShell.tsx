import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useParams, Navigate } from 'react-router-dom';
import { User, ResearchWorkspace, ResearchProject, WorkspaceMembership, ProjectMembership, WorkspaceInvitation, ResearchActivityEvent, ResearchInstrument, InstrumentVersion, ResearchPublication, ParticipantSession, RawSubmissionSnapshot, Questionnaire } from '../../types';
import { GeminiChatbox } from '../../components/chat/GeminiChatbox';
import { Sparkles } from 'lucide-react';
import { ResearchHub } from './ResearchHub';
import { initAuth, googleSignIn, logout as googleLogout } from '../../lib/googleAuth';
import { User as FirebaseUser } from 'firebase/auth';
import { ProjectDashboard } from './ProjectDashboard';
import { WorkspaceSettings } from './WorkspaceSettings';
import { SurveyBuilder } from './builder/SurveyBuilder';
import { PublicationWorkspace } from './builder/PublicationWorkspace';
import { AnalysisWorkspace } from './analysis/AnalysisWorkspace';
import { AnalyzeWorkspace } from './analysis/AnalyzeWorkspace';
import { ModelingWorkspace } from './modeling/ModelingWorkspace';
import { PsychometricsWorkspace } from './psychometrics/PsychometricsWorkspace';
import { EfaWorkspace } from './efa/EfaWorkspace';
import { PublicationManagement } from './PublicationManagement';

interface ResearchShellProps {
  currentUser: User;
  users: User[];
  workspaces: ResearchWorkspace[];
  setWorkspaces: React.Dispatch<React.SetStateAction<ResearchWorkspace[]>>;
  projects: ResearchProject[];
  setProjects: React.Dispatch<React.SetStateAction<ResearchProject[]>>;
  workspaceMemberships: WorkspaceMembership[];
  setWorkspaceMemberships: React.Dispatch<React.SetStateAction<WorkspaceMembership[]>>;
  projectMemberships: ProjectMembership[];
  setProjectMemberships: React.Dispatch<React.SetStateAction<ProjectMembership[]>>;
  invitations: WorkspaceInvitation[];
  setInvitations: React.Dispatch<React.SetStateAction<WorkspaceInvitation[]>>;
  events: ResearchActivityEvent[];
  setEvents: React.Dispatch<React.SetStateAction<ResearchActivityEvent[]>>;
  instruments: ResearchInstrument[];
  setInstruments: React.Dispatch<React.SetStateAction<ResearchInstrument[]>>;
  versions: InstrumentVersion[];
  setVersions: React.Dispatch<React.SetStateAction<InstrumentVersion[]>>;
  publications: ResearchPublication[];
  setPublications: React.Dispatch<React.SetStateAction<ResearchPublication[]>>;
  participantSessions: ParticipantSession[];
  setParticipantSessions: React.Dispatch<React.SetStateAction<ParticipantSession[]>>;
  rawSubmissions: RawSubmissionSnapshot[];
  setRawSubmissions: React.Dispatch<React.SetStateAction<RawSubmissionSnapshot[]>>;
  questionnaires?: Questionnaire[];
  triggerNotification: (msg: string, type?: 'success'|'error'|'info') => void;
}

function sanitizeSubmissions(subs: RawSubmissionSnapshot[]): RawSubmissionSnapshot[] {
  if (!subs || !Array.isArray(subs)) return [];
  return subs.map(sub => {
    try {
      if (!sub || !sub.responses) return sub;
      
      let parsedResponses = sub.responses;
      let isString = false;

      while (typeof parsedResponses === 'string') {
        try {
          parsedResponses = JSON.parse(parsedResponses as any);
          isString = true;
        } catch (e) {
          break; 
        }
      }
      
      let sanitized: any = parsedResponses;
      
      if (Array.isArray(parsedResponses)) {
        sanitized = parsedResponses.map((item: any) => {
          if (!item || typeof item !== 'object') return item;
          const newItem = { ...item };
          
          if (
            newItem.value === undefined || 
            newItem.value === null || 
            (typeof newItem.value === 'number' && isNaN(newItem.value)) ||
            newItem.value === 'NaN'
          ) {
            newItem.value = null;
          }
          
          if (
            newItem.codedValue === undefined || 
            newItem.codedValue === null || 
            (typeof newItem.codedValue === 'number' && isNaN(newItem.codedValue)) ||
            newItem.codedValue === 'NaN'
          ) {
            newItem.codedValue = null;
          }
          
          return newItem;
        });
      } else if (parsedResponses && typeof parsedResponses === 'object') {
        sanitized = {};
        for (const [key, val] of Object.entries(parsedResponses)) {
          if (
            val === undefined || 
            val === null || 
            (typeof val === 'number' && isNaN(val)) ||
            val === 'NaN'
          ) {
            sanitized[key] = null;
          } else {
            sanitized[key] = val;
          }
        }
      }
      
      return {
        ...sub,
        responses: isString ? JSON.stringify(sanitized) : sanitized
      };
    } catch (e) {
      console.error("Error during submission responses sanitization:", e);
      return sub;
    }
  });
}

export function ResearchShell(props: ResearchShellProps) {
  const navigate = useNavigate();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(
    props.currentUser ? (props.workspaceMemberships.find(m => m.userId === (props.currentUser.id || props.currentUser.username))?.workspaceId || null) : null
  );
  
  // Google Workspace Auth State
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);

  const sanitizedRawSubmissions = React.useMemo(() => {
    return sanitizeSubmissions(props.rawSubmissions);
  }, [props.rawSubmissions]);

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleAccessToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const isAdmin = props.currentUser?.role === 'administrator';

  // Synchronize active workspace ID when memberships or user changes
  React.useEffect(() => {
    const isDemoUser = props.currentUser?.id === 'u-demo-researcher' || props.currentUser?.username === 'demo.researcher@mindsquore.com' || props.currentUser?.role === 'researcher';
    if ((isAdmin || isDemoUser) && props.workspaces.length > 0 && !activeWorkspaceId) {
      const demoWs = props.workspaces.find(w => w.id === 'w-demo-workspace');
      setActiveWorkspaceId(demoWs ? demoWs.id : props.workspaces[0].id);
      return;
    }

    const currentUserId = props.currentUser ? (props.currentUser.id || props.currentUser.username) : null;
    const userWorkspaceIds = currentUserId
      ? props.workspaceMemberships
          .filter(m => m.userId === currentUserId || m.userId === props.currentUser?.id || m.userId === props.currentUser?.username || m.userId === 'u-demo-researcher' || m.userId === 'demo.researcher@mindsquore.com')
          .map(m => m.workspaceId)
      : [];
    
    if (userWorkspaceIds.length > 0) {
      if (!activeWorkspaceId || !userWorkspaceIds.includes(activeWorkspaceId)) {
        const preferred = userWorkspaceIds.includes('w-demo-workspace') ? 'w-demo-workspace' : userWorkspaceIds[0];
        setActiveWorkspaceId(preferred);
      }
    } else {
      if (props.workspaces.length > 0 && !activeWorkspaceId) {
        const demoWs = props.workspaces.find(w => w.id === 'w-demo-workspace');
        setActiveWorkspaceId(demoWs ? demoWs.id : props.workspaces[0].id);
      }
    }
  }, [props.workspaceMemberships, props.workspaces, props.currentUser, activeWorkspaceId, isAdmin]);

  // Authorize User Workspaces
  const currentUserId = props.currentUser ? (props.currentUser.id || props.currentUser.username) : null;
  const isDemoResearcher = props.currentUser?.id === 'u-demo-researcher' || props.currentUser?.username === 'demo.researcher@mindsquore.com' || props.currentUser?.role === 'researcher';
  const myWorkspaceIds = currentUserId
    ? props.workspaceMemberships
        .filter(m => m.userId === currentUserId || m.userId === props.currentUser?.id || m.userId === props.currentUser?.username || m.userId === 'u-demo-researcher' || m.userId === 'demo.researcher@mindsquore.com')
        .map(m => m.workspaceId)
    : [];
    
  const myWorkspaces = (isAdmin || isDemoResearcher || myWorkspaceIds.length === 0)
    ? props.workspaces.filter(w => w.status !== 'archived')
    : props.workspaces.filter(w => myWorkspaceIds.includes(w.id) && w.status !== 'archived');



  const logEvent = (action: string, resourceType: 'workspace'|'project'|'membership'|'invitation', resourceId: string, details: string) => {
    props.setEvents(prev => [{
      id: 'evt-' + Date.now() + Math.random().toString(36).substring(2,6),
      workspaceId: activeWorkspaceId!,
      projectId: resourceType === 'project' ? resourceId : undefined,
      userId: props.currentUser?.id || props.currentUser?.username || 'guest',
      action,
      resourceType,
      resourceId,
      details,
      timestamp: new Date().toISOString()
    }, ...prev]);
  };

  return (
    <Routes>
      <Route path="/" element={
        <ResearchHub
          {...props}
          myWorkspaces={myWorkspaces}
          activeWorkspaceId={activeWorkspaceId}
          setActiveWorkspaceId={setActiveWorkspaceId}
          navigateToProject={(id) => navigate(`/research/projects/${id}`)}
          onOpenSettings={() => navigate('/research/settings')}
          onOpenPublications={() => navigate('/research/publications')}
          logEvent={logEvent}
          
          
          
          
        />
      } />
      <Route path="/settings" element={
        <RoutedWorkspaceSettings 
          props={props} 
          activeWorkspaceId={activeWorkspaceId} 
          logEvent={logEvent} 
        />
      } />
      <Route path="/publications" element={
        <RoutedPublicationManagement 
          props={props} 
          activeWorkspaceId={activeWorkspaceId} 
          logEvent={logEvent} 
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
      <Route path="/projects/:projectId" element={
        <RoutedProjectDashboard 
          props={props} 
          activeWorkspaceId={activeWorkspaceId!} 
          logEvent={logEvent} 
           
           
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
      <Route path="/projects/:projectId/instruments/:instrumentId" element={
        <RoutedSurveyBuilder 
          props={props} 
          activeWorkspaceId={activeWorkspaceId!}
          logEvent={logEvent} 
           
           
        />
      } />
      <Route path="/projects/:projectId/publications/:pubId" element={
        <RoutedPublicationWorkspace 
          props={props} 
          logEvent={logEvent} 
           
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
      
      {/* Workspace Redirections */}
      <Route path="/projects/:projectId/trends" element={
        <NavigateWithParams to="/research/projects/:projectId?tab=trends" />
      } />
      <Route path="/projects/:projectId/publications/:pubId/ai-report" element={
        <NavigateWithParams to="/research/projects/:projectId?tab=ai_analysis&pubId=:pubId" />
      } />

      {/* Workspaces (scoring, psychometrics, efa, modeling, and explore) */}
      <Route path="/projects/:projectId/publications/:pubId/explore" element={
        <RoutedWorkspaceWrapper 
          type="explore" 
          props={props} 
           
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
      <Route path="/projects/:projectId/datasets/:datasetVersionId/explore" element={
        <RoutedWorkspaceWrapper 
          type="explore" 
          props={props} 
           
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
      <Route path="/projects/:projectId/datasets/:datasetVersionId/modeling" element={
        <RoutedWorkspaceWrapper 
          type="modeling" 
          props={props} 
           
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
      <Route path="/projects/:projectId/datasets/:datasetVersionId/psychometrics" element={
        <RoutedWorkspaceWrapper 
          type="psychometrics" 
          props={props} 
           
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
      <Route path="/projects/:projectId/datasets/:datasetVersionId/efa" element={
        <RoutedWorkspaceWrapper 
          type="efa" 
          props={props} 
           
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
      <Route path="/projects/:projectId/datasets/:datasetVersionId/analyze" element={
        <RoutedWorkspaceWrapper 
          type="analyze" 
          props={props} 
           
          sanitizedRawSubmissions={sanitizedRawSubmissions}
        />
      } />
    </Routes>
  );
}

// Helper component to redirect routes while substituting active route parameters
function NavigateWithParams({ to }: { to: string }) {
  const params = useParams();
  let target = to;
  for (const [key, val] of Object.entries(params)) {
    target = target.replace(`:${key}`, val || '');
    if (key === 'pubId') {
      target = target.replace(`:pubId`, val || '');
    }
  }
  return <Navigate to={target} replace />;
}

function RoutedWorkspaceSettings({ props, activeWorkspaceId, logEvent }: any) {
  const navigate = useNavigate();
  return (
    <WorkspaceSettings
      {...props}
      workspaceId={activeWorkspaceId!}
      onBack={() => navigate('/research')}
      logEvent={logEvent}
    />
  );
}

function RoutedPublicationManagement({ props, activeWorkspaceId, logEvent, sanitizedRawSubmissions }: any) {
  const navigate = useNavigate();
  return (
    <PublicationManagement
      publications={props.publications}
      setPublications={props.setPublications}
      projects={props.projects}
      instruments={props.instruments}
      sessions={props.participantSessions}
      rawSubmissions={sanitizedRawSubmissions}
      onOpenPublication={(pubId, projId) => navigate(`/research/projects/${projId}/publications/${pubId}`)}
      onBack={() => navigate('/research')}
      triggerNotification={props.triggerNotification}
      logEvent={logEvent}
      activeWorkspaceId={activeWorkspaceId!}
    />
  );
}

function RoutedProjectDashboard({ props, activeWorkspaceId, logEvent, sanitizedRawSubmissions }: any) {
  const { projectId } = useParams();
  const navigate = useNavigate();
  return (
    <ProjectDashboard
      {...props}
      rawSubmissions={sanitizedRawSubmissions}
      activeWorkspaceId={activeWorkspaceId!}
      projectId={projectId!}
      onBack={() => navigate('/research')}
      onOpenInstrument={(instId) => navigate(`/research/projects/${projectId}/instruments/${instId}`)}
      onOpenPublication={(pubId) => navigate(`/research/projects/${projectId}/publications/${pubId}`)}
      onOpenAnalysis={(pubId) => navigate(`/research/projects/${projectId}/publications/${pubId}/explore`)}
      onExploreDatasetAnalysis={(versionId) => navigate(`/research/projects/${projectId}/datasets/${versionId}/explore`)}
      onOpenModeling={() => navigate(`/research/projects/${projectId}/datasets/active/modeling`)}
      onExploreDatasetModeling={(versionId) => navigate(`/research/projects/${projectId}/datasets/${versionId}/modeling`)}
      onOpenPsychometrics={() => navigate(`/research/projects/${projectId}/datasets/active/psychometrics`)}
      onExploreDatasetPsychometrics={(versionId) => navigate(`/research/projects/${projectId}/datasets/${versionId}/psychometrics`)}
      onOpenEfa={() => navigate(`/research/projects/${projectId}/datasets/active/efa`)}
      onExploreDatasetEfa={(versionId) => navigate(`/research/projects/${projectId}/datasets/${versionId}/efa`)}
      onOpenAnalyze={() => navigate(`/research/projects/${projectId}/datasets/active/analyze`)}
      onExploreDatasetAnalyze={(versionId) => navigate(`/research/projects/${projectId}/datasets/${versionId}/analyze`)}
      logEvent={logEvent}
    />
  );
}

function RoutedPublicationWorkspace({ props, logEvent, googleAccessToken, sanitizedRawSubmissions }: any) {
  const { projectId, pubId } = useParams();
  const navigate = useNavigate();
  
  const activePub = props.publications.find((p: any) => p.id === pubId);
  const activeProject = activePub ? props.projects.find((p: any) => p.id === activePub.projectId) : undefined;
  if (pubId && activePub) {
    const pubWorkspaceId = activeProject?.workspaceId;
    const userWorkspaceIds = props.currentUser
      ? props.workspaceMemberships
          .filter((m: any) => m.userId === (props.currentUser.id || props.currentUser.username))
          .map((m: any) => m.workspaceId)
      : [];
    const hasWorkspaceAccess = pubWorkspaceId && userWorkspaceIds.includes(pubWorkspaceId);
    const userId = props.currentUser ? (props.currentUser.id || props.currentUser.username) : null;
    const isProjectMember = props.projectMemberships.some((m: any) => m.projectId === activePub.projectId && m.userId === userId);
    const isProjectOwner = props.projects.some((p: any) => p.id === activePub.projectId && p.ownerId === userId);
    const isWorkspaceOwner = pubWorkspaceId && props.workspaces.some((w: any) => w.id === pubWorkspaceId && w.ownerId === userId);
    
    if (!hasWorkspaceAccess && !isProjectMember && !isProjectOwner && !isWorkspaceOwner) {
      return (
        <div className="p-8 max-w-md mx-auto text-center mt-20 bg-white border border-rose-200 rounded-2xl shadow-sm">
          <h2 className="text-xl font-bold text-rose-600 mb-2">Access Denied</h2>
          <p className="text-slate-600 mb-4">You are not authorized to manage this publication.</p>
          <button onClick={() => navigate('/research')} className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-850 transition">Return to Hub</button>
        </div>
      );
    }
  }

  return (
    <PublicationWorkspace
      publicationId={pubId!}
      publications={props.publications}
      setPublications={props.setPublications}
      instruments={props.instruments}
      versions={props.versions}
      currentUser={props.currentUser}
      rawSubmissions={sanitizedRawSubmissions}
      sessions={props.participantSessions}
      onBack={() => navigate(`/research/projects/${projectId}`)}
      onOpenAnalysis={(id) => navigate(`/research/projects/${projectId}/publications/${id}/explore`)}
      triggerNotification={props.triggerNotification}
      logEvent={logEvent}
      
    />
  );
}

function RoutedSurveyBuilder({ props, activeWorkspaceId, logEvent }: any) {
  const { projectId, instrumentId } = useParams();
  const navigate = useNavigate();
  return (
    <SurveyBuilder
      {...props}
      projectId={projectId!}
      instrumentId={instrumentId!}
      workspaceId={activeWorkspaceId!}
      onOpenPublication={(id) => navigate(`/research/projects/${projectId}/publications/${id}`)}
      onBack={() => navigate(`/research/projects/${projectId}`)}
      triggerNotification={props.triggerNotification}
      logEvent={logEvent}
    />
  );
}

function RoutedWorkspaceWrapper({ 
  type, 
  props, 
  googleAccessToken, 
  sanitizedRawSubmissions 
}: { 
  type: 'explore' | 'modeling' | 'psychometrics' | 'efa' | 'analyze'; 
  props: any; 
  googleAccessToken?: string | null; 
  sanitizedRawSubmissions: any[]; 
}) {
  const { projectId, datasetVersionId, pubId } = useParams();
  const navigate = useNavigate();

  // Handle "active" or undefined version references
  const actualDatasetVersionId = datasetVersionId === 'active' ? undefined : datasetVersionId;
  const isChatVisible = !!actualDatasetVersionId;

  const renderWorkspace = () => {
    switch (type) {
      case 'explore':
        return (
          <AnalysisWorkspace
            projectId={projectId || undefined}
            publicationId={pubId || undefined}
            datasetVersionId={actualDatasetVersionId}
            
            onBack={() => {
              if (projectId) {
                navigate(`/research/projects/${projectId}`);
              } else {
                navigate('/research');
              }
            }}
            triggerNotification={props.triggerNotification}
          />
        );
      case 'modeling':
        return (
          <ModelingWorkspace
            projectId={projectId || undefined}
            datasetVersionId={actualDatasetVersionId}
            
            onBack={() => {
              if (projectId) {
                navigate(`/research/projects/${projectId}`);
              } else {
                navigate('/research');
              }
            }}
            triggerNotification={props.triggerNotification}
          />
        );
      case 'psychometrics':
        return (
          <PsychometricsWorkspace
            projectId={projectId || undefined}
            datasetVersionId={actualDatasetVersionId}
            
            onBack={() => {
              if (projectId) {
                navigate(`/research/projects/${projectId}`);
              } else {
                navigate('/research');
              }
            }}
            triggerNotification={props.triggerNotification}
          />
        );
      case 'efa':
        return (
          <EfaWorkspace
            projectId={projectId || undefined}
            datasetVersionId={actualDatasetVersionId}
            
            onBack={() => {
              if (projectId) {
                navigate(`/research/projects/${projectId}`);
              } else {
                navigate('/research');
              }
            }}
            triggerNotification={props.triggerNotification}
            rawSubmissions={sanitizedRawSubmissions}
          />
        );
      case 'analyze':
        return (
          <AnalyzeWorkspace
            projectId={projectId || undefined}
            datasetVersionId={actualDatasetVersionId}
            
            onBack={() => {
              if (projectId) {
                navigate(`/research/projects/${projectId}`);
              } else {
                navigate('/research');
              }
            }}
            triggerNotification={props.triggerNotification}
          />
        );
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <div className="flex-1 overflow-auto">
        {renderWorkspace()}
      </div>
      
      {isChatVisible && (
        <div className="w-[400px] border-l border-slate-200 bg-white flex flex-col shadow-xl z-20">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
             <div>
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  AI Data Insight
                </h3>
                <p className="text-[10px] text-slate-500 mt-1 uppercase tracking-wider font-bold">Psychometric Assistant</p>
             </div>
          </div>
          <div className="flex-1 min-h-0">
             <GeminiChatbox mode="researcher" contextId={actualDatasetVersionId!} />
          </div>
        </div>
      )}
    </div>
  );
}

