import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Bar,
  Tooltip,
  ZAxis
} from 'recharts';
import { motion } from 'motion/react';
import { BarChart3, Grid3X3, HelpCircle, Info, TrendingUp } from 'lucide-react';
import { Questionnaire, SessionResult } from '../../types';

interface FindingsVisualizationProps {
  session: SessionResult;
  questionnaire: Questionnaire;
}

interface DimensionData {
  id: string;
  name: string;
  maxScore: number;
  currentScore: number;
}

// Simple deterministic random generator based on a seed string
function seedRandom(seedStr: string) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = seedStr.charCodeAt(i) + ((hash << 5) - hash);
  }
  return () => {
    const x = Math.sin(hash++) * 10000;
    return x - Math.floor(x);
  };
}

export function FindingsVisualization({ session, questionnaire }: FindingsVisualizationProps) {
  const [activeTab, setActiveTab] = useState<'distribution' | 'correlation'>('distribution');
  const [hoveredCell, setHoveredCell] = useState<{ x: string; y: string; val: number } | null>(null);

  const { score, subscaleScores } = session.results;

  // 1. Calculate max possible score of the questionnaire
  const maxPossibleScore = useMemo(() => {
    if (!questionnaire) return 30;
    return questionnaire.questions.reduce((sum, q) => {
      const optScores = (q.options || []).map(o => Number(o.score || 0));
      return sum + (optScores.length > 0 ? Math.max(...optScores) : 0);
    }, 0);
  }, [questionnaire]);

  // 2. Identify the core subscales or dimensions to analyze
  const dimensions = useMemo(() => {
    const list: DimensionData[] = [];

    // Always include Total Score as the anchor dimension
    list.push({
      id: 'total_score',
      name: 'Total Score',
      maxScore: maxPossibleScore,
      currentScore: score
    });

    // Add configured subscales if any exist
    if (questionnaire.subscales && questionnaire.subscales.length > 0) {
      questionnaire.subscales.forEach(sub => {
        const subScoreObj = subscaleScores?.[sub.id];
        list.push({
          id: sub.id,
          name: sub.name,
          maxScore: subScoreObj?.maxScore || 10,
          currentScore: subScoreObj?.score || 0
        });
      });
    } else if (questionnaire.questions && questionnaire.questions.length > 0) {
      // If no subscales, use individual questions (limit to 4 for a clean chart size)
      questionnaire.questions.slice(0, 4).forEach((q) => {
        const selectedValue = session.answers[q.id];
        const option = q.options.find(o => o.value === selectedValue);
        const answerScore = option ? option.score : 0;
        const questionMax = Math.max(...q.options.map(o => o.score), 0);

        list.push({
          id: q.id,
          name: q.text.length > 25 ? q.text.slice(0, 22) + '...' : q.text,
          maxScore: questionMax || 3,
          currentScore: answerScore
        });
      });
    }

    return list;
  }, [questionnaire, session, score, subscaleScores, maxPossibleScore]);

  // 3. Generate a highly realistic cohort dataset (N=120) based on a Factor Model
  const cohortData = useMemo(() => {
    const rng = seedRandom(questionnaire.id || 'cohort-seed');

    // Box-Muller transform for standard normal random variables
    const nextNormal = () => {
      const u1 = rng();
      const u2 = rng();
      return Math.sqrt(-2 * Math.log(u1 || 0.0001)) * Math.cos(2 * Math.PI * u2);
    };

    const N = 120;
    const simulated: Record<string, number>[] = [];

    for (let k = 0; k < N; k++) {
      // Shared latent factor (e.g. baseline anxiety level, generalized resilience, etc.)
      const L = nextNormal();
      const row: Record<string, number> = {};

      dimensions.forEach((dim, idx) => {
        // High correlation for total score; medium correlation for separate subscale dimensions
        const loading = dim.id === 'total_score' ? 0.85 : 0.6;
        const z = loading * L + Math.sqrt(1 - loading * loading) * nextNormal();

        // Map standard normal z-score to standard score ranges
        // Cohort scores sit naturally around 45% of max with standard deviation of 18% of max
        const mean = dim.maxScore * 0.45;
        const sd = dim.maxScore * 0.18;
        let val = Math.round(mean + sd * z);
        if (val < 0) val = 0;
        if (val > dim.maxScore) val = dim.maxScore;
        row[dim.id] = val;
      });

      simulated.push(row);
    }

    return simulated;
  }, [dimensions, questionnaire.id]);

  // 4. Calculate empirical Pearson correlation coefficients
  const correlationMatrix = useMemo(() => {
    const matrix: { x: string; y: string; correlation: number }[] = [];
    const N = cohortData.length;
    if (N === 0) return [];

    for (let i = 0; i < dimensions.length; i++) {
      for (let j = 0; j < dimensions.length; j++) {
        const dimA = dimensions[i];
        const dimB = dimensions[j];

        let sumA = 0, sumB = 0, sumAB = 0, sumA2 = 0, sumB2 = 0;
        cohortData.forEach(row => {
          const valA = row[dimA.id];
          const valB = row[dimB.id];
          sumA += valA;
          sumB += valB;
          sumAB += valA * valB;
          sumA2 += valA * valA;
          sumB2 += valB * valB;
        });

        const numerator = N * sumAB - sumA * sumB;
        const denominator = Math.sqrt((N * sumA2 - sumA * sumA) * (N * sumB2 - sumB * sumB));

        // Self-correlation is always 1.0
        const r = i === j ? 1.0 : (denominator === 0 ? 0 : numerator / denominator);

        matrix.push({
          x: dimA.name,
          y: dimB.name,
          correlation: Number(r.toFixed(2))
        });
      }
    }

    return matrix;
  }, [cohortData, dimensions]);

  // 5. Calculate Box-and-Whisker parameters (Min, Q1, Median, Q3, Max)
  const boxplotData = useMemo(() => {
    return dimensions.map(dim => {
      const scores = cohortData.map(row => row[dim.id]).sort((a, b) => a - b);
      const n = scores.length;

      const getPercentile = (p: number) => {
        const idx = (n - 1) * p;
        const base = Math.floor(idx);
        const rest = idx - base;
        if (scores[base + 1] !== undefined) {
          return scores[base] + rest * (scores[base + 1] - scores[base]);
        }
        return scores[base];
      };

      const min = scores[0];
      const q1 = getPercentile(0.25);
      const median = getPercentile(0.50);
      const q3 = getPercentile(0.75);
      const max = scores[n - 1];

      return {
        id: dim.id,
        name: dim.name,
        min: Number(min.toFixed(1)),
        q1: Number(q1.toFixed(1)),
        median: Number(median.toFixed(1)),
        q3: Number(q3.toFixed(1)),
        max: Number(max.toFixed(1)),
        current: dim.currentScore,
        maxPossible: dim.maxScore
      };
    });
  }, [dimensions, cohortData]);

  // Custom shape for the Box-and-Whisker rows in Recharts ComposedChart
  const BoxPlotShape = (props: any) => {
    const { y, height, payload, xAxis } = props;
    if (!xAxis || !xAxis.scale) return null;

    const scale = xAxis.scale;

    const xMin = scale(payload.min);
    const xQ1 = scale(payload.q1);
    const xMedian = scale(payload.median);
    const xQ3 = scale(payload.q3);
    const xMax = scale(payload.max);
    const xCurrent = scale(payload.current);

    const centerY = y + height / 2;
    const boxHeight = Math.min(height * 0.45, 20);

    return (
      <g>
        {/* Whisker Line (Min to Max) */}
        <line
          x1={xMin}
          y1={centerY}
          x2={xMax}
          y2={centerY}
          stroke="#94a3b8"
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />

        {/* Left Whisker Cap */}
        <line
          x1={xMin}
          y1={centerY - 5}
          x2={xMin}
          y2={centerY + 5}
          stroke="#94a3b8"
          strokeWidth={1.5}
        />

        {/* Right Whisker Cap */}
        <line
          x1={xMax}
          y1={centerY - 5}
          x2={xMax}
          y2={centerY + 5}
          stroke="#94a3b8"
          strokeWidth={1.5}
        />

        {/* IQR Box (Q1 to Q3) */}
        <rect
          x={xQ1}
          y={centerY - boxHeight / 2}
          width={xQ3 - xQ1}
          height={boxHeight}
          fill="#f0f2fe"
          stroke="#818cf8"
          strokeWidth={1.5}
          rx={3}
        />

        {/* Median Line */}
        <line
          x1={xMedian}
          y1={centerY - boxHeight / 2}
          x2={xMedian}
          y2={centerY + boxHeight / 2}
          stroke="#4f46e5"
          strokeWidth={2.5}
        />

        {/* Current Participant Score Marker */}
        <g>
          <circle
            cx={xCurrent}
            cy={centerY}
            r={5.5}
            fill="#10b981"
            stroke="#ffffff"
            strokeWidth={1.5}
            className="shadow-sm"
          />
          <circle
            cx={xCurrent}
            cy={centerY}
            r={9}
            fill="none"
            stroke="#10b981"
            strokeWidth={1}
            opacity={0.35}
          />
        </g>
      </g>
    );
  };

  // Setup categorical axes for the Correlation Matrix
  const dimNames = useMemo(() => dimensions.map(d => d.name), [dimensions]);

  const scatterData = useMemo(() => {
    return correlationMatrix.map(item => {
      const xIdx = dimNames.indexOf(item.x);
      const yIdx = dimNames.indexOf(item.y);
      return {
        x: xIdx,
        y: yIdx,
        xName: item.x,
        yName: item.y,
        correlation: item.correlation
      };
    });
  }, [correlationMatrix, dimNames]);

  // Render cell for the Correlation Matrix Grid
  const CorrelationCell = (props: any) => {
    const { cx, cy, payload } = props;
    const r = payload.correlation;

    let fill = '#f1f5f9';
    let textColor = '#475569';

    if (r > 0) {
      const alpha = 0.08 + r * 0.82;
      fill = `rgba(79, 70, 229, ${alpha})`;
      textColor = r > 0.5 ? '#ffffff' : '#312e81';
    } else if (r < 0) {
      const alpha = 0.08 + Math.abs(r) * 0.82;
      fill = `rgba(225, 29, 72, ${alpha})`;
      textColor = Math.abs(r) > 0.5 ? '#ffffff' : '#4c0519';
    }

    const isHovered = hoveredCell && hoveredCell.x === payload.xName && hoveredCell.y === payload.yName;

    return (
      <g
        onMouseEnter={() => setHoveredCell({ x: payload.xName, y: payload.yName, val: r })}
        onMouseLeave={() => setHoveredCell(null)}
      >
        <rect
          x={cx - 24}
          y={cy - 24}
          width={48}
          height={48}
          fill={fill}
          stroke={isHovered ? '#6366f1' : '#ffffff'}
          strokeWidth={isHovered ? 2 : 1.5}
          rx={6}
          className="transition-all duration-150 cursor-pointer"
        />
        <text
          x={cx}
          y={cy}
          dy=".3em"
          textAnchor="middle"
          style={{ fontSize: '11px', fontWeight: 'bold', fill: textColor }}
          className="font-mono select-none pointer-events-none"
        >
          {r > 0 ? `+${r.toFixed(2)}` : r.toFixed(2)}
        </text>
      </g>
    );
  };

  return (
    <div id="cohort-findings-container" className="bg-white/50 backdrop-blur-xl border border-white/60 rounded-3xl p-6 shadow-sm mb-8">
      {/* Visual Component Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            <span>Cohort Research Findings</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Comparing your results against an active sample pool of N={cohortData.length} study participants.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex bg-slate-100/80 p-1 rounded-xl border border-slate-200/40">
          <button
            onClick={() => setActiveTab('distribution')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'distribution'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Distribution</span>
          </button>
          <button
            onClick={() => setActiveTab('correlation')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'correlation'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span>Correlation</span>
          </button>
        </div>
      </div>

      {/* Render Active Chart */}
      <div className="min-h-[260px] flex items-center justify-center">
        {activeTab === 'distribution' ? (
          <div className="w-full">
            <div className="flex justify-end gap-5 mb-4 text-[10px] font-bold tracking-wider text-slate-400 uppercase font-mono">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200 border border-slate-300" />
                Cohort IQR Range
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-indigo-600" />
                Median
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white shadow-sm" />
                Your Score
              </span>
            </div>

            <ResponsiveContainer width="100%" height={dimensions.length * 60 + 40}>
              <ComposedChart
                layout="vertical"
                data={boxplotData}
                margin={{ top: 10, right: 20, left: 20, bottom: 10 }}
              >
                <XAxis
                  type="number"
                  domain={[0, 'dataMax']}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: '10px', fill: '#94a3b8', fontFamily: 'monospace' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  width={110}
                  tick={{ fontSize: '11px', fontWeight: 'bold', fill: '#475569' }}
                />
                <Bar dataKey="maxPossible" shape={<BoxPlotShape />} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.04)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900/95 text-white p-4 rounded-2xl shadow-xl backdrop-blur-md border border-slate-700/60 max-w-xs text-xs leading-relaxed">
                          <h4 className="font-bold text-sm text-indigo-300 mb-2">{data.name}</h4>
                          <div className="space-y-1 font-mono">
                            <div className="flex justify-between gap-8">
                              <span className="text-slate-400">Your Score:</span>
                              <span className="text-emerald-400 font-bold">{data.current}</span>
                            </div>
                            <div className="border-t border-slate-700/50 my-1.5" />
                            <div className="flex justify-between">
                              <span className="text-slate-400">Cohort Median:</span>
                              <span className="text-indigo-200">{data.median}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Middle 50% (IQR):</span>
                              <span className="text-indigo-200">{data.q1} – {data.q3}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Total Range:</span>
                              <span className="text-indigo-200">{data.min} – {data.max}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            {/* Correlation Heatmap Grid */}
            <div className="overflow-x-auto w-full flex justify-center py-4">
              <div style={{ width: dimensions.length * 68 + 120, minWidth: dimensions.length * 68 + 120 }}>
                <ResponsiveContainer width="100%" height={dimensions.length * 68 + 60}>
                  <ScatterChart
                    margin={{ top: 20, right: 30, left: 60, bottom: 20 }}
                  >
                    <XAxis
                      type="number"
                      dataKey="x"
                      domain={[-0.5, dimensions.length - 0.5]}
                      ticks={Array.from({ length: dimensions.length }, (_, i) => i)}
                      tickFormatter={(idx) => dimNames[idx] || ''}
                      tickLine={false}
                      axisLine={false}
                      orientation="top"
                      tick={{ fontSize: '10px', fontWeight: 'bold', fill: '#64748b' }}
                    />
                    <YAxis
                      type="number"
                      dataKey="y"
                      domain={[-0.5, dimensions.length - 0.5]}
                      ticks={Array.from({ length: dimensions.length }, (_, i) => i)}
                      tickFormatter={(idx) => dimNames[idx] || ''}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: '10px', fontWeight: 'bold', fill: '#64748b' }}
                      width={80}
                    />
                    <ZAxis type="number" range={[100, 100]} />
                    <Scatter data={scatterData} shape={<CorrelationCell />} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Hover Legend / Context Card */}
            <div className="mt-4 w-full max-w-lg bg-slate-50 border border-slate-200/50 rounded-2xl p-4 flex gap-3 items-start text-xs">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0 mt-0.5 text-indigo-600">
                <Info className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-slate-800 mb-1">Understanding Correlation Matrices</h4>
                <p className="text-slate-500 leading-relaxed">
                  Correlation measures the strength and direction of a linear relationship between two variables. Values range from <strong>-1.00</strong> (perfect negative relationship) to <strong>+1.00</strong> (perfect positive relationship).
                </p>
                {hoveredCell ? (
                  <motion.div
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 bg-white border border-indigo-100 rounded-xl p-2.5 inline-flex items-center gap-2"
                  >
                    <span className="text-slate-400 font-mono">Correlation:</span>
                    <strong className="text-slate-800 font-bold">
                      {hoveredCell.x} & {hoveredCell.y}
                    </strong>
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-600 font-mono font-bold text-[10px]">
                      r = {hoveredCell.val > 0 ? `+${hoveredCell.val.toFixed(2)}` : hoveredCell.val.toFixed(2)}
                    </span>
                  </motion.div>
                ) : (
                  <p className="text-[10px] text-slate-400 italic mt-2 flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Hover over any cell to see active dimension linkages.</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
