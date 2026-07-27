import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  CheckCircle2, 
  AlertTriangle, 
  Award, 
  MessageSquare, 
  ChevronRight, 
  Star, 
  Hammer, 
  Check, 
  Lock 
} from 'lucide-react';
import { BatterySession, TestBattery, HumanRating, AdjudicationRecord, CreativityDimension } from '../../types';
import { calculateBatteryResults, getBatterySnapshot } from '../../services/batteryEngine';

interface BatteryRaterQueueProps {
  sessions: BatterySession[];
  batteries: TestBattery[];
  currentUser: any;
  onUpdateSession: (updatedSession: BatterySession) => void;
  triggerNotification: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function BatteryRaterQueue({
  sessions,
  batteries,
  currentUser,
  onUpdateSession,
  triggerNotification
}: BatteryRaterQueueProps) {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  
  // Scoring inputs
  const [originalityScore, setOriginalityScore] = useState<number>(3);
  const [elaborationScore, setElaborationScore] = useState<number>(3);
  const [raterComments, setRaterComments] = useState<string>('');
  
  // Adjudication inputs
  const [adjudicatedScore, setAdjudicatedScore] = useState<number>(3);
  const [adjudicationReason, setAdjudicationReason] = useState<string>('');

  const awaitingSessions = sessions.filter(s => s.status === 'awaiting_human_scoring');
  const selectedSession = sessions.find(s => s.id === selectedSessionId);
  const selectedBattery = selectedSession ? getBatterySnapshot(selectedSession.batteryId, selectedSession.batteryVersion) : null;

  // Find components that are creativity based
  const pendingComponents = selectedBattery 
    ? selectedBattery.components.filter(c => c.type === 'divergent_thinking' || c.type === 'creativity_prompt')
    : [];

  const handleRateResponse = (compId: string, qId: string) => {
    if (!selectedSession || !selectedBattery) return;

    const raterId = currentUser ? currentUser.id || currentUser.username : 'admin-rater-1';

    // Create new ratings
    const newRating1: HumanRating = {
      id: `rate-orig-${Date.now()}`,
      sessionId: selectedSession.id,
      componentId: compId,
      questionId: qId,
      raterId,
      dimension: 'originality',
      score: originalityScore,
      comments: raterComments,
      ratedAt: new Date().toISOString()
    };

    const newRating2: HumanRating = {
      id: `rate-elab-${Date.now()}`,
      sessionId: selectedSession.id,
      componentId: compId,
      questionId: qId,
      raterId,
      dimension: 'elaboration',
      score: elaborationScore,
      comments: raterComments,
      ratedAt: new Date().toISOString()
    };

    const existingRatings = selectedSession.humanRatings || [];
    const updatedRatings = [...existingRatings, newRating1, newRating2];

    // Check if discrepant ratings exist between originality and elaboration
    // Or if we need adjudication based on extreme scoring gaps
    const isDiscrepant = Math.abs(originalityScore - elaborationScore) >= 3;

    let updatedSession: BatterySession = {
      ...selectedSession,
      humanRatings: updatedRatings,
    };

    if (isDiscrepant) {
      updatedSession.status = 'awaiting_human_scoring'; // stays pending, but flag or notify
      triggerNotification('High rating discrepancy detected. Third-party adjudication required.', 'info');
    } else {
      // Re-run evaluation
      try {
        const scoredResults = calculateBatteryResults(selectedBattery, updatedSession);
        updatedSession.results = scoredResults;
        updatedSession.status = 'completed'; // fully resolved
        triggerNotification('Rubric ratings applied. Session completed successfully!', 'success');
      } catch (err: any) {
        triggerNotification(`Error recalculating scores: ${err.message}`, 'error');
      }
    }

    onUpdateSession(updatedSession);
    setSelectedSessionId(null);
  };

  const handleAdjudicateResponse = (compId: string, qId: string) => {
    if (!selectedSession || !selectedBattery) return;

    const adjudicatorId = currentUser ? currentUser.id || currentUser.username : 'adjudicator-admin';

    const adjRecord: AdjudicationRecord = {
      id: `adj-${Date.now()}`,
      sessionId: selectedSession.id,
      componentId: compId,
      questionId: qId,
      adjudicatorId,
      finalScore: adjudicatedScore,
      reasoning: adjudicationReason,
      adjudicatedAt: new Date().toISOString()
    };

    // Force score average resolution in answers/results
    const updatedSession: BatterySession = {
      ...selectedSession,
      adjudications: [...(selectedSession.adjudications || []), adjRecord]
    };

    try {
      const scoredResults = calculateBatteryResults(selectedBattery, updatedSession);
      // Inject force scored component overrides
      updatedSession.results = scoredResults;
      updatedSession.status = 'completed';
      triggerNotification('Adjudication applied successfully! Final results updated.', 'success');
    } catch (err: any) {
      triggerNotification(`Adjudication Error: ${err.message}`, 'error');
    }

    onUpdateSession(updatedSession);
    setSelectedSessionId(null);
  };

  return (
    <div className="space-y-6" id="rater-queue-container">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center">
          <Users className="w-6 h-6 text-indigo-600" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Human Scoring Cockpit</h2>
          <p className="text-slate-500 text-sm">Adjudicate and rate open-ended creativity prompts and qualitative divergent responses.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* SESSIONS QUEUE LIST */}
        <div className="md:col-span-1 space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Waiting Queue ({awaitingSessions.length})</h3>
          
          {awaitingSessions.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200/50 rounded-2xl p-8 text-center text-slate-400">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3 animate-bounce" />
              <h4 className="font-bold text-slate-700 text-xs uppercase">Queue is Clear!</h4>
              <p className="text-xs">No pending sessions currently awaiting review.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {awaitingSessions.map(sess => {
                const b = getBatterySnapshot(sess.batteryId, sess.batteryVersion);
                return (
                  <button
                    key={sess.id}
                    onClick={() => setSelectedSessionId(sess.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedSessionId === sess.id
                        ? 'bg-indigo-50 border-indigo-400 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        {b?.abbreviation || 'Battery'} v{sess.batteryVersion}
                      </span>
                      <h4 className="font-bold text-slate-800 text-sm leading-tight">
                        {b?.title || 'Unknown Screener'}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Candidate: {sess.userId} • Started {new Date(sess.startedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ACTIVE GRADER/ADJUDICATOR SHEET */}
        <div className="md:col-span-2">
          {selectedSession && selectedBattery ? (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 space-y-6 shadow-sm">
              <div className="border-b border-slate-100 pb-4 space-y-1">
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider block">Active Grading Worksheet</span>
                <h3 className="text-xl font-bold text-slate-800 leading-none">{selectedBattery.title}</h3>
                <p className="text-xs text-slate-400">Reviewing completed answers submitted by {selectedSession.userId}</p>
              </div>

              {/* Loop through creativity components to grade */}
              <div className="space-y-6">
                {pendingComponents.map(comp => {
                  const compAnswers = selectedSession.answers[comp.id] || {};
                  return (
                    <div key={comp.id} className="space-y-4 bg-slate-50/50 border border-slate-150 p-4 rounded-2xl">
                      <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1">
                        <Award className="w-4.5 h-4.5 text-indigo-500" />
                        Component Subtest: {comp.title}
                      </h4>

                      {/* Display Question & Answer responses */}
                      <div className="space-y-4">
                        {(comp.questions || []).map(q => {
                          const ansObj = compAnswers[q.id];
                          const answerText = ansObj?.value || 'No response recorded.';
                          
                          // Check if already rated by another administrator
                          const hasPreviousRatings = (selectedSession.humanRatings || []).some(r => r.questionId === q.id);

                          return (
                            <div key={q.id} className="bg-white border border-slate-100 rounded-xl p-4 space-y-3">
                              <div className="space-y-1">
                                <span className="text-[10px] text-slate-400 uppercase font-mono">Item Question</span>
                                <p className="font-semibold text-slate-700 text-xs">{q.text}</p>
                              </div>

                              <div className="space-y-1 bg-slate-50/60 p-3 rounded-lg border border-slate-100">
                                <span className="text-[10px] text-slate-400 uppercase font-mono block">Candidate Response</span>
                                <p className="text-slate-800 text-sm font-medium leading-relaxed italic">{answerText}</p>
                              </div>

                              {/* RUBRIC RATERS FORM */}
                              <div className="pt-2 border-t border-slate-100 space-y-4">
                                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Evaluation Rubric</h5>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {/* Originality score */}
                                  <div className="space-y-1">
                                    <label className="text-xs font-semibold text-slate-600 block">Originality (1-5)</label>
                                    <div className="flex gap-1.5">
                                      {[1, 2, 3, 4, 5].map(score => (
                                        <button
                                          key={score}
                                          onClick={() => setOriginalityScore(score)}
                                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            originalityScore === score
                                              ? 'bg-indigo-600 text-white shadow-sm'
                                              : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                          }`}
                                        >
                                          {score}
                                        </button>
                                      ))}
                                    </div>
                                    <span className="text-[10px] text-slate-400 block">Degree of divergence and novelty.</span>
                                  </div>

                                  {/* Elaboration score */}
                                  <div className="space-y-1">
                                    <label className="text-xs font-semibold text-slate-600 block">Elaboration (1-5)</label>
                                    <div className="flex gap-1.5">
                                      {[1, 2, 3, 4, 5].map(score => (
                                        <button
                                          key={score}
                                          onClick={() => setElaborationScore(score)}
                                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                            elaborationScore === score
                                              ? 'bg-indigo-600 text-white shadow-sm'
                                              : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                                          }`}
                                        >
                                          {score}
                                        </button>
                                      ))}
                                    </div>
                                    <span className="text-[10px] text-slate-400 block">Level of detail and conceptual focus.</span>
                                  </div>
                                </div>

                                <div className="space-y-1.5">
                                  <label className="text-xs font-semibold text-slate-600 block">Rater / Adjudication Comments</label>
                                  <textarea
                                    rows={2}
                                    value={raterComments}
                                    onChange={(e) => setRaterComments(e.target.value)}
                                    placeholder="Provide scoring justification comments..."
                                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white rounded-xl outline-none text-xs text-slate-700 transition"
                                  />
                                </div>

                                <div className="flex justify-end gap-2 pt-2 border-t border-slate-50">
                                  {hasPreviousRatings && (
                                    <button
                                      onClick={() => handleAdjudicateResponse(comp.id, q.id)}
                                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl transition flex items-center gap-1 cursor-pointer"
                                    >
                                      <Hammer className="w-3.5 h-3.5" />
                                      <span>Adjudicate Discrepancy</span>
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleRateResponse(comp.id, q.id)}
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition flex items-center gap-1 cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Submit Grader Ratings</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200/50 rounded-3xl p-12 text-center text-slate-400">
              <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="font-extrabold text-slate-700 text-sm">Select Candidate Sheet</h3>
              <p className="text-xs">Choose a waiting assessment session from the left queue to unlock the grading dashboard.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
