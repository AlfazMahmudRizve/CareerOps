/**
 * Groq LPU API client for high-speed LLM inference.
 *
 * Talks to the OpenAI-compatible `/chat/completions` endpoint exposed by Groq.
 * Supports server `GROQ_API_KEY` or an optional user-supplied BYOK key.
 */

export type GroqMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type GroqChatOptions = {
  apiKey?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
};

const DEFAULT_BASE_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_MODEL = 'llama-3.1-8b-instant';
const DEFAULT_TIMEOUT_MS = 20_000;

function resolveTimeoutMs(override?: number): number {
  if (typeof override === 'number' && Number.isFinite(override)) {
    return Math.max(3_000, Math.min(35_000, override));
  }
  const envVal = Number(process.env.GROQ_TIMEOUT_MS);
  if (Number.isFinite(envVal) && envVal >= 3_000) {
    return Math.min(35_000, envVal);
  }
  return DEFAULT_TIMEOUT_MS;
}

function combineSignals(
  external: AbortSignal | undefined,
  timeoutMs: number,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('Groq request timed out')), timeoutMs);
  const onAbort = () => controller.abort(external?.reason);
  if (external) {
    if (external.aborted) {
      controller.abort(external.reason);
    } else {
      external.addEventListener('abort', onAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (external) external.removeEventListener('abort', onAbort);
    },
  };
}

export async function groqChat(
  messages: GroqMessage[],
  opts: GroqChatOptions = {},
): Promise<Record<string, unknown>> {
  const apiKey = (opts.apiKey || process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not set');
  }

  const baseUrl = (process.env.GROQ_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
  const model = opts.model ?? process.env.GROQ_MODEL ?? DEFAULT_MODEL;
  const timeoutMs = resolveTimeoutMs(opts.timeoutMs);

  const { signal, cleanup } = combineSignals(opts.signal, timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: opts.temperature ?? 0.2,
        max_tokens: opts.maxTokens ?? 3072,
        response_format: { type: 'json_object' },
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`Groq chat failed with status ${res.status} ${res.statusText}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new Error('Groq returned empty completion content');
    }

    const cleanedContent = content
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleanedContent);
    } catch (err) {
      throw new Error(`Groq returned non-JSON content: ${(err as Error).message}`);
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Groq returned non-object JSON payload');
    }

    return parsed as Record<string, unknown>;
  } finally {
    cleanup();
  }
}
