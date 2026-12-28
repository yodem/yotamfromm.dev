// Gemini image adapter: built, OFF. It only calls the API with IMAGE_GEMINI_ENABLED=1 and GEMINI_API_KEY set
// (Yotam types the key). The prompt holds only the piece's own title/idea/image and the style guide, never user data.
type Env = Record<string, string | undefined>;
type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export const GEMINI_IMAGE_MODEL = "gemini-2.5-flash-image";

export function geminiImageAdapter(env: Env, fetchImpl: Fetch = fetch) {
  return {
    async generate(prompt: string): Promise<Buffer> {
      if (env.IMAGE_GEMINI_ENABLED !== "1") throw new Error("the Gemini image adapter is off (IMAGE_GEMINI_ENABLED is not 1)");
      if (!env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
      const model = env.GEMINI_IMAGE_MODEL || GEMINI_IMAGE_MODEL;
      const res = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
        }),
      });
      if (!res.ok) throw new Error(`gemini HTTP ${res.status}`);
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
      };
      const data = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;
      if (!data) throw new Error("gemini returned no image");
      return Buffer.from(data, "base64");
    },
  };
}
