import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type {
  CampusEvent,
  CampusVenue,
  StudentRegistration,
  VenueConflict,
} from '../types';
import { detectVenueConflicts, formatDateShort, formatTime12h } from '../lib/conflictDetector';

interface VenuesDirectoryProps {
  events: CampusEvent[];
  venues: CampusVenue[];
  conflicts?: VenueConflict[];
  studentRegistrations: StudentRegistration[];
  isAdmin: boolean;
  onSelectEvent: (eventId: string) => void;
  onInspectConflicts: () => void;
  onOpenCrisisForEvent: () => void;
}

export function VenuesDirectory({
  events,
  venues,
  studentRegistrations,
  isAdmin,
  onSelectEvent,
  onInspectConflicts,
  onOpenCrisisForEvent,
}: VenuesDirectoryProps) {
  const registeredCards = useMemo(() => {
    if (studentRegistrations.length === 0) return [];
    const eventMap = new Map<string, CampusEvent>();
    events.forEach((evt) => eventMap.set(evt.id, evt));
    return studentRegistrations
      .map((reg) => {
        const evt = eventMap.get(reg.eventId);
        if (!evt) return null;
        return { registration: reg, event: evt };
      })
      .filter((item): item is { registration: StudentRegistration; event: CampusEvent } =>
        Boolean(item)
      )
      .sort((a, b) => a.event.date.localeCompare(b.event.date));
  }, [events, studentRegistrations]);

  const venueStats = useMemo(() => {
    const visibleEvents = isAdmin ? events : events.filter((e) => e.status === 'Approved');
    const liveConflicts = detectVenueConflicts(visibleEvents);

    const conflictsByVenue = new Map<string, VenueConflict[]>();
    liveConflicts.forEach((c) => {
      const key = c.venue.trim().toLowerCase();
      const list = conflictsByVenue.get(key) ?? [];
      list.push(c);
      conflictsByVenue.set(key, list);
    });

    return venues.map((venue) => {
      const venueKey = venue.name.trim().toLowerCase();
      const bookings = visibleEvents
        .filter((e) => e.venue.trim().toLowerCase() === venueKey)
        .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime));
      const venueConflicts = conflictsByVenue.get(venueKey) ?? [];
      const clashingEventIds = new Set<string>();
      venueConflicts.forEach((c) => {
        clashingEventIds.add(c.eventA.id);
        clashingEventIds.add(c.eventB.id);
      });
      const status: 'clash' | 'booked' | 'available' =
        venueConflicts.length > 0 ? 'clash' : bookings.length > 0 ? 'booked' : 'available';

      return {
        ...venue,
        bookings,
        venueConflicts,
        clashingEventIds,
        status,
        hasConflict: status === 'clash',
      };
    });
  }, [events, venues, isAdmin]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1
            className="font-display-serif text-2xl sm:text-3xl font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Campus Venues &amp; Availability
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            {isAdmin
              ? `Live bookings across ${venues.length} university spaces with instant conflict visibility.`
              : `Browse ${venues.length} campus halls and labs to see where scheduled events are taking place.`}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenCrisisForEvent}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--alert-bg)',
              borderColor: 'var(--alert-border)',
              color: 'var(--alert-text)',
            }}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Open Backup / Crisis Mode</span>
          </button>
        )}
      </div>

      {/* Highlighted Section at the VERY TOP for Students with Registered Event(s) */}
      {!isAdmin && registeredCards.length > 0 && (
        <section
          aria-label="Your Registered Venues"
          className="rounded-2xl border-2 p-5 sm:p-6 space-y-4"
          style={{
            backgroundColor: 'var(--ok-bg)',
            borderColor: 'var(--accent-primary)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] border mb-1.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--ok-border)',
                  color: 'var(--ok-text)',
                }}
              >
                <CheckCircle2 className="w-3 h-3" />
                Confirmed Booking
              </span>
              <h2
                className="font-display-serif text-xl sm:text-2xl font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Your Registered Venue(s)
              </h2>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {registeredCards.length} registered {registeredCards.length === 1 ? 'event' : 'events'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {registeredCards.map(({ registration, event }) => {
              const isTeam = registration.mode === 'team' && Boolean(registration.teamName);
              return (
                <button
                  key={registration.id}
                  type="button"
                  onClick={() => onSelectEvent(event.id)}
                  className="group w-full text-left rounded-xl p-4 sm:p-5 border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--ok-border)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {isTeam ? 'Confirmed for Your Team' : 'Your Venue'}
                      </span>
                      <p
                        className="text-base font-semibold truncate"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {event.name}
                      </p>
                      {isTeam && (
                        <p className="text-xs font-medium" style={{ color: 'var(--accent-primary)' }}>
                          Team: <strong>{registration.teamName}</strong>
                          {registration.teamMembers && registration.teamMembers.length > 0
                            ? ` (${registration.teamMembers.length + 1} members)`
                            : ''}
                        </p>
                      )}
                      <div
                        className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--text-primary)' }}>
                          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                          {event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                          {formatDateShort(event.date)} · {formatTime12h(event.startTime)}–{formatTime12h(event.endTime)}
                        </span>
                      </div>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 shrink-0 mt-1 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all"
                      style={{ color: 'var(--accent-primary)' }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* All Campus Venues Section */}
      <section className="space-y-4">
        {!isAdmin && registeredCards.length > 0 && (
          <h2
            className="font-display-serif text-xl font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            All Campus Venues
          </h2>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {venueStats.map((venue) => (
            <div
              key={venue.id}
              className="rounded-2xl p-5 flex flex-col justify-between gap-4 surface-card"
              style={
                venue.status === 'clash'
                  ? { borderColor: 'var(--alert-border)' }
                  : undefined
              }
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3
                      className="text-base font-semibold flex items-center gap-1.5"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      <span>{venue.name}</span>
                    </h3>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      {venue.type} · {venue.capacity}
                    </p>
                  </div>

                  {venue.status === 'clash' ? (
                    <button
                      type="button"
                      onClick={onInspectConflicts}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--alert-bg)',
                        borderColor: 'var(--alert-border)',
                        color: 'var(--alert-text)',
                      }}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      Clash
                    </button>
                  ) : venue.status === 'booked' ? (
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: 'var(--ok-bg)',
                        borderColor: 'var(--ok-border)',
                        color: 'var(--ok-text)',
                      }}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Booked
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-surface-alt)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Available
                    </span>
                  )}
                </div>

                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {venue.facilities}
                </p>

                {venue.venueConflicts.length > 0 && (
                  <div
                    className="rounded-xl border p-2.5 space-y-1 text-[11.5px]"
                    style={{
                      backgroundColor: 'var(--alert-bg)',
                      borderColor: 'var(--alert-border)',
                      color: 'var(--alert-text)',
                    }}
                  >
                    {venue.venueConflicts.map((conflict) => (
                      <p key={conflict.id} className="leading-snug">
                        <strong>Time overlap:</strong> {conflict.eventA.name} &amp; {conflict.eventB.name}{' '}
                        <span className="font-mono tabular-nums">
                          ({formatDateShort(conflict.date)}, {formatTime12h(conflict.overlapStart)}–{formatTime12h(conflict.overlapEnd)})
                        </span>
                      </p>
                    ))}
                  </div>
                )}

                {venue.bookings.length > 0 ? (
                  <div
                    className="pt-3 border-t space-y-2.5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    {venue.bookings.map((evt) => {
                      const isClashing = venue.clashingEventIds.has(evt.id);
                      return (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() => onSelectEvent(evt.id)}
                          className="w-full text-left rounded-xl p-3 text-xs border transition-colors hover:opacity-90 cursor-pointer"
                          style={
                            isClashing
                              ? {
                                  backgroundColor: 'var(--alert-bg)',
                                  borderColor: 'var(--alert-border)',
                                }
                              : {
                                  backgroundColor: 'var(--bg-surface-alt)',
                                  borderColor: 'var(--border-subtle)',
                                }
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {evt.name}
                            </p>
                            {isClashing && (
                              <span
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--alert-border)',
                                  color: 'var(--alert-text)',
                                }}
                              >
                                <AlertTriangle className="w-2.5 h-2.5" />
                                Clash
                              </span>
                            )}
                          </div>
                          <p
                            className="font-mono tabular-nums mt-0.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {formatDateShort(evt.date)} · {formatTime12h(evt.startTime)}–
                            {formatTime12h(evt.endTime)}
                          </p>
                          <p className="mt-1 inline-flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                            <Users className="w-3 h-3" />
                            <span className="font-mono tabular-nums">
                              {evt.registeredStudents}/{evt.expectedStudents}
                            </span>
                          </p>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p
                    className="pt-3 border-t text-xs"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {isAdmin
                      ? 'No overlapping bookings scheduled yet. Available for re-routing.'
                      : 'No events scheduled at this venue yet.'}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
