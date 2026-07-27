import React, { useState, useMemo } from 'react';
import { RawSubmissionSnapshot, ParticipantSession } from '../../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { Activity, TrendingUp, Filter } from 'lucide-react';

export interface AnalysisDashboardProps {
  sessions: ParticipantSession[];
  submissions: RawSubmissionSnapshot[];
}

export function AnalysisDashboard({ sessions, submissions }: AnalysisDashboardProps) {
  const [selectedVariable, setSelectedVariable] = useState<string>('');
  const [selectedCohortVar, setSelectedCohortVar] = useState<string>('');

  // Extract all numeric variables and potential cohort variables
  const { numericVariables, categoricalVariables } = useMemo(() => {
    const numVars = new Set<string>();
    const catVars = new Set<string>();

    submissions.forEach(sub => {
      let responses: any[] = [];
      try {
         const parsed = typeof sub.responses === 'string' ? JSON.parse(sub.responses) : sub.responses;
         if (Array.isArray(parsed)) responses = parsed;
      } catch (e) {}

      responses.forEach(r => {
        if (typeof r.codedValue === 'number') {
          numVars.add(r.variableName || r.questionId);
        } else if (typeof r.codedValue === 'string' || typeof r.value === 'string') {
          catVars.add(r.variableName || r.questionId);
        }
      });
    });

    return {
      numericVariables: Array.from(numVars).sort(),
      categoricalVariables: Array.from(catVars).sort()
    };
  }, [submissions]);

  // Set defaults
  React.useEffect(() => {
    if (numericVariables.length > 0 && !selectedVariable) {
      setSelectedVariable(numericVariables[0]);
    }
  }, [numericVariables, selectedVariable]);

  // Process data for trend chart
  const trendData = useMemo(() => {
    if (!selectedVariable) return [];

    const groupedByDate: Record<string, { sum: number; count: number; cohorts: Record<string, { sum: number; count: number }> }> = {};

    submissions.forEach(sub => {
      const date = new Date(sub.submittedAt).toISOString().split('T')[0];
      
      let responses: any[] = [];
      try {
         const parsed = typeof sub.responses === 'string' ? JSON.parse(sub.responses) : sub.responses;
         if (Array.isArray(parsed)) responses = parsed;
      } catch (e) {}

      let targetVal: number | null = null;
      let cohortVal: string = 'All';

      responses.forEach(r => {
        const varName = r.variableName || r.questionId;
        if (varName === selectedVariable && typeof r.codedValue === 'number') {
          targetVal = r.codedValue;
        }
        if (selectedCohortVar && varName === selectedCohortVar) {
          cohortVal = String(r.codedValue || r.value);
        }
      });

      if (targetVal !== null) {
        if (!groupedByDate[date]) {
          groupedByDate[date] = { sum: 0, count: 0, cohorts: {} };
        }
        groupedByDate[date].sum += targetVal;
        groupedByDate[date].count += 1;

        if (selectedCohortVar) {
          if (!groupedByDate[date].cohorts[cohortVal]) {
            groupedByDate[date].cohorts[cohortVal] = { sum: 0, count: 0 };
          }
          groupedByDate[date].cohorts[cohortVal].sum += targetVal;
          groupedByDate[date].cohorts[cohortVal].count += 1;
        }
      }
    });

    // Sort dates
    const sortedDates = Object.keys(groupedByDate).sort();

    return sortedDates.map(date => {
      const entry = groupedByDate[date];
      const dataPoint: any = {
        date,
        average: entry.sum / entry.count,
      };

      if (selectedCohortVar) {
        Object.keys(entry.cohorts).forEach(c => {
          dataPoint[c] = entry.cohorts[c].sum / entry.cohorts[c].count;
        });
      }

      return dataPoint;
    });

  }, [submissions, selectedVariable, selectedCohortVar]);

  const allCohorts = useMemo(() => {
    const cohorts = new Set<string>();
    trendData.forEach(d => {
      Object.keys(d).forEach(k => {
        if (k !== 'date' && k !== 'average') cohorts.add(k);
      });
    });
    return Array.from(cohorts);
  }, [trendData]);


  // Colors for cohorts
  const colors = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1'];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-900 text-lg mb-2 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-purple-500" /> Trend Analysis Dashboard
        </h3>
        <p className="text-slate-500 text-sm mb-6">
          Visualize average score changes over time across your saved questionnaire sessions.
        </p>

        {submissions.length === 0 ? (
          <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center">
            <p className="font-semibold text-slate-700">No submissions available for analysis</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row gap-4 mb-8 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-slate-700 mb-1">Score Variable</label>
                <select 
                  value={selectedVariable || ''} 
                  onChange={e => setSelectedVariable(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none"
                >
                  <option value="">-- Select Numeric Variable --</option>
                  {numericVariables.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-sm font-semibold text-slate-700 mb-1">Compare by Cohort (Optional)</label>
                <select 
                  value={selectedCohortVar || ''} 
                  onChange={e => setSelectedCohortVar(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-sm bg-white focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none"
                >
                  <option value="">-- None (Aggregate All) --</option>
                  {categoricalVariables.map(v => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="h-[400px] w-full">
              {trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fill: '#64748b', fontSize: 12 }} 
                      tickLine={false}
                      axisLine={{ stroke: '#cbd5e1' }}
                    />
                    <YAxis 
                      tick={{ fill: '#64748b', fontSize: 12 }} 
                      tickLine={false}
                      axisLine={{ stroke: '#cbd5e1' }}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                    
                    {!selectedCohortVar && (
                      <Line 
                        type="monotone" 
                        dataKey="average" 
                        name="Overall Average" 
                        stroke="#8b5cf6" 
                        strokeWidth={3} 
                        dot={{ r: 4, strokeWidth: 2 }} 
                        activeDot={{ r: 6 }} 
                      />
                    )}
                    
                    {selectedCohortVar && allCohorts.map((cohort, idx) => (
                      <Line 
                        key={cohort}
                        type="monotone" 
                        dataKey={cohort} 
                        name={cohort} 
                        stroke={colors[idx % colors.length]} 
                        strokeWidth={3} 
                        dot={{ r: 4, strokeWidth: 2 }} 
                        activeDot={{ r: 6 }} 
                        connectNulls
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center border-2 border-dashed border-slate-200 rounded-xl">
                  <p className="text-slate-500 font-medium">No valid numeric data found for this selection.</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
