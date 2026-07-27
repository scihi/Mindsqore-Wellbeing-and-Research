import { computeScoring } from "../../services/scoringEngine.ts";
import { ScoringRepository } from "../repositories/scoring.repository.ts";
import { safeParse } from "../../services/serverUtils.ts";

export class UnresolvedDependenciesError extends Error {
  unresolvedDependencies: string[];

  constructor(unresolvedDependencies: string[]) {
    super(`Unresolved external scoring dependencies: ${unresolvedDependencies.join(", ")}. Please compute component scores first.`);
    this.name = "UnresolvedDependenciesError";
    this.unresolvedDependencies = unresolvedDependencies;
  }
}

export function testScoringDraft(draft: any, cases: any[]) {
  const outputs = safeParse((draft as any).outputs, []);
  const itemMemberships = safeParse((draft as any).item_memberships, {});
  const responseCoding = safeParse((draft as any).response_coding, {});
  const reverseCoding = safeParse((draft as any).reverse_coding, {});
  const formulas = safeParse((draft as any).formulas, {});
  const missingItemPolicies = safeParse((draft as any).missing_item_policies, {});
  
  const computedResults = computeScoring(null, cases, outputs, itemMemberships, responseCoding, reverseCoding, formulas, missingItemPolicies);
  return computedResults;
}

export function publishScoringVersion(draft: any, user: any, db: any, crypto: any) {
  const outputs = JSON.parse((draft as any).outputs || "[]");
  if (outputs.length === 0) {
    throw new Error("Cannot publish configuration without outputs.");
  }
  
  const versionId = "scv-" + crypto.randomUUID().substring(0, 8);
  const currentMax = ScoringRepository.getMaxScoringConfigurationVersions(draft.id, draft.name) as any;
  const nextV = (currentMax.max_v || 0) + 1;
  const now = new Date().toISOString();
  
  const fingerprint = Math.random().toString(36).substring(2, 10);
  
  const provenance = {
    creator: user.name || user.username,
    publishedAt: now,
    originalDraftId: draft.id,
    instrumentVersionId: draft.instrument_version_id
  };
  
  ScoringRepository.runQuery3(versionId, draft.id, nextV, draft.project_id, draft.instrument_version_id, draft.name, draft.description, user.id, now, draft.outputs, draft.item_memberships, draft.response_coding, draft.reverse_coding, draft.formulas, draft.missing_item_policies, fingerprint, JSON.stringify(provenance));
  
  return versionId;
}

export function executeScoringComputation(version: any, dataset: any, user: any, db: any, crypto: any) {
  const cases = JSON.parse((dataset as any).source_submission_references || "[]");
  
  // Look up any prior computation result sets for this dataset_version_id
  const priorResultSets = ScoringRepository.getComputationResultSetsByDatasetId
    ? ScoringRepository.getComputationResultSetsByDatasetId(dataset.id)
    : [];

  const priorOutputsBySubmission: Record<string, Record<string, number>> = {};
  if (Array.isArray(priorResultSets)) {
    for (const rs of priorResultSets) {
      try {
        const parsedResults = JSON.parse((rs as any).results || "[]");
        if (Array.isArray(parsedResults)) {
          for (const resItem of parsedResults) {
            if (resItem.submissionId && resItem.outputs) {
              if (!priorOutputsBySubmission[resItem.submissionId]) {
                priorOutputsBySubmission[resItem.submissionId] = {};
              }
              Object.assign(priorOutputsBySubmission[resItem.submissionId], resItem.outputs);
            }
          }
        }
      } catch (err) {
        // ignore parse error
      }
    }
  }

  const augmentedCases = cases.map((c: any) => {
    const extraOutputs = priorOutputsBySubmission[c.submissionId] || {};
    return {
      ...c,
      values: {
        ...extraOutputs,
        ...(c.values || {})
      }
    };
  });
  
  const outputs = safeParse((version as any).outputs, []);
  const itemMemberships = safeParse((version as any).item_memberships, {});
  const responseCoding = safeParse((version as any).response_coding, {});
  const reverseCoding = safeParse((version as any).reverse_coding, {});
  const formulas = safeParse((version as any).formulas, {});
  const missingItemPolicies = safeParse((version as any).missing_item_policies, {});

  // Guardrail: Check for unresolved external dependencies before computing
  const ownOutputIds = new Set(outputs.map((o: any) => o.id));
  const unresolvedRefIds = new Set<string>();

  for (const [outputId, members] of Object.entries(itemMemberships)) {
    if (Array.isArray(members)) {
      for (const refId of members) {
        if (!ownOutputIds.has(refId)) {
          const isResolved = cases.length > 0
            ? cases.every((c: any) => {
                const inPrior = priorOutputsBySubmission[c.submissionId] && priorOutputsBySubmission[c.submissionId][refId] !== undefined;
                const inValues = c.values && c.values[refId] !== undefined;
                return inPrior || inValues;
              })
            : Object.values(priorOutputsBySubmission).some((pOutputs: any) => pOutputs[refId] !== undefined);

          if (!isResolved) {
            unresolvedRefIds.add(refId);
          }
        }
      }
    }
  }

  if (unresolvedRefIds.size > 0) {
    const missing = Array.from(unresolvedRefIds);
    throw new UnresolvedDependenciesError(missing);
  }
  
  const computedResults = computeScoring(
    null,
    augmentedCases,
    outputs,
    itemMemberships,
    responseCoding,
    reverseCoding,
    formulas,
    missingItemPolicies
  );
  
  const resultId = "crs-" + crypto.randomUUID().substring(0, 8);
  const now = new Date().toISOString();
  
  const provenance = {
    creator: user.name || user.username,
    computedAt: now,
    datasetFingerprint: dataset.source_data_fingerprint,
    scoringFingerprint: version.fingerprint,
    casesCount: computedResults.length
  };
  
  ScoringRepository.runQuery2(resultId, version.project_id, version.id, dataset.id, user.id, now, computedResults.length, JSON.stringify(computedResults), JSON.stringify(provenance));
  
  return resultId;
}
