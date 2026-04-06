export type OllamaGenerateRequest = {
  model: string;
  prompt: string;
  system?: string;
  stream?: false;
  options?: {
    temperature?: number;
    top_p?: number;
    num_predict?: number;
    stop?: string[];
  };
  format?: 'json';
};

export type OllamaGenerateResponse = {
  model: string;
  response: string;
  done: boolean;
  total_duration?: number;
  eval_count?: number;
};

export type OllamaHealthInfo = {
  ok: boolean;
  baseUrl: string;
  models: string[];
  activeModel: string;
  error?: string;
};

export function createOllamaClient(opts: {
  baseUrl: string;
  model: string;
  timeoutMs: number;
}) {
  const { baseUrl, model, timeoutMs } = opts;

  async function generate(
    prompt: string,
    system?: string,
    overrides?: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
    },
  ): Promise<OllamaGenerateResponse> {
    const body: OllamaGenerateRequest = {
      model: overrides?.model ?? model,
      prompt,
      stream: false,
      format: 'json',
      ...(system && { system }),
      options: {
        temperature: overrides?.temperature ?? 0.7,
        num_predict: overrides?.maxTokens ?? 256,
      },
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`Ollama ${res.status}: ${text.slice(0, 200)}`);
      }
      return (await res.json()) as OllamaGenerateResponse;
    } finally {
      clearTimeout(timer);
    }
  }

  async function healthCheck(): Promise<OllamaHealthInfo> {
    try {
      const res = await fetch(`${baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        return { ok: false, baseUrl, models: [], activeModel: model, error: `HTTP ${res.status}` };
      }
      const data = (await res.json()) as { models?: Array<{ name: string }> };
      const models = (data.models ?? []).map((m) => m.name);
      return { ok: true, baseUrl, models, activeModel: model };
    } catch (e) {
      return {
        ok: false,
        baseUrl,
        models: [],
        activeModel: model,
        error: e instanceof Error ? e.message : 'Unknown error',
      };
    }
  }

  return { generate, healthCheck, model, baseUrl };
}

export type OllamaClient = ReturnType<typeof createOllamaClient>;
