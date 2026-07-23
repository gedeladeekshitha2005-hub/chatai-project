import { useEffect, useRef, useState, KeyboardEvent } from "react";
import { 
  useGetOpenaiConversation, 
  getListOpenaiConversationsQueryKey,
  getGetOpenaiConversationQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SendHorizonal, Sparkles, Loader2 } from "lucide-react";
import { ChatMessage } from "./chat-message";
import { cn } from "@/lib/utils";

interface ChatAreaProps {
  conversationId: number | null;
}

export function ChatArea({ conversationId }: ChatAreaProps) {
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: conversation, isLoading } = useGetOpenaiConversation(
    conversationId as number,
    { query: { enabled: !!conversationId, queryKey: getGetOpenaiConversationQueryKey(conversationId as number) } }
  );

  const scrollToBottom = () => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, streamingContent]);

  const handleSend = async () => {
    if (!input.trim() || !conversationId || isStreaming) return;

    const userMessage = input.trim();
    setInput("");
    setIsStreaming(true);
    setStreamingContent("");

    // Optimistically add user message to cache
    queryClient.setQueryData(
      getGetOpenaiConversationQueryKey(conversationId),
      (old: any) => {
        if (!old) return old;
        return {
          ...old,
          messages: [
            ...(old.messages || []),
            {
              id: Date.now(), // Temp ID
              conversationId,
              role: "user",
              content: userMessage,
              createdAt: new Date().toISOString()
            }
          ]
        };
      }
    );

    try {
      const response = await fetch(`/api/openai/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage }),
      });

      if (!response.ok) throw new Error("Failed to send message");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          
          try {
            const data = JSON.parse(line.slice(6));
            if (data.content) {
              setStreamingContent((prev) => prev + data.content);
            }
            if (data.title) {
              // Auto-rename: update sidebar immediately
              queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
            }
          } catch (e) {
            // Ignore parse errors for incomplete chunks
          }
        }
      }
    } catch (error) {
      console.error("Streaming error:", error);
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
      // Invalidate to get the final message from DB
      queryClient.invalidateQueries({ queryKey: getGetOpenaiConversationQueryKey(conversationId) });
      queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!conversationId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 glow-subtle">
          <Sparkles className="h-8 w-8 text-primary" />
        </div>
        <h2 className="text-2xl font-semibold mb-2">Welcome to ChatAI</h2>
        <p className="text-muted-foreground max-w-md">
          Select a conversation from the sidebar or start a new one to begin chatting with your intelligent assistant.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full pt-14 md:pt-0">
      <ScrollArea ref={scrollRef} className="flex-1 px-4 md:px-8">
        <div className="max-w-3xl mx-auto py-8 space-y-8">
          {isLoading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : conversation?.messages?.length === 0 && !streamingContent ? (
            <div className="text-center py-20">
              <p className="text-muted-foreground">Start the conversation</p>
            </div>
          ) : (
            <>
              {conversation?.messages?.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {isStreaming && (
                <ChatMessage 
                  message={{
                    id: -1,
                    conversationId,
                    role: "assistant",
                    content: streamingContent,
                    createdAt: new Date().toISOString()
                  }} 
                  isStreaming 
                />
              )}
            </>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 bg-background/80 backdrop-blur-xl border-t border-border/50">
        <div className="max-w-3xl mx-auto relative group">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message ChatAI..."
            className="min-h-[60px] max-h-[200px] w-full resize-none rounded-2xl pr-14 pl-5 py-4 bg-card/50 border-border/50 focus-visible:ring-primary/20 focus-visible:border-primary/50 text-base shadow-sm transition-all"
            rows={1}
          />
          <Button
            size="icon"
            disabled={!input.trim() || isStreaming}
            onClick={handleSend}
            className={cn(
              "absolute right-2 bottom-2 h-11 w-11 rounded-xl transition-all duration-200",
              input.trim() && !isStreaming ? "bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:scale-105" : "bg-muted text-muted-foreground opacity-50"
            )}
          >
            {isStreaming ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <SendHorizonal className="h-5 w-5" />
            )}
          </Button>
        </div>
        <div className="max-w-3xl mx-auto text-center mt-3">
          <p className="text-[11px] text-muted-foreground/60 font-medium">
            AI can make mistakes. Consider verifying important information.
          </p>
        </div>
      </div>
    </div>
  );
}
