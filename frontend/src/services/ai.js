import { apiUrl } from "./api";

const DEFAULT_MODEL = "stepfun/step-3.5-flash:free";
const SUPPORTED_MODELS = new Set([
  "openrouter/free",
  "nvidia/nemotron-nano-9b-v2:free",
  "stepfun/step-3.5-flash:free",
  "arcee-ai/trinity-mini:free",
  "openai/gpt-oss-20b:free",
]);

export function getSelectedModel() {
  const savedModel = localStorage.getItem("pickup_model");
  if (savedModel && SUPPORTED_MODELS.has(savedModel)) {
    return savedModel;
  }
  localStorage.setItem("pickup_model", DEFAULT_MODEL);
  return DEFAULT_MODEL;
}

export function setSelectedModel(model) {
  localStorage.setItem("pickup_model", model);
}

export async function generateAI(messages, title = "", contextSnapshot = {}) {
  try {
    const model = getSelectedModel();

    const res = await fetch(apiUrl("/api/ai"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, title, model, contextSnapshot }),
    });

    let data;
    try {
      data = await res.json();
    } catch (e) {
      console.error("Failed parsing AI JSON response", e);
      return { reply: "Something went wrong parsing the response.", milestone: null, steps: [] };
    }

    if (!res.ok) {
      console.warn("AI endpoint error", res.status, data);
      return { reply: "AI is unavailable right now. Try again in a moment.", milestone: null, steps: [] };
    }

    if (!data.result) {
      console.warn("Empty AI result", data);
      return { reply: "No response from AI. Check your API key or try a different model.", milestone: null, steps: [] };
    }

    let parsed;
    try {
      parsed = JSON.parse(data.result);
    } catch {
      // Model returned plain text despite instructions — use it directly as reply
      console.warn("AI returned non-JSON, using as plain reply:", data.result);
      parsed = { reply: data.result, milestone: null, next_step: null };
    }

    return {
      reply: parsed.reply || "Done.",
      milestone: parsed.milestone || null,
      steps: parsed.next_step ? [parsed.next_step] : [],
    };

  } catch (err) {
    console.error("AI error:", err);
    return { reply: "Couldn't reach AI. Check your connection.", milestone: null, steps: [] };
  }
}
