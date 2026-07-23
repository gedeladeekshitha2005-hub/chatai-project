import { OpenaiMessage } from "@workspace/api-client-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Bot, User } from "lucide-react";
import { Markdown } from "./markdown";

interface ChatMessageProps {
  message: OpenaiMessage;
  isStreaming?: boolean;
}

export function ChatMessage({ message, isStreaming }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div className={cn(
      "flex w-full animate-in fade-in slide-in-from-bottom-2 duration-300",
      isUser ? "justify-end" : "justify-start"
    )}>
      <div className={cn(
        "flex max-w-[85%] md:max-w-[75%] gap-4",
        isUser ? "flex-row-reverse" : "flex-row"
      )}>
        <div className={cn(
          "flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center mt-1",
          isUser 
            ? "bg-primary text-primary-foreground shadow-sm" 
            : "bg-card border border-border shadow-sm text-foreground"
        )}>
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </div>
        
        <div className={cn(
          "flex flex-col gap-1.5",
          isUser ? "items-end" : "items-start"
        )}>
          <div className="flex items-center gap-2 px-1">
            <span className="text-xs font-medium text-foreground/70">
              {isUser ? "You" : "ChatAI"}
            </span>
            <span className="text-[10px] text-muted-foreground/60">
              {format(new Date(message.createdAt), "h:mm a")}
            </span>
          </div>
          
          <div className={cn(
            "px-5 py-3.5 rounded-2xl relative group",
            isUser 
              ? "bg-primary text-primary-foreground rounded-tr-sm" 
              : "bg-card border border-border/60 text-foreground rounded-tl-sm shadow-sm"
          )}>
            {isUser ? (
              <div className="text-[15px] leading-relaxed whitespace-pre-wrap">
                {message.content}
              </div>
            ) : (
              <>
                <Markdown content={message.content} />
                {isStreaming && (
                  <span className="inline-block w-2 h-4 ml-1 bg-primary/60 animate-pulse align-middle rounded-[1px]" />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
