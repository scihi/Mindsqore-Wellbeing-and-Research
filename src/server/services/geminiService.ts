import { GoogleGenAI } from "@google/genai";

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

export async function streamGeminiChat(
  systemInstruction: string,
  userMessage: string,
  history: any[] = []
) {
  const chat = ai.chats.create({
    model: "gemini-3.1-flash-lite",
    config: {
      systemInstruction,
    },
    history,
  });

  return await chat.sendMessageStream({ message: userMessage });
}
