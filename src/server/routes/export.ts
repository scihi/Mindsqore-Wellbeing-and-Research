import { Router } from "express";
import { authorizeResearcher } from "../middleware/auth.ts";
import { ExportHistoryRepository } from "../repositories/exporthistory.repository.ts";
import { safeParse } from "../../services/serverUtils.ts";

export const exportRouter = Router();

exportRouter.post("/export/google-sheets", authorizeResearcher, async (req: any, res) => {
  const { datasetVersionId, publicationId, googleAccessToken } = req.body;

  if (!googleAccessToken) {
    return res.status(400).json({ error: "Active Google Access Token is required." });
  }

  if (!datasetVersionId && !publicationId) {
    return res.status(400).json({ error: "Dataset Version ID or Publication ID is required." });
  }

  try {
    let submissions: any[] = [];
    let title = "Research Export";

    if (datasetVersionId) {
      // Fetch frozen dataset version
      const versionRecord = ExportHistoryRepository.getQuery(datasetVersionId) as any;

      if (!versionRecord) {
        return res.status(400).json({ error: "No participant data found for this dataset freeze." });
      }

      submissions = safeParse(versionRecord.source_submission_references, []);
      title = `Research Export - Dataset ${datasetVersionId}`;
    } else if (publicationId) {
      // Fetch live raw submissions for a publication
      submissions = ExportHistoryRepository.allQuery(publicationId) as any[];
      title = `Research Export - Publication ${publicationId}`;
    }

    if (!Array.isArray(submissions) || submissions.length === 0) {
      return res.status(400).json({ error: "No participant data found for this export." });
    }

    // 2. Dynamically build table headers based on unique question keys
    const variableKeys = new Set<string>();
    const parsedRows = submissions.map((sub: any) => {
      let respObj: any = {};
      
      // Determine if this is a compiled case (frozen dataset) or a raw submission
      if (sub.values && typeof sub.values === 'object') {
        // Compiled dataset case
        respObj = sub.values;
      } else {
        // Raw submission
        const responsesData = sub.responses || sub.variables;
        if (responsesData) {
          try {
            respObj = safeParse(responsesData, {});
            
            // Loop in case of double-nested stringification
            while (typeof respObj === 'string') {
              try {
                respObj = JSON.parse(respObj);
              } catch (e) {
                break;
              }
            }
          } catch (e) {
            respObj = {};
          }
        }
      }

      // Extract keys if formatted as an array of items or flat object
      if (Array.isArray(respObj)) {
        respObj.forEach(item => {
          if (item?.key) variableKeys.add(item.key);
          else if (item?.id) variableKeys.add(item.id);
          else if (item?.questionId) variableKeys.add(item.questionId);
          else if (item?.variableName) variableKeys.add(item.variableName);
        });
      } else if (respObj && typeof respObj === 'object') {
        Object.keys(respObj).forEach(k => variableKeys.add(k));
      }
      return { ...sub, respObj };
    });

    const headers = ["Session/Submission ID", "Participant ID", "Timestamp", ...Array.from(variableKeys)];
    
    // 3. Flatten submissions into standard sheet rows
    const sheetValues = parsedRows.map(row => {
      const sessionId = row.submissionId || row.id || "";
      const participantId = row.participantId || row.participant_id || "Pseudonymous";
      const timestamp = row.submittedAt || row.submitted_at || row.created_at || "Recent";
      
      const line = [sessionId, participantId, timestamp];
      
      Array.from(variableKeys).forEach(key => {
        if (Array.isArray(row.respObj)) {
          const matched = row.respObj.find(item => 
            item.key === key || 
            item.id === key || 
            item.questionId === key || 
            item.variableName === key
          );
          line.push(matched ? (matched.value ?? matched.codedValue ?? "") : "");
        } else if (row.respObj && typeof row.respObj === 'object') {
          line.push(row.respObj[key] ?? "");
        } else {
          line.push("");
        }
      });
      return line;
    });

    const matrixData = [headers, ...sheetValues];

    // 4. Call Google Sheets API to create a new spreadsheet
    const createResponse = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${googleAccessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        properties: { title }
      })
    });

    if (!createResponse.ok) {
      let errMsg = "Failed to create sheet";
      try {
        const errObj = await createResponse.json();
        errMsg = errObj.error?.message || errMsg;
      } catch (e) {}
      throw new Error(errMsg);
    }

    const spreadsheet: any = await createResponse.json();
    const spreadsheetId = spreadsheet.spreadsheetId;

    // 5. Populate the sheet rows using the spreadsheetId
    const appendResponse = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1:append?valueInputOption=USER_ENTERED`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${googleAccessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ values: matrixData })
      }
    );

    if (!appendResponse.ok) {
      let errMsg = "Failed to append rows to sheet";
      try {
        const errLog: any = await appendResponse.json();
        errMsg = errLog.error?.message || errMsg;
      } catch (e) {}
      throw new Error(errMsg);
    }

    res.json({ success: true, url: spreadsheet.spreadsheetUrl });

  } catch (error: any) {
    res.status(500).json({ error: error.message || "Internal Sheets Engine export crash." });
  }
});
