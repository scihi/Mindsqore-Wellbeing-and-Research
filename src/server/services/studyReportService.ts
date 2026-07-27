import { streamGeminiChat } from "./geminiService.ts";

export async function generateStudyReport(
  studyTitle: string,
  studyDescription: string,
  instrumentQuestions: any[],
  instrumentSubscales: any[],
  instrumentScoreRanges: any[],
  computationResultSets: any[], // Actually scoring summary
  psychometricResultSets: any[],
  efaResultSets: any[],
  regressionResultSets: any[]
): Promise<string> {
  const systemInstruction = `You are an expert Research Data Analyst and Psychometrician.
Your task is to generate a comprehensive, plain-language "AI Analysis" report for a psychological or behavioral study.

You are provided with:
1. Study Metadata: Title and Description.
2. Questionnaire Norms/Structure: Questions, Subscales, and Score Ranges.
3. Actual compute engine results: Scoring summaries, Psychometric reliability, Exploratory Factor Analysis (EFA), and Regression Modeling.

Instructions:
- Write a structured interpretation-and-conclusions report.
- Summarize findings using key numbers and their plain-language meaning. Avoid raw dumps of diagnostic arrays.
- Structure:
  - Summary of Findings
  - Reliability & Validity Notes (from Psychometrics)
  - Key Relationships & Drivers (from EFA and Regression, if available)
  - Limitations
  - Conclusions
- Handle partial results gracefully: If a specific section's data is empty or missing (e.g., no EFA or no Regression results), explicitly state that this analysis was not performed, and do not hallucinate missing sections.
- Ground your analysis STRICTLY in the injected data. Do NOT fabricate statistics.`;

  const contextData = {
    study: {
      title: studyTitle,
      description: studyDescription
    },
    norms: {
      questions: instrumentQuestions,
      subscales: instrumentSubscales,
      scoreRanges: instrumentScoreRanges
    },
    results: {
      scoring: computationResultSets,
      psychometrics: psychometricResultSets,
      efa: efaResultSets,
      regression: regressionResultSets
    }
  };

  const userMessage = `Please generate the report based on the following data:
${JSON.stringify(contextData)}`;

  // We use streamGeminiChat but we only want the final result.
  const stream = await streamGeminiChat(systemInstruction, userMessage, []);
  
  let fullText = "";
  for await (const chunk of stream) {
    if (chunk.text) {
      fullText += chunk.text;
    }
  }

  return fullText;
}
