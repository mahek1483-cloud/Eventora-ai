import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Plus,
  Users,
} from 'lucide-react';
import type { CampusEvent, VenueConflict } from '../types';
import {
  formatDateShort,
  formatInr,
  formatTime12h,
} from '../lib/conflictDetector';

interface CampusDashboardProps {
  events: CampusEvent[];
  conflicts: VenueConflict[];
  isAdmin: boolean;
  registeredEventIds: Set<string>;
  onAddEventClick: () => void;
  onSelectEvent: (eventId: string) => void;
}

export function CampusDashboard({
  events,
  conflicts,
  isAdmin,
  registeredEventIds,
  onAddEventClick,
  onSelectEvent,
}: CampusDashboardProps) {
  const kpis = useMemo(() => {
    const totalBudget = events.reduce((sum, evt) => sum + evt.budgetInr, 0);
    const totalRegistered = events.reduce((sum, evt) => sum + evt.registeredStudents, 0);
    const totalExpected = events.reduce((sum, evt) => sum + evt.expectedStudents, 0);
    const pendingCount = events.filter((e) => e.status === 'Pending Approval').length;
    return {
      activeCount: events.length,
      totalBudget,
      totalRegistered,
      totalExpected,
      pendingCount,
    };
  }, [events]);

  const visibleEvents = useMemo(() => {
    const base = isAdmin ? events : events.filter((e) => e.status === 'Approved');
    return [...base].sort(
      (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
    );
  }, [events, isAdmin]);

  return (
    <div className="space-y-8">
      {/* Dedicated Page Heading + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1
            className="font-display-serif text-3xl sm:text-4xl font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Campus Events
          </h1>
          <p className="text-sm mt-1.5" style={{ color: 'var(--text-muted)' }}>
            {isAdmin
              ? 'Select any event below to view its schedule, budget, venue conflicts, and coordinator actions.'
              : 'Browse approved upcoming campus events. Click any event to view details and register.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onAddEventClick}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-ink)',
            }}
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </button>
        )}
      </div>

      {/* KPI Summary Cards — Admin shows all 4, Students/Guests see no budget/pending/conflict cards */}
      {isAdmin && (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Key metrics">
          <div className="rounded-2xl p-5 surface-card">
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Active College Events</span>
              <Calendar className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
            </div>
            <p
              className="mt-3 text-3xl font-semibold font-mono tabular-nums tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {kpis.activeCount}
            </p>
            <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {conflicts.length > 0
                ? `${conflicts.length} venue clash detected`
                : 'All venues conflict-free'}
            </p>
          </div>

          <div className="rounded-2xl p-5 surface-card">
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Total Budget (INR)</span>
              <IndianRupee className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
            </div>
            <p
              className="mt-3 text-3xl font-semibold font-mono tabular-nums tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {formatInr(kpis.totalBudget)}
            </p>
            <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              Across {events.length} scheduled events
            </p>
          </div>

          <div className="rounded-2xl p-5 surface-card">
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Registered Students</span>
              <Users className="w-4 h-4" style={{ color: 'var(--ok-accent)' }} />
            </div>
            <p
              className="mt-3 text-3xl font-semibold font-mono tabular-nums tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {kpis.totalRegistered.toLocaleString('en-IN')}
            </p>
            <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span
                className="font-mono tabular-nums font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                {kpis.totalExpected > 0
                  ? `${Math.round((kpis.totalRegistered / kpis.totalExpected) * 100)}%`
                  : '0%'}
              </span>{' '}
              of {kpis.totalExpected.toLocaleString('en-IN')} capacity
            </p>
          </div>

          <div className="rounded-2xl p-5 surface-card">
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
              <span>Pending Approvals</span>
              <Clock className="w-4 h-4" style={{ color: 'var(--alert-accent)' }} />
            </div>
            <p
              className="mt-3 text-3xl font-semibold font-mono tabular-nums tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {kpis.pendingCount}
            </p>
            <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {kpis.pendingCount === 0
                ? 'All proposals cleared'
                : 'Awaiting HOD / Dean sign-off'}
            </p>
          </div>
        </section>
      )}

      {/* Amber-Orange Venue Conflict Alert (Teacher/Admin ONLY) */}
      {isAdmin && conflicts.length > 0 && (
        <section className="space-y-3" aria-label="Venue conflict alerts">
          {conflicts.map((conflict) => (
            <div
              key={conflict.id}
              className="rounded-2xl border p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              style={{
                backgroundColor: 'var(--alert-bg)',
                borderColor: 'var(--alert-border)',
              }}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--alert-border)',
                  }}
                >
                  <AlertTriangle
                    className="w-4.5 h-4.5"
                    style={{ color: 'var(--alert-accent)' }}
                  />
                </span>
                <div className="min-w-0">
                  <h2
                    className="text-[15px] font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Venue Conflict Detected · {conflict.venue}
                  </h2>
                  <p className="text-sm mt-1" style={{ color: 'var(--alert-text)' }}>
                    <strong>{conflict.eventA.name}</strong> overlaps with{' '}
                    <strong>{conflict.eventB.name}</strong> on {formatDateShort(conflict.date)} (
                    {formatTime12h(conflict.overlapStart)}–{formatTime12h(conflict.overlapEnd)}).
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectEvent(conflict.eventB.id)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-full text-white whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--alert-solid)' }}
              >
                <span>Resolve Conflict</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </section>
      )}

      {/* Minimal Clickable Event Names List ONLY */}
      <section aria-label="Events list">
        {visibleEvents.length === 0 ? (
          <div className="rounded-2xl p-12 text-center surface-card">
            <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              No approved events scheduled yet.
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={onAddEventClick}
                className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold rounded-full cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Event</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleEvents.map((evt) => {
              const isRegistered = registeredEventIds.has(evt.id);
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => onSelectEvent(evt.id)}
                  className="group w-full flex items-center justify-between gap-4 px-6 py-5 rounded-2xl text-left surface-card transition-all hover:-translate-y-[1px] cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className="text-base sm:text-lg font-semibold tracking-tight truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {evt.name}
                    </span>
                    {isRegistered && (
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0"
                        style={{
                          backgroundColor: 'var(--ok-bg)',
                          borderColor: 'var(--ok-border)',
                          color: 'var(--ok-text)',
                        }}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Registered
                      </span>
                    )}
                  </span>
                  <ArrowRight
                    className="w-5 h-5 shrink-0 opacity-40 group-hover:opacity-100 group-hover:translate-x-1 transition-all"
                    style={{ color: 'var(--accent-primary)' }}
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
