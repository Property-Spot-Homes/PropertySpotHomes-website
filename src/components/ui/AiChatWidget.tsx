'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bot, X, Send, Sparkles, Lock, ArrowRight, Minimize2, MessageSquare, PhoneCall } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { createClient } from '@/utils/supabase/client';
import { trackEvent, GA_EVENTS } from '@/lib/analytics';

interface Message {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
}

const POPUP_PHRASES = [
  "Hi! How can I help you today?",
  "Looking for properties in Vasai?",
  "Ask me anything about real estate!",
  "Want to schedule a site visit?"
];

const QUICK_SUGGESTIONS = [
  "1 BHK in Virar",
  "Flats in Vasai",
  "Calculate EMI for 35L",
  "Schedule site visit",
];

function renderFormattedMessage(text: string) {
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
          className="text-brand-orange hover:underline font-semibold inline-flex items-center gap-0.5"
        >
          {label} →
        </Link>
      );
      lastIndex = linkRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.substring(lastIndex));
    }

    // Now format bold **text** in any remaining strings
    const formattedParts = parts.map((part, pIdx) => {
      if (typeof part !== 'string') return part;
      const boldSegments = part.split(/(\*\*.*?\*\*)/g);
      return boldSegments.map((seg, sIdx) => {
        if (seg.startsWith('**') && seg.endsWith('**')) {
          return <strong key={`${lineIdx}-${pIdx}-${sIdx}`} className="font-semibold">{seg.slice(2, -2)}</strong>;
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

export function AiChatWidget({ initialGreeting }: { initialGreeting?: string } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const isPropertyDetail = pathname?.startsWith('/property/');
  const [isOpen, setIsOpen] = useState(false);
  const [currentPhraseIndex, setCurrentPhraseIndex] = useState(0);
  const [showPopup, setShowPopup] = useState(true);

  // Authentication State
  const [authState, setAuthState] = useState<'loading' | 'authenticated' | 'unauthenticated'>('loading');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>('');

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      text: initialGreeting || "Hi! I'm your Property Spot Homes AI Assistant. How can I help you find your dream home or investment today?",
      timestamp: ''
    }
  ]);

  useEffect(() => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) =>
      prev.map((m) => (m.id === '1' && !m.timestamp ? { ...m, timestamp: now } : m))
    );
  }, []);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<{ role: 'user' | 'assistant'; content: string }[]>([]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Check Supabase authentication
  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setAuthState('authenticated');
        setAccessToken(session.access_token);
        const name = session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || '';
        setUserName(name);
        if (name) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === '1'
                ? {
                  ...m,
                  text: `Hi ${name}! 👋 I'm your Property Spot Homes AI Assistant. I can help you find verified properties across the Palghar–Andheri corridor, check RERA details, or calculate loan EMIs. What are you looking for today?`,
                }
                : m
            )
          );
        }
      } else {
        setAuthState('unauthenticated');
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAuthState('authenticated');
        setAccessToken(session.access_token);
        const name = session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email?.split('@')[0] || '';
        setUserName(name);
        if (name) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === '1'
                ? {
                  ...m,
                  text: `Hi ${name}! 👋 I'm your Property Spot Homes AI Assistant. I can help you find verified properties across the Palghar–Andheri corridor, check RERA details, or calculate loan EMIs. What are you looking for today?`,
                }
                : m
            )
          );
        }
      } else {
        setAuthState('unauthenticated');
        setAccessToken(null);
        setUserName('');
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (initialGreeting) {
      setMessages((prev) =>
        prev.map((m) => (m.id === '1' ? { ...m, text: initialGreeting } : m))
      );
      return;
    }
    if (initialGreeting !== undefined) return;
    let isMounted = true;
    getGlobalSettings()
      .then((settings) => {
        if (isMounted && settings.ai_greeting) {
          setMessages((prev) =>
            prev.map((m) => (m.id === '1' ? { ...m, text: settings.ai_greeting } : m))
          );
        }
      })
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, [initialGreeting]);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages, isTyping]);

  useEffect(() => {
    if (isOpen) {
      setShowPopup(false);
      return;
    }

    setShowPopup(true);
    let phraseIndex = 0;
    let showTimer: ReturnType<typeof setTimeout>;
    let hideTimer: ReturnType<typeof setTimeout>;

    const cycle = () => {
      setCurrentPhraseIndex(phraseIndex);
      setShowPopup(true);

      showTimer = setTimeout(() => {
        setShowPopup(false);

        hideTimer = setTimeout(() => {
          phraseIndex = (phraseIndex + 1) % POPUP_PHRASES.length;
          cycle();
        }, 10000);
      }, 5000);
    };

    cycle();

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [isOpen]);

  const sendQuickPrompt = async (promptText: string) => {
    if (isTyping || authState !== 'authenticated') return;

    const newUserMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: promptText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newUserMsg]);
    setIsTyping(true);

    conversationRef.current = [
      ...conversationRef.current,
      { role: 'user', content: promptText },
    ];

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ messages: conversationRef.current }),
      });

      const data = await res.json();
      const replyText: string =
        data.reply ||
        (data.error && data.message ? `${data.error}: ${data.message}` : data.error) ||
        "I'm here to help! Please reach us directly on WhatsApp at +91 72197 65947.";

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
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: "Connect directly with our team on WhatsApp (+91 72197 65947) or call us.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isTyping || authState !== 'authenticated') return;

    const userText = inputValue.trim();

    const newUserMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newUserMsg]);
    setInputValue('');
    setIsTyping(true);

    conversationRef.current = [
      ...conversationRef.current,
      { role: 'user', content: userText },
    ];

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ messages: conversationRef.current }),
      });

      const data = await res.json();
      const replyText: string =
        data.reply ||
        (data.error && data.message ? `${data.error}: ${data.message}` : data.error) ||
        "I'm having trouble connecting right now. Please reach us directly on WhatsApp at +91 72197 65947.";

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
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: "I'm having trouble connecting right now. Please WhatsApp us at +91 72197 65947 or call us — our team will assist you immediately.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      {/* Floating Action Button & Bubble */}
      <div
        className={cn(
          "fixed left-4 sm:left-6 z-40 flex flex-col items-start gap-3 transition-all duration-300 origin-bottom-left",
          isPropertyDetail ? "bottom-16 sm:bottom-6" : "bottom-4 sm:bottom-6",
          isOpen ? "opacity-0 pointer-events-none scale-50" : "opacity-100 scale-100"
        )}
      >
        {/* Rotating Speech Bubble (Desktop/Tablet only so mobile stays uncongested) */}
        <div
          key={currentPhraseIndex}
          className={cn(
            "hidden sm:block bg-white border border-border px-4 py-2.5 rounded-2xl rounded-bl-none shadow-lg text-sm text-ink font-semibold whitespace-nowrap max-w-[calc(100vw-110px)] truncate transition-all duration-500 relative cursor-pointer hover:bg-gray-50 ml-4 origin-bottom-left animate-in fade-in zoom-in-95",
            showPopup ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-75 translate-y-4 pointer-events-none"
          )}
          onClick={() => setIsOpen(true)}
        >
          {POPUP_PHRASES[currentPhraseIndex]}
          <div className="absolute -bottom-[7px] left-0 w-3.5 h-3.5 bg-white border-b border-l border-border transform -rotate-45 z-[-1]"></div>
        </div>

        <button
          onClick={() => setIsOpen(true)}
          className="p-3 sm:p-4 rounded-full bg-brand-orange text-white shadow-[0_0_20px_rgba(232,96,63,0.4)] hover:scale-110 transition-all duration-300 group relative"
          aria-label="Open AI Assistant"
        >
          <Bot className="w-5 h-5 sm:w-6 sm:h-6 group-hover:animate-wiggle" />
          {authState === 'authenticated' && (
            <span className="absolute top-0 right-0 w-2.5 h-2.5 sm:w-3 sm:h-3 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
          )}
        </button>
      </div>

      {/* Chat Drawer/Modal */}
      <div
        className={cn(
          "fixed bottom-6 left-6 z-50 w-[360px] max-w-[calc(100vw-48px)] h-[520px] max-h-[calc(100svh-96px)] bg-white rounded-2xl shadow-2xl flex flex-col border border-border transition-all duration-300 transform origin-bottom-left overflow-hidden",
          isOpen ? "scale-100 opacity-100" : "scale-0 opacity-0 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-ink text-white rounded-t-2xl border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-orange/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-brand-orange" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">Property Spot Homes AI</h3>
                {authState === 'authenticated' && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.2 rounded font-medium">
                    Active
                  </span>
                )}
              </div>
              <p className="text-[10px] text-gray-400 flex items-center gap-1">
                <span className={cn(
                  "w-1.5 h-1.5 rounded-full inline-block",
                  authState === 'authenticated' ? "bg-emerald-500 animate-pulse" : "bg-amber-400"
                )}></span>
                {authState === 'authenticated' ? (userName ? `Chatting as ${userName}` : 'Online') : 'Member Access'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-white/10 rounded-full transition-colors text-gray-400 hover:text-white"
            aria-label="Minimize"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
        </div>

        {/* Conditional Content based on Auth State */}
        {authState === 'unauthenticated' ? (
          /* Locked State for Non-logged-in Users */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-surface">
            <div className="w-16 h-16 rounded-full bg-brand-orange/10 flex items-center justify-center mb-4 relative">
              <Bot className="w-8 h-8 text-brand-orange" />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-ink text-white flex items-center justify-center border-2 border-white shadow">
                <Lock className="w-3 h-3 text-amber-400" />
              </div>
            </div>

            <h3 className="font-bold text-base text-ink mb-1.5">Members-Only AI Assistant</h3>
            <p className="text-xs text-muted mb-5 leading-relaxed px-2">
              Sign in or create a free account to search live verified inventory, calculate home loan EMIs, verify MahaRERA details, and receive instant property recommendations.
            </p>

            <button
              onClick={() => router.push('?auth=login', { scroll: false })}
              className="w-full py-2.5 px-4 bg-brand-orange hover:bg-[#CF5033] text-white rounded-xl text-sm font-semibold transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 group mb-3"
            >
              <span>Sign In / Register</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <div className="w-full pt-4 border-t border-border mt-2">
              <p className="text-[11px] text-muted mb-2">Need immediate property assistance?</p>
              <div className="flex items-center justify-center gap-3">
                <a
                  href="https://wa.me/917219765947?text=Hi%2C%20I%20am%20looking%20for%20property%20assistance%20on%20Property%20Spot."
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent(GA_EVENTS.WHATSAPP_CLICK, { source: 'ai_chat_locked' })}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  WhatsApp Us
                </a>
                <span className="text-border">|</span>
                <a
                  href="tel:+917219765947"
                  onClick={() => trackEvent(GA_EVENTS.CALL_CLICK, { source: 'ai_chat_locked' })}
                  className="text-xs font-semibold text-brand-orange hover:text-brand-orange/80 flex items-center gap-1"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  +91 72197 65947
                </a>
              </div>
            </div>
          </div>
        ) : authState === 'loading' ? (
          /* Loading State */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-surface">
            <div className="w-8 h-8 border-2 border-brand-orange border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-xs text-muted">Checking membership status...</p>
          </div>
        ) : (
          /* Authenticated State: Full AI Chat */
          <>
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-surface">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex w-full",
                    msg.sender === 'user' ? "justify-end" : "justify-start"
                  )}
                >
                  <div className={cn(
                    "max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm",
                    msg.sender === 'user'
                      ? "bg-brand-orange text-white rounded-br-none"
                      : "bg-white text-ink border border-border rounded-bl-none"
                  )}>
                    <div className="text-sm leading-relaxed">
                      {msg.sender === 'ai' ? renderFormattedMessage(msg.text) : <p className="whitespace-pre-line">{msg.text}</p>}
                    </div>
                    {msg.sender === 'ai' && (
                      <div className="mt-2 pt-2 border-t border-border/50 flex flex-wrap gap-2 text-xs">
                        <a
                          href="https://wa.me/917219765947?text=Hi%2C%20I%20am%20chatting%20with%20your%20AI%20Assistant%20and%20want%20to%20enquire%20about%20properties."
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackEvent(GA_EVENTS.WHATSAPP_CLICK, { source: 'ai_chat' })}
                          className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700 font-semibold"
                        >
                          WhatsApp Us →
                        </a>
                        <a
                          href="tel:+917219765947"
                          onClick={() => trackEvent(GA_EVENTS.CALL_CLICK, { source: 'ai_chat' })}
                          className="inline-flex items-center gap-1 text-brand-orange hover:text-brand-orange/80 font-semibold"
                        >
                          Call Helpline
                        </a>
                      </div>
                    )}
                    <span suppressHydrationWarning className={cn(
                      "text-[10px] block mt-1",
                      msg.sender === 'user' ? "text-white/70 text-right" : "text-muted text-left"
                    )}>
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex w-full justify-start">
                  <div className="bg-white border border-border rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-brand-orange/60 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-1.5 h-1.5 bg-brand-orange/60 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-1.5 h-1.5 bg-brand-orange/60 rounded-full animate-bounce"></span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            <div className="px-3 py-2 bg-white/90 border-t border-border flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {QUICK_SUGGESTIONS.map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => sendQuickPrompt(suggestion)}
                  disabled={isTyping}
                  className="whitespace-nowrap px-2.5 py-1 text-[11px] font-medium rounded-full bg-surface border border-border text-ink hover:border-brand-orange hover:text-brand-orange transition-colors shrink-0 disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-border rounded-b-2xl">
              <div className="flex items-center gap-2 bg-surface border border-border rounded-full pr-1 pl-4 py-1">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask me about properties..."
                  className="flex-1 bg-transparent border-none focus:outline-none text-sm text-ink py-2"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isTyping}
                  className="w-8 h-8 rounded-full bg-brand-orange text-white flex items-center justify-center shrink-0 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#CF5033] transition-colors"
                >
                  <Send className="w-4 h-4 ml-0.5" />
                </button>
              </div>
              <div className="text-center mt-2">
                <span className="text-[9px] text-muted uppercase tracking-wider font-semibold">
                  Powered by Property Spot Homes AI
                </span>
              </div>
            </form>
          </>
        )}
      </div>
    </>
  );
}
