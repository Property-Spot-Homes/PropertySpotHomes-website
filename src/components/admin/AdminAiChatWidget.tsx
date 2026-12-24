'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, X, Send, Minimize2, Bot, ArrowRight, ShieldCheck, RefreshCw, AlertCircle } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import { createClient } from '@/utils/supabase/client';

interface Message {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
}

const ADMIN_QUICK_ACTIONS = [
  { label: '📊 Lead Summary', prompt: 'Show me today\'s lead summary and pending enquiries' },
  { label: '🏠 Inventory Check', prompt: 'Check property inventory status and draft listings' },
  { label: '📖 Admin Guide', prompt: 'How do I add a new project, extract Google Maps coordinates, and publish units?' },
  { label: '✍️ Blog Ideas', prompt: 'Give me 4 trending blog ideas for Vasai-Virar property buyers' },
];

function renderAdminMessage(text: string) {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    // Process markdown link [text](url)
    const linkRegex = /\[(.*?)\]\((.*?)\)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.substring(lastIndex, match.index));
      }
      const label = match[1];
      const href = match[2];
      parts.push(
        <Link
          key={`${lineIdx}-${match.index}`}
          href={href}
          className="text-brand-orange underline font-semibold hover:text-[#CF5033] inline-flex items-center gap-0.5 mx-1"
        >
          {label} →
        </Link>
      );
      lastIndex = linkRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.substring(lastIndex));
    }

    // Bold formatting **text**
    const formattedParts = parts.map((part, pIdx) => {
      if (typeof part !== 'string') return part;
      const boldSegments = part.split(/(\*\*.*?\*\*)/g);
      return boldSegments.map((seg, sIdx) => {
        if (seg.startsWith('**') && seg.endsWith('**')) {
          return <strong key={`${lineIdx}-${pIdx}-${sIdx}`} className="font-semibold text-gray-900">{seg.slice(2, -2)}</strong>;
        }
        return seg;
      });
    });

    return (
      <React.Fragment key={lineIdx}>
        {formattedParts}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

export function AdminAiChatWidget() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'admin-welcome',
      sender: 'ai',
      text: "👋 Welcome back, Admin! I'm **Property Brain Copilot**.\n\nI know the full Admin Guide and live Supabase data—I can monitor leads & support tickets, check inventory, draft blog articles, or make settings/status changes on request. How can I assist you right now?",
      timestamp: '',
    },
  ]);

  useEffect(() => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) =>
      prev.map((m) => (m.id === 'admin-welcome' && !m.timestamp ? { ...m, timestamp: now } : m))
    );
  }, []);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<{ role: 'user' | 'assistant'; content: string }[]>([]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages, isTyping]);

  const sendQuery = async (queryText: string) => {
    if (!queryText.trim() || isTyping) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    conversationRef.current = [
      ...conversationRef.current,
      { role: 'user', content: queryText },
    ];

    try {
      // Get current Supabase session token
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ mode: 'admin', messages: conversationRef.current }),
      });

      if (res.status === 401) {
        throw new Error('Your session has expired. Please refresh the page and sign in.');
      }
      if (res.status === 403) {
        throw new Error('Access denied: You need admin privileges to access Property Brain Copilot.');
      }

      const data = await res.json();
      const replyText = data.reply || data.error || 'Request processed. Please check the corresponding admin section.';

      if (data.actionExecuted) {
        router.refresh();
      }

      conversationRef.current = [
        ...conversationRef.current,
        { role: 'assistant', content: replyText },
      ];

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: `⚠️ ${err?.message || 'Encountered a connection error while fetching admin statistics. Please try again.'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuery(inputValue);
  };

  return (
    <>
      {/* Floating Trigger Button for Admin (compact so it never blocks table/form actions) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          title="Open Property Brain Copilot"
          className="fixed bottom-4 right-4 z-40 flex items-center justify-center w-12 h-12 bg-gray-900 hover:bg-black text-[#F8F6F2] rounded-full shadow-xl border border-gray-700 transition-all transform hover:scale-105 group"
          aria-label="Open Property Brain Copilot"
        >
          <Sparkles className="w-5 h-5 text-brand-orange" />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-gray-900"></span>
        </button>
      )}

      {/* Property Brain Copilot Dialog */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[95vw] sm:w-[460px] h-[620px] max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between p-4 bg-gray-900 text-[#F8F6F2] border-b border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-brand-orange/20 flex items-center justify-center border border-brand-orange/30">
                <Sparkles className="w-4 h-4 text-brand-orange" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-[#F8F6F2]">Property Brain Copilot</h3>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-orange/30 text-[#FAF7F2] font-mono font-semibold">
                    ADMIN
                  </span>
                </div>
                <p className="text-[11px] text-[#E7E3DC] flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
                  Connected to Live Supabase DB
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-[#E7E3DC] hover:text-[#F8F6F2]"
                title="Minimize Property Brain Copilot"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-[#E7E3DC] hover:text-[#F8F6F2]"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Action Chips */}
          <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {ADMIN_QUICK_ACTIONS.map((action, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => sendQuery(action.prompt)}
                disabled={isTyping}
                className="whitespace-nowrap px-2.5 py-1 text-xs font-medium rounded-full bg-white border border-gray-200 text-gray-700 hover:border-brand-orange hover:text-brand-orange transition-colors shrink-0 disabled:opacity-50 shadow-sm"
              >
                {action.label}
              </button>
            ))}
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn('flex w-full', msg.sender === 'user' ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-sm',
                    msg.sender === 'user'
                      ? 'bg-gray-900 text-[#F8F6F2] rounded-br-none'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                  )}
                >
                  <div className="leading-relaxed">
                    {msg.sender === 'ai' ? renderAdminMessage(msg.text) : <p className="whitespace-pre-line">{msg.text}</p>}
                  </div>
                  <span
                    suppressHydrationWarning
                    className={cn(
                      'text-[10px] block mt-1.5',
                      msg.sender === 'user' ? 'text-[#E7E3DC] text-right' : 'text-gray-400 text-left'
                    )}
                  >
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex w-full justify-start">
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-brand-orange rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="w-1.5 h-1.5 bg-brand-orange rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="w-1.5 h-1.5 bg-brand-orange rounded-full animate-bounce"></span>
                  <span className="text-xs text-gray-500 ml-1.5 font-medium">Querying database...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-gray-200">
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full pr-1.5 pl-4 py-1.5 focus-within:border-brand-orange focus-within:ring-1 focus-within:ring-brand-orange">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask Property Brain Copilot or request a change..."
                className="flex-1 bg-transparent border-none focus:outline-none text-xs sm:text-sm text-gray-900 placeholder-gray-400"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                className="w-8 h-8 rounded-full bg-brand-orange text-[#F8F6F2] flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#CF5033] transition-colors"
              >
                <Send className="w-3.5 h-3.5 ml-0.5" />
              </button>
            </div>
            <div className="flex items-center justify-between mt-2 px-1 text-[10px] text-gray-400">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                Admin Scoped Access
              </span>
              <span>Property Brain Copilot</span>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
