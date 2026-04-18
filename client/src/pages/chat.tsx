import { useEffect, useRef, useState, useCallback, useSyncExternalStore } from "react";
import { useParams, useLocation } from "wouter";
import { useConversation, useSendMessage } from "@/hooks/use-chat";
import { ChatMessage } from "@/components/chat-message";
import { TypingIndicator } from "@/components/ui/typing-indicator";
import { Button } from "@/components/ui/button";
import { Send, LogOut, ChevronDown, ChevronUp, Bot, User, Zap, FlaskConical, Activity } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { setActiveSessionId, clearActiveSession } from "@/lib/session";
import { storeTranscript } from "@/lib/transcript-store";
import { getDebugState, subscribeDebug } from "@/lib/debug-store";
import { vortexFetch, getVortexBaseUrl } from "@/lib/vortex";
import { logEvent } from "@/lib/telemetry";
import { cn } from "@/lib/utils";

type AiPresenceLevel = "NONE" | "EXPERIMENTAL" | "ACTIVE";

const AI_PRESENCE_OPTIONS: {
  level: AiPresenceLevel;
  label: string;
  description: string;
  icon: React.ReactNode;
  messageText: string;
}[] = [
  {
    level: "NONE",
    label: "None",
    description: "AI is not currently used anywhere in the business",
    icon: <Zap className="w-5 h-5" />,
    messageText: "AI presence level: NONE",
  },
  {
    level: "EXPERIMENTAL",
    label: "Experimental",
    description: "Some AI tools are being tried but nothing systematic yet",
    icon: <FlaskConical className="w-5 h-5" />,
    messageText: "AI presence level: EXPERIMENTAL",
  },
  {
    level: "ACTIVE",
    label: "Active",
    description: "AI is actively deployed in business operations",
    icon: <Activity className="w-5 h-5" />,
    messageText: "AI presence level: ACTIVE",
  },
];

function AiPresenceGate({ onSelect }: { onSelect: (level: AiPresenceLevel) => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.25 }}
      className="w-full max-w-3xl mx-auto mb-2"
      data-testid="ai-presence-gate"
    >
      <div className="rounded-2xl border border-border/70 bg-white/70 backdrop-blur-sm p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
          Select one to continue
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {AI_PRESENCE_OPTIONS.map(({ level, label, description, icon, messageText }) => (
            <button
              key={level}
              onClick={() => onSelect(level)}
              data-testid={`gate-option-${level.toLowerCase()}`}
              className={cn(
                "group flex flex-col items-start gap-2 rounded-xl border border-border/60",
                "bg-background px-4 py-4 text-left transition-all duration-150",
                "hover:border-primary/50 hover:bg-primary/5 hover:shadow-md",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              )}
            >
              <span className="flex items-center gap-2 font-semibold text-foreground text-sm group-hover:text-primary transition-colors">
                <span className="text-muted-foreground group-hover:text-primary transition-colors">{icon}</span>
                {label}
              </span>
              <span className="text-xs text-muted-foreground leading-relaxed">{description}</span>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function DebugPanel({ conversationId }: { conversationId: number }) {
  const [expanded, setExpanded] = useState(true);
  const state = useSyncExternalStore(subscribeDebug, getDebugState);

  return (
    <div className="bg-gray-900 text-green-400 font-mono text-[10px] leading-tight z-50 border-b-2 border-yellow-500" data-testid="debug-panel">
      <div className="flex items-center justify-between px-2 py-1 bg-yellow-600 text-black cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <span className="font-bold text-[11px]">DEBUG PANEL (temporary)</span>
        <span className="flex items-center gap-2">
          <span className="text-green-900">OK:{state.successCount}</span>
          <span className="text-red-900">FAIL:{state.failCount}</span>
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </span>
      </div>
      {expanded && (
        <div className="p-2 max-h-48 overflow-y-auto space-y-1">
          <div><span className="text-gray-500">backend:</span> {getVortexBaseUrl() || "(not set)"}</div>
          <div><span className="text-gray-500">convId:</span> {conversationId}</div>
          <div className="border-t border-gray-700 mt-1 pt-1">
            {state.entries.length === 0 && <div className="text-gray-600">No requests yet</div>}
            {state.entries.map((e, i) => (
              <div key={i} className={`py-0.5 ${e.direction === "err" ? "text-red-400" : e.direction === "req" ? "text-blue-400" : e.status && e.status >= 400 ? "text-red-400" : "text-green-400"}`}>
                {e.direction === "req" && (
                  <span>{">"} {e.method} {e.url}</span>
                )}
                {e.direction === "res" && (
                  <span>{"<"} {e.status} {e.body?.slice(0, 120)}</span>
                )}
                {e.direction === "err" && (
                  <span>{"!"} {e.error}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AutoExpandTextarea({
  value,
  onChange,
  onSubmit,
  disabled,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  placeholder: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const MIN_HEIGHT = 56;
  const MAX_HEIGHT = 200;

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = `${MIN_HEIGHT}px`;
    const scrollH = el.scrollHeight;
    el.style.height = `${Math.min(Math.max(scrollH, MIN_HEIGHT), MAX_HEIGHT)}px`;
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useEffect(() => {
    if (!disabled) {
      textareaRef.current?.focus();
    }
  }, [disabled]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      placeholder={placeholder}
      rows={1}
      className="flex w-full rounded-2xl border border-border/80 bg-background pl-6 pr-14 py-4 text-base shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
      style={{ minHeight: `${MIN_HEIGHT}px`, maxHeight: `${MAX_HEIGHT}px` }}
      data-testid="input-message"
    />
  );
}

export default function Chat() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [inputValue, setInputValue] = useState("");
  const questionStartTime = useRef<number | null>(null);

  const { data: conversation, isLoading, error } = useConversation(id);
  const sendMessage = useSendMessage();
  const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(null);
  const [streamingContent, setStreamingContent] = useState<string>("");

  const messages = conversation?.messages || [];

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === "assistant");
  const currentQuestionId = lastAssistantMsg ? String(lastAssistantMsg.id) : null;

  // AI Presence Gate — visible when conversation has loaded with at least one message
  // but no user message has been sent yet (and nothing is in flight).
  const hasUserMessage = messages.some((m) => m.role === "user");
  const showGate =
    !isLoading &&
    messages.length > 0 &&
    !hasUserMessage &&
    !pendingUserMessage &&
    !sendMessage.isPending;

  // Clear the optimistic bubble as soon as the refetch delivers the real message.
  // This avoids the gap that occurs when onSettled fires before the refetch resolves.
  useEffect(() => {
    if (
      pendingUserMessage &&
      messages.some((m) => m.role === "user" && m.content === pendingUserMessage)
    ) {
      setPendingUserMessage(null);
    }
  }, [messages, pendingUserMessage]);

  // Suppress the optimistic bubble if the real message is already in the list.
  // Prevents duplication when polling returns the message before onSettled fires.
  const showOptimisticUser =
    pendingUserMessage !== null &&
    !messages.some((m) => m.role === "user" && m.content === pendingUserMessage);

  useEffect(() => {
    if (id && !isNaN(id)) {
      setActiveSessionId(id);
    }
  }, [id]);

  useEffect(() => {
    if (currentQuestionId) {
      questionStartTime.current = Date.now();
      logEvent(id, "question_rendered", { questionId: currentQuestionId });
    }
  }, [currentQuestionId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, sendMessage.isPending, pendingUserMessage, streamingContent.length]);

  useEffect(() => {
    if (error) {
      console.error("[DIAG] conversation load error (NOT redirecting for debug):", error);
    }
  }, [error]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const userMsg = inputValue.trim();
    if (!userMsg || sendMessage.isPending) return;

    const timeSpent = questionStartTime.current ? Date.now() - questionStartTime.current : undefined;
    logEvent(id, "question_answered", {
      questionId: currentQuestionId ?? undefined,
      timeSpentMs: timeSpent,
    });

    setPendingUserMessage(userMsg);
    setStreamingContent("");
    setInputValue("");

    sendMessage.mutate(
      {
        conversationId: id,
        content: userMsg,
        onChunk: (chunk) => setStreamingContent((prev) => prev + chunk),
      },
      {
        onSettled: () => {
          // streamingContent is always cleared when the mutation completes.
          // pendingUserMessage is cleared by the useEffect watching messages,
          // ensuring it only disappears once the real message is confirmed.
          setStreamingContent("");
        },
      }
    );
  };

  const handleGateSelect = (level: AiPresenceLevel) => {
    const option = AI_PRESENCE_OPTIONS.find((o) => o.level === level);
    if (!option || sendMessage.isPending) return;

    logEvent(id, "question_answered", {
      questionId: "ai_presence_gate",
      timeSpentMs: questionStartTime.current ? Date.now() - questionStartTime.current : undefined,
    });

    setPendingUserMessage(option.messageText);
    setStreamingContent("");

    sendMessage.mutate(
      {
        conversationId: id,
        content: option.messageText,
        onChunk: (chunk) => setStreamingContent((prev) => prev + chunk),
      },
      {
        onSettled: () => {
          setStreamingContent("");
        },
      }
    );
  };

  const handleEndSession = async () => {
    storeTranscript(messages, id);
    try {
      await vortexFetch("POST", `/api/conversations/${id}/complete`);
    } catch (err) {
      console.warn("[VORTEX] complete endpoint error (non-blocking):", err);
    }
    clearActiveSession();
    setLocation(`/analysis/${id}`);
  };

  const handleViewSummary = () => {
    if (conversation?.isComplete) {
      storeTranscript(messages, id);
      clearActiveSession();
      setLocation(`/summary/${id}`);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen flex flex-col bg-background">
        {import.meta.env.DEV && <DebugPanel conversationId={id} />}
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <p className="text-muted-foreground animate-pulse">Loading diagnostic session...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!conversation && !error) return null;

  if (!conversation && error) {
    return (
      <div className="h-screen flex flex-col bg-background">
        {import.meta.env.DEV && <DebugPanel conversationId={id} />}
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full p-6 bg-red-50 border border-red-200 rounded-xl" data-testid="conv-load-error">
            <p className="text-sm font-semibold text-red-700 mb-2">Conversation load failed</p>
            <p className="text-xs text-red-600 font-mono break-all">{error.message}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => { clearActiveSession(); setLocation("/"); }}>
              Return Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background relative overflow-hidden">
      {import.meta.env.DEV && <DebugPanel conversationId={id} />}

      <header className="flex-shrink-0 h-16 border-b border-border/50 bg-white/80 backdrop-blur-sm flex items-center justify-between px-4 sm:px-8 z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <span className="font-display font-bold text-primary">O</span>
          </div>
          <div>
            <h2 className="font-display font-semibold text-foreground leading-tight">Oscar</h2>
            <p className="text-xs text-muted-foreground">Open Diagnostic</p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="text-muted-foreground hover:text-destructive hover:bg-destructive/5"
          onClick={handleEndSession}
          data-testid="button-end-session"
        >
          <LogOut className="w-4 h-4 mr-2" />
          End Session
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6" ref={scrollRef}>
        <div className="max-w-3xl mx-auto pt-4 pb-4">
          {messages.length === 0 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center text-muted-foreground my-12"
            >
              <p className="text-sm">Loading session...</p>
            </motion.div>
          )}

          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}

          {/* Optimistic user bubble — hidden the moment the real message arrives */}
          <AnimatePresence>
            {showOptimisticUser && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="flex gap-4 w-full max-w-3xl mx-auto mb-6 flex-row-reverse"
                data-testid="optimistic-user-message"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
                  <User size={16} />
                </div>
                <div className="flex flex-col gap-1 max-w-[85%] sm:max-w-[80%] items-end">
                  <div className="flex items-center gap-2 px-1">
                    <span className="text-xs font-medium text-muted-foreground">You</span>
                  </div>
                  <div className="px-4 sm:px-5 py-4 text-sm leading-[1.75] message-bubble-user">
                    {(pendingUserMessage ?? "").split('\n').map((line, i) => (
                      <p key={i} className={cn(line.trim() === "" ? "h-3" : "mb-3 last:mb-0")}>{line}</p>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {sendMessage.isError && (
            <div className="mx-auto max-w-3xl mb-4 p-3 bg-red-50 border border-red-200 rounded-lg" data-testid="send-error-banner">
              <p className="text-xs font-mono text-red-600 break-all">Send failed: {sendMessage.error?.message}</p>
            </div>
          )}

          {/* Assistant response area — acknowledgement → streaming → done */}
          <AnimatePresence>
            {sendMessage.isPending && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="flex gap-4 w-full max-w-3xl mx-auto mb-6 flex-row"
                data-testid="assistant-response-area"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white border border-border text-primary flex items-center justify-center shadow-sm">
                  {streamingContent ? (
                    <Bot size={16} />
                  ) : (
                    <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  )}
                </div>
                <div className="message-bubble-oscar">
                  {streamingContent ? (
                    <div className="text-sm leading-[1.75]" data-testid="streaming-content">
                      {streamingContent.split('\n').map((line, i) => (
                        <p key={i} className={cn(line.trim() === "" ? "h-3" : "mb-3 last:mb-0")}>{line}</p>
                      ))}
                      <span className="inline-block w-[2px] h-[1.1em] bg-primary/50 animate-pulse align-middle ml-0.5" />
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5" data-testid="acknowledgement-state">
                      <p className="text-sm text-muted-foreground">Understood — analysing this.</p>
                      <TypingIndicator />
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex-shrink-0 bg-white border-t border-border/50 relative z-20">
        <AnimatePresence mode="wait">
          {showGate ? (
            <motion.div
              key="gate"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="p-4 sm:p-6"
            >
              <AiPresenceGate onSelect={handleGateSelect} />
              <div className="text-center mt-3">
                <span className="text-[10px] text-muted-foreground/50 uppercase tracking-widest font-medium">Diagnostic Mode Active</span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="input"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="p-4 sm:p-6"
            >
              <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
                  <AutoExpandTextarea
                    value={inputValue}
                    onChange={setInputValue}
                    onSubmit={() => handleSubmit()}
                    disabled={sendMessage.isPending}
                    placeholder="Type your response..."
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!inputValue.trim() || sendMessage.isPending}
                    className="absolute right-2 bottom-2 h-10 w-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:shadow-none"
                    data-testid="button-send"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
                <div className="text-center mt-3">
                  <span className="text-[10px] text-muted-foreground/50 uppercase tracking-widest font-medium">Diagnostic Mode Active</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
