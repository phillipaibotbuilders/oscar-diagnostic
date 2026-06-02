const VORTEX_API_BASE_URL = import.meta.env.VITE_VORTEX_API_BASE_URL || "";
const OSCAR_UI_SHARED_KEY = import.meta.env.VITE_OSCAR_UI_SHARED_KEY || "";

export function getVortexBaseUrl(): string {
  return VORTEX_API_BASE_URL;
}

export function getVortexHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "X-OSCAR-UI-KEY": OSCAR_UI_SHARED_KEY,
  };
}

export function vortexUrl(path: string): string {
  return `${VORTEX_API_BASE_URL}${path}`;
}

export function guardHtmlResponse(bodyText: string, status: number, url: string): void {
  const trimmed = bodyText.trimStart().toLowerCase();
  if (trimmed.startsWith("<!doctype html") || trimmed.startsWith("<html")) {
    throw new Error(
      `API base URL misconfigured — request hit UI host, not Vortex. ` +
      `URL: ${url}, Status: ${status}. ` +
      `Expected JSON from Vortex API but received HTML (SPA catch-all).`
    );
  }
}

export async function vortexFetch(
  method: string,
  path: string,
  body?: any
): Promise<{ status: number; bodyText: string; json: any }> {
  const url = vortexUrl(path);

  console.log(`[VORTEX] ${method} ${url}`);

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: getVortexHeaders(),
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (fetchErr: any) {
    const errMsg =
      fetchErr instanceof TypeError && fetchErr.message.includes("Failed to fetch")
        ? `CORS/Network error reaching Vortex: ${fetchErr.message}`
        : `Fetch error: ${fetchErr.message}`;
    console.error(`[VORTEX] ${method} ${url} => ${errMsg}`);
    throw new Error(errMsg);
  }

  const bodyText = await res.text().catch(() => "(unreadable)");
  console.log(`[VORTEX] ${method} ${url} => ${res.status} body=${bodyText.slice(0, 300)}`);

  guardHtmlResponse(bodyText, res.status, url);

  let json: any = null;
  try {
    json = JSON.parse(bodyText);
  } catch {}

  return { status: res.status, bodyText, json };
}

// Aborts the stream if no data arrives within this window. Protects against a
// Vortex response that opens a 200 event-stream but then hangs without sending
// or closing it, which would otherwise leave the send pending indefinitely.
const STREAM_IDLE_TIMEOUT_MS = 45000;
// User-facing message used when Oscar produces no reply (empty stream) or the
// stream stalls. chat.tsx detects this prefix to show a graceful retry state.
export const OSCAR_NO_RESPONSE_MESSAGE = "Oscar didn't respond. Please try again.";

// Extracts the assistant text from a parsed SSE/JSON object, tolerating the
// range of field names Vortex may use for streamed or whole-message content.
// Returns the first non-empty STRING candidate (objects like an OpenAI-style
// `delta` are skipped so the `choices[0].delta.content` fallback can apply).
function extractStreamContent(parsed: any): string | null {
  if (parsed == null || typeof parsed !== "object") return null;
  const candidates = [
    parsed.content,
    parsed.delta,
    parsed.text,
    parsed.token,
    parsed.message,
    parsed.choices?.[0]?.delta?.content,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.length > 0) return candidate;
  }
  return null;
}

export async function vortexFetchSSE(
  method: string,
  path: string,
  body?: any,
  onChunk?: (text: string) => void
): Promise<string> {
  const url = vortexUrl(path);

  console.log(`[VORTEX-SSE] ${method} ${url}`);

  const controller = new AbortController();
  let timedOut = false;
  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  const armIdleTimer = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, STREAM_IDLE_TIMEOUT_MS);
  };
  const clearIdleTimer = () => {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  let res: Response;
  try {
    armIdleTimer();
    res = await fetch(url, {
      method,
      headers: getVortexHeaders(),
      signal: controller.signal,
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (fetchErr: any) {
    clearIdleTimer();
    if (timedOut) {
      console.error(`[VORTEX-SSE] ${method} ${url} => idle timeout before response`);
      throw new Error(OSCAR_NO_RESPONSE_MESSAGE);
    }
    const errMsg =
      fetchErr instanceof TypeError && fetchErr.message.includes("Failed to fetch")
        ? `CORS/Network error reaching Vortex: ${fetchErr.message}`
        : `Fetch error: ${fetchErr.message}`;
    console.error(`[VORTEX-SSE] ${method} ${url} => ${errMsg}`);
    throw new Error(errMsg);
  }

  if (!res.ok) {
    clearIdleTimer();
    const bodyText = await res.text().catch(() => "");
    guardHtmlResponse(bodyText, res.status, url);
    let parsed: any = null;
    try { parsed = JSON.parse(bodyText); } catch {}
    const detail = parsed?.message || parsed?.error || bodyText.slice(0, 200);
    throw new Error(`Vortex returned ${res.status}: ${detail}`);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("text/event-stream") && res.body) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullContent = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // Activity received — reset the idle watchdog.
        armIdleTimer();

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data:")) {
            // Tolerate "data:" with or without a following space.
            const dataStr = line.slice(5).trim();
            if (dataStr === "[DONE]" || dataStr === "") continue;
            try {
              const parsed = JSON.parse(dataStr);
              const piece = extractStreamContent(parsed);
              if (piece) {
                fullContent += piece;
                onChunk?.(piece);
              }
            } catch {}
          }
        }
      }
    } catch (streamErr: any) {
      clearIdleTimer();
      if (timedOut) {
        console.error(`[VORTEX-SSE] ${method} ${url} => stream idle timeout`);
        throw new Error(OSCAR_NO_RESPONSE_MESSAGE);
      }
      console.error(`[VORTEX-SSE] ${method} ${url} => stream error: ${streamErr?.message}`);
      throw new Error(`Stream error: ${streamErr?.message || streamErr}`);
    }

    clearIdleTimer();

    // A 200 stream that closes without ever emitting content is a silent
    // failure — surface it as an error so the UI can offer a retry.
    if (!fullContent.trim()) {
      console.error(`[VORTEX-SSE] ${method} ${url} => empty stream (no content)`);
      throw new Error(OSCAR_NO_RESPONSE_MESSAGE);
    }

    return fullContent;
  }

  clearIdleTimer();

  const bodyText = await res.text().catch(() => "");
  guardHtmlResponse(bodyText, res.status, url);

  let parsedJson: any = null;
  try { parsedJson = JSON.parse(bodyText); } catch {}
  const content: string = (extractStreamContent(parsedJson) ?? bodyText) || "";
  if (!content.trim()) {
    console.error(`[VORTEX-SSE] ${method} ${url} => empty response (no content)`);
    throw new Error(OSCAR_NO_RESPONSE_MESSAGE);
  }
  return content;
}
