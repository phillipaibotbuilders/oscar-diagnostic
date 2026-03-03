import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type SendMessageInput } from "@shared/routes";
import { useLocation } from "wouter";
import { setActiveSessionId, clearActiveSession } from "@/lib/session";

const VORTEX_API_BASE_URL = import.meta.env.VITE_VORTEX_API_BASE_URL || "";
const OSCAR_UI_SHARED_KEY = import.meta.env.VITE_OSCAR_UI_SHARED_KEY || "";

const getVortexHeaders = () => ({
  "Content-Type": "application/json",
  "X-OSCAR-UI-KEY": OSCAR_UI_SHARED_KEY,
});

export function useCreateConversation() {
  const [, setLocation] = useLocation();
  
  return useMutation({
    mutationFn: async (options?: { title?: string; priorConversationId?: number }) => {
      const requestUrl = `${VORTEX_API_BASE_URL}${api.conversations.create.path}`;
      console.log("[DIAG] createConversation request URL:", requestUrl);
      console.log("[DIAG] VORTEX_API_BASE_URL:", VORTEX_API_BASE_URL);
      console.log("[DIAG] OSCAR_UI_SHARED_KEY set:", !!OSCAR_UI_SHARED_KEY);

      let res: Response;
      try {
        res = await fetch(requestUrl, {
          method: api.conversations.create.method,
          headers: getVortexHeaders(),
          body: JSON.stringify({ title: options?.title, priorConversationId: options?.priorConversationId }),
        });
      } catch (fetchErr: any) {
        console.error("[DIAG] fetch threw:", fetchErr.name, fetchErr.message);
        if (fetchErr instanceof TypeError && fetchErr.message.includes("Failed to fetch")) {
          throw new Error(`DIAG_CORS_OR_NETWORK|url=${requestUrl}|error=${fetchErr.message}`);
        }
        throw new Error(`DIAG_FETCH_ERROR|url=${requestUrl}|error=${fetchErr.message}`);
      }

      console.log("[DIAG] response status:", res.status);
      console.log("[DIAG] response headers:", Object.fromEntries(res.headers.entries()));

      if (!res.ok) {
        const bodyText = await res.text().catch(() => "(unreadable)");
        console.error("[DIAG] non-ok response body:", bodyText.slice(0, 500));
        throw new Error(`DIAG_HTTP_ERROR|url=${requestUrl}|status=${res.status}|body=${bodyText.slice(0, 200)}`);
      }
      
      return api.conversations.create.responses[201].parse(await res.json());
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
      const res = await fetch(`${VORTEX_API_BASE_URL}${url}`, { 
        headers: getVortexHeaders(),
      });
      
      if (res.status === 404) return null;
      if (res.status === 401) throw new Error("Unauthorised UI key");
      if (res.status === 503) throw new Error("Governance enforcement unavailable");
      if (!res.ok) throw new Error("Failed to load conversation");
      
      return api.conversations.get.responses[200].parse(await res.json());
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
      
      const res = await fetch(`${VORTEX_API_BASE_URL}${url}`, {
        method: api.conversations.sendMessage.method,
        headers: getVortexHeaders(),
        body: JSON.stringify(validated),
      });

      if (!res.ok) {
        if (res.status === 401) throw new Error("Unauthorised UI key");
        if (res.status === 503) throw new Error("Governance enforcement unavailable");
        if (res.status === 403) {
          const errorData = await res.json().catch(() => ({}));
          throw new Error(errorData.message || "Governance check blocked this message");
        }
        if (res.status === 400) throw new Error("Invalid message");
        if (res.status === 404) throw new Error("Conversation not found");
        throw new Error("Failed to send message");
      }

      // Handle SSE if Vortex returns 200 for message stream, 
      // but current shared schema expects 201 with message object.
      // Adjusting to parse response as json for now to match Vortex's 201/200 sync response if not streaming.
      return api.conversations.sendMessage.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: [api.conversations.get.path, variables.conversationId] 
      });
    },
  });
}
