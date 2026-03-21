import { cn } from "@/lib/utils";
import { type Message } from "@shared/schema";
import { Bot, User } from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "flex gap-4 w-full max-w-3xl mx-auto mb-6",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      <div className={cn(
        "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm",
        isUser ? "bg-primary text-primary-foreground" : "bg-white border border-border text-primary"
      )}>
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>

      <div className={cn(
        "flex flex-col gap-1 max-w-[85%] sm:max-w-[80%]",
        isUser ? "items-end" : "items-start"
      )}>
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-medium text-muted-foreground">
            {isUser ? "You" : "Oscar"}
          </span>
          <span className="text-[10px] text-muted-foreground/60">
            {message.createdAt ? format(new Date(message.createdAt), "h:mm a") : ""}
          </span>
        </div>
        
        <div className={cn(
          "px-4 sm:px-5 py-4 text-sm leading-[1.75]",
          isUser ? "message-bubble-user" : "message-bubble-oscar"
        )}>
          {message.content.split('\n').map((line, i) => (
            <p key={i} className={cn(line.trim() === "" ? "h-3" : "mb-3 last:mb-0")}>
              {line}
            </p>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
