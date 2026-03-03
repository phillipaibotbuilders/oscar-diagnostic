import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type SendMessageInput } from "@shared/routes";
import { useLocation } from "wouter";
import { setActiveSessionId, clearActiveSession } from "@/lib/session";
import { addDebugEntry } from "@/lib/debug-store";

const VORTEX_API_BASE_URL = import.meta.env.VITE_VORTEX_API_BASE_URL || "";
const OSCAR_UI_SHARED_KEY = import.meta.env.VITE_OSCAR_UI_SHARED_KEY || "";

const getVortexHeaders = () => ({
  "Content-Type": "application/json",
  "X-OSCAR-UI-KEY": OSCAR_UI_SHARED_KEY,
});

async function diagFetch(method: string, url: string, body?: any): Promise<{ status: number; bodyText: string; json: any }> {
  const fullUrl = `${VORTEX_API_BASE_URL}${url}`;
  addDebugEntry({
    timestamp: Date.now(),
    direction: "req",
    method,
    url: fullUrl,
    headersPresent: { contentType: true, oscarKey: !!OSCAR_UI_SHARED_KEY },
  });
  console.log(`[DIAG] ${method} ${fullUrl}`);

  let res: Response;
  try {
    res = await fetch(fullUrl, {
      method,
      headers: getVortexHeaders(),
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (fetchErr: any) {
    const errMsg = fetchErr instanceof TypeError && fetchErr.message.includes("Failed to fetch")
      ? `CORS/Network: ${fetchErr.message}`
      : `Fetch error: ${fetchErr.message}`;
    console.error(`[DIAG] ${method} ${fullUrl} => ${errMsg}`);
    addDebugEntry({
      timestamp: Date.now(),
      direction: "err",
      method,
      url: fullUrl,
      error: errMsg,
    });
    throw new Error(errMsg);
  }

  const bodyText = await res.text().catch(() => "(unreadable)");
  console.log(`[DIAG] ${method} ${fullUrl} => ${res.status} body=${bodyText.slice(0, 300)}`);
  addDebugEntry({
    timestamp: Date.now(),
    direction: "res",
    method,
    url: fullUrl,
    status: res.status,
    body: bodyText.slice(0, 200),
  });

  let json: any = null;
  try {
    json = JSON.parse(bodyText);
  } catch {}

  return { status: res.status, bodyText, json };
}

export function useCreateConversation() {
  const [, setLocation] = useLocation();
  
  return useMutation({
    mutationFn: async (options?: { title?: string; priorConversationId?: number }) => {
      const { status, bodyText, json } = await diagFetch("POST", api.conversations.create.path, {
        title: options?.title,
        priorConversationId: options?.priorConversationId,
      });

      if (status < 200 || status >= 300) {
        throw new Error(`HTTP ${status}: ${bodyText.slice(0, 200)}`);
      }
      
      return json;
    },
    onSuccess: (data) => {
      setActiveSessionId(data.id);
      setLocation(`/chat/${data.id}`);
    },
  });
}

export function useConversation(id: number) {
  return useQuery({
    queryKey: [api.conversations.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.conversations.get.path, { id });
      const { status, bodyText, json } = await diagFetch("GET", url);
      
      if (status === 404) return null;
      if (status < 200 || status >= 300) throw new Error(`HTTP ${status}: ${bodyText.slice(0, 200)}`);
      
      return json;
    },
    enabled: !!id && !isNaN(id),
    refetchInterval: 3000,
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, content }: { conversationId: number } & SendMessageInput) => {
      const url = buildUrl(api.conversations.sendMessage.path, { id: conversationId });
      const validated = api.conversations.sendMessage.input.parse({ content });
      
      const { status, bodyText, json } = await diagFetch("POST", url, validated);

      if (status < 200 || status >= 300) {
        throw new Error(`HTTP ${status}: ${bodyText.slice(0, 200)}`);
      }

      return json;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: [api.conversations.get.path, variables.conversationId] 
      });
    },
  });
}
