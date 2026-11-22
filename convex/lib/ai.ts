// One place for the AI service. Defaults to OpenAI's own API; any OpenAI-compatible
// service (such as OpenRouter) works by setting AI_BASE_URL. Needs the AI_API_KEY secret.

export const aiBaseUrl = (): string => (process.env.AI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/+$/, "");

export const aiAuthHeader = (): Record<string, string> => ({ Authorization: `Bearer ${process.env.AI_API_KEY ?? ""}` });

export const aiJsonHeaders = (): Record<string, string> => ({ "Content-Type": "application/json", ...aiAuthHeader() });

// Models are named "provider/model" (OpenRouter style). OpenAI's own API wants the bare model name.
function forProvider(name: string): string {
  return aiBaseUrl().includes("api.openai.com") ? name.replace(/^openai\//, "") : name;
}

export const aiModels = {
  chat: () => forProvider(process.env.AI_CHAT_MODEL ?? "openai/gpt-6-luna"),
  transcribe: () => forProvider(process.env.AI_TRANSCRIBE_MODEL ?? "openai/gpt-4o-transcribe"),
  image: () => forProvider(process.env.AI_IMAGE_MODEL ?? "openai/gpt-image-2.5-flare"),
};

export const chatCompletionsUrl = () => `${aiBaseUrl()}/chat/completions`;
