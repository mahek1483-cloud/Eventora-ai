import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CampusEvent, CampusVenue, EventStatus, EventType } from '../types';
import { COLLEGE_DEPARTMENTS } from '../data/campusOptions';
import { EventNameAutocomplete } from './EventNameAutocomplete';

interface AddEventModalProps {
  open: boolean;
  editingEvent?: CampusEvent | null;
  venues: CampusVenue[];
  onClose: () => void;
  onAdd: (event: CampusEvent) => void;
  onUpdate?: (event: CampusEvent) => void;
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

function sanitizeDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function AddEventModal({
  open,
  editingEvent,
  venues,
  onClose,
  onAdd,
  onUpdate,
}: AddEventModalProps) {
  const isEditing = Boolean(editingEvent);
  const firstVenue = venues[0]?.name ?? 'Main Auditorium';

  const [name, setName] = useState('');
  const [type, setType] = useState<EventType>('Workshop');
  const [club, setClub] = useState<string>(COLLEGE_DEPARTMENTS[0]);
  const [date, setDate] = useState('2026-03-05');
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('16:30');
  const [venue, setVenue] = useState<string>(firstVenue);
  const [expectedStudents, setExpectedStudents] = useState('120');
  const [budgetInr, setBudgetInr] = useState('35000');
  const [registrationFee, setRegistrationFee] = useState('Free');
  const [status, setStatus] = useState<EventStatus>('Pending Approval');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingEvent) {
      setName(editingEvent.name);
      setType(editingEvent.type);
      setClub(editingEvent.club);
      setDate(editingEvent.date);
      setStartTime(editingEvent.startTime);
      setEndTime(editingEvent.endTime);
      setVenue(editingEvent.venue);
      setExpectedStudents(String(editingEvent.expectedStudents));
      setBudgetInr(String(editingEvent.budgetInr));
      setRegistrationFee(editingEvent.registrationFee);
      setStatus(editingEvent.status);
      setNotes(editingEvent.notes);
    } else {
      setName('');
      setType('Workshop');
      setClub(COLLEGE_DEPARTMENTS[0]);
      setDate('2026-03-05');
      setStartTime('14:00');
      setEndTime('16:30');
      setVenue(firstVenue);
      setExpectedStudents('120');
      setBudgetInr('35000');
      setRegistrationFee('Free');
      setStatus('Pending Approval');
      setNotes('');
    }
  }, [open, editingEvent, firstVenue]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter or select an event name.');
      return;
    }
    if (!date) {
      setError('Please pick a date.');
      return;
    }
    if (startTime >= endTime) {
      setError('End time must be after start time.');
      return;
    }

    const parsedStudents = Number(expectedStudents);
    const parsedBudget = Number(budgetInr);

    if (!Number.isFinite(parsedStudents) || parsedStudents < 1) {
      setError('Please enter a valid number of expected students.');
      return;
    }
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      setError('Please enter a valid budget amount.');
      return;
    }

    setError('');

    const payload: CampusEvent = {
      id: editingEvent ? editingEvent.id : `evt-${Date.now()}`,
      name: name.trim(),
      type,
      club: club.trim() || 'Student Council',
      date,
      startTime,
      endTime,
      venue,
      expectedStudents: Math.round(parsedStudents),
      registeredStudents: editingEvent ? editingEvent.registeredStudents : 0,
      budgetInr: Math.round(parsedBudget),
      registrationFee: registrationFee.trim() || 'Free',
      status,
      coordinator: editingEvent?.coordinator,
      notes: notes.trim() || `${type} organized by ${club.trim() || 'Student Council'}.`,
    };

    if (editingEvent && onUpdate) {
      onUpdate(payload);
    } else {
      onAdd(payload);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div
          className="flex items-center justify-between px-6 py-4 border-b shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2
              className="font-display-serif text-lg font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {isEditing ? 'Edit College Event' : 'Add College Event'}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {isEditing
                ? 'Changes update Events, Venues, and KPIs immediately.'
                : 'Venue conflict checks run automatically on save and update KPIs immediately.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 overflow-y-auto">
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
              htmlFor="add-event-name"
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Event Name
            </label>
            <EventNameAutocomplete
              id="add-event-name"
              value={name}
              onChange={setName}
              onSelectSuggestion={(opt) => setType(opt.type)}
              placeholder="e.g., RoboWars & Drone Expo"
              className="px-3.5 py-2 rounded-xl text-sm surface-input"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Event Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as EventType)}
                className="w-full px-3.5 py-2 rounded-xl text-sm surface-input cursor-pointer"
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
                Department / Club
              </label>
              <select
                value={club}
                onChange={(e) => setClub(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-sm surface-input cursor-pointer"
              >
                {!COLLEGE_DEPARTMENTS.includes(club as (typeof COLLEGE_DEPARTMENTS)[number]) && club && (
                  <option value={club}>{club}</option>
                )}
                {COLLEGE_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-sm font-mono surface-input"
                required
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
                className="w-full px-3 py-2 rounded-xl text-sm font-mono surface-input"
                required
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
                className="w-full px-3 py-2 rounded-xl text-sm font-mono surface-input"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Venue
              </label>
              <select
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-sm surface-input cursor-pointer"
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
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                className="w-full px-3.5 py-2 rounded-xl text-sm surface-input cursor-pointer"
              >
                <option value="Approved">Approved</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Expected Students
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={expectedStudents}
                onChange={(e) => setExpectedStudents(sanitizeDigits(e.target.value))}
                placeholder="120"
                className="w-full px-3 py-2 rounded-xl text-sm font-mono tabular-nums surface-input"
              />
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
                placeholder="35000"
                className="w-full px-3 py-2 rounded-xl text-sm font-mono tabular-nums surface-input"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Entry Fee
              </label>
              <input
                type="text"
                value={registrationFee}
                onChange={(e) => setRegistrationFee(e.target.value)}
                placeholder="Free / ₹100"
                className="w-full px-3 py-2 rounded-xl text-sm surface-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Details / Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Highlights, AV requirements, or guest details..."
              className="w-full px-3.5 py-2 rounded-xl text-sm surface-input resize-none"
            />
          </div>

          <div
            className="flex items-center justify-end gap-3 pt-3 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-full border cursor-pointer"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold rounded-full cursor-pointer transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-ink)',
              }}
            >
              {isEditing ? 'Save Changes' : 'Save Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
