import { useCallback, useEffect, useMemo, useState } from 'react';
import { GraduationCap, Lock, ShieldCheck } from 'lucide-react';
import type {
  CampusEvent,
  CampusVenue,
  ChangeLogAction,
  ChangeLogEntry,
  CoordinatorUser,
  PlannerPrefill,
  StudentRegistration,
  ThemeMode,
  ToastMessage,
  TopNavTarget,
} from './types';
import { SEED_EVENTS } from './data/seedEvents';
import { SEED_REGISTRATIONS } from './data/seedRegistrations';
import { SEED_CHANGE_LOGS, SEED_VENUES } from './data/campusOptions';
import {
  detectVenueConflicts,
  formatDateShort,
  formatTime12h,
} from './lib/conflictDetector';
import { Navbar } from './components/Navbar';
import { HeroBanner } from './components/HeroBanner';
import { AuthModal } from './components/AuthModal';
import { ToastContainer } from './components/ToastContainer';
import { AddEventModal } from './components/AddEventModal';
import { CampusDashboard } from './components/CampusDashboard';
import { EventDetailPage, type RegistrationPayload } from './components/EventDetailPage';
import { AdminPanel } from './components/AdminPanel';
import { AiFestPlanner } from './components/AiFestPlanner';
import { NoticeStudio } from './components/NoticeStudio';
import { CrisisMode } from './components/CrisisMode';
import { VenuesDirectory } from './components/VenuesDirectory';
import { HelpdeskDrawer } from './components/HelpdeskDrawer';
import { TrackChangesDrawer } from './components/TrackChangesDrawer';

const EVENTS_STORAGE_KEY = 'eventora_ai_events_v3';
const THEME_STORAGE_KEY = 'eventora_ai_theme_v2';
const USER_STORAGE_KEY = 'eventora_ai_user_v1';
const REGISTRATIONS_STORAGE_KEY = 'eventora_ai_registrations_v2';
const VENUES_STORAGE_KEY = 'eventora_ai_venues_v1';
const CHANGELOG_STORAGE_KEY = 'eventora_ai_changelog_v1';

const PUBLIC_FOOTER_LINKS: Array<{ id: TopNavTarget; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'dashboard', label: 'Events' },
  { id: 'venues', label: 'Venues' },
];

const ADMIN_FOOTER_LINKS: Array<{ id: TopNavTarget; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'dashboard', label: 'Events' },
  { id: 'planner', label: 'AI Planner' },
  { id: 'studio', label: 'Content Studio' },
  { id: 'crisis', label: 'Crisis Mode' },
  { id: 'venues', label: 'Venues' },
  { id: 'admin', label: 'Admin Panel' },
];

const ADMIN_ONLY_PAGES: Set<TopNavTarget> = new Set(['planner', 'studio', 'crisis', 'admin']);

interface RouteState {
  page: TopNavTarget;
  eventId: string | null;
}

function parseHashRoute(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned || cleaned === 'home') {
    return { page: 'home', eventId: null };
  }
  if (cleaned === 'events') {
    return { page: 'dashboard', eventId: null };
  }
  if (cleaned.startsWith('events/')) {
    const id = decodeURIComponent(cleaned.slice('events/'.length));
    return { page: 'dashboard', eventId: id || null };
  }
  if (cleaned === 'admin') {
    return { page: 'admin', eventId: null };
  }
  if (cleaned === 'planner') {
    return { page: 'planner', eventId: null };
  }
  if (cleaned === 'studio') {
    return { page: 'studio', eventId: null };
  }
  if (cleaned === 'crisis') {
    return { page: 'crisis', eventId: null };
  }
  if (cleaned === 'venues') {
    return { page: 'venues', eventId: null };
  }
  return { page: 'home', eventId: null };
}

function buildHashRoute(page: TopNavTarget, eventId: string | null): string {
  if (page === 'dashboard') {
    return eventId ? `#events/${encodeURIComponent(eventId)}` : '#events';
  }
  return `#${page}`;
}

function loadInitialEvents(): CampusEvent[] {
  try {
    const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY);
    if (!raw) return SEED_EVENTS;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CampusEvent[];
    }
    return SEED_EVENTS;
  } catch {
    return SEED_EVENTS;
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'ivory' || saved === 'midnight' || saved === 'emerald') {
      return saved;
    }
    return 'midnight';
  } catch {
    return 'midnight';
  }
}

function loadInitialUser(): CoordinatorUser | null {
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CoordinatorUser;
    if (parsed && typeof parsed.email === 'string' && (parsed.roleType === 'admin' || parsed.roleType === 'student')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function loadInitialRegistrations(): StudentRegistration[] {
  try {
    const raw = window.localStorage.getItem(REGISTRATIONS_STORAGE_KEY);
    if (!raw) return SEED_REGISTRATIONS;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed as StudentRegistration[];
    }
    return SEED_REGISTRATIONS;
  } catch {
    return SEED_REGISTRATIONS;
  }
}

function loadInitialVenues(): CampusVenue[] {
  try {
    const raw = window.localStorage.getItem(VENUES_STORAGE_KEY);
    if (!raw) return SEED_VENUES;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CampusVenue[];
    }
    return SEED_VENUES;
  } catch {
    return SEED_VENUES;
  }
}

function loadInitialChangeLogs(): ChangeLogEntry[] {
  try {
    const raw = window.localStorage.getItem(CHANGELOG_STORAGE_KEY);
    if (!raw) return SEED_CHANGE_LOGS;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed as ChangeLogEntry[];
    }
    return SEED_CHANGE_LOGS;
  } catch {
    return SEED_CHANGE_LOGS;
  }
}

export default function App() {
  const initialRoute = useMemo(
    () => (typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { page: 'home' as TopNavTarget, eventId: null }),
    []
  );

  const [events, setEvents] = useState<CampusEvent[]>(loadInitialEvents);
  const [venues, setVenues] = useState<CampusVenue[]>(loadInitialVenues);
  const [changeLogs, setChangeLogs] = useState<ChangeLogEntry[]>(loadInitialChangeLogs);
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [currentPage, setCurrentPage] = useState<TopNavTarget>(initialRoute.page);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(initialRoute.eventId);
  const [user, setUser] = useState<CoordinatorUser | null>(loadInitialUser);
  const [registrations, setRegistrations] = useState<StudentRegistration[]>(loadInitialRegistrations);
  const [authModal, setAuthModal] = useState<{ open: boolean; tab: 'student' | 'admin' }>({
    open: false,
    tab: 'student',
  });
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null);
  const [updatesDrawerOpen, setUpdatesDrawerOpen] = useState(false);
  const [studioEventId, setStudioEventId] = useState<string | null>(null);
  const [crisisEventId, setCrisisEventId] = useState<string | null>(null);
  const [plannerPrefill, setPlannerPrefill] = useState<PlannerPrefill | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isAdmin = user?.roleType === 'admin';

  // Sync 3-mode theme to <html> attribute and Tailwind .dark class
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'ivory') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events));
    } catch {
      // ignore storage errors
    }
  }, [events]);

  useEffect(() => {
    try {
      if (user) {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        window.localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REGISTRATIONS_STORAGE_KEY, JSON.stringify(registrations));
    } catch {
      // ignore storage errors
    }
  }, [registrations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VENUES_STORAGE_KEY, JSON.stringify(venues));
    } catch {
      // ignore storage errors
    }
  }, [venues]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHANGELOG_STORAGE_KEY, JSON.stringify(changeLogs));
    } catch {
      // ignore storage errors
    }
  }, [changeLogs]);

  // Listen to browser Back/Forward hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashRoute(window.location.hash);
      setCurrentPage(next.page);
      setSelectedEventId(next.eventId);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((page: TopNavTarget, eventId: string | null = null) => {
    setCurrentPage(page);
    setSelectedEventId(eventId);
    const nextHash = buildHashRoute(page, eventId);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const notify = useCallback((title: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const conflicts = useMemo(() => detectVenueConflicts(events), [events]);

  const selectedEvent = useMemo(
    () => (selectedEventId ? events.find((e) => e.id === selectedEventId) ?? null : null),
    [events, selectedEventId]
  );

  const currentUserRegistrations = useMemo(() => {
    if (!user) return new Map<string, StudentRegistration>();
    const map = new Map<string, StudentRegistration>();
    registrations.forEach((reg) => {
      if (reg.studentEmail.toLowerCase() === user.email.toLowerCase()) {
        map.set(reg.eventId, reg);
      }
    });
    return map;
  }, [registrations, user]);

  const registeredEventIds = useMemo(
    () => new Set<string>(currentUserRegistrations.keys()),
    [currentUserRegistrations]
  );

  const currentUserRegistrationsList = useMemo(
    () => Array.from(currentUserRegistrations.values()),
    [currentUserRegistrations]
  );

  const logChange = useCallback(
    (
      action: ChangeLogAction,
      title: string,
      detail: string,
      eventId?: string,
      options?: { audience?: 'all' | 'admin' | 'student'; studentEmail?: string }
    ) => {
      const entry: ChangeLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        action,
        title,
        detail,
        eventId,
        audience: options?.audience,
        studentEmail: options?.studentEmail,
      };
      setChangeLogs((prev) => [entry, ...prev].slice(0, 60));
    },
    []
  );

  // Role-filtered notifications: Admins see everything including live pending approvals & clashes;
  // Students/Guests NEVER see pending work, clashes, admin-only logs, or other students' registrations.
  const visibleNotifications = useMemo<ChangeLogEntry[]>(() => {
    const eventById = new Map<string, CampusEvent>();
    events.forEach((evt) => eventById.set(evt.id, evt));

    if (isAdmin) {
      const nowIso = new Date().toISOString();
      const pendingAlerts: ChangeLogEntry[] = events
        .filter((evt) => evt.status === 'Pending Approval' || evt.status === 'Draft')
        .map((evt) => ({
          id: `live-pending-${evt.id}`,
          timestamp: nowIso,
          action: 'pending',
          title: `${evt.status}: ${evt.name}`,
          detail: `${evt.club} · ${evt.venue} · ${formatDateShort(evt.date)} (${formatTime12h(evt.startTime)}–${formatTime12h(evt.endTime)}) awaits admin review.`,
          eventId: evt.id,
          audience: 'admin',
        }));

      const clashAlerts: ChangeLogEntry[] = conflicts.map((conflict) => ({
        id: `live-clash-${conflict.id}`,
        timestamp: nowIso,
        action: 'clash',
        title: `Venue Clash: ${conflict.venue}`,
        detail: `${conflict.eventA.name} overlaps with ${conflict.eventB.name} on ${formatDateShort(conflict.date)} (${formatTime12h(conflict.overlapStart)}–${formatTime12h(conflict.overlapEnd)}).`,
        eventId: conflict.eventA.id,
        audience: 'admin',
      }));

      return [...clashAlerts, ...pendingAlerts, ...changeLogs];
    }

    const userEmail = user?.email.toLowerCase() ?? null;
    const ADMIN_ONLY_TEXT_PATTERN =
      /pending approval|needs approval|awaits admin|status changed|venue clash|clash resolved|draft/i;

    return changeLogs.filter((entry) => {
      if (entry.audience === 'admin') return false;
      if (entry.action === 'pending' || entry.action === 'clash' || entry.action === 'deleted') {
        return false;
      }
      if (ADMIN_ONLY_TEXT_PATTERN.test(`${entry.title} ${entry.detail}`)) {
        return false;
      }
      if (entry.action === 'registered' || entry.studentEmail) {
        if (!userEmail || !entry.studentEmail) return false;
        return entry.studentEmail.toLowerCase() === userEmail;
      }
      if (entry.eventId) {
        const linkedEvent = eventById.get(entry.eventId);
        if (linkedEvent && linkedEvent.status !== 'Approved') {
          return false;
        }
      }
      return true;
    });
  }, [events, conflicts, changeLogs, isAdmin, user]);

  const handleSelectNav = useCallback(
    (target: TopNavTarget) => {
      navigate(target, null);
    },
    [navigate]
  );

  const handleSelectEvent = useCallback(
    (eventId: string) => {
      navigate('dashboard', eventId);
    },
    [navigate]
  );

  const handleQuickPlan = useCallback(
    (prefill: Omit<PlannerPrefill, 'nonce'>) => {
      setPlannerPrefill({ ...prefill, nonce: Date.now() });
      navigate('planner', null);
      notify(`Generating AI plan for "${prefill.eventName}"...`, 'info');
    },
    [navigate, notify]
  );

  const handleAddEvent = useCallback(
    (newEvent: CampusEvent) => {
      const next = [...events, newEvent];
      const nextConflicts = detectVenueConflicts(next);
      setEvents(next);
      const isApproved = newEvent.status === 'Approved';
      logChange(
        isApproved ? 'added' : 'pending',
        isApproved ? `New event added: ${newEvent.name}` : `Pending approval: ${newEvent.name}`,
        `${newEvent.club} · ${newEvent.venue} · ${formatDateShort(newEvent.date)} (${formatTime12h(newEvent.startTime)}–${formatTime12h(newEvent.endTime)})`,
        newEvent.id,
        { audience: isApproved ? 'all' : 'admin' }
      );
      if (nextConflicts.some((c) => c.eventA.id === newEvent.id || c.eventB.id === newEvent.id)) {
        notify(`Added "${newEvent.name}" — venue conflict detected!`, 'error');
      } else {
        notify(`Added "${newEvent.name}" to Events`, 'success');
      }
    },
    [events, logChange, notify]
  );

  const handleUpdateEvent = useCallback(
    (updated: CampusEvent) => {
      const previous = events.find((evt) => evt.id === updated.id);
      const next = events.map((evt) => (evt.id === updated.id ? updated : evt));
      const nextConflicts = detectVenueConflicts(next);
      setEvents(next);
      const changeSummary =
        previous &&
        (previous.venue !== updated.venue ||
          previous.date !== updated.date ||
          previous.startTime !== updated.startTime ||
          previous.endTime !== updated.endTime)
          ? `Moved from ${previous.venue} (${formatDateShort(previous.date)}, ${formatTime12h(previous.startTime)}–${formatTime12h(previous.endTime)}) to ${updated.venue} (${formatDateShort(updated.date)}, ${formatTime12h(updated.startTime)}–${formatTime12h(updated.endTime)})`
          : `Updated details for ${updated.name} · ${updated.venue} · ${formatDateShort(updated.date)}`;
      logChange('edited', `Event updated: ${updated.name}`, changeSummary, updated.id, {
        audience: updated.status === 'Approved' ? 'all' : 'admin',
      });
      if (nextConflicts.some((c) => c.eventA.id === updated.id || c.eventB.id === updated.id)) {
        notify(`Updated "${updated.name}" — venue conflict detected!`, 'error');
      } else {
        notify(`Saved changes to "${updated.name}"`, 'success');
      }
    },
    [events, logChange, notify]
  );

  const handleApproveEvent = useCallback(
    (eventId: string) => {
      const target = events.find((e) => e.id === eventId);
      setEvents((prev) =>
        prev.map((evt) => (evt.id === eventId ? { ...evt, status: 'Approved' } : evt))
      );
      if (target) {
        logChange(
          'approved',
          `Event approved: ${target.name}`,
          `${target.venue} · ${formatDateShort(target.date)} is now officially Approved.`,
          target.id,
          { audience: 'all' }
        );
      }
      notify('Event marked as Approved', 'success');
    },
    [events, logChange, notify]
  );

  const handleToggleStatus = useCallback(
    (eventId: string) => {
      const target = events.find((e) => e.id === eventId);
      if (!target) return;
      const nextStatus = target.status === 'Approved' ? 'Pending Approval' : 'Approved';
      setEvents((prev) =>
        prev.map((evt) => (evt.id === eventId ? { ...evt, status: nextStatus } : evt))
      );
      logChange(
        nextStatus === 'Approved' ? 'approved' : 'pending',
        nextStatus === 'Approved'
          ? `Event approved: ${target.name}`
          : `Status changed: ${target.name}`,
        nextStatus === 'Approved'
          ? `${target.venue} · ${formatDateShort(target.date)} is now officially Approved.`
          : `Status updated from ${target.status} to ${nextStatus}.`,
        target.id,
        { audience: nextStatus === 'Approved' ? 'all' : 'admin' }
      );
      notify(`"${target.name}" set to ${nextStatus}`, 'success');
    },
    [events, logChange, notify]
  );

  const handleDeleteEvent = useCallback(
    (eventId: string) => {
      const target = events.find((e) => e.id === eventId);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      if (target) {
        logChange(
          'deleted',
          `Event removed: ${target.name}`,
          `Removed from ${target.venue} (${formatDateShort(target.date)}).`,
          undefined,
          { audience: 'admin' }
        );
        notify(`Removed "${target.name}"`, 'info');
      }
    },
    [events, logChange, notify]
  );

  const handleApplySlot = useCallback(
    (
      eventId: string,
      venue: string,
      date: string,
      startTime: string,
      endTime: string
    ) => {
      const target = events.find((e) => e.id === eventId);
      setEvents((prev) =>
        prev.map((evt) =>
          evt.id === eventId ? { ...evt, venue, date, startTime, endTime } : evt
        )
      );
      if (target) {
        const oldVenue = target.venue;
        const isApproved = target.status === 'Approved';
        logChange(
          isApproved ? 'edited' : 'resolved',
          isApproved ? `Schedule updated: ${target.name}` : 'Venue clash / schedule updated',
          isApproved
            ? `Moved from ${oldVenue} to ${venue} (${formatDateShort(date)}, ${formatTime12h(startTime)}–${formatTime12h(endTime)}).`
            : `${oldVenue} clash resolved: ${target.name} moved to ${venue} (${formatDateShort(date)}, ${formatTime12h(startTime)}–${formatTime12h(endTime)}).`,
          target.id,
          { audience: isApproved ? 'all' : 'admin' }
        );
      }
      notify(`Rescheduled to ${venue} (${formatTime12h(startTime)}–${formatTime12h(endTime)})`, 'success');
    },
    [events, logChange, notify]
  );

  const handleAddVenue = useCallback(
    (newVenue: CampusVenue) => {
      setVenues((prev) => [...prev, newVenue]);
      logChange(
        'venue_added',
        `New campus venue added: ${newVenue.name}`,
        `${newVenue.type} · Capacity ${newVenue.capacity} · Facilities: ${newVenue.facilities || 'Standard'}.`
      );
      notify(`Added venue "${newVenue.name}"`, 'success');
    },
    [logChange, notify]
  );

  const handleRegisterStudent = useCallback(
    (eventId: string, payload: RegistrationPayload) => {
      if (!user) {
        setAuthModal({ open: true, tab: 'student' });
        return;
      }

      const emailKey = user.email.toLowerCase();
      const existingIdx = registrations.findIndex(
        (r) => r.eventId === eventId && r.studentEmail.toLowerCase() === emailKey
      );

      if (existingIdx >= 0) {
        setRegistrations((prev) =>
          prev.map((r, i) =>
            i === existingIdx
              ? {
                  ...r,
                  mode: payload.mode,
                  department: payload.department,
                  teamName: payload.mode === 'team' ? payload.teamName : undefined,
                  teamLeader: payload.mode === 'team' ? payload.teamLeader : undefined,
                  teamMembers: payload.mode === 'team' ? payload.teamMembers : undefined,
                  needs: payload.needs,
                  note: payload.note || undefined,
                }
              : r
          )
        );
        notify('Updated your registration details ✓', 'success');
        return;
      }

      const entry: StudentRegistration = {
        id: `reg-${Date.now()}`,
        eventId,
        studentName: user.name,
        studentEmail: user.email,
        department: payload.department || user.club,
        mode: payload.mode,
        teamName: payload.mode === 'team' ? payload.teamName : undefined,
        teamLeader: payload.mode === 'team' ? payload.teamLeader : undefined,
        teamMembers: payload.mode === 'team' ? payload.teamMembers : undefined,
        needs: payload.needs,
        note: payload.note || undefined,
        registeredAt: new Date().toISOString(),
      };
      setRegistrations((prev) => [entry, ...prev]);
      setEvents((evts) =>
        evts.map((e) =>
          e.id === eventId ? { ...e, registeredStudents: e.registeredStudents + 1 } : e
        )
      );
      const registeredEvent = events.find((e) => e.id === eventId);
      const isTeam = payload.mode === 'team' && Boolean(payload.teamName);
      logChange(
        'registered',
        isTeam
          ? `Team registered: ${payload.teamName}`
          : `Registration confirmed: ${registeredEvent?.name ?? 'Campus Event'}`,
        `${user.name}${isTeam ? ` (Team Leader · ${(payload.teamMembers?.length ?? 0) + 1} members)` : ''} registered for ${registeredEvent?.name ?? 'event'}${registeredEvent ? ` at ${registeredEvent.venue}` : ''}.`,
        eventId,
        { audience: 'all', studentEmail: user.email }
      );
      notify(
        isTeam ? `Registered team "${payload.teamName}" ✓` : 'Registered for event ✓',
        'success'
      );
    },
    [user, registrations, events, logChange, notify]
  );

  const handleCancelRegistration = useCallback(
    (eventId: string) => {
      if (!user) return;
      const emailKey = user.email.toLowerCase();
      const hadEntry = registrations.some(
        (r) => r.eventId === eventId && r.studentEmail.toLowerCase() === emailKey
      );
      if (!hadEntry) return;

      setRegistrations((prev) =>
        prev.filter(
          (r) => !(r.eventId === eventId && r.studentEmail.toLowerCase() === emailKey)
        )
      );
      setEvents((evts) =>
        evts.map((e) =>
          e.id === eventId
            ? { ...e, registeredStudents: Math.max(0, e.registeredStudents - 1) }
            : e
        )
      );
      notify('Registration cancelled', 'info');
    },
    [user, registrations, notify]
  );

  const handleDraftNotice = useCallback(
    (eventId: string) => {
      setStudioEventId(eventId);
      navigate('studio', null);
    },
    [navigate]
  );

  const handleOpenCrisis = useCallback(
    (eventId: string) => {
      setCrisisEventId(eventId);
      navigate('crisis', null);
    },
    [navigate]
  );

  const handleSavePlannedEvent = useCallback(
    (plannedEvent: CampusEvent) => {
      handleAddEvent(plannedEvent);
      navigate('dashboard', plannedEvent.id);
    },
    [handleAddEvent, navigate]
  );

  const handleAuthenticate = useCallback(
    (authenticatedUser: CoordinatorUser) => {
      setUser(authenticatedUser);
      if (authenticatedUser.roleType === 'admin') {
        notify(`Welcome, ${authenticatedUser.name} (Admin · Faculty)`, 'success');
        navigate('admin', null);
      } else {
        notify(`Logged in as ${authenticatedUser.name} (Student)`, 'success');
      }
    },
    [notify, navigate]
  );

  const openEditModal = useCallback((evt: CampusEvent) => {
    setEditingEvent(evt);
    setEventModalOpen(true);
  }, []);

  const openAddModal = useCallback(() => {
    setEditingEvent(null);
    setEventModalOpen(true);
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      <Navbar
        activeNav={currentPage}
        theme={theme}
        onChangeTheme={setTheme}
        onSelectNav={handleSelectNav}
        user={user}
        updatesCount={visibleNotifications.length}
        onOpenUpdates={() => setUpdatesDrawerOpen(true)}
        onOpenAuth={() => setAuthModal({ open: true, tab: 'student' })}
        onSignOut={() => {
          const wasAdmin = user?.roleType === 'admin';
          setUser(null);
          notify('Signed out of session', 'info');
          if (wasAdmin || ADMIN_ONLY_PAGES.has(currentPage)) {
            navigate('home', null);
          }
        }}
      />

      {/* True Separate Pages — Home shows ONLY the split Hero */}
      {currentPage === 'home' ? (
        <HeroBanner
          events={events}
          isAdmin={isAdmin}
          onQuickPlan={handleQuickPlan}
          onNavigate={handleSelectNav}
          onSelectEvent={handleSelectEvent}
          onOpenLogin={() => setAuthModal({ open: true, tab: 'student' })}
          isSignedIn={Boolean(user)}
          eventCount={isAdmin ? events.length : events.filter((e) => e.status === 'Approved').length}
        />
      ) : (
        <>
          <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            {currentPage === 'dashboard' &&
              (selectedEvent ? (
                <EventDetailPage
                  event={selectedEvent}
                  allEvents={events}
                  venues={venues}
                  conflicts={conflicts}
                  isAdmin={isAdmin}
                  user={user}
                  studentRegistration={currentUserRegistrations.get(selectedEvent.id) ?? null}
                  onBack={() => navigate('dashboard', null)}
                  onApprove={handleApproveEvent}
                  onEdit={openEditModal}
                  onDelete={handleDeleteEvent}
                  onDraftNotice={handleDraftNotice}
                  onOpenCrisis={handleOpenCrisis}
                  onApplySlot={handleApplySlot}
                  onRegisterStudent={handleRegisterStudent}
                  onCancelRegistration={handleCancelRegistration}
                  onOpenStudentLogin={() => setAuthModal({ open: true, tab: 'student' })}
                  onNotify={notify}
                />
              ) : (
                <CampusDashboard
                  events={events}
                  conflicts={conflicts}
                  isAdmin={isAdmin}
                  registeredEventIds={registeredEventIds}
                  onAddEventClick={openAddModal}
                  onSelectEvent={handleSelectEvent}
                />
              ))}

            {ADMIN_ONLY_PAGES.has(currentPage) && !isAdmin && (
              <section
                aria-label="Teacher or Admin access required"
                className="max-w-xl mx-auto rounded-2xl border p-8 sm:p-10 text-center space-y-5 surface-card my-6"
              >
                <span
                  className="w-12 h-12 rounded-2xl border flex items-center justify-center mx-auto"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-border)',
                  }}
                >
                  <Lock className="w-5 h-5" style={{ color: 'var(--accent-primary)' }} />
                </span>
                <div className="space-y-1.5">
                  <h1
                    className="font-display-serif text-2xl sm:text-3xl font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Teacher / Admin Access Required
                  </h1>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    Organizer AI tools (AI Planner, Content Studio, Crisis Mode, and Admin Panel)
                    are restricted to faculty and event admins.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setAuthModal({ open: true, tab: 'admin' })}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-ink)',
                    }}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Teacher / Admin Login</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('home', null)}
                    className="px-5 py-2.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface-alt)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Back to Home
                  </button>
                </div>
              </section>
            )}

            {isAdmin && currentPage === 'admin' && (
              <AdminPanel
                isAdmin={isAdmin}
                events={events}
                venues={venues}
                conflicts={conflicts}
                registrations={registrations}
                onOpenAdminLogin={() => setAuthModal({ open: true, tab: 'admin' })}
                onAddEvent={handleAddEvent}
                onAddVenue={handleAddVenue}
                onEditEvent={openEditModal}
                onToggleStatus={handleToggleStatus}
                onDeleteEvent={handleDeleteEvent}
                onApplySlot={handleApplySlot}
                onSelectEvent={handleSelectEvent}
                onOpenUpdates={() => setUpdatesDrawerOpen(true)}
                onNotify={notify}
              />
            )}

            {isAdmin && currentPage === 'planner' && (
              <AiFestPlanner
                venues={venues}
                prefill={plannerPrefill}
                onPrefillConsumed={() =>
                  setPlannerPrefill((prev) => (prev ? { ...prev, autoGenerate: false } : null))
                }
                onSaveToDashboard={handleSavePlannedEvent}
                onNotify={notify}
              />
            )}

            {isAdmin && currentPage === 'studio' && (
              <NoticeStudio
                events={events}
                preselectedEventId={studioEventId}
                onNotify={notify}
              />
            )}

            {isAdmin && currentPage === 'crisis' && (
              <CrisisMode
                events={events}
                preselectedEventId={crisisEventId}
                onNotify={notify}
              />
            )}

            {currentPage === 'venues' && (
              <VenuesDirectory
                events={events}
                venues={venues}
                conflicts={conflicts}
                studentRegistrations={currentUserRegistrationsList}
                isAdmin={isAdmin}
                onSelectEvent={handleSelectEvent}
                onInspectConflicts={() => navigate(isAdmin ? 'admin' : 'dashboard', null)}
                onOpenCrisisForEvent={() => navigate('crisis', null)}
              />
            )}
          </main>

          <footer
            className="border-t mt-8"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-ink)',
                  }}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                </span>
                <span
                  className="font-display-serif text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Eventora AI
                </span>
                <span>·</span>
                <span>Smart AI Campus Event Management Portal</span>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                {(isAdmin ? ADMIN_FOOTER_LINKS : PUBLIC_FOOTER_LINKS).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectNav(t.id)}
                    className="transition-colors whitespace-nowrap cursor-pointer hover:underline underline-offset-4"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </footer>
        </>
      )}

      {/* Always-available Floating Student Helpdesk Bot Widget */}
      <HelpdeskDrawer events={events} conflicts={conflicts} />

      <TrackChangesDrawer
        open={updatesDrawerOpen}
        isAdmin={isAdmin}
        logs={visibleNotifications}
        onClose={() => setUpdatesDrawerOpen(false)}
        onSelectEvent={handleSelectEvent}
      />

      <AuthModal
        open={authModal.open}
        initialTab={authModal.tab}
        onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
        onAuthenticate={handleAuthenticate}
      />

      <AddEventModal
        open={eventModalOpen}
        editingEvent={editingEvent}
        venues={venues}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        onAdd={handleAddEvent}
        onUpdate={handleUpdateEvent}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
