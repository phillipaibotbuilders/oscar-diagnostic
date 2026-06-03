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

// Terminal control signal Vortex sends when the diagnostic message cap is
// reached and the session transitions out of the chat phase. These fields are
// part of the response envelope — NOT assistant chat content — so the UI must
// surface them explicitly instead of treating the turn as a normal reply (or as
// an empty/no-response failure).
export type TerminalInfo = {
  status: string;
  message: string | null;
  next: string | null;
};

const TERMINAL_STATUSES = new Set(["DIAGNOSTIC_COMPLETE"]);
const TERMINAL_NEXT_PHASES = new Set(["ANALYSIS_PHASE"]);

// Detects the diagnostic-complete / analysis-phase terminal envelope from a
// parsed SSE event or whole-message JSON object. Bounded to the terminal
// signals defined by the Vortex contract; returns null for normal content.
function extractTerminal(parsed: any): TerminalInfo | null {
  if (parsed == null || typeof parsed !== "object") return null;
  const status = typeof parsed.status === "string" ? parsed.status : null;
  const next = typeof parsed.next === "string" ? parsed.next : null;
  const isTerminal =
    (status != null && TERMINAL_STATUSES.has(status)) ||
    (next != null && TERMINAL_NEXT_PHASES.has(next));
  if (!isTerminal) return null;
  return {
    status: status ?? "DIAGNOSTIC_COMPLETE",
    message: typeof parsed.message === "string" ? parsed.message : null,
    next,
  };
}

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
  onChunk?: (text: string) => void,
  onTerminal?: (info: TerminalInfo) => void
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
    let terminalSeen = false;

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
              const terminal = extractTerminal(parsed);
              if (terminal) {
                // Terminal envelope — surface the phase transition and stop
                // treating this event as assistant chat content.
                if (!terminalSeen) {
                  terminalSeen = true;
                  onTerminal?.(terminal);
                }
                continue;
              }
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
    // failure — surface it as an error so the UI can offer a retry. A terminal
    // envelope (DIAGNOSTIC_COMPLETE / ANALYSIS_PHASE) legitimately carries no
    // chat content, so it is NOT a no-response failure.
    if (!fullContent.trim() && !terminalSeen) {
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
  const terminal = extractTerminal(parsedJson);
  if (terminal) {
    // Terminal envelope delivered as a whole-message JSON response — surface
    // the phase transition; there is no chat content to return.
    onTerminal?.(terminal);
    return "";
  }
  const content: string = (extractStreamContent(parsedJson) ?? bodyText) || "";
  if (!content.trim()) {
    console.error(`[VORTEX-SSE] ${method} ${url} => empty response (no content)`);
    throw new Error(OSCAR_NO_RESPONSE_MESSAGE);
  }
  return content;
}
