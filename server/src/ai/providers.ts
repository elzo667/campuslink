// Fournisseurs d'IA GRATUITS, tous compatibles avec l'API « chat completions » :
// OpenRouter (priorité 1), Groq (2), Ollama local (3). Un seul client générique suffit.
import { env } from '../config/env.js';

export interface ChatMessage {
  role: 'system' | 'user';
  content: string;
}

export interface AiProvider {
  name: string;
  complete(messages: ChatMessage[]): Promise<string>;
}

const TIMEOUT_MS = 20_000;

export class OpenAiCompatibleProvider implements AiProvider {
  constructor(
    public readonly name: string,
    private readonly baseUrl: string,
    private readonly model: string,
    private readonly apiKey?: string,
    private readonly extraHeaders: Record<string, string> = {},
  ) {}

  async complete(messages: ChatMessage[]): Promise<string> {
    const res = await fetch(`${this.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(this.apiKey ? { authorization: `Bearer ${this.apiKey}` } : {}),
        ...this.extraHeaders,
      },
      body: JSON.stringify({ model: this.model, messages, temperature: 0.2, max_tokens: 800 }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`${this.name} : HTTP ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error(`${this.name} : réponse vide`);
    return content;
  }
}

// Ordre de priorité : OpenRouter → Groq → Ollama. Seuls les fournisseurs configurés sont retournés.
export function buildProviders(): AiProvider[] {
  const providers: AiProvider[] = [];
  if (env.OPENROUTER_API_KEY) {
    providers.push(
      new OpenAiCompatibleProvider('OpenRouter', 'https://openrouter.ai/api/v1', env.OPENROUTER_MODEL, env.OPENROUTER_API_KEY, {
        'HTTP-Referer': env.CLIENT_URL,
        'X-Title': 'CampusLink',
      }),
    );
  }
  if (env.GROQ_API_KEY) {
    providers.push(new OpenAiCompatibleProvider('Groq', 'https://api.groq.com/openai/v1', env.GROQ_MODEL, env.GROQ_API_KEY));
  }
  if (env.OLLAMA_BASE_URL) {
    providers.push(new OpenAiCompatibleProvider('Ollama', env.OLLAMA_BASE_URL, env.OLLAMA_MODEL));
  }
  return providers;
}

// Point d'injection pour les tests (évite tout appel réseau réel).
let override: AiProvider[] | null = null;
export const setProvidersForTests = (p: AiProvider[] | null): void => {
  override = p;
};
export const getProviders = (): AiProvider[] => override ?? buildProviders();
