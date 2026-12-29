/**
 * NVIDIA NIM chat completions client.
 *
 * Env vars:
 *   NVIDIA_NIM_BASE_URL  Default: https://integrate.api.nvidia.com/v1
 *   NVIDIA_NIM_API_KEY   Required at call time.
 *   NVIDIA_NIM_MODEL     Default: meta/llama-3.3-70b-instruct
 *   NIM_TIMEOUT_MS       Default: 18000 (clamped 3000..30000)
 */

export type NimMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type NimChatOptions = {
  model?: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export type NimChatResult = Record<string, unknown>;

type NimRawResponse = {
  choices?: Array<{ message?: { content?: string } }>;
};

const DEFAULT_BASE_URL = 'https://integrate.api.nvidia.com/v1';
const DEFAULT_MODEL = 'meta/llama-3.3-70b-instruct';
const DEFAULT_TIMEOUT_MS = 18_000;

function resolveTimeoutMs(override?: number): number {
  if (typeof override === 'number' && Number.isFinite(override)) {
    return Math.max(3_000, Math.min(30_000, override));
  }
  const envVal = Number(process.env.NIM_TIMEOUT_MS);
  if (Number.isFinite(envVal) && envVal >= 3_000) {
    return Math.min(30_000, envVal);
  }
  return DEFAULT_TIMEOUT_MS;
}

function combineSignals(
  external: AbortSignal | undefined,
  timeoutMs: number,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('NIM request timed out')), timeoutMs);
  const onExternalAbort = () => controller.abort(external?.reason);
  if (external) {
    if (external.aborted) {
      controller.abort(external.reason);
    } else {
      external.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (external) external.removeEventListener('abort', onExternalAbort);
    },
  };
}

async function chat(
  messages: NimMessage[],
  opts: NimChatOptions = {},
): Promise<NimChatResult> {
  const apiKey = (process.env.NVIDIA_NIM_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('NVIDIA_NIM_API_KEY is not set');
  }

  const baseUrl = (process.env.NVIDIA_NIM_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
  const model = opts.model ?? process.env.NVIDIA_NIM_MODEL ?? DEFAULT_MODEL;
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
        temperature: opts.temperature,
        top_p: opts.topP,
        max_tokens: opts.maxTokens,
        stream: false,
        response_format: { type: 'json_object' },
      }),
      signal,
    });

    if (!res.ok) {
      throw new Error(`NIM chat failed with status ${res.status} ${res.statusText}`);
    }

    const data = (await res.json()) as NimRawResponse;
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new Error('NIM returned empty completion content');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch (err) {
      throw new Error(`NIM chat returned non-JSON content: ${(err as Error).message}`);
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('NIM chat returned non-object JSON payload');
    }

    return parsed as NimChatResult;
  } finally {
    cleanup();
  }
}

export const nim = { chat };
