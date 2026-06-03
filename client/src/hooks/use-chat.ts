import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type SendMessageInput } from "@shared/routes";
import { useLocation } from "wouter";
import { setActiveSessionId, clearActiveSession } from "@/lib/session";
import { addDebugEntry } from "@/lib/debug-store";
import { vortexFetch, vortexFetchSSE, vortexUrl, type TerminalInfo } from "@/lib/vortex";

function logDiag(direction: string, method: string, url: string, extra?: Record<string, any>) {
  addDebugEntry({
    timestamp: Date.now(),
    direction: direction as any,
    method,
    url,
    ...extra,
  });
}

export function useCreateConversation() {
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: async (options?: {
      title?: string;
      priorConversationId?: number;
      // Pre-diagnostic self-assessment only (client_ai_use_self_assessment).
      // Non-causal: does not determine scoring, lane, or final AI adoption classification.
      // Payload key kept as ai_presence_gate to match the Vortex Runtime contract.
      ai_presence_gate?: "NONE" | "EXPERIMENTAL" | "ACTIVE";
    }) => {
      const path = "/api/oscar/diagnostic/start";
      logDiag("req", "POST", vortexUrl(path), { headersPresent: { contentType: true, oscarKey: true } });

      const { status, bodyText, json } = await vortexFetch("POST", path, {
        title: options?.title,
        priorConversationId: options?.priorConversationId,
        ...(options?.ai_presence_gate ? { ai_presence_gate: options.ai_presence_gate } : {}),
      });

      logDiag("res", "POST", vortexUrl(path), { status, body: bodyText.slice(0, 200) });

      if (status < 200 || status >= 300) {
        logDiag("err", "POST", vortexUrl(path), { error: `HTTP ${status}` });
        throw new Error(`HTTP ${status}: ${bodyText.slice(0, 200)}`);
      }

      return json;
    },
    onSuccess: (data) => {
      const id = data.conversation_id || data.conversationId || data.id;
      setActiveSessionId(id);
      setLocation(`/chat/${id}`);
    },
  });
}

export function useConversation(id: number) {
  return useQuery({
    queryKey: [api.conversations.get.path, id],
    queryFn: async () => {
      const path = buildUrl(api.conversations.get.path, { id });
      logDiag("req", "GET", vortexUrl(path), { headersPresent: { contentType: true, oscarKey: true } });

      const { status, bodyText, json } = await vortexFetch("GET", path);

      logDiag("res", "GET", vortexUrl(path), { status, body: bodyText.slice(0, 200) });

      if (status === 404) return null;
      if (status < 200 || status >= 300) {
        logDiag("err", "GET", vortexUrl(path), { error: `HTTP ${status}` });
        throw new Error(`HTTP ${status}: ${bodyText.slice(0, 200)}`);
      }

      return json;
    },
    enabled: !!id && !isNaN(id),
    refetchInterval: 3000,
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      conversationId,
      content,
      onChunk,
      onTerminal,
    }: {
      conversationId: number;
      onChunk?: (chunk: string) => void;
      onTerminal?: (info: TerminalInfo) => void;
    } & SendMessageInput) => {
      const path = buildUrl(api.conversations.sendMessage.path, { id: conversationId });
      const validated = api.conversations.sendMessage.input.parse({ content });

      logDiag("req", "POST", vortexUrl(path), { headersPresent: { contentType: true, oscarKey: true } });

      const fullContent = await vortexFetchSSE("POST", path, validated, onChunk, onTerminal);

      logDiag("res", "POST", vortexUrl(path), { status: 200, body: fullContent.slice(0, 200) });

      return { role: "assistant", content: fullContent };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [api.conversations.get.path, variables.conversationId],
      });
    },
  });
}
