import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Send, ImagePlus, Sparkles, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ChatMessage } from "@shared/schema";

// Функция для преобразования markdown в HTML
const formatMarkdown = (text: string) => {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') // Жирный текст
    .replace(/\*(.+?)\*/g, '<em>$1</em>') // Курсив
    .replace(/\n/g, '<br />'); // Переносы строк
};

const suggestedPrompts = [
  "Что мне надеть на деловую встречу?",
  "Создай повседневный образ на выходные из моего гардероба",
  "Какие цвета дополняют мой гардероб?",
  "Предложи вещи для завершения капсульного гардероба",
  "Как по-разному стилизовать белую рубашку?",
  "Какие стили сейчас в тренде?",
];

export default function Chat() {
  const [message, setMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const { data: messages, isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat/messages"],
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { content: string; imageUrl?: string }) => {
      return await apiRequest("POST", "/api/chat/send", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat/messages"] });
      setMessage("");
      setSelectedImage(null);
      setImagePreview(null);
    },
    onError: (error) => {
      toast({
        title: "Ошибка",
        description: "Не удалось отправить сообщение. Попробуйте снова.",
        variant: "destructive",
      });
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if (!message.trim() && !selectedImage) return;

    let imageUrl: string | undefined;

    if (selectedImage) {
      const formData = new FormData();
      formData.append("image", selectedImage);
      try {
        const response = await fetch("/api/upload/chat-image", {
          method: "POST",
          body: formData,
        });
        const data = await response.json();
        imageUrl = data.imageUrl;
      } catch (error) {
        toast({
          title: "Ошибка загрузки",
          description: "Не удалось загрузить изображение.",
          variant: "destructive",
        });
        return;
      }
    }

    sendMessageMutation.mutate({
      content: message.trim() || "Пожалуйста, проанализируй это изображение",
      imageUrl,
    });
  };

  const handlePromptClick = (prompt: string) => {
    setMessage(prompt);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b bg-background/50 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-serif text-xl font-semibold" data-testid="text-chat-title">
                AI Стилист
              </h1>
              <p className="text-sm text-muted-foreground">
                Ваш персональный консультант по моде
              </p>
            </div>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="max-w-3xl mx-auto space-y-6">
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : messages && messages.length > 0 ? (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                data-testid={`chat-message-${msg.id}`}
              >
                <Card
                  className={`max-w-[85%] ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card"
                  }`}
                >
                  <CardContent className="p-4">
                    {msg.imageUrl && (
                      <img
                        src={msg.imageUrl}
                        alt="Загружено"
                        className="max-w-[200px] rounded-lg mb-3"
                      />
                    )}
                    <div 
                      className="whitespace-pre-wrap break-words break-all text-sm leading-relaxed overflow-wrap-anywhere"
                      dangerouslySetInnerHTML={{ __html: formatMarkdown(msg.content) }}
                    />
                    <p className="text-xs opacity-70 mt-2">
                      {new Date(msg.createdAt!).toLocaleTimeString()}
                    </p>
                  </CardContent>
                </Card>
              </div>
            ))
          ) : (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-full bg-primary/10 mx-auto mb-4 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-primary" />
              </div>
              <h2 className="font-serif text-2xl font-semibold mb-2">
                Добро пожаловать в вашу консультацию по стилю
              </h2>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                Спросите меня о моде, стиле или вашем гардеробе. 
                Я помогу создать образы, предложить покупки и многое другое.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
                {suggestedPrompts.map((prompt, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="text-left h-auto py-3 px-4 justify-start !whitespace-normal cursor-pointer"
                    onClick={() => handlePromptClick(prompt)}
                    data-testid={`button-prompt-${index}`}
                  >
                    <span className="text-sm break-words w-full">{prompt}</span>
                  </Button>
                ))}
              </div>
            </div>
          )}

          {sendMessageMutation.isPending && (
            <div className="flex justify-start">
              <Card className="bg-card">
                <CardContent className="p-4 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">
                    Думаю...
                  </span>
                </CardContent>
              </Card>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      <div className="p-4 border-t bg-background">
        <div className="max-w-3xl mx-auto">
          {imagePreview && (
            <div className="mb-3 relative inline-block">
              <img
                src={imagePreview}
                alt="Preview"
                className="h-20 rounded-lg"
              />
              <Button
                variant="secondary"
                size="icon"
                className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                onClick={() => {
                  setSelectedImage(null);
                  setImagePreview(null);
                }}
                data-testid="button-remove-image"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}

          <div className="flex gap-2 items-end">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              ref={fileInputRef}
              onChange={handleImageSelect}
              data-testid="input-image-upload"
            />
            <Button
              variant="outline"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              data-testid="button-attach-image"
            >
              <ImagePlus className="w-5 h-5" />
            </Button>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Спросите о стиле, образах или загрузите изображение..."
              className="resize-none min-h-[44px] max-h-[120px]"
              rows={1}
              data-testid="input-chat-message"
            />
            <Button
              onClick={handleSend}
              disabled={(!message.trim() && !selectedImage) || sendMessageMutation.isPending}
              data-testid="button-send-message"
            >
              {sendMessageMutation.isPending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
