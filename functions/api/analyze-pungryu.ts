// Cloudflare Pages Function: 풍류 분석 API 엔드포인트 (서버리스)

import { GoogleGenAI, Type } from "@google/genai";

interface Env {
  GEMINI_API_KEY: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const { contentName, selectedDimensions, customNotes } = await context.request.json() as any;

    if (!contentName) {
      return Response.json({ error: "contentName is required" }, { status: 400 });
    }

    const apiKey = context.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "GEMINI_API_KEY environment variable is not configured. Please add it via Cloudflare Pages > Settings > Environment variables." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const dimensionsText =
      selectedDimensions && selectedDimensions.length > 0
        ? `Focus on analyzing these dimensions of Pungryu (풍류): ${selectedDimensions.join(", ")}.`
        : "Analyze across all four dimensions of Pungryu (풍류): 흥 (Heung), 한과 정 (Han & Jeong), 멋 (Meot), and 융합성 (Integration).";

    const prompt = `You are an expert Korean aesthetics researcher and philosopher.
Analyze the contemporary Korean culture work: "${contentName}".
${dimensionsText}
${customNotes ? `The user also provided this custom insight/note: "${customNotes}".` : ""}

Explain how this modern work connects to Pungryu (풍류 - 'the flow of wind'), as documented in ancient historical texts (e.g., Choi Chi-won's description in Nanrangbiseo). Explain how it echoes traditional Korean physical arts, emotions, architecture, or crafts.

Return a beautiful, deeply academic yet poetic Korean response conforming exactly to the specified JSON schema. Keep the analysis strictly in Korean, and make sure the scores reflect a genuine proportional evaluation of the work.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction:
          "You represent the voice of traditional Korean aesthetics. Your analysis must be poetic, highly academic yet emotionally resonant, completely written in Korean.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            scores: {
              type: Type.OBJECT,
              properties: {
                heung: { type: Type.INTEGER },
                hanAndJeong: { type: Type.INTEGER },
                meot: { type: Type.INTEGER },
                integration: { type: Type.INTEGER },
              },
              required: ["heung", "hanAndJeong", "meot", "integration"],
            },
            scoresExplanation: {
              type: Type.OBJECT,
              properties: {
                heung: { type: Type.STRING },
                hanAndJeong: { type: Type.STRING },
                meot: { type: Type.STRING },
                integration: { type: Type.STRING },
              },
              required: ["heung", "hanAndJeong", "meot", "integration"],
            },
            traditionalAncestors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  traditionalName: { type: Type.STRING },
                  modernMap: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ["traditionalName", "modernMap", "description"],
              },
            },
            deepAnalysis: { type: Type.STRING },
            poeticVerdict: { type: Type.STRING },
          },
          required: ["headline", "scores", "scoresExplanation", "traditionalAncestors", "deepAnalysis", "poeticVerdict"],
        },
      },
    });

    const parsedData = JSON.parse(response.text || "");
    return Response.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("Analysis error:", error);
    return Response.json({ error: error?.message || "Internal server error" }, { status: 500 });
  }
};
