import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Loader2,
  LogIn,
  MapPin,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import type { CampusEvent, EventType, PlannerPrefill, TopNavTarget } from '../types';
import { formatDateShort } from '../lib/conflictDetector';
import { EventNameAutocomplete } from './EventNameAutocomplete';

interface HeroBannerProps {
  events: CampusEvent[];
  isAdmin: boolean;
  onQuickPlan: (prefill: Omit<PlannerPrefill, 'nonce'>) => void;
  onNavigate?: (target: TopNavTarget) => void;
  onSelectEvent?: (eventId: string) => void;
  onOpenLogin?: () => void;
  isSignedIn?: boolean;
  eventCount: number;
}

interface FormErrors {
  eventName?: string;
  expectedStudents?: string;
  budgetInr?: string;
  date?: string;
}

function formatLocalIso(dateObj: Date): string {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateOffsetIso(daysFromToday: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysFromToday);
  return formatLocalIso(d);
}

function sanitizeDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

function detectEventTypeFromName(name: string): EventType {
  const q = name.toLowerCase();
  if (q.includes('hackathon') || q.includes('code sprint') || q.includes('coding jam')) {
    return 'Hackathon';
  }
  if (q.includes('workshop') || q.includes('bootcamp') || q.includes('sprint') || q.includes('training')) {
    return 'Workshop';
  }
  if (q.includes('cultural') || q.includes('dj') || q.includes('concert') || q.includes('dance') || q.includes('music')) {
    return 'Cultural Fest';
  }
  if (q.includes('gaming') || q.includes('esport') || q.includes('bgmi') || q.includes('valorant')) {
    return 'Gaming Fest';
  }
  if (q.includes('sport') || q.includes('cricket') || q.includes('football') || q.includes('tournament')) {
    return 'Sports Fest';
  }
  if (q.includes('quiz') || q.includes('debate') || q.includes('competition') || q.includes('mun')) {
    return 'Competition';
  }
  if (q.includes('exhibition') || q.includes('expo') || q.includes('science fair') || q.includes('showcase')) {
    return 'Exhibition';
  }
  if (q.includes('seminar') || q.includes('pitch') || q.includes('talk') || q.includes('alumni') || q.includes('webinar')) {
    return 'Seminar';
  }
  return 'Tech Fest';
}

export function HeroBanner({
  events,
  isAdmin,
  onQuickPlan,
  onNavigate,
  onSelectEvent,
  onOpenLogin,
  isSignedIn = false,
  eventCount,
}: HeroBannerProps) {
  const todayIso = useMemo(() => getDateOffsetIso(0), []);
  const defaultDateIso = useMemo(() => getDateOffsetIso(14), []);

  const [eventName, setEventName] = useState('');
  const [selectedType, setSelectedType] = useState<EventType | null>(null);
  const [date, setDate] = useState(defaultDateIso);
  const [budgetInr, setBudgetInr] = useState('50000');
  const [expectedStudents, setExpectedStudents] = useState('250');
  const [errors, setErrors] = useState<FormErrors>({});
  const [isGenerating, setIsGenerating] = useState(false);

  const hasEventName = eventName.trim().length > 0;
  const detectedType: EventType = selectedType ?? detectEventTypeFromName(eventName);

  const upcomingHighlights = useMemo(() => {
    return [...events]
      .filter((evt) => evt.status === 'Approved')
      .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
      .slice(0, 3);
  }, [events]);

  const clearFieldError = (field: keyof FormErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    const cleanedName = eventName.trim();
    const numericStudents = Number(expectedStudents);
    const numericBudget = Number(budgetInr);

    if (!cleanedName) {
      nextErrors.eventName = 'Please enter an event name.';
    } else if (cleanedName.length < 3) {
      nextErrors.eventName = 'Event name must be at least 3 characters.';
    }

    if (!expectedStudents.trim() || !Number.isFinite(numericStudents) || numericStudents < 5) {
      nextErrors.expectedStudents = 'Enter at least 5 expected students.';
    }

    if (!budgetInr.trim() || !Number.isFinite(numericBudget) || numericBudget < 500) {
      nextErrors.budgetInr = 'Enter a budget of at least ₹500.';
    }

    if (!date) {
      nextErrors.date = 'Please choose an event date.';
    } else if (date < todayIso) {
      nextErrors.date = 'Past dates are blocked. Choose today or a future date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsGenerating(true);

    const payload: Omit<PlannerPrefill, 'nonce'> = {
      eventName: cleanedName,
      eventType: detectedType,
      date,
      budgetInr: String(Math.round(numericBudget)),
      expectedStudents: String(Math.round(numericStudents)),
      autoGenerate: true,
    };

    window.setTimeout(() => {
      onQuickPlan(payload);
      setIsGenerating(false);
    }, 200);
  };

  const trustStats = [
    {
      icon: Calendar,
      value: `${eventCount}+`,
      label: 'Active Events',
      color: 'var(--accent-primary)',
    },
    {
      icon: Zap,
      value: '<3s',
      label: 'AI Planning',
      color: 'var(--alert-accent)',
    },
    {
      icon: CheckCircle2,
      value: '100%',
      label: 'Free for Student Clubs',
      color: 'var(--accent-primary)',
    },
  ];

  return (
    <section
      id="home"
      className="relative flex-1 min-h-[calc(100vh-4rem)] flex flex-col justify-center overflow-x-clip"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Subtle dark-tinted university auditorium/campus background image (Home page ONLY) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src="/src/assets/images/eventora_flagship_hero_1798650855255.jpg"
          alt=""
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 backdrop-blur-[2px] transition-colors duration-200"
          style={{ background: 'var(--hero-overlay)' }}
        />
      </div>

      {/* Subtle ambient glow accents */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 55% 45% at 18% 12%, var(--accent-soft), transparent 72%), radial-gradient(ellipse 45% 45% at 88% 82%, var(--accent-secondary-soft), transparent 72%)',
        }}
      />

      <div className="relative max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Split-Hero Identity & CTAs */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-bold tracking-[0.12em] uppercase"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--accent-border)',
                color: 'var(--accent-primary)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Official Campus Event Portal · Student Council Edition</span>
            </div>

            <h1
              className="font-display-serif text-[clamp(2.25rem,4.6vw,4rem)] font-semibold tracking-tight leading-[1.08]"
              style={{ color: 'var(--text-primary)' }}
            >
              Plan Official College Fests &amp; Hackathons in Seconds.
            </h1>

            <p
              className="font-hero-subtitle font-light tracking-wide text-[15px] sm:text-base leading-relaxed max-w-xl"
              style={{ color: 'var(--text-secondary)' }}
            >
              Built for student clubs, academic departments, and fest committees to plan
              schedules, smart budgets, HOD approvals, and Plan-B backups in one portal.
            </p>

            {/* Primary (Solid Emerald) & Secondary (Dark Outlined) Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate?.('dashboard')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: 'var(--cta-green-bg)',
                  color: 'var(--cta-green-ink)',
                }}
              >
                <span>Browse Campus Events</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {isAdmin ? (
                <button
                  type="button"
                  onClick={() => onNavigate?.('planner')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold border transition-colors hover:opacity-90 whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <Zap className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <span>Open AI Planner</span>
                </button>
              ) : isSignedIn ? (
                <button
                  type="button"
                  onClick={() => onNavigate?.('venues')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold border transition-colors hover:opacity-90 whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <MapPin className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <span>Campus Venues</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenLogin?.()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold border transition-colors hover:opacity-90 whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <LogIn className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <span>Student / Admin Login</span>
                </button>
              )}
            </div>

            {/* 3 Minimal Stats */}
            <div
              className="pt-6 border-t grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {trustStats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="flex items-center gap-3">
                    <span
                      className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <Icon className="w-4 h-4" style={{ color: stat.color }} />
                    </span>
                    <div className="min-w-0">
                      <p
                        className="text-base font-bold font-mono tabular-nums leading-tight"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {stat.value}
                      </p>
                      <p
                        className="text-xs leading-snug"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {stat.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Admin Blueprint Generator OR Student Upcoming Highlights */}
          <div className="lg:col-span-5">
            {isAdmin ? (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-2xl p-6 sm:p-7 border space-y-4"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-pill)',
                }}
              >
                <div
                  className="pb-4 border-b flex items-start justify-between gap-3"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div>
                    <h2
                      className="text-lg font-semibold flex items-center gap-2"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <Zap
                        className="w-4.5 h-4.5 shrink-0"
                        style={{ color: 'var(--accent-primary)' }}
                      />
                      <span>Instant Event Blueprint</span>
                    </h2>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      Enter your fest brief below to generate a full AI schedule and budget.
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="hero-event-name"
                    className="block text-[11px] font-bold uppercase tracking-[0.12em] mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Event Name
                  </label>
                  <EventNameAutocomplete
                    id="hero-event-name"
                    value={eventName}
                    onChange={(next) => {
                      setEventName(next);
                      setSelectedType(null);
                      clearFieldError('eventName');
                    }}
                    onSelectSuggestion={(opt) => {
                      setSelectedType(opt.type);
                      clearFieldError('eventName');
                    }}
                    placeholder="Type or pick (e.g., 24-Hour Hackathon)"
                    className="px-3.5 py-2.5 rounded-xl text-sm font-medium surface-input"
                  />
                  {errors.eventName && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs font-medium"
                      style={{ color: 'var(--alert-text)' }}
                    >
                      {errors.eventName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="hero-students"
                      className="block text-[11px] font-bold uppercase tracking-[0.12em] mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Expected Students
                    </label>
                    <div className="relative flex items-center">
                      <Users
                        className="w-3.5 h-3.5 absolute left-3 pointer-events-none"
                        style={{ color: 'var(--text-muted)' }}
                        aria-hidden="true"
                      />
                      <input
                        id="hero-students"
                        type="text"
                        inputMode="numeric"
                        value={expectedStudents}
                        aria-invalid={Boolean(errors.expectedStudents)}
                        onChange={(e) => {
                          setExpectedStudents(sanitizeDigits(e.target.value));
                          clearFieldError('expectedStudents');
                        }}
                        placeholder="250"
                        className="w-full pl-8 pr-3 py-2.5 rounded-xl text-sm font-mono tabular-nums font-medium surface-input"
                      />
                    </div>
                    {errors.expectedStudents && (
                      <p
                        role="alert"
                        className="mt-1.5 text-xs font-medium"
                        style={{ color: 'var(--alert-text)' }}
                      >
                        {errors.expectedStudents}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="hero-budget"
                      className="block text-[11px] font-bold uppercase tracking-[0.12em] mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Estimated Budget
                    </label>
                    <div className="relative flex items-center">
                      <span
                        className="absolute left-3.5 text-sm font-semibold pointer-events-none select-none"
                        style={{ color: 'var(--text-secondary)' }}
                        aria-hidden="true"
                      >
                        ₹
                      </span>
                      <input
                        id="hero-budget"
                        type="text"
                        inputMode="numeric"
                        value={budgetInr}
                        aria-invalid={Boolean(errors.budgetInr)}
                        onChange={(e) => {
                          setBudgetInr(sanitizeDigits(e.target.value));
                          clearFieldError('budgetInr');
                        }}
                        placeholder="50000"
                        className="w-full pl-8 pr-3 py-2.5 rounded-xl text-sm font-mono tabular-nums font-medium surface-input"
                      />
                    </div>
                    {errors.budgetInr && (
                      <p
                        role="alert"
                        className="mt-1.5 text-xs font-medium"
                        style={{ color: 'var(--alert-text)' }}
                      >
                        {errors.budgetInr}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="hero-date"
                    className="block text-[11px] font-bold uppercase tracking-[0.12em] mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Event Date
                  </label>
                  <input
                    id="hero-date"
                    type="date"
                    min={todayIso}
                    value={date}
                    aria-invalid={Boolean(errors.date)}
                    onChange={(e) => {
                      setDate(e.target.value);
                      clearFieldError('date');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono surface-input"
                  />
                  {errors.date && (
                    <p
                      role="alert"
                      className="mt-1.5 text-xs font-medium"
                      style={{ color: 'var(--alert-text)' }}
                    >
                      {errors.date}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isGenerating}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer mt-1 disabled:opacity-75 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: 'var(--cta-green-bg)',
                    color: 'var(--cta-green-ink)',
                  }}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Generating Plan...</span>
                    </>
                  ) : (
                    <>
                      <span>Generate Fast Plan</span>
                      <Zap className="w-4 h-4 shrink-0" />
                    </>
                  )}
                </button>

                {hasEventName && (
                  <p
                    className="text-center text-[11.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Category auto-detected as{' '}
                    <strong style={{ color: 'var(--text-secondary)' }}>
                      {detectedType === 'Cultural Fest' ? 'Cultural Night' : detectedType}
                    </strong>{' '}
                    · Editable in AI Planner
                  </p>
                )}
              </form>
            ) : (
              <div
                className="rounded-2xl p-6 sm:p-7 border space-y-5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  boxShadow: 'var(--shadow-pill)',
                }}
              >
                <div
                  className="pb-4 border-b"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <h2
                    className="text-lg font-semibold flex items-center gap-2"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Calendar
                      className="w-4.5 h-4.5 shrink-0"
                      style={{ color: 'var(--accent-primary)' }}
                    />
                    <span>Upcoming Highlights</span>
                  </h2>
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    Next approved campus events open for student registration.
                  </p>
                </div>

                <div className="space-y-3">
                  {upcomingHighlights.map((evt) => (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() =>
                        onSelectEvent ? onSelectEvent(evt.id) : onNavigate?.('dashboard')
                      }
                      className="w-full text-left rounded-xl p-4 border transition-colors hover:opacity-95 cursor-pointer group"
                      style={{
                        backgroundColor: 'var(--bg-surface-alt)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p
                            className="text-sm font-semibold leading-snug truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {evt.name}
                          </p>
                          <div
                            className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Calendar
                                className="w-3 h-3 shrink-0"
                                style={{ color: 'var(--accent-primary)' }}
                              />
                              {formatDateShort(evt.date)}
                            </span>
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin
                                className="w-3 h-3 shrink-0"
                                style={{ color: 'var(--accent-primary)' }}
                              />
                              {evt.venue}
                            </span>
                          </div>
                        </div>
                        <ArrowRight
                          className="w-4 h-4 shrink-0 mt-1 opacity-45 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                          style={{ color: 'var(--accent-primary)' }}
                        />
                      </div>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate?.('dashboard')}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--cta-green-bg)',
                    color: 'var(--cta-green-ink)',
                  }}
                >
                  <span>Explore &amp; Register</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
