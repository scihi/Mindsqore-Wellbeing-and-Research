import React, { useState } from 'react';
import { TestBattery, BatterySession } from '../../../types';
import { calculateBatteryResults } from '../../../services/batteryEngine';
import { evaluateOversightRules } from '../../oversight/oversightEngine';
import { Play, ShieldAlert, CheckCircle, Target, Activity } from 'lucide-react';

interface OversightTriggerSimulatorProps {
  battery: TestBattery;
}

export function OversightTriggerSimulator({ battery }: OversightTriggerSimulatorProps) {
  const [mockAnswers, setMockAnswers] = useState<Record<string, Record<string, any>>>({});
  const [simulationResult, setSimulationResult] = useState<any>(null);

  const handleUpdateAnswer = (compId: string, qId: string, value: any) => {
    setMockAnswers(prev => ({
      ...prev,
      [compId]: {
        ...(prev[compId] || {}),
        [qId]: value
      }
    }));
  };

  const handleRunSimulation = () => {
    const mockSession: BatterySession = {
      id: 'sim-session',
      batteryId: battery.id,
      batteryVersion: battery.version,
      startedAt: new Date().toISOString(),
      status: 'completed',
      randomizationSeedUsed: 'sim-seed',
      randomizedComponentOrder: battery.components.map(c => c.id),
      randomizedItemOrderMap: {},
      randomizedOptionOrderMap: {},
      timingEvents: [],
      answers: mockAnswers
    };

    const preliminaryResults = calculateBatteryResults(battery, mockSession);
    const reviewCase = evaluateOversightRules(battery, mockSession, preliminaryResults.componentResults);

    setSimulationResult({
      preliminaryResults,
      reviewCase,
      finalStatus: reviewCase ? 'awaiting_human_scoring' : 'completed'
    });
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 rounded-2xl p-6 text-white space-y-2">
        <h3 className="font-extrabold text-lg flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-indigo-400" />
          Oversight Trigger Simulator
        </h3>
        <p className="text-slate-400 text-sm">
          Simulate an assessment submission to see which Human Oversight Rules are triggered and if a Review Case is created.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-8">
        <div className="space-y-4">
          <h4 className="font-bold text-slate-800">1. Provide Sample Responses</h4>
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
            {battery.components.map(comp => (
              <div key={comp.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                <h5 className="font-bold text-sm text-slate-700 mb-3">{comp.title}</h5>
                <div className="space-y-3">
                  {(comp.questions || []).map(q => (
                    <div key={q.id} className="bg-white p-3 border border-slate-100 rounded-lg">
                      <label className="text-xs font-bold text-slate-500 mb-1 block">{q.text}</label>
                      {q.type === 'text_response' || q.type === 'creativity_prompt' ? (
                        <textarea
                          className="w-full text-sm p-2 border border-slate-200 rounded-md outline-none"
                          placeholder="Sample open-ended response..."
                          value={mockAnswers[comp.id]?.[q.id] || ''}
                          onChange={(e) => handleUpdateAnswer(comp.id, q.id, e.target.value)}
                        />
                      ) : (
                        <select
                          className="w-full text-sm p-2 border border-slate-200 rounded-md outline-none"
                          value={mockAnswers[comp.id]?.[q.id] || ''}
                          onChange={(e) => handleUpdateAnswer(comp.id, q.id, e.target.value)}
                        >
                          <option value="">-- Select Answer --</option>
                          {(q.options || []).map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          
          <button
            onClick={handleRunSimulation}
            className="w-full flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition"
          >
            <Play className="w-4 h-4" /> Run Oversight Simulation
          </button>
        </div>

        <div className="space-y-4">
          <h4 className="font-bold text-slate-800">2. Inspection Results</h4>
          
          {!simulationResult ? (
            <div className="h-64 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center text-slate-400">
              Run simulation to see oversight triggers
            </div>
          ) : (
            <div className="space-y-4">
              <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                simulationResult.reviewCase 
                  ? 'bg-amber-50 border-amber-200 text-amber-800' 
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}>
                {simulationResult.reviewCase ? <ShieldAlert className="w-6 h-6 text-amber-600" /> : <CheckCircle className="w-6 h-6 text-emerald-600" />}
                <div>
                  <h5 className="font-extrabold">Finalization Status: {simulationResult.finalStatus.replace(/_/g, ' ').toUpperCase()}</h5>
                  <p className="text-sm opacity-80">
                    {simulationResult.reviewCase 
                      ? 'This submission requires Human Oversight and will create a Review Case.' 
                      : 'This submission is fully automated and will skip the Human Oversight Queue.'}
                  </p>
                </div>
              </div>

              {simulationResult.reviewCase && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <h5 className="font-bold text-slate-800 flex items-center gap-2">
                    <Target className="w-4 h-4 text-rose-500" /> Triggered Review Reasons
                  </h5>
                  <div className="space-y-2">
                    {simulationResult.reviewCase.triggers.map((t: any, i: number) => (
                      <div key={i} className="bg-rose-50 border border-rose-100 p-3 rounded-lg flex gap-3">
                        <Activity className="w-4 h-4 text-rose-500 mt-0.5" />
                        <div>
                          <p className="font-bold text-sm text-rose-800">{t.reason}</p>
                          <p className="text-xs text-rose-600 font-mono mt-1">Code: {t.code} • Comp: {t.componentId} {t.questionId ? `• Q: ${t.questionId}` : ''}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <h5 className="font-bold text-slate-800 text-sm">Automated Scoring Pipeline output:</h5>
                <div className="bg-slate-50 rounded-lg p-3 text-xs font-mono text-slate-600 max-h-40 overflow-y-auto">
                  {JSON.stringify(simulationResult.preliminaryResults, null, 2)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
