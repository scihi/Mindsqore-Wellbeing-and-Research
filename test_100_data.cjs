// test_100_data.cjs
// Generate and verify N=100 volatile dataset math

function generateDataset() {
  const participants = [];

  for (let i = 1; i <= 100; i++) {
    // Demographics: 45 ICs (1), 35 Managers (2), 20 Executives (3)
    let role = 1;
    if (i > 45 && i <= 80) role = 2;
    if (i > 80) role = 3;

    let tenure = (i % 3) + 1; // 1, 2, or 3

    // Determine variance profiles
    const isIncomplete = i >= 89; // 12 participants (12%) incomplete
    const isSpeeder = i >= 84 && i <= 88; // 5 participants (5%) straightliners/speeders
    const isOutlier = i >= 81 && i <= 83; // 3 participants (3%) continuous outliers

    let workload, psychSafety, burnout;

    if (isSpeeder) {
      // Straightliner/speeder: all 1s or all 5s
      const val = (i % 2 === 0) ? 5 : 1;
      workload = val;
      psychSafety = val;
      burnout = val;
    } else if (isOutlier) {
      // Outlier: extreme high workload (4.9) but surprisingly low burnout (1.2)
      workload = 4.9;
      psychSafety = 4.8;
      burnout = 1.2;
    } else {
      // Normal continuous distribution with moderation interaction effect
      // Workload ~ Uniform(1.5, 4.5)
      workload = parseFloat((1.5 + (i * 0.035) % 3.0).toFixed(2));

      // Psychological Safety: half low (< 2.5), half high (> 3.0)
      if (i % 2 === 0) {
        psychSafety = parseFloat((1.0 + (i * 0.015) % 1.5).toFixed(2)); // Low Psych Safety
      } else {
        psychSafety = parseFloat((3.2 + (i * 0.015) % 1.6).toFixed(2)); // High Psych Safety
      }

      // Burnout calculation: Moderation effect
      // When PsychSafety is Low (<= 2.5), slope is 0.85
      // When PsychSafety is High (> 2.5), slope is 0.22
      const slope = psychSafety <= 2.5 ? 0.85 : 0.22;
      const noise = ((i % 5) - 2) * 0.1; // Small noise
      burnout = parseFloat(Math.min(5.0, Math.max(1.0, slope * workload + (6 - psychSafety) * 0.3 + noise)).toFixed(2));
    }

    participants.push({
      id: i,
      role,
      tenure,
      workload,
      psychSafety,
      burnout,
      isIncomplete,
      isSpeeder,
      isOutlier
    });
  }

  return participants;
}

const data = generateDataset();
console.log('Total participants generated:', data.length);
console.log('Incomplete count:', data.filter(p => p.isIncomplete).length);
console.log('Speeder count:', data.filter(p => p.isSpeeder).length);
console.log('Outlier count:', data.filter(p => p.isOutlier).length);

// Calculate moderation slope difference manually
const lowSafety = data.filter(p => !p.isIncomplete && !p.isSpeeder && p.psychSafety <= 2.5);
const highSafety = data.filter(p => !p.isIncomplete && !p.isSpeeder && p.psychSafety > 2.5);

function avg(arr, key) {
  return arr.reduce((sum, x) => sum + x[key], 0) / arr.length;
}

console.log('Low PsychSafety N:', lowSafety.length, 'Avg Workload:', avg(lowSafety, 'workload').toFixed(2), 'Avg Burnout:', avg(lowSafety, 'burnout').toFixed(2));
console.log('High PsychSafety N:', highSafety.length, 'Avg Workload:', avg(highSafety, 'workload').toFixed(2), 'Avg Burnout:', avg(highSafety, 'burnout').toFixed(2));
