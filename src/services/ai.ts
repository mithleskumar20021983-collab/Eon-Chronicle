import { GoogleGenAI } from "@google/genai";
import { WorldState } from "../types";

let genAI: GoogleGenAI | null = null;

function getAI() {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // We don't throw to avoid crashing the whole app, but logs will tell
      console.warn("GEMINI_API_KEY is missing. AI features will be disabled.");
    }
    genAI = new GoogleGenAI({ apiKey: apiKey || "" });
  }
  return genAI;
}

export async function generateNarrativeChronicle(state: WorldState) {
  const ai = getAI();
  const topCharacters = [...state.characters]
    .filter(c => c.status === 'Alive')
    .sort((a, b) => b.power - a.power)
    .slice(0, 5);

  const majorEvents = state.events
    .filter(e => e.importance >= 7)
    .slice(0, 5);

  const prompt = `
    You are the "Heavenly Will" observing a cultivation world at Year ${state.year}.
    Current Era: ${state.era}

    Top Cultivators:
    ${topCharacters.map(c => `- ${c.name} (${c.realm}, ${c.race})`).join('\n')}

    Major Recent Events:
    ${majorEvents.map(e => `- Year ${e.year}: ${e.description}`).join('\n')}

    Write a dramatic, mythic "Chronicle of the Epoch" summarizing the current state of the world. 
    Focus on the rise and fall of geniuses, the shifting balance of power between factions, and the underlying mystery of the heavens.
    Keep it to 2-3 paragraphs. Use high-fantasy, xianxia-inspired language (spirit qi, tribulations, dao, karma).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    return response.text || "The heavens are silent...";
  } catch (error) {
    console.error("AI Error:", error);
    return "The flow of karma is obscured by chaos.";
  }
}

export async function getAscensionMessage(characterName: string) {
    const ai = getAI();
    const prompt = `Write a short, epic 1-sentence announcement of ${characterName}'s ascension to the Godhood. It should feel like a world-wide announcement from the heavens.`;
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        return response.text;
    } catch (e) {
        return `${characterName} has transcended the mortal coil and reached the heavens!`;
    }
}
