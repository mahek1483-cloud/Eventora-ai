import type { CampusEvent, VenueConflict } from '../types';

export const CAMPUS_VENUES = [
  'Main Auditorium',
  'Auditorium Annex',
  'Exhibition Hall',
  'University Sports Ground',
  'CS Lab 1',
  'CS Lab 2',
  'Seminar Hall A',
  'Seminar Hall B',
  'Mini Auditorium',
  'Open Ground',
  'Main Quadrangle',
  'Innovation Hub',
] as const;

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map((part) => Number(part));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function fromMinutes(total: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, total));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(time24: string): string {
  const [hRaw, mRaw] = time24.split(':').map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return time24;
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h}:${String(mRaw).padStart(2, '0')} ${period}`;
}

export function formatDateShort(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function detectVenueConflicts(events: CampusEvent[]): VenueConflict[] {
  const conflicts: VenueConflict[] = [];

  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i];
      const b = events[j];

      const sameVenue = a.venue.trim().toLowerCase() === b.venue.trim().toLowerCase();
      const sameDate = a.date.trim() === b.date.trim();
      if (!sameVenue || !sameDate) continue;

      const startA = toMinutes(a.startTime.trim());
      const endA = toMinutes(a.endTime.trim());
      const startB = toMinutes(b.startTime.trim());
      const endB = toMinutes(b.endTime.trim());

      const overlapStart = Math.max(startA, startB);
      const overlapEnd = Math.min(endA, endB);

      if (overlapStart < overlapEnd) {
        conflicts.push({
          id: `${a.id}__${b.id}`,
          venue: a.venue,
          date: a.date,
          overlapStart: fromMinutes(overlapStart),
          overlapEnd: fromMinutes(overlapEnd),
          overlapMinutes: overlapEnd - overlapStart,
          eventA: a,
          eventB: b,
        });
      }
    }
  }

  return conflicts;
}
