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

export async function vortexFetchSSE(
  method: string,
  path: string,
  body?: any,
  onChunk?: (text: string) => void
): Promise<string> {
  const url = vortexUrl(path);

  console.log(`[VORTEX-SSE] ${method} ${url}`);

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
    console.error(`[VORTEX-SSE] ${method} ${url} => ${errMsg}`);
    throw new Error(errMsg);
  }

  if (!res.ok) {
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

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\n");

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const dataStr = line.slice(6).trim();
          if (dataStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.content) {
              fullContent += parsed.content;
              onChunk?.(parsed.content);
            }
          } catch {}
        }
      }
    }

    return fullContent;
  }

  const bodyText = await res.text().catch(() => "");
  guardHtmlResponse(bodyText, res.status, url);

  try {
    const json = JSON.parse(bodyText);
    return json.content || bodyText;
  } catch {
    return bodyText;
  }
}
