import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, Loader2, MessageSquareText, RotateCcw, Send, User, X } from 'lucide-react';
import type { CampusEvent, ChatMessage, VenueConflict } from '../types';
import { formatDateShort, formatInr, formatTime12h } from '../lib/conflictDetector';

interface HelpdeskDrawerProps {
  events: CampusEvent[];
  conflicts: VenueConflict[];
}

const STARTER_PROMPTS = [
  'What is the hackathon registration fee?',
  'When is the next session in Main Auditorium?',
  'Is there any venue conflict right now?',
  'When and where is RoboWars & Drone Expo?',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hello! I am the Eventora AI Helpdesk Bot. Ask me anything about our campus events, venues, timings, entry fees, or schedule updates in clear English.',
  timestamp: new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }),
};

export function HelpdeskDrawer({ events, conflicts }: HelpdeskDrawerProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, loading, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai/helpdesk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages
            .filter((m) => m.id !== 'welcome' && !m.isError)
            .map((m) => ({ role: m.role, text: m.text })),
          events: events.map((e) => ({
            name: e.name,
            type: e.type,
            club: e.club,
            date: formatDateShort(e.date),
            time: `${formatTime12h(e.startTime)} – ${formatTime12h(e.endTime)}`,
            venue: e.venue,
            expectedStudents: e.expectedStudents,
            registeredStudents: e.registeredStudents,
            budget: formatInr(e.budgetInr),
            registrationFee: e.registrationFee,
            status: e.status,
            coordinator: e.coordinator,
            notes: e.notes,
          })),
          conflicts: conflicts.map((c) => ({
            venue: c.venue,
            date: formatDateShort(c.date),
            overlap: `${formatTime12h(c.overlapStart)} – ${formatTime12h(c.overlapEnd)}`,
            eventA: c.eventA.name,
            eventB: c.eventB.name,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not fetch answer.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach helpdesk service.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: msg,
          timestamp: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      {/* Floating Chat Drawer */}
      {open && (
        <div
          className="fixed bottom-20 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[calc(100vh-7rem)] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
          role="dialog"
          aria-label="Student Helpdesk Bot"
        >
          {/* Drawer Header */}
          <div
            className="px-4 py-3.5 border-b flex items-center justify-between gap-2 shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }}
              >
                <Bot className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2
                    className="text-sm font-semibold truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Student Helpdesk Bot
                  </h2>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  Online · Live across {events.length} campus events
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMessages([INITIAL_MESSAGE])}
                className="p-1.5 rounded-lg cursor-pointer transition-colors"
                style={{ color: 'var(--text-muted)' }}
                title="Reset conversation"
                aria-label="Reset conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg cursor-pointer transition-colors"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Close helpdesk drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      <Bot className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <div
                    className="max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap border"
                    style={
                      isUser
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            borderColor: 'transparent',
                            color: 'var(--accent-primary-ink)',
                          }
                        : msg.isError
                          ? {
                              backgroundColor: 'var(--alert-bg)',
                              borderColor: 'var(--alert-border)',
                              color: 'var(--alert-text)',
                            }
                          : {
                              backgroundColor: 'var(--bg-surface-alt)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }
                    }
                  >
                    <p>{msg.text}</p>
                    <p
                      className="text-[10px] font-mono tabular-nums mt-1 opacity-70"
                    >
                      {msg.timestamp}
                    </p>
                  </div>
                  {isUser && (
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: 'var(--bg-surface-alt)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <User className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-2.5">
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Bot className="w-3.5 h-3.5" />
                </span>
                <div
                  className="px-3.5 py-2.5 rounded-2xl border inline-flex items-center gap-2 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: 'var(--accent-primary)' }} />
                  <span>Checking campus schedule...</span>
                </div>
              </div>
            )}

            {/* Starter chips shown when conversation is fresh */}
            {messages.length === 1 && !loading && (
              <div className="pt-2 space-y-1.5">
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-wider px-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Quick Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left px-3 py-1.5 rounded-full text-[11.5px] border transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t flex items-center gap-2 shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about events, venues, fees, or timings..."
              className="flex-1 px-3.5 py-2 rounded-full text-xs surface-input"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 disabled:opacity-50 transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-ink)',
              }}
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Sleek Floating Chat Button with Green Online Dot */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="fixed bottom-5 right-4 sm:right-6 z-40 inline-flex items-center gap-2.5 pl-4 pr-4 py-3 rounded-full border shadow-2xl transition-transform hover:scale-[1.03] cursor-pointer"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
        aria-label={open ? 'Close Student Helpdesk Bot' : 'Open Student Helpdesk Bot'}
      >
        <span className="relative flex items-center justify-center">
          <MessageSquareText className="w-4.5 h-4.5" style={{ color: 'var(--accent-primary)' }} />
          <span
            className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2"
            style={{ '--tw-ring-color': 'var(--bg-surface)' } as React.CSSProperties}
            aria-hidden="true"
          />
        </span>
        <span className="text-xs font-semibold whitespace-nowrap">
          {open ? 'Close Helpdesk' : 'AI Helpdesk'}
        </span>
      </button>
    </>
  );
}
