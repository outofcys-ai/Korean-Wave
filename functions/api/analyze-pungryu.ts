// Cloudflare Pages Function: 풍류 분석 API 엔드포인트 (Gemini REST API 직접 호출)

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
        { error: "GEMINI_API_KEY가 Cloudflare 환경변수에 설정되지 않았습니다." },
        { status: 500 }
      );
    }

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

    const responseSchema = {
      type: "object",
      properties: {
        headline: { type: "string" },
        scores: {
          type: "object",
          properties: {
            heung: { type: "integer" },
            hanAndJeong: { type: "integer" },
            meot: { type: "integer" },
            integration: { type: "integer" },
          },
          required: ["heung", "hanAndJeong", "meot", "integration"],
        },
        scoresExplanation: {
          type: "object",
          properties: {
            heung: { type: "string" },
            hanAndJeong: { type: "string" },
            meot: { type: "string" },
            integration: { type: "string" },
          },
          required: ["heung", "hanAndJeong", "meot", "integration"],
        },
        traditionalAncestors: {
          type: "array",
          items: {
            type: "object",
            properties: {
              traditionalName: { type: "string" },
              modernMap: { type: "string" },
              description: { type: "string" },
            },
            required: ["traditionalName", "modernMap", "description"],
          },
        },
        deepAnalysis: { type: "string" },
        poeticVerdict: { type: "string" },
      },
      required: ["headline", "scores", "scoresExplanation", "traditionalAncestors", "deepAnalysis", "poeticVerdict"],
    };

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: "You represent the voice of traditional Korean aesthetics. Your analysis must be poetic, highly academic yet emotionally resonant, completely written in Korean." }],
          },
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return Response.json({ error: `Gemini API 오류: ${errText}` }, { status: 500 });
    }

    const geminiData = await geminiRes.json() as any;
    const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsedData = JSON.parse(text);

    return Response.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("Analysis error:", error);
    return Response.json({ error: error?.message || "Internal server error" }, { status: 500 });
  }
};
