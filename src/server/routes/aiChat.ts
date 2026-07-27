import { Router } from "express";
import { authorizeUser, authorizeResearcher, authorizeParticipant } from "../middleware/auth.ts";
import { streamGeminiChat } from "../services/geminiService.ts";
import { GenerateContentResponse } from "@google/genai";
import { GeneralRepository } from "../repositories/general.repository.ts";

export const aiChatRouter = Router();

// Streaming helper function
async function streamResponse(res: any, stream: AsyncGenerator<GenerateContentResponse, any, unknown>) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    for await (const chunk of stream) {
      if (chunk.text) {
        // SSE format
        res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
      }
    }
  } catch (error: any) {
    console.error("Gemini stream error:", error);
    res.write(`data: ${JSON.stringify({ error: error.message || "Unknown error" })}\n\n`);
  } finally {
    res.write("event: end\ndata: {}\n\n");
    res.end();
  }
}

aiChatRouter.post("/participant-interpreter", authorizeUser, async (req: any, res: any) => {
  try {
    const { message, history, submissionId, contextData } = req.body;
    
    let userScores = "N/A";
    let norms = "N/A";

    if (contextData) {
      userScores = JSON.stringify(contextData.results || contextData);
      norms = "Provided by client context";
    } else {
      // Context Gathering
      const submission = GeneralRepository.getQuery23(submissionId) as any;
      if (!submission) {
        return res.status(404).json({ error: "Submission not found" });
      }
      
      const instrumentVersion = GeneralRepository.getQuery22(submission.instrument_version_id) as any;
      userScores = submission.responses;
      norms = instrumentVersion ? instrumentVersion.schema_snapshot : 'N/A';
    }

    const systemInstruction = `You are a compassionate, clinical interpreter for a participant.
    Base your interpretation strictly on the following injected context. Do not hallucinate clinical advice.
    User's exact scores: ${userScores}
    Questionnaire structure/norms: ${norms}`;

    const stream = await streamGeminiChat(systemInstruction, message, history || []);
    await streamResponse(res, stream);

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

aiChatRouter.post("/researcher-assistant", authorizeResearcher, async (req: any, res: any) => {
  try {
    const { message, history, datasetVersionId, contextData } = req.body;

    let psychometricResults = {};
    let efaResults = {};
    let regressionResults = {};
    let datasetContext = {};

    if (contextData) {
      datasetContext = contextData;
    } else {
      psychometricResults = GeneralRepository.getQuery21(datasetVersionId) as any;
      efaResults = GeneralRepository.getQuery20(datasetVersionId) as any;
      regressionResults = GeneralRepository.getQuery19(datasetVersionId) as any;
    }

    const systemInstruction = `You are a Senior Data Analyst and Psychometrician.
    Provide on-demand interpretations and summarize findings based strictly on the following raw JSON statistical data:
    Dataset Context: ${JSON.stringify(datasetContext)}
    Psychometric Results: ${JSON.stringify(psychometricResults || {})}
    EFA Results: ${JSON.stringify(efaResults || {})}
    Regression Results: ${JSON.stringify(regressionResults || {})}`;

    const stream = await streamGeminiChat(systemInstruction, message, history || []);
    await streamResponse(res, stream);

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
