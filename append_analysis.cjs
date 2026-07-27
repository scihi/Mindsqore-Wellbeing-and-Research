const fs = require('fs');

const endpoints = `

// AI Analysis Endpoints
analysisRouter.post("/publications/:pubId/ai-report/run", authorizeUser, async (req, res) => {
  const { pubId } = req.params;
  const user = req.user;

  try {
    const pub = db.prepare("SELECT * FROM research_publications WHERE id = ?").get(pubId) as any;
    if (!pub) return res.status(404).json({ error: "Publication not found" });

    // Identify current dataset version
    const versions = db.prepare("SELECT * FROM dataset_versions WHERE project_id = ? ORDER BY created_at DESC").all(pub.project_id) as any[];
    let datasetVersion = versions.find(v => {
      try {
        const scope = JSON.parse(v.source_scope || "{}");
        return scope.publicationIds?.includes(pub.id);
      } catch (e) { return false; }
    });
    
    // Fallback to the latest version for the project if source_scope didn't match
    if (!datasetVersion && versions.length > 0) {
      datasetVersion = versions[0];
    }

    if (!datasetVersion) {
      return res.status(400).json({ error: "No dataset versions found for this project." });
    }

    const reportId = "rep-" + crypto.randomUUID().substring(0, 8);
    const now = new Date().toISOString();

    db.prepare(\`
      INSERT INTO ai_study_reports (id, publication_id, dataset_version_id, status, created_at)
      VALUES (?, ?, ?, ?, ?)
    \`).run(reportId, pubId, datasetVersion.id, "running", now);

    // Kick off async
    setTimeout(async () => {
      try {
        const resultSets = await runAutomatedPipeline(db, pub.project_id, datasetVersion.id, user);
        
        let scoringSum: any[] = [];
        if (resultSets?.computationResultSetId) {
           scoringSum = db.prepare("SELECT * FROM computation_result_sets WHERE id = ?").all(resultSets.computationResultSetId) as any[];
        }

        const psychometricSets = resultSets?.psychometricIds?.length ? db.prepare(\`SELECT * FROM psychometric_result_sets WHERE id IN (\${resultSets.psychometricIds.map(() => "?").join(",")})\`).all(...resultSets.psychometricIds) as any[] : [];
        const efaSets = resultSets?.efaIds?.length ? db.prepare(\`SELECT * FROM efa_result_sets WHERE id IN (\${resultSets.efaIds.map(() => "?").join(",")})\`).all(...resultSets.efaIds) as any[] : [];
        const regSets = resultSets?.regressionIds?.length ? db.prepare(\`SELECT * FROM model_result_sets WHERE id IN (\${resultSets.regressionIds.map(() => "?").join(",")})\`).all(...resultSets.regressionIds) as any[] : [];

        // Fetch instrument info
        const instrumentVersion = db.prepare("SELECT * FROM instrument_versions WHERE id = ?").get(pub.instrument_version_id) as any;
        const questions = JSON.parse(instrumentVersion?.questions || "[]");
        const subscales = JSON.parse(instrumentVersion?.subscales || "[]");
        const scoreRanges = JSON.parse(instrumentVersion?.score_ranges || "[]");

        const reportText = await generateStudyReport(
          pub.title,
          pub.description,
          questions,
          subscales,
          scoreRanges,
          scoringSum,
          psychometricSets,
          efaSets,
          regSets
        );

        db.prepare(\`
          UPDATE ai_study_reports 
          SET status = 'complete', report_text = ?, completed_at = ?, source_result_set_ids = ?
          WHERE id = ?
        \`).run(reportText, new Date().toISOString(), JSON.stringify(resultSets), reportId);

      } catch (err: any) {
        console.error("AI Report Generation Error:", err);
        db.prepare(\`
          UPDATE ai_study_reports 
          SET status = 'failed', error_message = ?, completed_at = ?
          WHERE id = ?
        \`).run(err.message, new Date().toISOString(), reportId);
      }
    }, 0);

    return res.json({ success: true, reportId, status: "running" });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

analysisRouter.get("/publications/:pubId/ai-report", authorizeUser, async (req, res) => {
  const { pubId } = req.params;
  try {
    const report = db.prepare("SELECT * FROM ai_study_reports WHERE publication_id = ? ORDER BY created_at DESC LIMIT 1").get(pubId);
    if (!report) return res.json(null);
    return res.json(report);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
`;

fs.appendFileSync('src/server/routes/analysis.ts', endpoints);
