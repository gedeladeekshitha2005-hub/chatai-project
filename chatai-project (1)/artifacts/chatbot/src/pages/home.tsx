import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChatSidebar } from "@/components/chat-sidebar";
import { ChatArea } from "@/components/chat-area";
import { 
  useListOpenaiConversations, 
  useCreateOpenaiConversation,
  useDeleteOpenaiConversation,
  getListOpenaiConversationsQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";

export default function Home() {
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const { data: conversations = [], isLoading } = useListOpenaiConversations();
  const createConversation = useCreateOpenaiConversation();
  const deleteConversation = useDeleteOpenaiConversation();

  const handleNewChat = () => {
    const title = `New Chat ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    createConversation.mutate(
      { data: { title } },
      {
        onSuccess: (newConv) => {
          queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
          setActiveConversationId(newConv.id);
          if (isMobile) setSidebarOpen(false);
        },
        onError: () => {
          toast({
            title: "Failed to create chat",
            variant: "destructive",
          });
        }
      }
    );
  };

  const handleDeleteChat = (id: number) => {
    deleteConversation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
          if (activeConversationId === id) {
            setActiveConversationId(null);
          }
        },
        onError: () => {
          toast({
            title: "Failed to delete chat",
            variant: "destructive",
          });
        }
      }
    );
  };

  const handleSelectChat = (id: number) => {
    setActiveConversationId(id);
    if (isMobile) setSidebarOpen(false);
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      {/* Mobile Sidebar */}
      {isMobile && (
        <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
          <SheetContent side="left" className="p-0 w-80 border-r-border/50 bg-card">
            <ChatSidebar 
              conversations={conversations}
              activeId={activeConversationId}
              onSelect={handleSelectChat}
              onNew={handleNewChat}
              onDelete={handleDeleteChat}
              isLoading={isLoading}
            />
          </SheetContent>
        </Sheet>
      )}

      {/* Desktop Sidebar */}
      {!isMobile && (
        <div className="w-80 flex-shrink-0 border-r border-border/50 bg-card hidden md:block">
          <ChatSidebar 
            conversations={conversations}
            activeId={activeConversationId}
            onSelect={handleSelectChat}
            onNew={handleNewChat}
            onDelete={handleDeleteChat}
            isLoading={isLoading}
          />
        </div>
      )}

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-background/50 relative">
        {isMobile && (
          <div className="absolute top-0 left-0 right-0 p-4 flex items-center z-10 bg-background/80 backdrop-blur-md border-b border-border/50">
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <div className="ml-3 font-semibold tracking-tight text-foreground">ChatAI</div>
          </div>
        )}
        <ChatArea conversationId={activeConversationId} />
      </main>
    </div>
  );
}
