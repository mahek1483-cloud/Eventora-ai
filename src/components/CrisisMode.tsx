import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertOctagon,
  CloudRain,
  Clock,
  Loader2,
  Megaphone,
  MessageCircle,
  ShieldAlert,
  Users,
  WifiOff,
} from 'lucide-react';
import type { CampusEvent, CrisisLogEntry, CrisisResponse } from '../types';
import { CopyButton } from './CopyButton';

interface CrisisModeProps {
  events: CampusEvent[];
  preselectedEventId?: string | null;
  onNotify: (title: string, type: 'success' | 'error' | 'info') => void;
}

const QUICK_SCENARIOS = [
  {
    id: 'speaker-delay',
    label: 'Chief Guest / Speaker Delayed by 1 Hour',
    hint: 'Fill stage time smoothly without losing audience energy',
    icon: Clock,
  },
  {
    id: 'av-failure',
    label: 'Mic / Projector / Wi-Fi Failure',
    hint: 'Immediate technical fallback & offline engagement',
    icon: WifiOff,
  },
  {
    id: 'rain-open-ground',
    label: 'Sudden Rain at Open Ground',
    hint: 'Safe crowd evacuation, equipment cover & indoor shift',
    icon: CloudRain,
  },
  {
    id: 'crowd-overflow',
    label: 'Unexpected Crowd Overflow',
    hint: 'Gate control, seating split & safety buffer plan',
    icon: Users,
  },
];

export function CrisisMode({
  events,
  preselectedEventId,
  onNotify,
}: CrisisModeProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>(
    preselectedEventId || events[0]?.id || ''
  );
  const [customScenario, setCustomScenario] = useState('');
  const [activeScenarioLabel, setActiveScenarioLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentResponse, setCurrentResponse] = useState<CrisisResponse | null>(null);
  const [history, setHistory] = useState<CrisisLogEntry[]>([]);

  useEffect(() => {
    if (preselectedEventId && events.some((e) => e.id === preselectedEventId)) {
      setSelectedEventId(preselectedEventId);
    }
  }, [preselectedEventId, events]);

  const selectedEvent = events.find((e) => e.id === selectedEventId);

  const triggerCrisisPlan = async (scenario: string, customDetails = '') => {
    setError('');
    setLoading(true);
    setActiveScenarioLabel(scenario);

    try {
      const response = await fetch('/api/ai/crisis-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario,
          customDetails,
          eventContext: selectedEvent
            ? {
                name: selectedEvent.name,
                type: selectedEvent.type,
                venue: selectedEvent.venue,
                expectedStudents: selectedEvent.expectedStudents,
                club: selectedEvent.club,
              }
            : undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate emergency response plan.');
      }

      const plan = data as CrisisResponse;
      setCurrentResponse(plan);
      setHistory((prev) => [
        {
          id: `crisis-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          scenario,
          eventName: selectedEvent?.name || 'Active Campus Event',
          response: plan,
        },
        ...prev.slice(0, 5),
      ]);
      onNotify('Plan-B response ready for coordinators', 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate crisis plan.';
      setError(msg);
      onNotify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customScenario.trim()) return;
    triggerCrisisPlan(customScenario.trim());
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl p-5 space-y-5 surface-card">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--alert-bg)',
                borderColor: 'var(--alert-border)',
              }}
            >
              <ShieldAlert className="w-5 h-5" style={{ color: 'var(--alert-accent)' }} />
            </span>
            <div>
              <h2
                className="font-display-serif text-xl font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Crisis / Plan-B Mode
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Pick an event and trigger an emergency scenario for a 3-step coordinator action plan and crowd announcements.
              </p>
            </div>
          </div>

          <div className="shrink-0 w-full md:w-72">
            <label className="sr-only" htmlFor="crisis-event-select">
              Affected Event
            </label>
            <select
              id="crisis-event-select"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-xs surface-input"
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  Context: {evt.name} ({evt.venue})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Quick Trigger Buttons — Amber-Orange accent */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {QUICK_SCENARIOS.map((item) => {
            const Icon = item.icon;
            const isSelected = loading && activeScenarioLabel === item.label;
            return (
              <button
                key={item.id}
                type="button"
                disabled={loading}
                onClick={() => triggerCrisisPlan(item.label)}
                className="flex items-start gap-3 p-4 rounded-xl border text-left transition-colors disabled:opacity-60 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <span
                  className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--alert-bg)',
                    borderColor: 'var(--alert-border)',
                  }}
                >
                  {isSelected ? (
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      style={{ color: 'var(--alert-accent)' }}
                    />
                  ) : (
                    <Icon className="w-4 h-4" style={{ color: 'var(--alert-accent)' }} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {item.label}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {item.hint}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCustomSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <input
            type="text"
            value={customScenario}
            onChange={(e) => setCustomScenario(e.target.value)}
            placeholder="Describe a custom emergency (e.g., Catering delayed for 200 hackathon participants)..."
            className="flex-1 px-4 py-2.5 rounded-full text-sm surface-input"
          />
          <button
            type="submit"
            disabled={loading || !customScenario.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-full text-white disabled:opacity-50 transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: 'var(--alert-solid)' }}
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Activating...</span>
              </>
            ) : (
              <>
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>Generate Plan-B</span>
              </>
            )}
          </button>
        </form>

        {error && (
          <div
            className="px-3.5 py-2.5 rounded-xl border text-xs"
            style={{
              backgroundColor: 'var(--alert-bg)',
              borderColor: 'var(--alert-border)',
              color: 'var(--alert-text)',
            }}
          >
            {error}
          </div>
        )}
      </section>

      {loading && (
        <div className="rounded-2xl p-6 space-y-4 surface-card">
          <div className="flex items-center gap-3">
            <Loader2 className="w-4.5 h-4.5 animate-spin" style={{ color: 'var(--alert-accent)' }} />
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Preparing your rapid Plan-B response...
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Building 3-step coordinator actions and stage/WhatsApp alerts
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
            <div className="h-28 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
            <div className="h-28 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
            <div className="h-28 rounded-xl" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
          </div>
        </div>
      )}

      {!loading && currentResponse && (
        <div className="space-y-5">
          <section
            className="rounded-2xl border p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--alert-border)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p
                  className="text-xs font-semibold"
                  style={{ color: 'var(--alert-accent)' }}
                >
                  Active Scenario · Severity: {currentResponse.severity}
                </p>
                <h3
                  className="font-display-serif text-lg font-semibold mt-0.5"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {activeScenarioLabel}
                </h3>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {currentResponse.situationSummary}
                </p>
              </div>
              <CopyButton
                text={currentResponse.steps
                  .map((s) => `Step ${s.stepNumber} (${s.timeframe}) — ${s.owner}: ${s.action}`)
                  .join('\n')}
                label="Copy Action Plan"
                onCopied={() => onNotify('3-step action plan copied', 'success')}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {currentResponse.steps.slice(0, 3).map((step) => (
                <div
                  key={step.stepNumber}
                  className="rounded-xl p-4 space-y-2 border"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className="font-mono font-semibold"
                      style={{ color: 'var(--accent-secondary)' }}
                    >
                      Step 0{step.stepNumber}
                    </span>
                    <span
                      className="font-mono tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {step.timeframe}
                    </span>
                  </div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                    {step.owner}
                  </p>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {step.action}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl p-5 flex flex-col surface-card">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
                  <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Stage Mic Announcement
                  </h4>
                </div>
                <CopyButton
                  text={currentResponse.stageAnnouncement}
                  label="Copy Script"
                  variant="secondary"
                  onCopied={() => onNotify('Stage announcement copied', 'success')}
                />
              </div>
              <p
                className="text-sm leading-relaxed whitespace-pre-wrap rounded-xl p-4 flex-1 border"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {currentResponse.stageAnnouncement}
              </p>
            </div>

            <div className="rounded-2xl p-5 flex flex-col surface-card">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                  <h4 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    WhatsApp Group Update
                  </h4>
                </div>
                <CopyButton
                  text={currentResponse.whatsappAnnouncement}
                  label="Copy Message"
                  variant="primary"
                  onCopied={() => onNotify('WhatsApp message copied', 'success')}
                />
              </div>
              <p
                className="text-sm leading-relaxed whitespace-pre-wrap rounded-xl p-4 flex-1 border"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {currentResponse.whatsappAnnouncement}
              </p>
            </div>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <section className="rounded-2xl p-5 surface-card">
          <h4 className="text-xs font-semibold mb-3" style={{ color: 'var(--text-secondary)' }}>
            Session Response History
          </h4>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {history.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setActiveScenarioLabel(entry.scenario);
                  setCurrentResponse(entry.response);
                }}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-left px-2 rounded-lg transition-colors cursor-pointer border-b last:border-b-0"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {entry.scenario}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {entry.eventName}
                  </p>
                </div>
                <span
                  className="text-[11px] font-mono tabular-nums shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {entry.timestamp}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
