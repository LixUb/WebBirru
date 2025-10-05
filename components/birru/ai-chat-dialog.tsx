"use client";

import React, { useState, useRef, useEffect } from "react";
import { MessageCircle, Send, X, Loader2, Sparkles, Minimize2 } from "lucide-react";

const AIChatDialog: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: 'assistant' | 'user'; content: string }[]>([
    {
      role: "assistant",
      content: "Assalamu'alaikum! 👋 Saya asisten AI Birru. Ada yang ingin ditanyakan seputar ZISWAF (Zakat, Infak, Sedekah, Wakaf)?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) inputRef.current.focus();
  }, [isOpen]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setError("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userMessage }),
      });

      if (!resp.ok) {
        const t = await resp.text();
        throw new Error(`Server error ${resp.status}: ${t}`);
      }

      const json = await resp.json();
      if (!json.ok) {
        throw new Error(json.error || "Unknown error from API");
      }

      const reply = json.data?.text ?? "Maaf, saya tidak dapat memproses pertanyaan Anda saat ini.";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err: any) {
      console.error("Chat error:", err);
      setError(`Terjadi kesalahan: ${err.message ?? err}`);
      setMessages((prev) => [...prev, { role: "assistant", content: "Maaf, terjadi kesalahan saat memproses permintaanmu." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-24 right-6 z-50 flex h-14 items-center gap-3 rounded-full bg-gradient-to-r from-primary to-accent px-6 shadow-lg transition-all hover:scale-105 hover:shadow-xl"
          aria-label="Buka chat AI"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
            <MessageCircle className="h-5 w-5 text-white" />
          </div>
          <div className="text-left">
            <div className="text-sm font-bold text-white leading-tight">Birru Assistant</div>
            <div className="text-xs text-white/90">Tanya seputar ZISWAF</div>
          </div>
        </button>
      )}

      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 flex h-[550px] w-[90vw] max-w-md flex-col rounded-2xl border border-gray-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between rounded-t-2xl bg-gradient-to-r from-primary to-accent p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div className="text-white">
                <div className="font-bold text-base">Birru AI Assistant</div>
                <div className="text-xs opacity-90 flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-green-400 animate-pulse"></span>
                  Online - Siap membantu
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-all hover:bg-white/30 hover:rotate-90"
              aria-label="Tutup chat"
            >
              <X className="h-5 w-5 text-white" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-gray-50/50 to-white">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${msg.role === "user" ? "bg-gradient-to-r from-primary to-accent text-white" : "bg-white border border-gray-100 text-gray-800"}`}>
                  <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{msg.content}</div>
                  <div className={`text-xs mt-1 ${msg.role === "user" ? "text-white/70" : "text-gray-400"}`}>
                    {new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center gap-2 rounded-2xl bg-white border border-gray-100 px-4 py-3 shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span className="text-sm text-gray-600">Sedang mengetik</span>
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div className="flex justify-center animate-in fade-in duration-300">
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2 text-xs text-red-600">{error}</div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-gray-200 bg-white p-4 rounded-b-2xl">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ketik pertanyaan Anda tentang ZISWAF..."
                rows={1}
                className="flex-1 resize-none rounded-xl border-2 border-gray-200 px-4 py-3 text-sm focus:border-primary focus:outline-none transition-colors bg-gray-50 focus:bg-white"
                style={{ maxHeight: "100px" }}
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-primary to-accent text-white shadow-md transition-all hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                aria-label="Kirim pesan"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
            <div className="text-xs text-gray-400 mt-2 text-center">
              Tekan Enter untuk kirim, Shift + Enter untuk baris baru
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AIChatDialog;