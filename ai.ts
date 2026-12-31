// Keep provider credentials out of source control. For local play, set VITE_GROQ_API_KEY in .env.local.
const viteEnv = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
export const GROQ_API_KEY = viteEnv?.VITE_GROQ_API_KEY?.trim() ?? '';
export const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_MODEL = 'openai/gpt-oss-120b';
