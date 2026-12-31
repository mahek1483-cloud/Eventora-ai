import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  CheckSquare,
  Clock,
  IndianRupee,
  Loader2,
  Sparkles,
  Square,
  Users,
} from 'lucide-react';
import type { CampusEvent, CampusVenue, EventType, FestPlan, PlannerPrefill } from '../types';
import { formatInr } from '../lib/conflictDetector';
import { COLLEGE_DEPARTMENTS } from '../data/campusOptions';
import { CopyButton } from './CopyButton';
import { EventNameAutocomplete } from './EventNameAutocomplete';

interface AiFestPlannerProps {
  venues: CampusVenue[];
  prefill?: PlannerPrefill | null;
  onPrefillConsumed?: () => void;
  onSaveToDashboard: (event: CampusEvent) => void;
  onNotify: (title: string, type: 'success' | 'error' | 'info') => void;
}

const EVENT_TYPES: EventType[] = [
  'Hackathon',
  'Tech Fest',
  'Cultural Fest',
  'Workshop',
  'Seminar',
  'Gaming Fest',
  'Competition',
  'Exhibition',
  'Sports Fest',
];

const BAR_COLORS = ['#4F46E5', '#059669', '#D97706', '#0F172A', '#64748B'];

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

export function AiFestPlanner({
  venues,
  prefill,
  onPrefillConsumed,
  onSaveToDashboard,
  onNotify,
}: AiFestPlannerProps) {
  const todayIso = useMemo(() => getDateOffsetIso(0), []);
  const defaultDateIso = useMemo(() => getDateOffsetIso(14), []);
  const defaultVenue = venues[0]?.name ?? 'Main Auditorium';

  const [eventName, setEventName] = useState('DevForge Campus Hackathon');
  const [eventType, setEventType] = useState<EventType>('Hackathon');
  const [club, setClub] = useState<string>(COLLEGE_DEPARTMENTS[0]);
  const [eventDate, setEventDate] = useState(defaultDateIso);
  const [expectedStudents, setExpectedStudents] = useState('200');
  const [budgetInr, setBudgetInr] = useState('120000');
  const [duration, setDuration] = useState('1 Day (8 Hours)');
  const [venue, setVenue] = useState<string>(defaultVenue);
  const [specialNotes, setSpecialNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<FestPlan | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const lastHandledNonceRef = useRef<number | null>(null);

  const runPlanGeneration = useCallback(
    async (params: {
      eventName: string;
      eventType: EventType;
      club: string;
      expectedStudents: string;
      budgetInr: string;
      duration: string;
      venue: string;
      specialNotes: string;
    }) => {
      if (!params.eventName.trim()) {
        setError('Please enter an event name.');
        return;
      }
      const parsedBudget = Number(params.budgetInr);
      const parsedStudents = Number(params.expectedStudents);
      if (!Number.isFinite(parsedBudget) || parsedBudget < 500) {
        setError('Please enter a valid budget in INR (at least ₹500).');
        return;
      }
      if (!Number.isFinite(parsedStudents) || parsedStudents < 5) {
        setError('Please enter at least 5 expected students.');
        return;
      }

      setError('');
      setLoading(true);
      setCheckedItems({});

      try {
        const response = await fetch('/api/ai/plan-fest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventName: params.eventName.trim(),
            eventType: params.eventType,
            club: params.club.trim() || 'Student Council',
            expectedStudents: Math.round(parsedStudents),
            budgetInr: Math.round(parsedBudget),
            duration: params.duration.trim() || '1 Day (8 Hours)',
            venue: params.venue || defaultVenue,
            specialNotes: params.specialNotes.trim(),
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Could not generate event plan.');
        }
        setPlan(data as FestPlan);
        onNotify('Event blueprint generated successfully', 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to generate event plan.';
        setError(msg);
        onNotify(msg, 'error');
      } finally {
        setLoading(false);
      }
    },
    [onNotify]
  );

  // Sync prefill from Home Quick Planner and auto-trigger Gemini plan generation
  useEffect(() => {
    if (!prefill || lastHandledNonceRef.current === prefill.nonce) return;
    lastHandledNonceRef.current = prefill.nonce;

    const nextName =
      prefill.eventName.trim() ||
      `Annual Campus ${prefill.eventType === 'Cultural Fest' ? 'Cultural Night' : prefill.eventType} 2026`;
    const nextVenue = prefill.venue || defaultVenue;

    setEventName(nextName);
    setEventType(prefill.eventType);
    setEventDate(prefill.date);
    setBudgetInr(prefill.budgetInr);
    setExpectedStudents(prefill.expectedStudents);
    setVenue(nextVenue);

    if (prefill.autoGenerate) {
      onPrefillConsumed?.();
      void runPlanGeneration({
        eventName: nextName,
        eventType: prefill.eventType,
        club,
        expectedStudents: prefill.expectedStudents,
        budgetInr: prefill.budgetInr,
        duration,
        venue: nextVenue,
        specialNotes,
      });
    }
  }, [prefill, onPrefillConsumed, runPlanGeneration, club, duration, specialNotes, defaultVenue]);

  const completedChecklistCount = useMemo(() => {
    if (!plan) return 0;
    return plan.checklist.filter((_, idx) => checkedItems[idx]).length;
  }, [plan, checkedItems]);

  const fullPlanText = useMemo(() => {
    if (!plan) return '';
    const lines: string[] = [
      `${plan.eventTitle} — Complete Event Plan`,
      `Summary: ${plan.summary}`,
      `Total Budget: ${formatInr(plan.totalBudgetInr)}`,
      '',
      '1. MINUTE-BY-MINUTE TIMELINE',
      ...plan.timeline.map((t) => `- ${t.time} | ${t.activity} (${t.owner}) — ${t.notes}`),
      '',
      '2. SMART BUDGET BREAKDOWN (INR)',
      ...plan.budget.map(
        (b) => `- ${b.category}: ${formatInr(b.amountInr)} (${b.percentage}%) — ${b.notes}`
      ),
      '',
      '3. STUDENT COMMITTEE & VOLUNTEER ROLES',
      ...plan.committees.flatMap((c) => [
        `- ${c.name} (Lead: ${c.leadRole}, Team: ${c.headcount})`,
        ...c.responsibilities.map((r) => `  * ${r}`),
      ]),
      '',
      '4. PRE-EVENT CHECKLIST',
      ...plan.checklist.map(
        (item, idx) =>
          `- [${checkedItems[idx] ? 'x' : ' '}] (${item.deadlineOffset}) ${item.task} [${item.category}]`
      ),
    ];
    return lines.join('\n');
  }, [plan, checkedItems]);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    await runPlanGeneration({
      eventName,
      eventType,
      club,
      expectedStudents,
      budgetInr,
      duration,
      venue,
      specialNotes,
    });
  };

  const handleAddPlanToDashboard = () => {
    if (!plan) return;
    const newEvent: CampusEvent = {
      id: `evt-planned-${Date.now()}`,
      name: plan.eventTitle || eventName.trim(),
      type: eventType,
      club: club.trim() || 'Student Council',
      date: eventDate && eventDate >= todayIso ? eventDate : defaultDateIso,
      startTime: '09:30',
      endTime: '17:30',
      venue,
      expectedStudents: Math.max(5, Number(expectedStudents) || 150),
      registeredStudents: 0,
      budgetInr: plan.totalBudgetInr || Number(budgetInr) || 50000,
      registrationFee: 'Free (Registration Open)',
      status: 'Pending Approval',
      notes: plan.summary,
    };
    onSaveToDashboard(newEvent);
  };

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Input Form */}
      <form
        onSubmit={handleGenerate}
        noValidate
        className="xl:col-span-4 rounded-2xl p-5 space-y-4 xl:sticky xl:top-24 surface-card"
      >
        <div>
          <h1
            className="font-display-serif text-2xl font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            AI Fest Planner
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Generate timeline, INR budget, volunteer committees, and prep checklist.
          </p>
        </div>

        {error && (
          <div
            className="px-3.5 py-2.5 rounded-xl border text-xs font-medium"
            style={{
              backgroundColor: 'var(--alert-bg)',
              borderColor: 'var(--alert-border)',
              color: 'var(--alert-text)',
            }}
          >
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="planner-event-name"
            className="block text-xs font-medium mb-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            Event Name
          </label>
          <EventNameAutocomplete
            id="planner-event-name"
            value={eventName}
            onChange={setEventName}
            onSelectSuggestion={(opt) => setEventType(opt.type)}
            placeholder="Type or select an event name..."
            className="px-3.5 py-2 rounded-xl text-sm surface-input"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Event Type
            </label>
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value as EventType)}
              className="w-full px-3 py-2 rounded-xl text-sm surface-input cursor-pointer"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === 'Cultural Fest' ? 'Cultural Night' : t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="planner-event-date"
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Date
            </label>
            <input
              id="planner-event-date"
              type="date"
              min={todayIso}
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm font-mono surface-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Venue
            </label>
            <select
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm surface-input cursor-pointer"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Department / Club
            </label>
            <select
              value={club}
              onChange={(e) => setClub(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm surface-input cursor-pointer"
            >
              {COLLEGE_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Expected Students
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={expectedStudents}
              onChange={(e) => setExpectedStudents(sanitizeDigits(e.target.value))}
              placeholder="200"
              className="w-full px-3 py-2 rounded-xl text-sm font-mono tabular-nums surface-input"
            />
          </div>
          <div>
            <label
              htmlFor="planner-budget"
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Estimated Budget
            </label>
            <div className="relative flex items-center">
              <span
                className="absolute left-3 text-sm font-semibold pointer-events-none select-none"
                style={{ color: 'var(--text-secondary)' }}
                aria-hidden="true"
              >
                ₹
              </span>
              <input
                id="planner-budget"
                type="text"
                inputMode="numeric"
                value={budgetInr}
                onChange={(e) => setBudgetInr(sanitizeDigits(e.target.value))}
                placeholder="120000"
                className="w-full pl-7 pr-3 py-2 rounded-xl text-sm font-mono tabular-nums surface-input"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Duration
          </label>
          <input
            type="text"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="e.g., 1 Day (8 Hours) or 24 Hours"
            className="w-full px-3.5 py-2 rounded-xl text-sm surface-input"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Special Requirements (Optional)
          </label>
          <textarea
            rows={2}
            value={specialNotes}
            onChange={(e) => setSpecialNotes(e.target.value)}
            placeholder="e.g., Need live mentoring round, veg snacks, certificates..."
            className="w-full px-3.5 py-2 rounded-xl text-sm surface-input resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-full disabled:opacity-60 transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-primary-ink)',
          }}
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Building Event Plan...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate Full Plan</span>
            </>
          )}
        </button>
      </form>

      {/* Output Workspace */}
      <div className="xl:col-span-8 space-y-5">
        {loading && (
          <div className="rounded-2xl p-6 space-y-5 surface-card">
            <div className="flex items-center gap-3">
              <span
                className="w-9 h-9 rounded-full border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-border)',
                }}
              >
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent-primary)' }} />
              </span>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Generating your campus blueprint...
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Crafting schedule, INR budget split, committees &amp; checklist in seconds
                </p>
              </div>
            </div>
            <div className="space-y-3 animate-pulse">
              <div className="h-4 w-3/4 rounded" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="h-36 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
                <div className="h-36 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
                <div className="h-32 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
                <div className="h-32 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
              </div>
            </div>
          </div>
        )}

        {!loading && !plan && (
          <div className="rounded-2xl p-12 text-center surface-card">
            <div
              className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-border)',
              }}
            >
              <Sparkles className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
            </div>
            <h3
              className="font-display-serif mt-4 text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Ready to plan your next campus fest
            </h3>
            <p
              className="mt-1.5 text-sm max-w-md mx-auto leading-relaxed"
              style={{ color: 'var(--text-muted)' }}
            >
              Submit the brief or use the Home quick planner to generate a minute-by-minute
              timeline, INR budget breakdown, committees, and interactive checklist.
            </p>
          </div>
        )}

        {!loading && plan && (
          <>
            <div className="rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 surface-card">
              <div className="min-w-0">
                <h3
                  className="font-display-serif text-xl font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {plan.eventTitle}
                </h3>
                <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {plan.summary}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleAddPlanToDashboard}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full border whitespace-nowrap shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <CalendarPlus className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
                  <span>Add to Events</span>
                </button>
                <CopyButton
                  text={fullPlanText}
                  label="Copy Full Plan"
                  variant="primary"
                  onCopied={() => onNotify('Full event plan copied to clipboard', 'success')}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Timeline */}
              <div className="rounded-2xl p-5 surface-card">
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Minute-by-Minute Timeline
                  </h4>
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                  {plan.timeline.map((item, idx) => (
                    <div
                      key={idx}
                      className="py-3 first:pt-0 last:pb-0 flex gap-3.5 border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <span
                        className="font-mono tabular-nums text-[11.5px] font-semibold w-28 shrink-0 pt-0.5"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        {item.time}
                      </span>
                      <div className="min-w-0">
                        <p
                          className="text-sm font-medium leading-snug"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.activity}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          {item.owner} · {item.notes}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Budget Breakdown */}
              <div className="rounded-2xl p-5 surface-card">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
                    <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      Smart Budget Breakdown
                    </h4>
                  </div>
                  <span
                    className="font-mono tabular-nums text-xs font-semibold"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    {formatInr(plan.totalBudgetInr)}
                  </span>
                </div>

                <div className="space-y-4">
                  {plan.budget.map((item, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className="text-xs font-medium"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {item.category}
                        </span>
                        <span
                          className="font-mono tabular-nums text-xs font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {formatInr(item.amountInr)}{' '}
                          <span className="font-normal" style={{ color: 'var(--text-muted)' }}>
                            ({item.percentage}%)
                          </span>
                        </span>
                      </div>
                      <div
                        className="h-2 w-full rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--bg-surface-alt)' }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, Math.min(100, item.percentage))}%`,
                            backgroundColor: BAR_COLORS[idx % BAR_COLORS.length],
                          }}
                        />
                      </div>
                      <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                        {item.notes}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Committees */}
            <div className="rounded-2xl p-5 surface-card">
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Student Committee &amp; Volunteer Roles
                </h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {plan.committees.map((team, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--bg-surface-alt)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h5 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {team.name}
                      </h5>
                      <span
                        className="text-xs font-mono tabular-nums font-medium"
                        style={{ color: 'var(--accent-secondary)' }}
                      >
                        {team.headcount} members
                      </span>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      Lead: {team.leadRole}
                    </p>
                    <ul
                      className="mt-2.5 space-y-1.5 text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {team.responsibilities.map((resp, rIdx) => (
                        <li key={rIdx} className="leading-relaxed flex gap-2">
                          <span style={{ color: 'var(--accent-primary)' }}>•</span>
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* Checklist */}
            <div className="rounded-2xl p-5 surface-card">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Pre-Event Checklist
                  </h4>
                </div>
                <span
                  className="text-xs font-mono tabular-nums"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {completedChecklistCount}/{plan.checklist.length} done
                </span>
              </div>

              <div
                className="h-1.5 w-full rounded-full overflow-hidden mb-4"
                style={{ backgroundColor: 'var(--bg-surface-alt)' }}
              >
                <div
                  className="h-full transition-all duration-200 rounded-full"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    width: `${
                      plan.checklist.length > 0
                        ? Math.round((completedChecklistCount / plan.checklist.length) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {plan.checklist.map((item, idx) => {
                  const done = !!checkedItems[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleCheck(idx)}
                      className="w-full py-2.5 flex items-start gap-3 text-left px-1.5 rounded-lg transition-colors cursor-pointer border-b last:border-b-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      {done ? (
                        <CheckSquare
                          className="w-4 h-4 mt-0.5 shrink-0"
                          style={{ color: 'var(--ok-accent)' }}
                        />
                      ) : (
                        <Square
                          className="w-4 h-4 mt-0.5 shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        />
                      )}
                      <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <span
                          className={`text-sm ${done ? 'line-through opacity-55' : ''}`}
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.task}
                        </span>
                        <span
                          className="text-xs font-mono tabular-nums shrink-0"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {item.category} · {item.deadlineOffset}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
