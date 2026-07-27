// @ts-nocheck
import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceLine,
  Scatter,
  ComposedChart
} from 'recharts';
import { NormDefinition } from '../../admin/norms/normsTypes';

interface NormProfileGraphProps {
  norm: NormDefinition;
  userScore: number;
  userNormValue: number;
  showConfidenceIntervals?: boolean;
  showBands?: boolean;
}

export function NormProfileGraph({
  norm,
  userScore,
  userNormValue,
  showConfidenceIntervals = true,
  showBands = true
}: NormProfileGraphProps) {
  // Generate a normal distribution curve
  const data = [];
  const mean = norm.statisticalParameters?.mean || 100;
  const sd = norm.statisticalParameters?.sd || 15;
  
  // Create curve data points (-3 SD to +3 SD)
  for (let i = mean - 3 * sd; i <= mean + 3 * sd; i += (sd / 5)) {
    const z = (i - mean) / sd;
    const density = (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
    data.push({
      score: Math.round(i),
      density: density,
      userPoint: Math.abs(i - userNormValue) < (sd / 10) ? density : null
    });
  }

  // Create point specifically for the user score to ensure it renders on the line
  const userZ = (userNormValue - mean) / sd;
  const userDensity = (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * userZ * userZ);

  const userDataPoint = [{
    score: userNormValue,
    density: userDensity
  }];

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 20, right: 20, left: -20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis 
            dataKey="score" 
            type="number" 
            domain={['dataMin', 'dataMax']} 
            tick={{ fontSize: 10, fill: '#64748b' }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis hide domain={[0, 'dataMax']} />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-white border border-slate-200 p-2 rounded-lg shadow-sm text-xs">
                    <p className="font-bold text-slate-800">Score: {payload[0].payload.score}</p>
                  </div>
                );
              }
              return null;
            }}
          />

          {showBands && (
            <>
              {/* -1 to +1 SD (Average) */}
              <ReferenceArea x1={mean - sd} x2={mean + sd} style={{ fill: "#e2e8f0" }} fillOpacity={0.3} />
              {/* -2 to -1 SD (Below Average) */}
              <ReferenceArea x1={mean - 2 * sd} x2={mean - sd} style={{ fill: "#fef08a" }} fillOpacity={0.2} />
              {/* +1 to +2 SD (Above Average) */}
              <ReferenceArea x1={mean + sd} x2={mean + 2 * sd} style={{ fill: "#bbf7d0" }} fillOpacity={0.2} />
              {/* < -2 SD (Low) */}
              <ReferenceArea x1={mean - 3 * sd} x2={mean - 2 * sd} style={{ fill: "#fecaca" }} fillOpacity={0.2} />
              {/* > +2 SD (High) */}
              <ReferenceArea x1={mean + 2 * sd} x2={mean + 3 * sd} style={{ fill: "#bbf7d0" }} fillOpacity={0.4} />
            </>
          )}

          <ReferenceLine x={mean} stroke="#94a3b8" strokeDasharray="3 3" />
          
          <Line 
            type="monotone" 
            dataKey="density" 
            stroke="#6366f1" 
            strokeWidth={2} 
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />

          {/* User Score Marker */}
          <ReferenceLine 
            x={userNormValue} 
            stroke="#4f46e5" 
            strokeWidth={2}
            label={{ position: 'top', value: 'You', fill: '#4f46e5', fontSize: 12, fontWeight: 'bold' }}
          />

          {/* Confidence interval band if applicable */}
          {showConfidenceIntervals && (
            <ReferenceArea 
              x1={userNormValue - 5} 
              x2={userNormValue + 5} 
              style={{ fill: "#818cf8" }} 
              fillOpacity={0.2} 
            />
          )}

          <Scatter data={userDataPoint} dataKey="density" fill="#4f46e5" shape="circle" />

        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}