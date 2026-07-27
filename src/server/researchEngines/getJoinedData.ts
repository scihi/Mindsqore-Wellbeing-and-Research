import { DatasetsRepository } from "../repositories/datasets.repository.ts";
import { safeParse } from "../../services/serverUtils.ts";

// Extracted verbatim (behavior-preserving) from the function that used to be
// defined inline in server.ts and only reachable by code below it. Moved
// here so every research engine — and any future one — imports the same
// implementation instead of redefining it.
export function getJoinedData(db: any, datasetVersionId: string, computationResultSetId: string | null) {
  const dataset = DatasetsRepository.getQuery1(datasetVersionId);
  if (!dataset) throw new Error("Dataset not found");

  const cases = safeParse((dataset as any).source_submission_references, []);
  const isSynthetic = (dataset as any).synthetic_data_marker === 1;
  const compMap = new Map<string, any>();

  if (computationResultSetId) {
    const crs = DatasetsRepository.getQuery(computationResultSetId);
    if (crs) {
      const cResults = safeParse((crs as any).results, []);
      if (Array.isArray(cResults)) {
        cResults.forEach((c: any) => compMap.set(c.submissionId, c.outputs));
      }
    }
  }

  const casesArray = Array.isArray(cases) ? cases : [];
  const data = casesArray.map((c: any) => ({
    ...c.values,
    ...(compMap.get(c.submissionId) || {}),
  }));

  // Attach the provenance signal to the data array
  (data as any).isSynthetic = isSynthetic;

  return data;
}
