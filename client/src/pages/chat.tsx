import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send, Bot, User as UserIcon, Mic, Loader2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useVoiceRecorder, useVoiceStream } from "@/replit_integrations/audio"; // Using existing integration

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function WebChat() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hello! I am your AI Language Partner. You can chat with me here or on Telegram. How can I help you practice today?" }
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
  // Voice integration
  const recorder = useVoiceRecorder();
  const stream = useVoiceStream({
    onUserTranscript: (text) => {
      // Add user message immediately when transcript arrives
      setMessages(prev => [...prev, { role: "user", content: text }]);
    },
    onTranscript: (_, full) => {
       // Update assistant message as it streams
       setMessages(prev => {
         const last = prev[prev.length - 1];
         if (last.role === "assistant") {
           return [...prev.slice(0, -1), { role: "assistant", content: full }];
         } else {
           return [...prev, { role: "assistant", content: full }];
         }
       });
       scrollToBottom();
    },
    onError: (err) => {
      toast({ title: "Error", description: "Failed to process voice message", variant: "destructive" });
    }
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (text: string) => {
      // Mock conversation ID 1 for web demo
      const res = await apiRequest("POST", "/api/conversations/1/messages", { content: text });
      // Note: The existing endpoint is for streaming via SSE. 
      // For simplicity in this web view, we might want to adjust the backend to support non-streaming text too, 
      // or just handle the stream here similar to voice.
      // However, the current backend /api/conversations/:id/messages is ALREADY set up for text streaming (SSE).
      // Let's implement simple SSE reading here for text.
      return res; 
    },
    onSuccess: () => {
       // Handled via stream reader below
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to send message", variant: "destructive" });
    }
  });

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = input;
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg }]);

    try {
      // Using fetch directly to handle SSE stream for text
      const response = await fetch("/api/conversations/1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMsg })
      });

      if (!response.ok) throw new Error("Failed");
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let assistantMsg = "";
      
      // Add placeholder assistant message
      setMessages(prev => [...prev, { role: "assistant", content: "" }]);

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                assistantMsg += data.content;
                setMessages(prev => {
                  const newMsgs = [...prev];
                  newMsgs[newMsgs.length - 1] = { role: "assistant", content: assistantMsg };
                  return newMsgs;
                });
                scrollToBottom();
              }
            } catch (e) {}
          }
        }
      }

    } catch (e) {
      toast({ title: "Error", description: "Failed to send message", variant: "destructive" });
    }
  };

  const handleMicClick = async () => {
    if (recorder.state === "recording") {
      const blob = await recorder.stopRecording();
      // Use existing voice integration
      // Conversation ID 1 for web demo
      await stream.streamVoiceResponse("/api/conversations/1/messages", blob);
    } else {
      await recorder.startRecording();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      <header className="bg-white border-b p-4 flex items-center gap-3 shadow-sm">
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
          <Bot className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-slate-800">AI Language Partner</h1>
          <p className="text-xs text-green-600 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
            Online
          </p>
        </div>
      </header>

      <ScrollArea className="flex-1 p-4">
        <div className="max-w-3xl mx-auto space-y-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <Avatar className="w-8 h-8">
                  <AvatarImage src="/bot-avatar.png" />
                  <AvatarFallback className="bg-blue-100 text-blue-600"><Bot className="w-4 h-4" /></AvatarFallback>
                </Avatar>
              )}
              
              <div className={`rounded-2xl px-4 py-2 max-w-[80%] ${
                msg.role === "user" 
                  ? "bg-blue-600 text-white rounded-tr-none" 
                  : "bg-white border text-slate-800 rounded-tl-none shadow-sm"
              }`}>
                {msg.content}
              </div>

              {msg.role === "user" && (
                <Avatar className="w-8 h-8">
                  <AvatarFallback className="bg-slate-200 text-slate-600"><UserIcon className="w-4 h-4" /></AvatarFallback>
                </Avatar>
              )}
            </div>
          ))}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      <div className="p-4 bg-white border-t">
        <div className="max-w-3xl mx-auto flex gap-2">
          <Button
            variant={recorder.state === "recording" ? "destructive" : "outline"}
            size="icon"
            onClick={handleMicClick}
            className="shrink-0"
          >
            {recorder.state === "recording" ? <div className="animate-pulse w-3 h-3 bg-white rounded-full" /> : <Mic className="w-5 h-5" />}
          </Button>
          
          <Input 
            placeholder="Type a message..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            className="flex-1"
          />
          
          <Button onClick={handleSend} disabled={!input.trim()} className="shrink-0">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
