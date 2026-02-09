import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type SendMessageInput } from "@shared/routes";
import { useLocation } from "wouter";
import { setActiveSessionId, clearActiveSession } from "@/lib/session";

export function useCreateConversation() {
  const [, setLocation] = useLocation();
  
  return useMutation({
    mutationFn: async (options?: { title?: string; priorConversationId?: number }) => {
      const res = await fetch(api.conversations.create.path, {
        method: api.conversations.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: options?.title, priorConversationId: options?.priorConversationId }),
        credentials: "include",
      });
      
      if (!res.ok) {
        throw new Error("Failed to start diagnostic session");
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
      const res = await fetch(url, { credentials: "include" });
      
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to load conversation");
      
      return api.conversations.get.responses[200].parse(await res.json());
    },
    enabled: !!id && !isNaN(id),
    refetchInterval: 3000, // Simple polling for updates
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, content }: { conversationId: number } & SendMessageInput) => {
      const url = buildUrl(api.conversations.sendMessage.path, { id: conversationId });
      const validated = api.conversations.sendMessage.input.parse({ content });
      
      const res = await fetch(url, {
        method: api.conversations.sendMessage.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) throw new Error("Invalid message");
        if (res.status === 404) throw new Error("Conversation not found");
        throw new Error("Failed to send message");
      }

      return api.conversations.sendMessage.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      // Invalidate the specific conversation to fetch the new assistant message
      queryClient.invalidateQueries({ 
        queryKey: [api.conversations.get.path, variables.conversationId] 
      });
    },
  });
}
