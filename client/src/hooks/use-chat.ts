import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type SendMessageInput } from "@shared/routes";
import { useLocation } from "wouter";
import { setActiveSessionId, clearActiveSession } from "@/lib/session";
import { addDebugEntry } from "@/lib/debug-store";

async function diagFetch(method: string, url: string, body?: any): Promise<{ status: number; bodyText: string; json: any }> {
  addDebugEntry({
    timestamp: Date.now(),
    direction: "req",
    method,
    url,
    headersPresent: { contentType: true, oscarKey: false },
  });
  console.log(`[DIAG] ${method} ${url}`);

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (fetchErr: any) {
    const errMsg = fetchErr instanceof TypeError && fetchErr.message.includes("Failed to fetch")
      ? `CORS/Network: ${fetchErr.message}`
      : `Fetch error: ${fetchErr.message}`;
    console.error(`[DIAG] ${method} ${url} => ${errMsg}`);
    addDebugEntry({
      timestamp: Date.now(),
      direction: "err",
      method,
      url,
      error: errMsg,
    });
    throw new Error(errMsg);
  }

  const bodyText = await res.text().catch(() => "(unreadable)");
  console.log(`[DIAG] ${method} ${url} => ${res.status} body=${bodyText.slice(0, 300)}`);
  addDebugEntry({
    timestamp: Date.now(),
    direction: "res",
    method,
    url,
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
      
      return api.conversations.create.responses[201].parse(json);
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
      
      return api.conversations.get.responses[200].parse(json);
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

      return api.conversations.sendMessage.responses[201].parse(json);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: [api.conversations.get.path, variables.conversationId] 
      });
    },
  });
}
