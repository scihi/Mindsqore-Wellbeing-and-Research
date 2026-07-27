import { computeScoring } from './src/services/scoringEngine.js';

const formulas = {
  "zero_weight": { type: "weighted_mean", weights: { "gad-q1": 0 } },
  "invalid_weight": { type: "weighted_mean", weights: { "gad-q1": "invalid" } }
};

const res = computeScoring(
  null,
  [{ submissionId: "1", participantId: "1", values: { "gad-q1": 2, "gad-q2": null } }],
  [{id: "zero_weight"}, {id: "invalid_weight"}],
  { "zero_weight": ["gad-q1"], "invalid_weight": ["gad-q1"] },
  null, null, formulas, {}
);

console.log(JSON.stringify(res, null, 2));
