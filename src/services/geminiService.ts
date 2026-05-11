import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function extractP1Parameters(file: File): Promise<string[]> {
  const base64Data = await fileToBase64(file);
  
  const prompt = `
    Analyze this PDF document (Volvo Version 4 machine report).
    Extract all identifiers from the "ID" column.
    
    CRITICAL RULES:
    1. Extract all parameters that are 5 characters or fewer.
    2. Specifically ensure you capture: 
       - Parameters starting with "P1" (e.g., P1E1N, P1AAA).
       - Technical labels like "VINNO", "CHANO", "MI", "IM".
    3. Return ONLY the identified strings, separated by commas.
    4. Do not include headers, whitespace around comma, or any other metadata.
    5. If a parameter is longer than 5 characters, ignore it unless it's one of the specific labels mentioned above.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "application/pdf",
                data: base64Data,
              },
            },
          ],
        },
      ],
    });

    const text = response.text || "";
    return text.split(",")
      .map(p => p.trim())
      .filter(p => p.length > 0 && p.length <= 5);
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw new Error("Failed to extract parameters from PDF. Please ensure the file is a valid Volvo report.");
  }
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(",")[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
}
