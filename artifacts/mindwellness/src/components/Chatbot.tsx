import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import {
  Bot, BookOpen, CheckSquare, ChevronRight, FileText, Heart, LineChart as LineIcon,
  MessageSquare, Plus, Send, Sparkles, Sun, Trash2, Wind, Activity, Droplets,
} from "lucide-react";

type Suggestion = {
  label: string;
  href: string;
  icon?: string;
};

type Message = {
  id: string;
  from: "bot" | "user";
  text: string;
  suggestions?: Suggestion[];
  quickReplies?: string[];
  time: string;
};

type Conversation = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
};

type HistoryMessage = {
  id: string;
  role: "assistant" | "user";
  message: string;
  createdAt: number;
};

type ChatResponse = {
  conversationId: string;
  conversation: Conversation;
  reply: {
    text: string;
    suggestions?: Suggestion[];
    quickReplies?: string[];
  };
};

const ICON_MAP: Record<string, React.ElementType> = {
  Heart, Wind, Activity, BookOpen, FileText, Sun, CheckSquare, Droplets, LineIcon,
};

const ROUTE_MAP: Record<string, string> = {
  "#breathe": "/breathe",
  "#healing": "/healing",
  "#journey": "/journey",
  "#dashboard": "/dashboard",
  "#todo": "/todo",
  "#wellness": "/wellness",
  "#home": "/",
};

const STARTER_PROMPTS = [
  "Explain a psychology concept",
  "Tell me a fascinating physics fact",
  "Share something about astronomy",
  "Build my daily timetable",
  "Suggest a simple workout",
];

const timeLabel = (value: number | string) =>
  new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const makeId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function getGuestKey(): string {
  let key = localStorage.getItem("lumi_guest_key") || localStorage.getItem("lumi_session_key") || "";
  if (!key) key = `guest-${makeId()}`;
  localStorage.setItem("lumi_guest_key", key);
  return key;
}

async function jsonResponse<T>(response: Response): Promise<T> {
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error(
      response.ok
        ? "The chat server returned an unexpected response."
        : `The chat server returned an error (${response.status}). Check that the backend is running.`,
    );
  }
  const data = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}

export default function Chatbot() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [, navigate] = useLocation();
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const historyRequestId = useRef(0);

  const welcomeMessage = (): Message => ({
    id: makeId(),
    from: "bot",
    time: timeLabel(Date.now()),
    text: "Hi, I’m **Lumi**. I can help you explore ideas, find a gentle next step, or plan your day when you ask. What would be helpful right now?",
    quickReplies: STARTER_PROMPTS,
  });

  const loadHistory = async (conversationId: string) => {
    const requestId = ++historyRequestId.current;
    const guestKey = getGuestKey();
    const params = new URLSearchParams({ conversationId, guestKey });
    const response = await fetch(`/api/chat/history?${params}`, { credentials: "include" });
    const data = await jsonResponse<{ messages: HistoryMessage[] }>(response);
    if (requestId !== historyRequestId.current) return;

    setMessages(data.messages.length
      ? data.messages.map((row) => ({
          id: row.id,
          from: row.role === "assistant" ? "bot" : "user",
          text: row.message,
          time: timeLabel(row.createdAt),
        }))
      : [welcomeMessage()]);
  };

  const createConversation = async () => {
    setError("");
    try {
      const response = await fetch("/api/chat/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ guestKey: getGuestKey() }),
      });
      const data = await jsonResponse<{ conversation: Conversation }>(response);
      setConversations((current) => [data.conversation, ...current]);
      setSelectedConversationId(data.conversation.id);
      setMessages([welcomeMessage()]);
      inputRef.current?.focus();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not start a new conversation.");
      throw createError;
    }
  };

  useEffect(() => {
    let active = true;
    const loadConversations = async () => {
      try {
        const params = new URLSearchParams({ guestKey: getGuestKey() });
        const response = await fetch(`/api/chat/conversations?${params}`, { credentials: "include" });
        const data = await jsonResponse<{ conversations: Conversation[] }>(response);
        if (!active) return;

        if (data.conversations.length === 0) {
          await createConversation();
          return;
        }

        setConversations(data.conversations);
        setSelectedConversationId(data.conversations[0].id);
        await loadHistory(data.conversations[0].id);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load your conversations.");
          setMessages([welcomeMessage()]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadConversations();
    return () => {
      active = false;
      historyRequestId.current += 1;
    };
  }, []);

  useEffect(() => {
    const container = messagesContainerRef.current;
    container?.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  const selectConversation = async (conversation: Conversation) => {
    setError("");
    setSelectedConversationId(conversation.id);
    setMessages([]);
    try {
      await loadHistory(conversation.id);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load this conversation.");
    }
  };

  const deleteConversation = async (conversation: Conversation) => {
    if (!window.confirm(`Delete “${conversation.title}”? This can’t be undone.`)) return;
    setError("");
    try {
      const params = new URLSearchParams({ guestKey: getGuestKey() });
      const response = await fetch(`/api/chat/conversations/${encodeURIComponent(conversation.id)}?${params}`, {
        method: "DELETE",
        credentials: "include",
      });
      await jsonResponse<{ success: boolean }>(response);
      const remaining = conversations.filter((item) => item.id !== conversation.id);
      setConversations(remaining);

      if (selectedConversationId === conversation.id) {
        if (remaining.length > 0) {
          await selectConversation(remaining[0]);
        } else {
          setSelectedConversationId("");
          setMessages([]);
          await createConversation();
        }
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this conversation.");
    }
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || typing || !selectedConversationId) return;

    const conversationId = selectedConversationId;
    setError("");
    setMessages((current) => [...current, {
      id: makeId(),
      from: "user",
      text: trimmed,
      time: timeLabel(Date.now()),
    }]);
    setInput("");
    setTyping(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          message: trimmed,
          conversationId,
          guestKey: getGuestKey(),
        }),
      });
      const data = await jsonResponse<ChatResponse>(response);
      setConversations((current) => [
        data.conversation,
        ...current.filter((item) => item.id !== data.conversation.id),
      ].sort((a, b) => b.updatedAt - a.updatedAt));
      if (selectedConversationId === conversationId && data.conversationId === conversationId) {
        setMessages((current) => [...current, {
          id: makeId(),
          from: "bot",
          time: timeLabel(Date.now()),
          text: data.reply.text,
          suggestions: data.reply.suggestions ?? [],
          quickReplies: data.reply.quickReplies ?? [],
        }]);
      }
    } catch (sendError) {
      if (selectedConversationId === conversationId) {
        setError(sendError instanceof Error ? sendError.message : "I couldn’t send that just now. Please try again.");
        setMessages((current) => [...current, {
          id: makeId(),
          from: "bot",
          time: timeLabel(Date.now()),
          text: "I’m having trouble connecting right now. Your message may not have been saved—please try again in a moment.",
        }]);
      }
    } finally {
      setTyping(false);
      inputRef.current?.focus();
    }
  };

  const renderText = (text: string) =>
    text.split("\n").map((line, lineIndex) => (
      <span key={lineIndex} className="block min-h-[1em]">
        {line.split(/(\[[^\]]+\]\(https:\/\/[^)\s]+\)|\*\*.+?\*\*|\*.+?\*)/g).map((chunk, index) => {
          const link = chunk.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/);
          if (link) {
            return (
              <a key={index} href={link[2]} target="_blank" rel="noreferrer"
                className="font-semibold text-primary underline underline-offset-2 hover:text-primary/75">
                {link[1]}
              </a>
            );
          }
          if (/^\*\*.+\*\*$/.test(chunk)) return <strong key={index}>{chunk.slice(2, -2)}</strong>;
          if (/^\*.+\*$/.test(chunk)) return <em key={index}>{chunk.slice(1, -1)}</em>;
          return chunk;
        })}
      </span>
    ));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto grid h-[min(720px,calc(100vh-320px))] min-h-[400px] w-full max-w-6xl grid-cols-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-[270px_minmax(0,1fr)]"
    >
      <aside className="flex min-h-0 flex-col border-b border-slate-200 bg-slate-50/80 p-3 lg:border-b-0 lg:border-r lg:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">Your chats</p>
              <p className="text-[11px] text-slate-500">Saved to your account or browser</p>
            </div>
          </div>
          <button type="button" onClick={() => { void createConversation().catch(() => undefined); }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary/90"
            aria-label="Start a new chat">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline lg:inline">New chat</span>
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-1 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
          {conversations.map((conversation) => {
            const active = conversation.id === selectedConversationId;
            return (
              <div key={conversation.id}
                className={`group flex min-w-[190px] items-center gap-1 rounded-xl border p-2 transition-colors lg:min-w-0 ${
                  active ? "border-primary/20 bg-primary/5" : "border-transparent hover:bg-white"
                }`}>
                <button type="button" onClick={() => void selectConversation(conversation)}
                  className="min-w-0 flex-1 text-left" aria-current={active ? "page" : undefined}>
                  <span className={`block truncate text-xs font-semibold ${active ? "text-primary" : "text-slate-700"}`}>
                    {conversation.title}
                  </span>
                  <span className="mt-1 block text-[10px] text-slate-400">
                    {new Date(conversation.updatedAt).toLocaleDateString([], { month: "short", day: "numeric" })}
                  </span>
                </button>
                <button type="button" onClick={() => void deleteConversation(conversation)}
                  title="Delete conversation" aria-label={`Delete ${conversation.title}`}
                  className="rounded-lg p-1.5 text-slate-400 opacity-100 transition-colors hover:bg-rose-50 hover:text-rose-600 lg:opacity-0 lg:group-hover:opacity-100">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
          {loading && <p className="px-2 py-3 text-xs text-slate-400">Loading conversations…</p>}
        </div>

        <p className="mt-3 hidden border-t border-slate-200 pt-3 text-[11px] leading-relaxed text-slate-500 lg:block">
          Lumi retrieves information from a small, cited knowledge library. It isn’t a substitute for professional care.
        </p>
      </aside>

      <section className="flex min-h-0 min-w-0 flex-col bg-white">
        <header className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-primary to-teal-600 px-4 py-3.5 text-white sm:px-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
            <Bot className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-bold">
              Lumi <Sparkles className="h-3.5 w-3.5 text-yellow-200" />
            </p>
            <p className="truncate text-xs text-white/80">
              {conversations.find((item) => item.id === selectedConversationId)?.title || "A thoughtful companion, grounded in sources"}
            </p>
          </div>
          <span className="hidden rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-medium text-white/90 sm:inline-flex">
            Local retrieval
          </span>
        </header>

        <div ref={messagesContainerRef} className="flex-1 space-y-4 overflow-y-auto bg-slate-50/60 px-4 py-5 sm:px-6">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.from === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`flex max-w-[90%] flex-col gap-1.5 sm:max-w-[82%] ${message.from === "user" ? "items-end" : "items-start"}`}>
                {message.from === "bot" && (
                  <span className="ml-1 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <Bot className="h-3.5 w-3.5 text-primary" /> Lumi
                  </span>
                )}
                <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                  message.from === "user"
                    ? "rounded-br-sm bg-primary text-white"
                    : "rounded-bl-sm border border-slate-200 bg-white text-slate-800"
                }`}>
                  {renderText(message.text)}
                </div>

                {message.suggestions && message.suggestions.length > 0 && (
                  <div className="mt-1 flex w-full flex-col gap-1.5">
                    {message.suggestions.map((suggestion, index) => {
                      const Icon = suggestion.icon ? ICON_MAP[suggestion.icon] : undefined;
                      return (
                        <button key={`${suggestion.href}-${index}`}
                          onClick={() => navigate(ROUTE_MAP[suggestion.href] ?? "/")}
                          className="group flex w-full items-center justify-between gap-2 rounded-xl border border-primary/10 bg-white px-4 py-2.5 text-left text-xs font-bold text-primary transition-all hover:border-primary/30 hover:bg-primary/5">
                          <span className="flex items-center gap-2">
                            {Icon && <Icon className="h-4 w-4" />}
                            {suggestion.label}
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {message.quickReplies && message.quickReplies.length > 0
                  && message === messages[messages.length - 1] && !typing && (
                    <div className="mt-1 flex flex-wrap gap-2">
                      {message.quickReplies.map((reply, index) => (
                        <button key={`${reply}-${index}`} type="button" onClick={() => void send(reply)}
                          className="rounded-full border border-primary/20 bg-white px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm transition-colors hover:bg-primary hover:text-white">
                          {reply}
                        </button>
                      ))}
                    </div>
                  )}
                <span className="px-1 text-[10px] font-medium text-slate-400">{message.time}</span>
              </div>
            </div>
          ))}

          {loading && messages.length === 0 && (
            <div className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm text-slate-500">
              Opening your conversations…
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}
          {typing && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-5 py-4 shadow-sm" aria-label="Lumi is thinking">
                {[0, 1, 2].map((index) => (
                  <motion.span key={index} className="block h-2 w-2 rounded-full bg-primary/50"
                    animate={{ opacity: [0.3, 1, 0.3], scale: [1, 1.2, 1] }}
                    transition={{ duration: 1, repeat: Infinity, delay: index * 0.2 }} />
                ))}
              </div>
            </div>
          )}
        </div>

        <form onSubmit={(event) => { event.preventDefault(); void send(input); }}
          className="border-t border-slate-100 bg-white p-3 sm:p-4">
          <div className="flex items-center gap-2 rounded-2xl border border-transparent bg-slate-100/80 px-3 py-2 shadow-inner transition-colors focus-within:border-primary/30 sm:px-4">
            <input ref={inputRef} type="text" value={input} onChange={(event) => setInput(event.target.value)}
              placeholder="Ask Lumi anything…"
              aria-label="Message Lumi"
              className="flex-1 bg-transparent py-2 text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400"
              disabled={typing || !selectedConversationId} />
            <button type="submit" disabled={!input.trim() || typing || !selectedConversationId}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-md transition-all hover:scale-105 active:scale-95 disabled:opacity-30"
              aria-label="Send message">
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] text-slate-400">
            Lumi can make mistakes. Check linked sources for science information.
          </p>
        </form>
      </section>
    </motion.div>
  );
}
