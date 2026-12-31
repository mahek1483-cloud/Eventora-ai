import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import type {
  CampusEvent,
  CampusVenue,
  EventStatus,
  EventType,
  SlotSuggestion,
  StudentRegistration,
  VenueConflict,
} from '../types';
import {
  formatDateShort,
  formatInr,
  formatTime12h,
} from '../lib/conflictDetector';
import { STUDENT_NEEDS_OPTIONS } from '../data/seedRegistrations';
import { COLLEGE_DEPARTMENTS } from '../data/campusOptions';
import { EventNameAutocomplete } from './EventNameAutocomplete';

interface AdminPanelProps {
  isAdmin: boolean;
  events: CampusEvent[];
  venues: CampusVenue[];
  conflicts: VenueConflict[];
  registrations: StudentRegistration[];
  onOpenAdminLogin: () => void;
  onAddEvent: (event: CampusEvent) => void;
  onAddVenue: (venue: CampusVenue) => void;
  onEditEvent: (event: CampusEvent) => void;
  onToggleStatus: (eventId: string) => void;
  onDeleteEvent: (eventId: string) => void;
  onApplySlot: (
    eventId: string,
    venue: string,
    date: string,
    startTime: string,
    endTime: string
  ) => void;
  onSelectEvent: (eventId: string) => void;
  onOpenUpdates: () => void;
  onNotify: (title: string, type: 'success' | 'error' | 'info') => void;
}

type AdminTab = 'manage' | 'add' | 'venues' | 'conflicts' | 'registrations';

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

function sanitizeDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function AdminPanel({
  isAdmin,
  events,
  venues,
  conflicts,
  registrations,
  onOpenAdminLogin,
  onAddEvent,
  onAddVenue,
  onEditEvent,
  onToggleStatus,
  onDeleteEvent,
  onApplySlot,
  onSelectEvent,
  onOpenUpdates,
  onNotify,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('manage');
  const [loadingConflictId, setLoadingConflictId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Record<string, SlotSuggestion>>({});

  // Manual Clash Edit state
  const [editingConflict, setEditingConflict] = useState<VenueConflict | null>(null);
  const [clashEventId, setClashEventId] = useState('');
  const [clashVenue, setClashVenue] = useState('');
  const [clashDate, setClashDate] = useState('');
  const [clashStart, setClashStart] = useState('');
  const [clashEnd, setClashEnd] = useState('');
  const [clashError, setClashError] = useState('');

  // Inline Add New Venue Form state
  const [newVenueName, setNewVenueName] = useState('');
  const [newVenueType, setNewVenueType] = useState('Seminar Hall');
  const [newVenueCapacity, setNewVenueCapacity] = useState('120 seats');
  const [newVenueFacilities, setNewVenueFacilities] = useState('Projector · AC · Wi-Fi');
  const [venueError, setVenueError] = useState('');

  // Inline Add New Event Form state
  const firstVenue = venues[0]?.name ?? 'Main Auditorium';
  const [name, setName] = useState('');
  const [type, setType] = useState<EventType>('Workshop');
  const [club, setClub] = useState<string>(COLLEGE_DEPARTMENTS[0]);
  const [date, setDate] = useState('2026-03-08');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('13:00');
  const [venue, setVenue] = useState<string>(firstVenue);
  const [expectedStudents, setExpectedStudents] = useState('150');
  const [budgetInr, setBudgetInr] = useState('45000');
  const [registrationFee, setRegistrationFee] = useState('Free');
  const [status, setStatus] = useState<EventStatus>('Approved');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const eventLookup = useMemo(() => {
    const map = new Map<string, CampusEvent>();
    events.forEach((evt) => map.set(evt.id, evt));
    return map;
  }, [events]);

  const totalBudget = useMemo(
    () => events.reduce((sum, evt) => sum + evt.budgetInr, 0),
    [events]
  );

  const needsSummary = useMemo(() => {
    const counts: Record<string, number> = {};
    STUDENT_NEEDS_OPTIONS.forEach((n) => {
      counts[n] = 0;
    });
    registrations.forEach((reg) => {
      reg.needs.forEach((need) => {
        counts[need] = (counts[need] ?? 0) + 1;
      });
    });
    return counts;
  }, [registrations]);

  const sortedEvents = useMemo(
    () =>
      [...events].sort(
        (a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
      ),
    [events]
  );

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl p-8 text-center surface-card space-y-5">
        <div
          className="w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent-border)',
          }}
        >
          <Lock className="w-6 h-6" style={{ color: 'var(--accent-primary)' }} />
        </div>
        <div className="space-y-2">
          <h1
            className="font-display-serif text-2xl font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Teacher / Admin Access Required
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            The Admin Panel is restricted to faculty coordinators. Please log in with a Teacher /
            Admin account to add, edit, approve events, resolve venue clashes, or inspect student
            registrations.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAdminLogin}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--nav-btn-active-bg)',
            color: 'var(--nav-btn-active-text)',
          }}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Teacher / Admin Login</span>
        </button>
      </div>
    );
  }

  const handleInlineAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter or select an event name.');
      return;
    }
    if (!date) {
      setFormError('Please pick a date.');
      return;
    }
    if (startTime >= endTime) {
      setFormError('End time must be after start time.');
      return;
    }
    const parsedStudents = Number(expectedStudents);
    const parsedBudget = Number(budgetInr);
    if (!Number.isFinite(parsedStudents) || parsedStudents < 1) {
      setFormError('Please enter a valid seat capacity.');
      return;
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      setFormError('Please enter a valid budget.');
      return;
    }

    setFormError('');
    const newEvent: CampusEvent = {
      id: `evt-${Date.now()}`,
      name: name.trim(),
      type,
      club: club.trim() || 'Student Council',
      date,
      startTime,
      endTime,
      venue,
      expectedStudents: Math.round(parsedStudents),
      registeredStudents: 0,
      budgetInr: Math.round(parsedBudget),
      registrationFee: registrationFee.trim() || 'Free',
      status,
      notes: notes.trim() || `${type} organized by ${club.trim() || 'Faculty Coordinator'}.`,
    };

    onAddEvent(newEvent);
    setName('');
    setNotes('');
    setActiveTab('manage');
  };

  const handleSuggestSlot = async (conflict: VenueConflict) => {
    setLoadingConflictId(conflict.id);
    try {
      const response = await fetch('/api/ai/suggest-slot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conflict: {
            venue: conflict.venue,
            date: conflict.date,
            overlapStart: conflict.overlapStart,
            overlapEnd: conflict.overlapEnd,
            overlapMinutes: conflict.overlapMinutes,
            eventA: {
              id: conflict.eventA.id,
              name: conflict.eventA.name,
              type: conflict.eventA.type,
              status: conflict.eventA.status,
              date: conflict.eventA.date,
              startTime: conflict.eventA.startTime,
              endTime: conflict.eventA.endTime,
              venue: conflict.eventA.venue,
              expectedStudents: conflict.eventA.expectedStudents,
            },
            eventB: {
              id: conflict.eventB.id,
              name: conflict.eventB.name,
              type: conflict.eventB.type,
              status: conflict.eventB.status,
              date: conflict.eventB.date,
              startTime: conflict.eventB.startTime,
              endTime: conflict.eventB.endTime,
              venue: conflict.eventB.venue,
              expectedStudents: conflict.eventB.expectedStudents,
            },
          },
          allEvents: events.map((e) => ({
            id: e.id,
            name: e.name,
            venue: e.venue,
            date: e.date,
            startTime: e.startTime,
            endTime: e.endTime,
          })),
          venues: venues.map((v) => v.name),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate slot suggestion.');
      }
      setSuggestions((prev) => ({ ...prev, [conflict.id]: data as SlotSuggestion }));
      onNotify(`Alternate slot ready for ${data.eventNameToMove}`, 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to suggest alternate slot.';
      onNotify(msg, 'error');
    } finally {
      setLoadingConflictId(null);
    }
  };

  const applySuggestion = (
    conflictId: string,
    targetEventId: string,
    newVenue: string,
    newDate: string,
    newStart: string,
    newEnd: string
  ) => {
    onApplySlot(targetEventId, newVenue, newDate, newStart, newEnd);
    setSuggestions((prev) => {
      const next = { ...prev };
      delete next[conflictId];
      return next;
    });
  };

  const openManualClashEditor = (conflict: VenueConflict) => {
    const preferred =
      conflict.eventB.status === 'Pending Approval' ? conflict.eventB : conflict.eventA;
    setEditingConflict(conflict);
    setClashEventId(preferred.id);
    setClashVenue(preferred.venue);
    setClashDate(preferred.date);
    setClashStart(preferred.startTime);
    setClashEnd(preferred.endTime);
    setClashError('');
  };

  const handleSelectClashEvent = (eventId: string) => {
    if (!editingConflict) return;
    const chosen =
      editingConflict.eventA.id === eventId ? editingConflict.eventA : editingConflict.eventB;
    setClashEventId(chosen.id);
    setClashVenue(chosen.venue);
    setClashDate(chosen.date);
    setClashStart(chosen.startTime);
    setClashEnd(chosen.endTime);
    setClashError('');
  };

  const handleSaveManualClash = (e: FormEvent) => {
    e.preventDefault();
    if (!clashEventId || !clashDate || !clashVenue) {
      setClashError('Please choose a venue and date.');
      return;
    }
    if (clashStart >= clashEnd) {
      setClashError('End time must be after start time.');
      return;
    }
    onApplySlot(clashEventId, clashVenue, clashDate, clashStart, clashEnd);
    setEditingConflict(null);
    setClashError('');
  };

  const handleAddVenueSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedName = newVenueName.trim();
    if (!cleanedName) {
      setVenueError('Please enter a venue name.');
      return;
    }
    if (venues.some((v) => v.name.trim().toLowerCase() === cleanedName.toLowerCase())) {
      setVenueError('A venue with this name already exists.');
      return;
    }
    if (!newVenueCapacity.trim()) {
      setVenueError('Please enter the venue capacity.');
      return;
    }

    setVenueError('');
    const created: CampusVenue = {
      id: `venue-${Date.now()}`,
      name: cleanedName,
      type: newVenueType.trim() || 'Campus Space',
      capacity: newVenueCapacity.trim(),
      facilities: newVenueFacilities.trim() || 'Seating & Lighting',
    };
    onAddVenue(created);
    setNewVenueName('');
    setNewVenueCapacity('120 seats');
    setNewVenueFacilities('Projector · AC · Wi-Fi');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.12em] border mb-2"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent-primary)',
            }}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Faculty Control Center
          </span>
          <h1
            className="font-display-serif text-3xl sm:text-4xl font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Admin Panel
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Manage all college events, approvals, venue conflicts, and student registrations in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenUpdates}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <Bell className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
            <span>Notifications</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('add')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-ink)',
            }}
          >
            <Plus className="w-4 h-4" />
            <span>Add New Event</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl p-5 surface-card">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>Total Events</span>
            <Calendar className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <p className="mt-2.5 text-3xl font-semibold font-mono tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {events.length}
          </p>
        </div>

        <div className="rounded-2xl p-5 surface-card">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>Total Budget (INR)</span>
            <IndianRupee className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <p className="mt-2.5 text-3xl font-semibold font-mono tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {formatInr(totalBudget)}
          </p>
        </div>

        <div className="rounded-2xl p-5 surface-card">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>Student Registrations</span>
            <Users className="w-4 h-4" style={{ color: 'var(--ok-accent)' }} />
          </div>
          <p className="mt-2.5 text-3xl font-semibold font-mono tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {registrations.length}
          </p>
        </div>

        <div className="rounded-2xl p-5 surface-card">
          <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
            <span>Venue Clashes</span>
            <AlertTriangle className="w-4 h-4" style={{ color: 'var(--alert-accent)' }} />
          </div>
          <p className="mt-2.5 text-3xl font-semibold font-mono tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {conflicts.length}
          </p>
        </div>
      </section>

      {/* Admin Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'manage', label: `Manage Events (${events.length})`, icon: ClipboardList },
            { id: 'add', label: 'Add New Event', icon: Plus },
            { id: 'venues', label: `Add / Manage Venues (${venues.length})`, icon: Building2 },
            { id: 'conflicts', label: `Venue Conflicts (${conflicts.length})`, icon: AlertTriangle },
            { id: 'registrations', label: `Student Registrations (${registrations.length})`, icon: Users },
          ] as Array<{ id: AdminTab; label: string; icon: typeof Calendar }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border cursor-pointer transition-colors"
              style={
                active
                  ? {
                      backgroundColor: 'var(--nav-btn-active-bg)',
                      borderColor: 'var(--nav-btn-active-border)',
                      color: 'var(--nav-btn-active-text)',
                    }
                  : {
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Manage & Edit All Events */}
      {activeTab === 'manage' && (
        <section className="rounded-2xl overflow-hidden surface-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className="border-b text-[11px] font-bold uppercase tracking-[0.1em]"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="py-3.5 px-4">Event</th>
                  <th className="py-3.5 px-4">Date &amp; Time</th>
                  <th className="py-3.5 px-4">Venue</th>
                  <th className="py-3.5 px-4">Budget</th>
                  <th className="py-3.5 px-4">Seats</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {sortedEvents.map((evt) => (
                  <tr
                    key={evt.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectEvent(evt.id)}
                        className="text-sm font-semibold hover:underline underline-offset-2 text-left cursor-pointer"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {evt.name}
                      </button>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {evt.type} · {evt.club}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      <div>{formatDateShort(evt.date)}</div>
                      <div style={{ color: 'var(--text-muted)' }}>
                        {formatTime12h(evt.startTime)}–{formatTime12h(evt.endTime)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                      {evt.venue}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono tabular-nums font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {formatInr(evt.budgetInr)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                      {evt.registeredStudents}/{evt.expectedStudents}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {evt.status === 'Approved' ? (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                          style={{
                            backgroundColor: 'var(--ok-bg)',
                            borderColor: 'var(--ok-border)',
                            color: 'var(--ok-text)',
                          }}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Approved
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                          style={{
                            backgroundColor: 'var(--alert-bg)',
                            borderColor: 'var(--alert-border)',
                            color: 'var(--alert-text)',
                          }}
                        >
                          <Clock className="w-3 h-3" />
                          {evt.status}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditEvent(evt)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-surface-alt)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleStatus(evt.id)}
                          className="px-2.5 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer"
                          style={
                            evt.status === 'Approved'
                              ? {
                                  backgroundColor: 'var(--alert-bg)',
                                  borderColor: 'var(--alert-border)',
                                  color: 'var(--alert-text)',
                                }
                              : {
                                  backgroundColor: 'var(--ok-bg)',
                                  borderColor: 'var(--ok-border)',
                                  color: 'var(--ok-text)',
                                }
                          }
                        >
                          {evt.status === 'Approved' ? 'Set Pending' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(evt.id)}
                          className="p-1.5 rounded-full border cursor-pointer"
                          style={{
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--text-muted)',
                          }}
                          title={`Delete ${evt.name}`}
                          aria-label={`Delete ${evt.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: Add New Event Inline Form */}
      {activeTab === 'add' && (
        <form onSubmit={handleInlineAddSubmit} noValidate className="rounded-2xl p-6 sm:p-7 surface-card space-y-5 max-w-4xl">
          <div>
            <h2 className="font-display-serif text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              Add New College Event
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              New events immediately appear on the Events page, Venues page, and live KPI cards.
            </p>
          </div>

          {formError && (
            <div
              className="px-3.5 py-2.5 rounded-xl border text-xs font-medium"
              style={{
                backgroundColor: 'var(--alert-bg)',
                borderColor: 'var(--alert-border)',
                color: 'var(--alert-text)',
              }}
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Event Name
              </label>
              <EventNameAutocomplete
                value={name}
                onChange={setName}
                onSelectSuggestion={(opt) => setType(opt.type)}
                placeholder="Type or select an event name..."
                className="px-3.5 py-2.5 rounded-xl text-sm surface-input"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Department / Club
              </label>
              <select
                value={club}
                onChange={(e) => setClub(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input cursor-pointer"
              >
                {COLLEGE_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Category
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as EventType)}
                className="w-full px-3 py-2.5 rounded-xl text-sm surface-input cursor-pointer"
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm font-mono surface-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm font-mono surface-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm font-mono surface-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Venue
              </label>
              <select
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl text-sm surface-input cursor-pointer"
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
                Budget (INR ₹)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={budgetInr}
                onChange={(e) => setBudgetInr(sanitizeDigits(e.target.value))}
                placeholder="45000"
                className="w-full px-3 py-2.5 rounded-xl text-sm font-mono tabular-nums surface-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Seat Capacity
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={expectedStudents}
                onChange={(e) => setExpectedStudents(sanitizeDigits(e.target.value))}
                placeholder="150"
                className="w-full px-3 py-2.5 rounded-xl text-sm font-mono tabular-nums surface-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Approval Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                className="w-full px-3 py-2.5 rounded-xl text-sm surface-input cursor-pointer"
              >
                <option value="Approved">Approved</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Entry Fee
              </label>
              <input
                type="text"
                value={registrationFee}
                onChange={(e) => setRegistrationFee(e.target.value)}
                placeholder="Free / ₹100"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Description
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Brief agenda, guest speakers, or setup instructions..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveTab('manage')}
              className="px-4 py-2 rounded-full text-xs font-medium border cursor-pointer"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-ink)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Publish Event</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB: Add New Venue */}
      {activeTab === 'venues' && (
        <section className="space-y-6">
          <form
            onSubmit={handleAddVenueSubmit}
            noValidate
            className="rounded-2xl p-6 sm:p-7 surface-card space-y-4 max-w-3xl"
          >
            <div>
              <h2
                className="font-display-serif text-xl font-semibold flex items-center gap-2"
                style={{ color: 'var(--text-primary)' }}
              >
                <Building2 className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                <span>Add New Venue</span>
              </h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                New halls and labs immediately appear on the Venues page and inside every event venue dropdown.
              </p>
            </div>

            {venueError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl border text-xs font-medium"
                style={{
                  backgroundColor: 'var(--alert-bg)',
                  borderColor: 'var(--alert-border)',
                  color: 'var(--alert-text)',
                }}
              >
                {venueError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Venue Name *
                </label>
                <input
                  type="text"
                  value={newVenueName}
                  onChange={(e) => {
                    setNewVenueName(e.target.value);
                    if (venueError) setVenueError('');
                  }}
                  placeholder="e.g., AI Innovation Lab 3"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Venue Type
                </label>
                <input
                  type="text"
                  value={newVenueType}
                  onChange={(e) => setNewVenueType(e.target.value)}
                  placeholder="e.g., Seminar Hall, Lab, Outdoor"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Capacity *
                </label>
                <input
                  type="text"
                  value={newVenueCapacity}
                  onChange={(e) => {
                    setNewVenueCapacity(e.target.value);
                    if (venueError) setVenueError('');
                  }}
                  placeholder="e.g., 120 seats"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Facilities
                </label>
                <input
                  type="text"
                  value={newVenueFacilities}
                  onChange={(e) => setNewVenueFacilities(e.target.value)}
                  placeholder="e.g., Projector · AC · Wi-Fi"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Venue</span>
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {venues.map((v) => {
              const count = events.filter(
                (evt) => evt.venue.trim().toLowerCase() === v.name.trim().toLowerCase()
              ).length;
              return (
                <div key={v.id} className="rounded-xl p-4 surface-card space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                      <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      {v.name}
                    </p>
                    <span className="text-[11px] font-mono tabular-nums shrink-0" style={{ color: 'var(--text-muted)' }}>
                      {count} {count === 1 ? 'event' : 'events'}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {v.type} · {v.capacity}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {v.facilities}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: Resolve Venue Conflicts (AI Suggest OR Manual Edit) */}
      {activeTab === 'conflicts' && (
        <section className="space-y-4">
          {conflicts.length === 0 ? (
            <div className="rounded-2xl p-10 text-center surface-card">
              <CheckCircle2 className="w-10 h-10 mx-auto" style={{ color: 'var(--ok-accent)' }} />
              <p className="mt-3 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Zero Venue Conflicts Detected
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                All scheduled events across {venues.length} campus venues are conflict-free.
              </p>
            </div>
          ) : (
            conflicts.map((conflict) => {
              const suggestion = suggestions[conflict.id];
              const isLoading = loadingConflictId === conflict.id;
              return (
                <div
                  key={conflict.id}
                  className="rounded-2xl border p-6 space-y-4"
                  style={{
                    backgroundColor: 'var(--alert-bg)',
                    borderColor: 'var(--alert-border)',
                  }}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {conflict.venue} · {formatDateShort(conflict.date)}
                      </h3>
                      <p className="text-sm" style={{ color: 'var(--alert-text)' }}>
                        <strong>{conflict.eventA.name}</strong> clashes with{' '}
                        <strong>{conflict.eventB.name}</strong> ({formatTime12h(conflict.overlapStart)}–
                        {formatTime12h(conflict.overlapEnd)}).
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openManualClashEditor(conflict)}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                        <span>Edit Clash Manually</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSuggestSlot(conflict)}
                        disabled={isLoading}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-white disabled:opacity-60 whitespace-nowrap cursor-pointer"
                        style={{ backgroundColor: 'var(--alert-solid)' }}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Finding Slot...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>AI Suggest Alternate Slot</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {suggestion && (
                    <div
                      className="rounded-xl p-4 border flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div>
                        <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                          Recommended Fix
                        </p>
                        <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                          Move “{suggestion.eventNameToMove}” to {suggestion.recommendedVenue}
                        </p>
                        <p className="text-xs font-mono tabular-nums mt-0.5" style={{ color: 'var(--text-muted)' }}>
                          {formatDateShort(suggestion.recommendedDate)} ·{' '}
                          {formatTime12h(suggestion.recommendedStartTime)}–
                          {formatTime12h(suggestion.recommendedEndTime)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          applySuggestion(
                            conflict.id,
                            suggestion.eventIdToMove,
                            suggestion.recommendedVenue,
                            suggestion.recommendedDate,
                            suggestion.recommendedStartTime,
                            suggestion.recommendedEndTime
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap"
                        style={{
                          backgroundColor: 'var(--accent-primary)',
                          color: 'var(--accent-primary-ink)',
                        }}
                      >
                        <span>Apply Slot</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      )}

      {/* TAB 4: Student Registrations & Needs */}
      {activeTab === 'registrations' && (
        <section className="space-y-4">
          {/* Quick Needs Totals */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {STUDENT_NEEDS_OPTIONS.map((need) => (
              <div key={need} className="rounded-xl p-4 surface-card">
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {need}
                </p>
                <p
                  className="text-2xl font-mono tabular-nums font-semibold mt-1"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {needsSummary[need] ?? 0}
                </p>
              </div>
            ))}
          </div>

          {registrations.length === 0 ? (
            <div className="rounded-2xl p-10 text-center surface-card">
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                No student registrations recorded yet.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl overflow-hidden surface-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="border-b text-[11px] font-bold uppercase tracking-[0.1em]"
                      style={{
                        backgroundColor: 'var(--bg-surface-alt)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <th className="py-3.5 px-4">Student / Team</th>
                      <th className="py-3.5 px-4">Registered Event</th>
                      <th className="py-3.5 px-4">Selected Needs</th>
                      <th className="py-3.5 px-4">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                    {registrations.map((reg) => {
                      const evt = eventLookup.get(reg.eventId);
                      const isTeam = reg.mode === 'team' && Boolean(reg.teamName);
                      return (
                        <tr
                          key={reg.id}
                          className="border-b last:border-b-0 align-top"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <td className="py-3.5 px-4 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                                style={
                                  isTeam
                                    ? {
                                        backgroundColor: 'var(--accent-soft)',
                                        borderColor: 'var(--accent-border)',
                                        color: 'var(--accent-primary)',
                                      }
                                    : {
                                        backgroundColor: 'var(--bg-surface-alt)',
                                        borderColor: 'var(--border-subtle)',
                                        color: 'var(--text-secondary)',
                                      }
                                }
                              >
                                {isTeam ? <Users className="w-2.5 h-2.5" /> : <User className="w-2.5 h-2.5" />}
                                {isTeam ? `Team: ${reg.teamName}` : 'Individual'}
                              </span>
                            </div>
                            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {isTeam ? `Leader: ${reg.teamLeader || reg.studentName}` : reg.studentName}
                            </p>
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              {reg.department} · {reg.studentEmail}
                            </p>
                            {isTeam && reg.teamMembers && reg.teamMembers.length > 0 && (
                              <p className="text-[11px] pt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                <strong>Members:</strong>{' '}
                                {reg.teamMembers
                                  .map((m) => (m.rollNo ? `${m.name} (${m.rollNo})` : m.name))
                                  .join(', ')}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {evt ? (
                              <button
                                type="button"
                                onClick={() => onSelectEvent(evt.id)}
                                className="text-xs font-semibold hover:underline underline-offset-2 text-left cursor-pointer"
                                style={{ color: 'var(--accent-primary)' }}
                              >
                                {evt.name}
                              </button>
                            ) : (
                              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                Event removed
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              {reg.needs.length > 0 ? (
                                reg.needs.map((need) => (
                                  <span
                                    key={need}
                                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
                                    style={{
                                      backgroundColor: 'var(--accent-soft)',
                                      borderColor: 'var(--accent-border)',
                                      color: 'var(--accent-primary)',
                                    }}
                                  >
                                    {need}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                  General seat
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                            {reg.note || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Quick Edit Clash Manually Modal */}
      {editingConflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setEditingConflict(null)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Edit Clash Manually"
            className="relative w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div
              className="flex items-center justify-between px-6 py-4 border-b"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div>
                <h2
                  className="font-display-serif text-lg font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Edit Clash Manually
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Move either conflicting event to a different hall, date, or time slot.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingConflict(null)}
                className="p-1.5 rounded-full cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Close clash editor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveManualClash} className="p-6 space-y-4">
              {clashError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl border text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--alert-bg)',
                    borderColor: 'var(--alert-border)',
                    color: 'var(--alert-text)',
                  }}
                >
                  {clashError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Select Event to Reschedule
                </label>
                <select
                  value={clashEventId}
                  onChange={(e) => handleSelectClashEvent(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input cursor-pointer"
                >
                  <option value={editingConflict.eventA.id}>
                    {editingConflict.eventA.name} ({editingConflict.eventA.status})
                  </option>
                  <option value={editingConflict.eventB.id}>
                    {editingConflict.eventB.name} ({editingConflict.eventB.status})
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  New Venue / Hall
                </label>
                <select
                  value={clashVenue}
                  onChange={(e) => setClashVenue(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input cursor-pointer"
                >
                  {venues.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name} ({v.capacity})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={clashDate}
                    onChange={(e) => setClashDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs font-mono surface-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={clashStart}
                    onChange={(e) => setClashStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs font-mono surface-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    End Time
                  </label>
                  <input
                    type="time"
                    value={clashEnd}
                    onChange={(e) => setClashEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs font-mono surface-input"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setEditingConflict(null)}
                  className="px-4 py-2 rounded-full text-xs font-medium border cursor-pointer"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-ink)',
                  }}
                >
                  Save &amp; Resolve Clash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
