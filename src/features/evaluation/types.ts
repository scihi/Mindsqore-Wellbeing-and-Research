export type EvaluationMethod = 
  | 'deterministic'
  | 'structured_rubric'
  | 'ai_assisted'
  | 'consensus';

export interface AutomatedEvaluator {
  id: string;
  type: EvaluationMethod;
  name: string;
  config: Record<string, any>;
  version: number;
}

export interface RubricDimension {
  id: string;
  dimension: string;
  description: string;
  minRating: number;
  maxRating: number;
  anchors: Record<number, string>;
}

export interface StructuredRubric {
  id: string;
  name: string;
  dimensions: RubricDimension[];
  weights: Record<string, number>;
  confidenceThreshold: number;
}

export interface EvaluationStrategy {
  id: string;
  assessmentId: string;
  pipeline: EvaluationMethod[];
  consensusConfig?: {
    method: 'majority' | 'mean' | 'median';
    maxDisagreement: number;
  };
}

export interface EvaluationResult {
  componentId: string;
  rawScore: number;
  confidence: number;
  method: EvaluationMethod;
  trace: string[];
  status: 'passed' | 'failed' | 'escalated';
}
