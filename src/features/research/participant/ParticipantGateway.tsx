import React, { useState, useEffect } from 'react';
import { ResearchPublication, ResearchInstrument, InstrumentVersion, ParticipantSession, RawSubmissionSnapshot, User, ImmutableResponseRecord } from '../../../types';
import { InstrumentRenderer } from '../builder/InstrumentRenderer';
import { ShieldCheck, ArrowRight, UserCheck, AlertTriangle, Key, Save, Clipboard, RefreshCw, X, Check } from 'lucide-react';

interface ParticipantGatewayProps {
  publicationId: string;
  publications: ResearchPublication[];
  instruments: ResearchInstrument[];
  versions: InstrumentVersion[];
  sessions: ParticipantSession[];
  setSessions: React.Dispatch<React.SetStateAction<ParticipantSession[]>>;
  rawSubmissions: RawSubmissionSnapshot[];
  setRawSubmissions: React.Dispatch<React.SetStateAction<RawSubmissionSnapshot[]>>;
  currentUser: User | null;
  onExit: () => void;
}

export function ParticipantGateway({
  publicationId, publications, instruments, versions, sessions, setSessions,
  rawSubmissions, setRawSubmissions, currentUser, onExit
}: ParticipantGatewayProps) {
  const [fetchedPub, setFetchedPub] = useState<ResearchPublication | null>(null);
  const [fetchedVersion, setFetchedVersion] = useState<InstrumentVersion | null>(null);
  const [isLoading, setIsLoading] = useState(!publications.some(p => p.id === publicationId || p.publicId === publicationId));
  const pub = publications.find(p => p.id === publicationId || p.publicId === publicationId) || fetchedPub;
  const [session, setSession] = useState<ParticipantSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // State for resume token inputs
  const [resumeTokenInput, setResumeTokenInput] = useState('');
  const [resumeError, setResumeError] = useState<string | null>(null);
  
  // State for screening answers
  const [screeningAnswers, setScreeningAnswers] = useState<Record<string, string>>({});
  const [screeningError, setScreeningError] = useState<string | null>(null);

  // State for active submission validation feedback
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  
  // Save progress / Token feedback
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // States for Task 4 Session Restart
  const [showRestartPrompt, setShowRestartPrompt] = useState(false);
  const [pendingSession, setPendingSession] = useState<{ session: any; resumeToken: string; responses: any[] } | null>(null);

  useEffect(() => {
     const endpoint = publicationId.startsWith('p-') 
        ? `/api/research/public/studies/${publicationId}`
        : `/api/research/public/publications/${publicationId}`;
     fetch(endpoint)
        .then(res => {
           if (!res.ok) throw new Error('Failed to load study details');
           return res.json();
        })
        .then(data => {
           if (data.publication) {
              setFetchedPub(data.publication);
           }
           if (data.instrumentVersion) {
              setFetchedVersion(data.instrumentVersion);
           }
        })
        .catch(err => {
           console.warn("Could not fetch publication details from backend, falling back to local props", err);
        })
        .finally(() => {
           setIsLoading(false);
        });
  }, [publicationId]);

  useEffect(() => {
     if (!pub) return;
     
     // 1. Initialization Logic
     const participantId = currentUser ? currentUser.id || currentUser.username : 'anon_' + Math.random().toString(36).substring(7);
     
     // 2. Duplicate check
     if (pub.duplicatePolicy === 'one_per_account' && currentUser) {
        const existingSub = rawSubmissions.find(s => s.publicationId === pub.id && s.participantId === participantId);
        if (existingSub) {
           setError('You have already submitted a response for this study.');
           return;
        }
     }
     
     const restoreSession = (bs: any, token: string, answersList: any[] = []) => {
        const reconstructedResponses: Record<string, any> = {};
        answersList.forEach((a: any) => {
           reconstructedResponses[a.questionId] = a.value;
        });

        const restoredSession: ParticipantSession = {
           id: bs.id,
           publicationId: pub.id,
           instrumentVersionId: pub.instrumentVersionId,
           projectId: pub.projectId,
           workspaceId: pub.workspaceId,
           participantId: bs.participantId,
           status: bs.status === 'consent_pending' ? 'awaiting_consent' : (bs.status === 'screener_pending' ? 'awaiting_eligibility' : (bs.status === 'submitted' ? 'submitted' : (bs.status === 'disqualified' ? 'invalidated' : 'in_progress'))),
           startedAt: bs.startedAt,
           lastActivityAt: bs.lastActivityAt,
           currentSectionIndex: 0,
           saveAndResumeToken: token,
           consentState: pub.requireConsent ? (bs.consentAccepted ? 'accepted' : 'pending') : undefined,
           eligibilityState: pub.requireEligibility ? (bs.eligibilityResult?.eligible ? 'passed' : 'pending') : undefined,
           responses: reconstructedResponses
        };

        setSession(restoredSession);
        setSessions(prev => [restoredSession, ...prev]);
        setGeneratedToken(token);
        if (currentUser) {
          localStorage.setItem(`ms_session_${pub.id}`, JSON.stringify({ id: bs.id, resumeToken: token }));
        }
     };

     const initiateNewSession = (pId: string) => {
        fetch('/api/research/participant/sessions', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ publicationId: pub.id, participantId: pId })
        })
        .then(res => {
           if (!res.ok) throw new Error('Failed to initialize backend session');
           return res.json();
        })
        .then(data => {
           const bs = data.session;
           const newSession: ParticipantSession = {
              id: bs.id,
              publicationId: pub.id,
              instrumentVersionId: pub.instrumentVersionId,
              projectId: pub.projectId,
              workspaceId: pub.workspaceId,
              participantId: pId,
              status: bs.status === 'consent_pending' ? 'awaiting_consent' : (bs.status === 'screener_pending' ? 'awaiting_eligibility' : 'in_progress'),
              startedAt: bs.startedAt,
              lastActivityAt: bs.lastActivityAt,
              currentSectionIndex: 0,
              saveAndResumeToken: data.resumeToken,
              consentState: pub.requireConsent ? (bs.consentAccepted ? 'accepted' : 'pending') : undefined,
              eligibilityState: pub.requireEligibility ? (bs.eligibilityResult?.eligible ? 'passed' : 'pending') : undefined,
              responses: {}
           };
           setSession(newSession);
           setSessions(prev => [newSession, ...prev]);
           setGeneratedToken(data.resumeToken);
           if (currentUser) {
             localStorage.setItem(`ms_session_${pub.id}`, JSON.stringify({ id: bs.id, resumeToken: data.resumeToken }));
           }
        })
        .catch(err => {
           console.warn("Using local-only fallback for participant session", err);
           const newSession: ParticipantSession = {
              id: 'sess_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
              publicationId: pub.id,
              instrumentVersionId: pub.instrumentVersionId,
              projectId: pub.projectId,
              workspaceId: pub.workspaceId,
              participantId: pId,
              status: pub.requireConsent ? 'awaiting_consent' : (pub.requireEligibility ? 'awaiting_eligibility' : 'in_progress'),
              startedAt: new Date().toISOString(),
              lastActivityAt: new Date().toISOString(),
              currentSectionIndex: 0,
              consentState: pub.requireConsent ? 'pending' : undefined,
              eligibilityState: pub.requireEligibility ? 'pending' : undefined,
              responses: {}
           };
           setSession(newSession);
           setSessions(prev => [newSession, ...prev]);
        });
     };

     // 3. Find or resume session
     const storedSessionStr = localStorage.getItem(`ms_session_${pub.id}`);
     let storedSession: { id: string; resumeToken: string } | null = null;
     try {
        if (storedSessionStr) storedSession = JSON.parse(storedSessionStr);
     } catch (e) {}

     if (storedSession) {
        const sId = storedSession.id;
        const token = storedSession.resumeToken;
        fetch(`/api/research/participant/sessions/${sId}`)
        .then(res => {
           if (!res.ok) throw new Error();
           return res.json();
        })
        .then(data => {
           const bs = data.session;
           if (bs && bs.status !== 'submitted' && bs.status !== 'archived') {
              const allowRestarts = pub.sessionConfig?.allowSessionRestarts || false;
              if (allowRestarts) {
                 setPendingSession({ session: bs, resumeToken: token, responses: data.responses || [] });
                 setShowRestartPrompt(true);
              } else {
                 restoreSession(bs, token, data.responses || []);
              }
           } else {
              initiateNewSession(participantId);
           }
        })
        .catch(() => {
           initiateNewSession(participantId);
        });
     } else {
        initiateNewSession(participantId);
     }
  }, [pub]);

   const handleResumeSession = () => {
      if (!pendingSession) return;
      const { session: bs, resumeToken: token, responses: answersList } = pendingSession;
      
      const reconstructedResponses: Record<string, any> = {};
      answersList.forEach((a: any) => {
         reconstructedResponses[a.questionId] = a.value;
      });

      const restoredSession: ParticipantSession = {
         id: bs.id,
         publicationId: pub.id,
         instrumentVersionId: pub.instrumentVersionId,
         projectId: pub.projectId,
         workspaceId: pub.workspaceId,
         participantId: bs.participantId,
         status: bs.status === "consent_pending" ? "awaiting_consent" : (bs.status === "screener_pending" ? "awaiting_eligibility" : (bs.status === "submitted" ? "submitted" : (bs.status === "disqualified" ? "invalidated" : "in_progress"))),
         startedAt: bs.startedAt,
         lastActivityAt: bs.lastActivityAt,
         currentSectionIndex: 0,
         saveAndResumeToken: token,
         consentState: pub.requireConsent ? (bs.consentAccepted ? "accepted" : "pending") : undefined,
         eligibilityState: pub.requireEligibility ? (bs.eligibilityResult?.eligible ? "passed" : "pending") : undefined,
         responses: reconstructedResponses
      };

      setSession(restoredSession);
      setSessions(prev => [restoredSession, ...prev]);
      setGeneratedToken(token);
      if (currentUser) {
        localStorage.setItem(`ms_session_${pub.id}`, JSON.stringify({ id: bs.id, resumeToken: token }));
      }
      setShowRestartPrompt(false);
      setPendingSession(null);
   };

   const handleStartFresh = () => {
      if (!pendingSession) return;
      const sId = pendingSession.session.id;
      
      fetch(`/api/research/participant/sessions/${sId}/restart`, {
         method: "POST",
         headers: { "Content-Type": "application/json" }
      })
      .then(res => {
         if (!res.ok) throw new Error("Failed to restart session on backend");
         return res.json();
      })
      .then(data => {
         setScreeningAnswers({});
         setScreeningError(null);
         setValidationErrors([]);
         setGeneratedToken(null);
         
         const newSessId = data.newSessionId;
         fetch(`/api/research/participant/sessions/${newSessId}`)
         .then(res => {
            if (!res.ok) throw new Error();
            return res.json();
         })
         .then(sData => {
            const bs = sData.session;
            const newSession: ParticipantSession = {
               id: bs.id,
               publicationId: pub.id,
               instrumentVersionId: pub.instrumentVersionId,
               projectId: pub.projectId,
               workspaceId: pub.workspaceId,
               participantId: bs.participantId,
               status: bs.status === "consent_pending" ? "awaiting_consent" : (bs.status === "screener_pending" ? "awaiting_eligibility" : "in_progress"),
               startedAt: bs.startedAt,
               lastActivityAt: bs.lastActivityAt,
               currentSectionIndex: 0,
               saveAndResumeToken: data.newResumeToken,
               consentState: pub.requireConsent ? (bs.consentAccepted ? "accepted" : "pending") : undefined,
               eligibilityState: pub.requireEligibility ? (bs.eligibilityResult?.eligible ? "passed" : "pending") : undefined,
               responses: {}
            };
            setSession(newSession);
            setSessions(prev => [newSession, ...prev]);
            setGeneratedToken(data.newResumeToken);
            if (currentUser) {
              localStorage.setItem(`ms_session_${pub.id}`, JSON.stringify({ id: bs.id, resumeToken: data.newResumeToken }));
            }
            setShowRestartPrompt(false);
            setPendingSession(null);
         });
      })
      .catch(err => {
         console.error(err);
         setShowRestartPrompt(false);
         setPendingSession(null);
      });
   };

   if (isLoading) {
     return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
           <div className="text-center space-y-4">
              <RefreshCw className="w-8 h-8 text-purple-600 animate-spin mx-auto" />
              <p className="text-slate-500 font-medium text-sm">Loading study details...</p>
           </div>
        </div>
     );
  }

  if (!pub) return <div className="p-12 text-center text-slate-500 font-bold">Study not found.</div>;
  if (pub.status !== 'active') return <div className="p-12 text-center text-slate-500 font-bold">This study is not currently active.</div>;
  
  if (error) {
     return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
           <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md text-center border border-slate-150">
              <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-slate-900 mb-2 font-sans">Access Denied</h2>
              <p className="text-slate-600 mb-8 text-sm">{error}</p>
              <button onClick={onExit} className="px-6 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-850 transition">Return to Home</button>
           </div>
        </div>
     );
  }
  
  if (!session) return <div className="p-12 text-center text-slate-500">Initializing session...</div>;

  // Save & Resume: Token Restoration
  const handleResumeWithToken = () => {
     setResumeError(null);
     const cleanedToken = resumeTokenInput.trim();
     if (!cleanedToken) {
        setResumeError('Please enter a valid token.');
        return;
     }

     fetch('/api/research/participant/sessions/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeToken: cleanedToken })
     })
     .then(res => {
        if (!res.ok) throw new Error('Opaque token verification failed or expired');
        return res.json();
     })
     .then(data => {
        const bs = data.session;
        const answersList = data.responses || [];
        const reconstructedResponses: Record<string, any> = {};
        answersList.forEach((a: any) => {
           reconstructedResponses[a.questionId] = a.value;
        });

        const restoredSession: ParticipantSession = {
           id: bs.id,
           publicationId: pub.id,
           instrumentVersionId: pub.instrumentVersionId,
           projectId: pub.projectId,
           workspaceId: pub.workspaceId,
           participantId: bs.participantId,
           status: bs.status === 'consent_pending' ? 'awaiting_consent' : (bs.status === 'screener_pending' ? 'awaiting_eligibility' : (bs.status === 'submitted' ? 'submitted' : (bs.status === 'disqualified' ? 'invalidated' : 'in_progress'))),
           startedAt: bs.startedAt,
           lastActivityAt: bs.lastActivityAt,
           currentSectionIndex: 0,
           saveAndResumeToken: cleanedToken,
           consentState: bs.consentAccepted ? 'accepted' : 'pending',
           eligibilityState: bs.eligibilityResult?.eligible ? 'passed' : 'pending',
           responses: reconstructedResponses
        };

        setSession(restoredSession);
        setSessions(prev => prev.map(s => s.id === restoredSession.id ? restoredSession : s));
        setResumeTokenInput('');
        triggerNotificationLocal('Session successfully restored from token!', 'success');
     })
     .catch(err => {
        setResumeError(err.message || 'No session found matching this token.');
     });
  };

  // Generate Resume Token for Current Session
  const handleGenerateResumeToken = () => {
     // Token is already created and provided by the backend at start, so we expose it directly
     if (session.saveAndResumeToken) {
        setGeneratedToken(session.saveAndResumeToken);
     } else {
        const token = 'res_' + Math.random().toString(36).substring(2, 9);
        setGeneratedToken(token);
     }
  };

  const copyTokenToClipboard = () => {
     if (generatedToken) {
        navigator.clipboard.writeText(generatedToken);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
     }
  };

  // Informed Consent Handler
  const handleConsent = (accepted: boolean) => {
     if (!accepted) {
        setError('You must accept the informed consent to participate.');
        return;
     }
     
     fetch(`/api/research/participant/sessions/${session.id}/consent`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consentAccepted: accepted })
     })
     .then(res => {
        if (!res.ok) throw new Error('Failed to record consent');
        return res.json();
     })
     .then(data => {
        const updated = { 
           ...session, 
           consentState: 'accepted' as const, 
           consentTimestamp: new Date().toISOString(),
           status: data.status === 'screener_pending' ? 'awaiting_eligibility' as const : 'in_progress' as const
        };
        setSession(updated);
        setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
     })
     .catch(err => {
        console.error(err);
        const updated = { 
           ...session, 
           consentState: 'accepted' as const, 
           consentTimestamp: new Date().toISOString(),
           status: pub.requireEligibility ? 'awaiting_eligibility' as const : 'in_progress' as const
        };
        setSession(updated);
        setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
     });
  };
  
  // Deterministic Rules Engine Evaluation
  const handleEligibilitySubmit = (e: React.FormEvent) => {
     e.preventDefault();
     setScreeningError(null);

     fetch(`/api/research/participant/sessions/${session.id}/screener`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: screeningAnswers })
     })
     .then(res => {
        if (!res.ok) throw new Error('Screener evaluation failed');
        return res.json();
     })
     .then(data => {
        if (data.result?.eligible) {
           const updated = { 
              ...session, 
              eligibilityState: 'passed' as const,
              status: 'in_progress' as const,
              lastActivityAt: new Date().toISOString()
           };
           setSession(updated);
           setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
        } else {
           const updated = { 
              ...session, 
              eligibilityState: 'failed' as const,
              status: 'invalidated' as const,
              invalidationReason: 'Eligibility Screening Failure',
              invalidatedAt: new Date().toISOString()
           };
           setSession(updated);
           setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
        }
     })
     .catch(err => {
        console.warn("Using offline fallback for screener evaluation", err);
        const config = pub.eligibilityConfiguration;
        if (!config || !config.conditions || config.conditions.length === 0) {
           const updated = { 
              ...session, 
              eligibilityState: 'passed' as const,
              status: 'in_progress' as const
           };
           setSession(updated);
           setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
           return;
        }

        const results = config.conditions.map(c => {
           const answer = screeningAnswers[c.id];
           if (!answer || !answer.trim()) return false;

           const val = answer.trim();
           const target = c.targetValue ? String(c.targetValue).trim() : '';

           switch (c.operator) {
              case 'equals':
                 return val.toLowerCase() === target.toLowerCase();
              case 'not_equals':
                 return val.toLowerCase() !== target.toLowerCase();
              case 'greater_than':
                 return Number(val) > Number(target);
              case 'less_than':
                 return Number(val) < Number(target);
              case 'in':
                 const optionsIn = target.split(',').map(o => o.trim().toLowerCase());
                 return optionsIn.includes(val.toLowerCase());
              case 'not_in':
                 const optionsNotIn = target.split(',').map(o => o.trim().toLowerCase());
                 return !optionsNotIn.includes(val.toLowerCase());
              default:
                 return false;
           }
        });

        const isEligible = config.matchType === 'any' 
           ? results.some(r => r === true) 
           : results.every(r => r === true);

        if (isEligible) {
           const updated = { 
              ...session, 
              eligibilityState: 'passed' as const,
              status: 'in_progress' as const,
              lastActivityAt: new Date().toISOString()
           };
           setSession(updated);
           setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
        } else {
           const updated = { 
              ...session, 
              eligibilityState: 'failed' as const,
              status: 'invalidated' as const,
              invalidationReason: 'Eligibility Screening Failure',
              invalidatedAt: new Date().toISOString()
           };
           setSession(updated);
           setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));
        }
     });
  };

  // Real-time incremental answer logging
  const handleResponsesChange = (updatedResponses: Record<string, any>) => {
     const updated = {
        ...session,
        responses: updatedResponses,
        lastActivityAt: new Date().toISOString()
     };
     setSession(updated);
     setSessions(prev => prev.map(s => s.id === updated.id ? updated : s));

     // Format output records for SQLite backend incremental save
     const formatted = Object.entries(updatedResponses).map(([qId, val]) => ({
        questionId: qId,
        variableName: qId,
        value: String(val),
        codedValue: isNaN(Number(val)) ? val : Number(val),
        timestamp: new Date().toISOString(),
        validationState: 'valid'
     }));

     fetch(`/api/research/participant/sessions/${session.id}/responses`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ responses: formatted })
     }).catch(err => console.error("Auto-save responses error", err));
  };
  
  // Submit Final answers with complete validation
  const handleSubmit = (finalResponses: Record<string, any>) => {
     setValidationErrors([]);
     
     // 1. Session Eligibility Checks
     if (session.status !== 'in_progress') {
        setValidationErrors(['The participant session is not in a state that accepts submissions.']);
        return;
     }

     if (pub.requireConsent && session.consentState !== 'accepted') {
        setValidationErrors(['Informed consent has not been recorded.']);
        return;
     }

     if (pub.requireEligibility && session.eligibilityState !== 'passed') {
        setValidationErrors(['Participant has not successfully cleared screening requirements.']);
        return;
     }

     // 2. Token / Session Expiration Check
     if (session.expiresAt && new Date() > new Date(session.expiresAt)) {
        setValidationErrors(['This collection session has expired.']);
        return;
     }

     // 3. Detailed Instrument Constraints Validation
     const version = fetchedVersion || versions.find(v => v.id === pub.instrumentVersionId);
     if (!version) {
        setValidationErrors(['The exact instrument definition version is missing or has been deleted.']);
        return;
     }

     const errorsList: string[] = [];
     version.sections.forEach(sec => {
        sec.questions.forEach(q => {
           const val = finalResponses[q.id];

           // Required check
           if (q.required) {
              const isEmpty = val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0);
              if (isEmpty) {
                 errorsList.push(`Question "${q.title}" is required.`);
              }
           }

           // Numeric constraints
           if (q.type === 'numeric' && val !== undefined && val !== null && val !== '') {
              const numVal = Number(val);
              if (isNaN(numVal)) {
                 errorsList.push(`Question "${q.title}" requires a valid number.`);
              }
           }
        });
     });

     if (errorsList.length > 0) {
        setValidationErrors(errorsList);
        return;
     }

     // Format output records
     const formattedResponses = Object.entries(finalResponses).map(([questionId, value]) => ({
        questionId,
        variableName: questionId,
        value: String(value)
     }));
     
     // Finalize submission on real SQLite backend
     fetch(`/api/research/participant/sessions/${session.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
     })
     .then(res => {
        if (!res.ok) {
           return res.json().then(d => { throw new Error(d.error || 'Failed to atomically finalize submission.'); });
        }
        return res.json();
     })
     .then(data => {
        const rawSub: RawSubmissionSnapshot = {
           id: data.submission.id,
           sessionId: session.id,
           publicationId: pub.id,
           instrumentId: pub.instrumentId,
           instrumentVersionId: pub.instrumentVersionId,
           workspaceId: pub.workspaceId,
           projectId: pub.projectId,
           participantId: session.participantId,
           submittedAt: data.submission.submittedAt,
           responses: formattedResponses as any,
           processingStatus: 'raw'
        };
        
        const updatedSession = { 
           ...session, 
           status: 'submitted' as const, 
           submittedAt: data.submission.submittedAt,
           responses: finalResponses
        };
        
        setRawSubmissions(prev => [rawSub, ...prev]);
        setSession(updatedSession);
        setSessions(prev => prev.map(s => s.id === updatedSession.id ? updatedSession : s));
         localStorage.removeItem(`ms_session_${pub.id}`);
     })
     .catch(err => {
        setValidationErrors([err.message || 'Failed to submit study. Please retry.']);
     });
  };

  const triggerNotificationLocal = (msg: string, type: 'success' | 'error' | 'info') => {
     // Fallback logger
     console.log(`[Notification] ${type}: ${msg}`);
  };

  const version = fetchedVersion || versions.find(v => v.id === pub?.instrumentVersionId);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
             {showRestartPrompt && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
               <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-slate-150 transform transition-all animate-fade-in space-y-6">
                  <div className="text-center space-y-3">
                     <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <RefreshCw className="w-6 h-6 animate-pulse" />
                     </div>
                     <h3 className="text-xl font-black text-slate-900 tracking-tight">In-Progress Session Found</h3>
                     <p className="text-sm text-slate-500 font-medium leading-relaxed">
                        You have an incomplete submission for this study. Would you like to resume where you left off or start a new session?
                     </p>
                  </div>
                  <div className="flex flex-col gap-3">
                     <button 
                        onClick={handleResumeSession} 
                        className="w-full py-3 px-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 active:scale-[0.98] transition shadow-md flex items-center justify-center gap-2 cursor-pointer"
                     >
                        <Check className="w-4 h-4" /> Resume Session
                     </button>
                     <button 
                        onClick={handleStartFresh} 
                        className="w-full py-3 px-4 bg-white text-rose-600 border border-rose-200 font-bold rounded-xl hover:bg-rose-50 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer"
                     >
                        <X className="w-4 h-4" /> Start Fresh (Archive Current)
                     </button>
                  </div>
               </div>
            </div>
         )}
         <header className="bg-white border-b border-slate-200 py-4 px-6 flex justify-between items-center shadow-sm h-14 flex-shrink-0 z-10">
           <div className="font-bold text-slate-950 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              {pub.title}
           </div>
           <button onClick={onExit} className="text-sm font-semibold text-slate-500 hover:text-slate-800 transition">Exit Session</button>
        </header>
        
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">
           
           {/* Save & Resume Restoration Bar on Hub Start */}
           {session.status !== 'submitted' && session.status !== 'invalidated' && !session.saveAndResumeToken && (
              <div className="max-w-2xl mx-auto mb-6 bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
                 <div className="flex items-center gap-2 text-slate-600 text-xs">
                    <Key className="w-4 h-4 text-purple-600" />
                    <span>Have a local session resume token? Enter it here:</span>
                 </div>
                 <div className="flex w-full md:w-auto gap-2">
                    <input 
                       type="text" 
                       value={resumeTokenInput} 
                       onChange={e => setResumeTokenInput(e.target.value)} 
                       placeholder="e.g. res_xxxxx-xxxxx" 
                       className="flex-1 md:w-48 p-1.5 border rounded-lg text-xs outline-none bg-slate-50"
                    />
                    <button onClick={handleResumeWithToken} className="px-3 py-1.5 bg-slate-900 text-white font-bold rounded-lg hover:bg-slate-800 text-xs transition">
                       Resume
                    </button>
                 </div>
                 {resumeError && <p className="text-xs font-semibold text-rose-500 w-full md:w-auto text-left md:text-right">{resumeError}</p>}
              </div>
           )}

           {session.status === 'awaiting_consent' && (
              <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg overflow-hidden border border-slate-150">
                 <div className="bg-slate-950 p-8 text-white text-center">
                    <ShieldCheck className="w-12 h-12 text-purple-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-black font-sans tracking-tight">Informed Consent Form</h2>
                    <p className="text-slate-400 mt-2 text-xs uppercase tracking-widest font-semibold">Study Intake gateway</p>
                 </div>
                 <div className="p-8 prose prose-slate max-w-none space-y-6 text-sm text-slate-700 leading-relaxed">
                    {pub.consentConfiguration ? (
                       <div className="space-y-4">
                          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                             <strong className="block text-slate-900 mb-1 font-bold text-xs uppercase tracking-wider text-slate-500">Purpose of Research</strong>
                             <p className="text-slate-700">{pub.consentConfiguration.purpose}</p>
                          </div>
                          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                             <strong className="block text-slate-900 mb-1 font-bold text-xs uppercase tracking-wider text-slate-500">Procedures & Requirements</strong>
                             <p className="text-slate-700">{pub.consentConfiguration.procedures}</p>
                          </div>
                          {pub.consentConfiguration.risksAndDiscomforts && (
                             <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                                <strong className="block text-slate-900 mb-1 font-bold text-xs uppercase tracking-wider text-slate-500">Risks & Discomforts</strong>
                                <p className="text-slate-700">{pub.consentConfiguration.risksAndDiscomforts}</p>
                             </div>
                          )}
                          {pub.consentConfiguration.confidentiality && (
                             <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                                <strong className="block text-slate-900 mb-1 font-bold text-xs uppercase tracking-wider text-slate-500">Confidentiality</strong>
                                <p className="text-slate-700">{pub.consentConfiguration.confidentiality}</p>
                             </div>
                          )}
                          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                             <strong className="block text-slate-900 mb-1 font-bold text-xs uppercase tracking-wider text-slate-500">Voluntary Participation</strong>
                             <p className="text-slate-700">{pub.consentConfiguration.voluntaryStatement || "Participation in this research is completely voluntary. You may withdraw at any moment."}</p>
                          </div>
                       </div>
                    ) : (
                       <p>By participating in this study, you agree that your anonymized responses may be logged and utilized exclusively for research and scientific analysis purposes.</p>
                    )}
                 </div>
                 <div className="p-6 bg-slate-50 border-t border-slate-150 flex flex-col sm:flex-row justify-end gap-4">
                    <button onClick={() => handleConsent(false)} className="px-6 py-3 font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition">Decline & Exit</button>
                    <button onClick={() => handleConsent(true)} className="px-8 py-3 font-bold bg-purple-600 text-white hover:bg-purple-700 rounded-xl transition flex justify-center items-center gap-2 shadow-md">I Consent & Continue <ArrowRight className="w-4 h-4" /></button>
                 </div>
              </div>
           )}
           
           {session.status === 'awaiting_eligibility' && (
              <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-lg overflow-hidden border border-slate-150">
                 <div className="bg-slate-950 p-8 text-white text-center">
                    <UserCheck className="w-12 h-12 text-sky-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-black font-sans tracking-tight">Eligibility Screener</h2>
                    <p className="text-slate-400 mt-2 text-xs uppercase tracking-widest font-semibold">Please answer truthfully</p>
                 </div>
                 <form onSubmit={handleEligibilitySubmit} className="p-8 space-y-6">
                    {/* New Conditions Structure */}
                    {pub.eligibilityConfiguration?.conditions?.map(c => (
                       <div key={c.id} className="space-y-2">
                          <label className="block text-sm font-bold text-slate-800">{c.questionText}</label>
                          {c.type === 'yes_no' ? (
                             <div className="flex gap-4">
                                <label className="flex items-center gap-2 p-2 border rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 flex-1 justify-center">
                                   <input 
                                      type="radio" 
                                      name={c.id} 
                                      value="yes" 
                                      checked={screeningAnswers[c.id] === 'yes'} 
                                      onChange={e => setScreeningAnswers({ ...screeningAnswers, [c.id]: e.target.value })}
                                      className="text-purple-600"
                                      required
                                   />
                                   <span className="text-sm font-semibold text-slate-700">Yes</span>
                                </label>
                                <label className="flex items-center gap-2 p-2 border rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 flex-1 justify-center">
                                   <input 
                                      type="radio" 
                                      name={c.id} 
                                      value="no" 
                                      checked={screeningAnswers[c.id] === 'no'} 
                                      onChange={e => setScreeningAnswers({ ...screeningAnswers, [c.id]: e.target.value })}
                                      className="text-purple-600"
                                      required
                                   />
                                   <span className="text-sm font-semibold text-slate-700">No</span>
                                </label>
                             </div>
                          ) : c.type === 'age' ? (
                             <input 
                                type="number" 
                                value={screeningAnswers[c.id] || ''} 
                                onChange={e => setScreeningAnswers({ ...screeningAnswers, [c.id]: e.target.value })}
                                placeholder="Enter age" 
                                className="w-full p-2.5 border border-slate-300 rounded-lg outline-none focus:border-purple-500" 
                                required
                             />
                          ) : (
                             <input 
                                type="text" 
                                value={screeningAnswers[c.id] || ''} 
                                onChange={e => setScreeningAnswers({ ...screeningAnswers, [c.id]: e.target.value })}
                                placeholder="Your answer" 
                                className="w-full p-2.5 border border-slate-300 rounded-lg outline-none focus:border-purple-500" 
                                required
                             />
                          )}
                       </div>
                    ))}

                    {/* Legacy Screener Questions Structure */}
                    {(!pub.eligibilityConfiguration?.conditions || pub.eligibilityConfiguration.conditions.length === 0) && (pub.eligibilityConfiguration as any)?.screenerQuestions?.map(q => (
                       <div key={q.id} className="space-y-2">
                          <label className="block text-sm font-bold text-slate-800">{q.text}</label>
                          {q.type === 'boolean' ? (
                             <div className="flex gap-4">
                                <label className="flex items-center gap-2 p-2 border rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 flex-1 justify-center">
                                   <input 
                                      type="radio" 
                                      name={q.id} 
                                      value="yes" 
                                      checked={screeningAnswers[q.id] === 'yes'} 
                                      onChange={e => setScreeningAnswers({ ...screeningAnswers, [q.id]: e.target.value })}
                                      className="text-purple-600"
                                      required
                                   />
                                   <span className="text-sm font-semibold text-slate-700">Yes</span>
                                </label>
                                <label className="flex items-center gap-2 p-2 border rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 flex-1 justify-center">
                                   <input 
                                      type="radio" 
                                      name={q.id} 
                                      value="no" 
                                      checked={screeningAnswers[q.id] === 'no'} 
                                      onChange={e => setScreeningAnswers({ ...screeningAnswers, [q.id]: e.target.value })}
                                      className="text-purple-600"
                                      required
                                   />
                                   <span className="text-sm font-semibold text-slate-700">No</span>
                                </label>
                             </div>
                          ) : (
                             <input 
                                type="text" 
                                value={screeningAnswers[q.id] || ''} 
                                onChange={e => setScreeningAnswers({ ...screeningAnswers, [q.id]: e.target.value })}
                                placeholder="Your answer" 
                                className="w-full p-2.5 border border-slate-300 rounded-lg outline-none focus:border-purple-500" 
                                required
                             />
                          )}
                       </div>
                    ))}
                    
                    {screeningError && <p className="text-sm font-semibold text-rose-600">{screeningError}</p>}
                    
                    <div className="pt-4 flex justify-end">
                       <button type="submit" className="px-8 py-3 bg-sky-600 text-white font-bold rounded-xl hover:bg-sky-700 transition shadow-md">
                          Submit Screener
                       </button>
                    </div>
                 </form>
              </div>
           )}
           
           {session.status === 'in_progress' && version && (
              <div className="max-w-3xl mx-auto space-y-6">
                 
                 {/* Save and Resume Drawer inside Instrument Renderer */}
                 <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <div className="flex justify-between items-center mb-4">
                       <h3 className="font-bold text-slate-800 text-sm">Active Session Tools</h3>
                       {!generatedToken ? (
                          <button onClick={handleGenerateResumeToken} className="text-xs text-purple-600 font-bold flex items-center gap-1 hover:text-purple-700">
                             <Save className="w-4 h-4" /> Save & Resume Later
                          </button>
                       ) : (
                          <button onClick={() => setGeneratedToken(null)} className="text-slate-400 hover:text-slate-600">
                             <X className="w-4 h-4" />
                          </button>
                       )}
                    </div>
                    
                    {generatedToken && (
                       <div className="bg-purple-50 border border-purple-200 p-4 rounded-xl space-y-3 animate-fade-in text-xs text-purple-950">
                          <p className="font-semibold">Your secure opaque resume token is ready:</p>
                          <div className="flex">
                             <input type="text" readOnly value={generatedToken} className="flex-1 p-2 border border-purple-300 rounded-l-lg bg-white font-mono text-xs select-all outline-none" />
                             <button onClick={copyTokenToClipboard} className="px-4 py-2 bg-purple-600 text-white font-bold rounded-r-lg hover:bg-purple-700 flex items-center gap-1">
                                {copied ? <Check className="w-3.5 h-3.5" /> : <Clipboard className="w-3.5 h-3.5" />}
                                {copied ? 'Copied' : 'Copy'}
                             </button>
                          </div>
                          <p className="text-[11px] text-purple-700">Write this token down. You can enter it on the study start page to resume exactly where you left off. Tokens expire after 24 hours.</p>
                       </div>
                    )}
                 </div>

                 {validationErrors.length > 0 && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-2 text-rose-800">
                       <h4 className="font-bold text-sm flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-600" /> Validation Errors Block Submission:
                       </h4>
                       <ul className="list-disc pl-5 text-xs space-y-1">
                          {validationErrors.map((err, i) => <li key={i}>{err}</li>)}
                       </ul>
                    </div>
                 )}

                 <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 md:p-8">
                    <InstrumentRenderer 
                       version={version} 
                       isPreview={false}
                       initialResponses={session.responses || {}}
                       onSaveAndComplete={handleSubmit}
                       onResponsesChange={handleResponsesChange}
                    />
                 </div>
              </div>
           )}

           {session.status === 'invalidated' && (
              <div className="max-w-md mx-auto text-center py-20 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm mt-12">
                 <AlertTriangle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
                 <h2 className="text-2xl font-black text-slate-900 mb-2">Ineligible for Study</h2>
                 <p className="text-slate-600 text-sm mb-6">
                    {session.invalidationReason === 'Eligibility Screening Failure'
                       ? 'Based on your answers to the screening criteria, you do not meet the eligibility requirements to participate in this specific research study.'
                       : 'This participant session has been invalidated by researchers.'}
                 </p>
                 <button onClick={onExit} className="px-6 py-2.5 bg-slate-950 text-white font-bold rounded-xl hover:bg-slate-850 transition">Return to Home</button>
              </div>
           )}
           
           {session.status === 'submitted' && (
              <div className="max-w-xl mx-auto text-center py-20 bg-white p-12 rounded-2xl border border-slate-200 shadow-sm mt-12">
                 <ShieldCheck className="w-20 h-20 text-emerald-500 mx-auto mb-6" />
                 <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tight">Submission Recorded</h2>
                 <p className="text-md text-slate-600 mb-8">{pub.completionMessage || 'Thank you for your valuable participation. Your responses have been securely archived.'}</p>
                 <button onClick={onExit} className="px-8 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-850 transition shadow-md">Return to Home</button>
              </div>
           )}
        </main>
    </div>
  );
}
