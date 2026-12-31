import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  IndianRupee,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CampusEvent,
  CampusVenue,
  CoordinatorUser,
  RegistrationMode,
  SlotSuggestion,
  StudentRegistration,
  TeamMember,
  VenueConflict,
} from '../types';
import { STUDENT_NEEDS_OPTIONS } from '../data/seedRegistrations';
import { COLLEGE_DEPARTMENTS } from '../data/campusOptions';
import {
  formatDateShort,
  formatInr,
  formatTime12h,
} from '../lib/conflictDetector';

export interface RegistrationPayload {
  mode: RegistrationMode;
  department: string;
  teamName?: string;
  teamLeader?: string;
  teamMembers?: TeamMember[];
  needs: string[];
  note: string;
}

interface EventDetailPageProps {
  event: CampusEvent;
  allEvents: CampusEvent[];
  venues: CampusVenue[];
  conflicts: VenueConflict[];
  isAdmin: boolean;
  user: CoordinatorUser | null;
  studentRegistration?: StudentRegistration | null;
  onBack: () => void;
  onApprove: (eventId: string) => void;
  onEdit: (event: CampusEvent) => void;
  onDelete: (eventId: string) => void;
  onDraftNotice: (eventId: string) => void;
  onOpenCrisis: (eventId: string) => void;
  onApplySlot: (
    eventId: string,
    venue: string,
    date: string,
    startTime: string,
    endTime: string
  ) => void;
  onRegisterStudent: (eventId: string, payload: RegistrationPayload) => void;
  onCancelRegistration: (eventId: string) => void;
  onOpenStudentLogin: () => void;
  onNotify: (title: string, type: 'success' | 'error' | 'info') => void;
}

export function EventDetailPage({
  event,
  allEvents,
  venues,
  conflicts,
  isAdmin,
  user,
  studentRegistration,
  onBack,
  onApprove,
  onEdit,
  onDelete,
  onDraftNotice,
  onOpenCrisis,
  onApplySlot,
  onRegisterStudent,
  onCancelRegistration,
  onOpenStudentLogin,
  onNotify,
}: EventDetailPageProps) {
  const [loadingConflictId, setLoadingConflictId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Record<string, SlotSuggestion>>({});

  // Student registration & preferences panel state
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [regMode, setRegMode] = useState<RegistrationMode>(
    studentRegistration?.mode ?? 'individual'
  );
  const [department, setDepartment] = useState<string>(
    studentRegistration?.department &&
      COLLEGE_DEPARTMENTS.includes(
        studentRegistration.department as (typeof COLLEGE_DEPARTMENTS)[number]
      )
      ? studentRegistration.department
      : 'BCA'
  );
  const [teamName, setTeamName] = useState(studentRegistration?.teamName ?? '');
  const [teamLeader, setTeamLeader] = useState(
    studentRegistration?.teamLeader ?? user?.name ?? ''
  );
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(
    studentRegistration?.teamMembers ?? []
  );
  const [selectedNeeds, setSelectedNeeds] = useState<string[]>(
    studentRegistration?.needs ?? ['Need Certificate']
  );
  const [studentNote, setStudentNote] = useState(studentRegistration?.note ?? '');
  const [regError, setRegError] = useState('');

  useEffect(() => {
    setRegMode(studentRegistration?.mode ?? 'individual');
    setDepartment(
      studentRegistration?.department &&
        COLLEGE_DEPARTMENTS.includes(
          studentRegistration.department as (typeof COLLEGE_DEPARTMENTS)[number]
        )
        ? studentRegistration.department
        : user?.club &&
            COLLEGE_DEPARTMENTS.includes(
              user.club as (typeof COLLEGE_DEPARTMENTS)[number]
            )
          ? user.club
          : 'BCA'
    );
    setTeamName(studentRegistration?.teamName ?? '');
    setTeamLeader(studentRegistration?.teamLeader ?? user?.name ?? '');
    setTeamMembers(studentRegistration?.teamMembers ?? []);
    setSelectedNeeds(studentRegistration?.needs ?? ['Need Certificate']);
    setStudentNote(studentRegistration?.note ?? '');
    setRegError('');
    setShowRegisterForm(false);
  }, [event.id, studentRegistration, user?.name, user?.club]);

  const eventConflicts = useMemo(
    () => conflicts.filter((c) => c.eventA.id === event.id || c.eventB.id === event.id),
    [conflicts, event.id]
  );

  const fillPct =
    event.expectedStudents > 0
      ? Math.min(100, Math.round((event.registeredStudents / event.expectedStudents) * 100))
      : 0;

  const toggleNeed = (need: string) => {
    setSelectedNeeds((prev) =>
      prev.includes(need) ? prev.filter((item) => item !== need) : [...prev, need]
    );
  };

  const handleAddMember = () => {
    if (teamMembers.length >= 4) return;
    setTeamMembers((prev) => [...prev, { name: '', rollNo: '' }]);
  };

  const handleUpdateMember = (idx: number, field: keyof TeamMember, value: string) => {
    setTeamMembers((prev) =>
      prev.map((member, i) => (i === idx ? { ...member, [field]: value } : member))
    );
  };

  const handleRemoveMember = (idx: number) => {
    setTeamMembers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleConfirmRegistration = () => {
    if (regMode === 'team') {
      if (!teamName.trim()) {
        setRegError('Please enter a Team Name.');
        return;
      }
      if (!teamLeader.trim()) {
        setRegError('Please enter the Team Leader name.');
        return;
      }
    }

    const cleanedMembers =
      regMode === 'team'
        ? teamMembers
            .map((m) => ({
              name: m.name.trim(),
              rollNo: m.rollNo?.trim() || undefined,
            }))
            .filter((m) => m.name.length > 0)
        : [];

    const finalNeeds =
      regMode === 'team' && !selectedNeeds.includes('Team Participation')
        ? [...selectedNeeds, 'Team Participation']
        : selectedNeeds;

    setRegError('');
    onRegisterStudent(event.id, {
      mode: regMode,
      department,
      teamName: regMode === 'team' ? teamName.trim() : undefined,
      teamLeader: regMode === 'team' ? teamLeader.trim() : undefined,
      teamMembers: regMode === 'team' ? cleanedMembers : undefined,
      needs: finalNeeds,
      note: studentNote.trim(),
    });
    setShowRegisterForm(false);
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
          allEvents: allEvents.map((e) => ({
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
    venue: string,
    date: string,
    startTime: string,
    endTime: string
  ) => {
    onApplySlot(targetEventId, venue, date, startTime, endTime);
    setSuggestions((prev) => {
      const next = { ...prev };
      delete next[conflictId];
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Events</span>
        </button>
      </div>

      {/* Main Header Card */}
      <section className="rounded-2xl p-6 sm:p-8 surface-card space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="px-3 py-1 rounded-full text-xs font-semibold border"
                style={{
                  backgroundColor: 'var(--accent-secondary-soft)',
                  borderColor: 'var(--accent-secondary-border)',
                  color: 'var(--accent-secondary)',
                }}
              >
                {event.type}
              </span>
              {event.status === 'Approved' ? (
                <span
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border"
                  style={{
                    backgroundColor: 'var(--ok-bg)',
                    borderColor: 'var(--ok-border)',
                    color: 'var(--ok-text)',
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approved
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border"
                  style={{
                    backgroundColor: 'var(--alert-bg)',
                    borderColor: 'var(--alert-border)',
                    color: 'var(--alert-text)',
                  }}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {event.status}
                </span>
              )}
              {isAdmin && eventConflicts.length > 0 && (
                <span
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border"
                  style={{
                    backgroundColor: 'var(--alert-bg)',
                    borderColor: 'var(--alert-border)',
                    color: 'var(--alert-text)',
                  }}
                >
                  <AlertTriangle className="w-3.5 h-3.5" style={{ color: 'var(--alert-solid)' }} />
                  Venue Conflict
                </span>
              )}
              {!isAdmin && studentRegistration && (
                <span
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border"
                  style={{
                    backgroundColor: 'var(--ok-bg)',
                    borderColor: 'var(--ok-border)',
                    color: 'var(--ok-text)',
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Registered ✓
                </span>
              )}
            </div>

            <h1
              className="font-display-serif text-3xl sm:text-4xl font-semibold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {event.name}
            </h1>

            <p
              className="text-sm sm:text-base leading-relaxed max-w-3xl"
              style={{ color: 'var(--text-secondary)' }}
            >
              {event.notes}
            </p>
          </div>

          {/* Role-Gated Action Buttons */}
          {isAdmin ? (
            <div className="flex flex-wrap items-center gap-2.5 lg:justify-end shrink-0">
              {event.status === 'Pending Approval' && (
                <button
                  type="button"
                  onClick={() => onApprove(event.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-ink)',
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Pencil className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDraftNotice(event.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <FileText className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span>Draft Notice</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenCrisis(event.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer"
                style={{
                  backgroundColor: 'var(--alert-bg)',
                  borderColor: 'var(--alert-border)',
                  color: 'var(--alert-text)',
                }}
              >
                <ShieldAlert className="w-3.5 h-3.5" style={{ color: 'var(--alert-accent)' }} />
                <span>Open in Crisis Mode</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(event.id);
                  onBack();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold border cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5 lg:justify-end shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onOpenStudentLogin();
                    return;
                  }
                  setShowRegisterForm((prev) => !prev);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                style={
                  studentRegistration
                    ? {
                        backgroundColor: 'var(--ok-bg)',
                        border: '1px solid var(--ok-border)',
                        color: 'var(--ok-text)',
                      }
                    : {
                        backgroundColor: 'var(--accent-primary)',
                        color: 'var(--accent-primary-ink)',
                      }
                }
              >
                {studentRegistration ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Registered ✓ · Edit Needs</span>
                  </>
                ) : (
                  <>
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Register / Select Event</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Student Registration & Needs Selection Drawer (Students Only) */}
        {!isAdmin && (showRegisterForm || studentRegistration) && (
          <div
            className="rounded-xl border p-5 space-y-4"
            style={{
              backgroundColor: studentRegistration ? 'var(--ok-bg)' : 'var(--bg-surface-alt)',
              borderColor: studentRegistration ? 'var(--ok-border)' : 'var(--accent-border)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {studentRegistration && !showRegisterForm
                    ? 'You are registered for this event ✓'
                    : 'Select Your Participation Needs'}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {studentRegistration && !showRegisterForm
                    ? 'Your preferences are saved and visible to faculty coordinators in the Admin Panel.'
                    : 'Choose what you need so organizers can prepare certificates, kits, and refreshments.'}
                </p>
              </div>
              {studentRegistration && !showRegisterForm && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRegisterForm(true)}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Update Needs
                  </button>
                  <button
                    type="button"
                    onClick={() => onCancelRegistration(event.id)}
                    className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            {studentRegistration && !showRegisterForm ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--accent-border)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {studentRegistration.mode === 'team' ? (
                      <Users className="w-3.5 h-3.5" />
                    ) : (
                      <User className="w-3.5 h-3.5" />
                    )}
                    {studentRegistration.mode === 'team'
                      ? `Team · ${studentRegistration.teamName || 'Registered Team'}`
                      : 'Individual Registration'}
                  </span>
                  <span
                    className="px-2.5 py-1 rounded-full border font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Dept: {studentRegistration.department}
                  </span>
                </div>

                {studentRegistration.mode === 'team' && (
                  <div
                    className="rounded-lg border p-3.5 space-y-2 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <p style={{ color: 'var(--text-primary)' }}>
                      <strong>Team Leader:</strong> {studentRegistration.teamLeader || studentRegistration.studentName}
                    </p>
                    {studentRegistration.teamMembers && studentRegistration.teamMembers.length > 0 && (
                      <div className="space-y-1">
                        <p className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                          Team Members ({studentRegistration.teamMembers.length + 1}/5 total):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {studentRegistration.teamMembers.map((member, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-0.5 rounded-full border"
                              style={{
                                backgroundColor: 'var(--bg-surface-alt)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              {member.name}
                              {member.rollNo ? ` (${member.rollNo})` : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {studentRegistration.needs.length > 0 ? (
                    studentRegistration.needs.map((need) => (
                      <span
                        key={need}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--ok-border)',
                          color: 'var(--ok-text)',
                        }}
                      >
                        <Check className="w-3 h-3" />
                        {need}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      General seat reserved (no special preferences selected).
                    </span>
                  )}
                  {studentRegistration.note && (
                    <p className="w-full text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                      Note: {studentRegistration.note}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {regError && (
                  <div
                    role="alert"
                    className="px-3.5 py-2.5 rounded-xl border text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--alert-bg)',
                      borderColor: 'var(--alert-border)',
                      color: 'var(--alert-text)',
                    }}
                  >
                    {regError}
                  </div>
                )}

                {/* Individual vs Team (Up to 5 Members) Toggle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                      Registration Type
                    </p>
                    <div
                      className="grid grid-cols-2 p-1 rounded-full border gap-1"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setRegMode('individual');
                          setRegError('');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                        style={
                          regMode === 'individual'
                            ? {
                                backgroundColor: 'var(--accent-primary)',
                                color: 'var(--accent-primary-ink)',
                              }
                            : { color: 'var(--text-secondary)' }
                        }
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>Individual</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRegMode('team');
                          setRegError('');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                        style={
                          regMode === 'team'
                            ? {
                                backgroundColor: 'var(--accent-primary)',
                                color: 'var(--accent-primary-ink)',
                              }
                            : { color: 'var(--text-secondary)' }
                        }
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Team (Up to 5)</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-department"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Department
                    </label>
                    <select
                      id="reg-department"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl text-xs surface-input cursor-pointer"
                    >
                      {COLLEGE_DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Team Details Form */}
                {regMode === 'team' && (
                  <div
                    className="rounded-xl border p-4 space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="reg-team-name"
                          className="block text-xs font-medium mb-1"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Team Name *
                        </label>
                        <input
                          id="reg-team-name"
                          type="text"
                          value={teamName}
                          onChange={(e) => {
                            setTeamName(e.target.value);
                            if (regError) setRegError('');
                          }}
                          placeholder="e.g., Code Raiders"
                          className="w-full px-3.5 py-2 rounded-xl text-xs surface-input"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reg-team-leader"
                          className="block text-xs font-medium mb-1"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Team Leader Name *
                        </label>
                        <input
                          id="reg-team-leader"
                          type="text"
                          value={teamLeader}
                          onChange={(e) => {
                            setTeamLeader(e.target.value);
                            if (regError) setRegError('');
                          }}
                          placeholder="Leader full name"
                          className="w-full px-3.5 py-2 rounded-xl text-xs surface-input"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                          Team Members ({teamMembers.length + 1}/5 total including leader)
                        </p>
                        {teamMembers.length < 4 && (
                          <button
                            type="button"
                            onClick={handleAddMember}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              borderColor: 'var(--accent-border)',
                              color: 'var(--accent-primary)',
                            }}
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Member</span>
                          </button>
                        )}
                      </div>

                      {teamMembers.map((member, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={member.name}
                            onChange={(e) => handleUpdateMember(idx, 'name', e.target.value)}
                            placeholder={`Member ${idx + 2} Full Name`}
                            className="sm:col-span-6 px-3 py-2 rounded-xl text-xs surface-input"
                          />
                          <input
                            type="text"
                            value={member.rollNo ?? ''}
                            onChange={(e) => handleUpdateMember(idx, 'rollNo', e.target.value)}
                            placeholder="Roll No / ID (optional)"
                            className="sm:col-span-5 px-3 py-2 rounded-xl text-xs surface-input font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(idx)}
                            aria-label={`Remove member ${idx + 2}`}
                            className="sm:col-span-1 p-2 rounded-lg border flex items-center justify-center cursor-pointer"
                            style={{
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-muted)',
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      {teamMembers.length === 0 && (
                        <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                          Only the Team Leader needs to log in. Click <strong>+ Add Member</strong> to add up to 4 teammates.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {STUDENT_NEEDS_OPTIONS.map((need) => {
                    const active = selectedNeeds.includes(need);
                    return (
                      <button
                        key={need}
                        type="button"
                        onClick={() => toggleNeed(need)}
                        className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors cursor-pointer"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--accent-soft)',
                                borderColor: 'var(--accent-primary)',
                                color: 'var(--text-primary)',
                              }
                            : {
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-secondary)',
                              }
                        }
                      >
                        <span
                          className="w-4 h-4 rounded flex items-center justify-center shrink-0 border"
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--accent-primary)',
                                  borderColor: 'var(--accent-primary)',
                                  color: 'var(--accent-primary-ink)',
                                }
                              : { borderColor: 'var(--border-strong)' }
                          }
                        >
                          {active && <Check className="w-3 h-3" />}
                        </span>
                        <span>{need}</span>
                      </button>
                    );
                  })}
                </div>

                <input
                  type="text"
                  value={studentNote}
                  onChange={(e) => setStudentNote(e.target.value)}
                  placeholder="Optional note (e.g., dietary preference, laptop needed)..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs surface-input"
                />

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleConfirmRegistration}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-ink)',
                    }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{studentRegistration ? 'Save Updated Registration' : 'Confirm Registration'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRegisterForm(false)}
                    className="px-4 py-2 rounded-full text-xs font-medium border cursor-pointer"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Structured Details Grid */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4 pt-6 border-t`}
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div
            className="rounded-xl p-4 border"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              Date &amp; Time
            </p>
            <p className="text-sm font-semibold mt-1.5" style={{ color: 'var(--text-primary)' }}>
              {formatDateShort(event.date)}
            </p>
            <p
              className="text-xs font-mono tabular-nums mt-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              {formatTime12h(event.startTime)} – {formatTime12h(event.endTime)}
            </p>
          </div>

          <div
            className="rounded-xl p-4 border"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
              Venue
            </p>
            <p className="text-sm font-semibold mt-1.5" style={{ color: 'var(--text-primary)' }}>
              {event.venue}
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Fee: {event.registrationFee}
            </p>
          </div>

          <div
            className="rounded-xl p-4 border"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <UserCheck className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
              Organizing Club / Dept
            </p>
            <p className="text-sm font-semibold mt-1.5" style={{ color: 'var(--text-primary)' }}>
              {event.club}
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {event.coordinator || 'Student Event Coordinator'}
            </p>
          </div>

          {isAdmin && (
            <div
              className="rounded-xl p-4 border"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <p className="text-xs flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <IndianRupee className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
                Allocated Budget
              </p>
              <p
                className="text-lg font-mono tabular-nums font-semibold mt-1"
                style={{ color: 'var(--text-primary)' }}
              >
                {formatInr(event.budgetInr)}
              </p>
            </div>
          )}
        </div>

        {/* Seat Capacity Progress Bar */}
        <div
          className="rounded-xl p-5 border space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-surface-alt)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span
              className="inline-flex items-center gap-2 font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              <Users className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              Seat Capacity &amp; Registrations
            </span>
            <span
              className="font-mono tabular-nums font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {event.registeredStudents} / {event.expectedStudents} students ({fillPct}%)
            </span>
          </div>
          <div
            className="h-2.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--border-subtle)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${fillPct}%`,
                backgroundColor: 'var(--accent-primary)',
              }}
            />
          </div>
        </div>
      </section>

      {/* Amber-Orange Venue Conflict Warning (Teacher/Admin ONLY) */}
      {isAdmin && eventConflicts.map((conflict) => {
        const otherEvent =
          conflict.eventA.id === event.id ? conflict.eventB : conflict.eventA;
        const suggestion = suggestions[conflict.id];
        const isLoading = loadingConflictId === conflict.id;

        return (
          <section
            key={conflict.id}
            className="rounded-2xl border p-6 space-y-4"
            style={{
              backgroundColor: 'var(--alert-bg)',
              borderColor: 'var(--alert-border)',
            }}
          >
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <span
                  className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--alert-border)',
                  }}
                >
                  <AlertTriangle
                    className="w-5 h-5"
                    style={{ color: 'var(--alert-accent)' }}
                  />
                </span>
                <div>
                  <h2
                    className="text-base font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Venue Conflict Warning · {conflict.venue}
                  </h2>
                  <p className="text-sm mt-1 leading-relaxed" style={{ color: 'var(--alert-text)' }}>
                    This event overlaps with <strong>{otherEvent.name}</strong> (
                    {formatTime12h(otherEvent.startTime)}–{formatTime12h(otherEvent.endTime)}) on{' '}
                    {formatDateShort(conflict.date)}. Overlap window:{' '}
                    <span className="font-mono tabular-nums font-medium">
                      {formatTime12h(conflict.overlapStart)}–{formatTime12h(conflict.overlapEnd)} (
                      {conflict.overlapMinutes} mins)
                    </span>
                    .
                  </p>
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleSuggestSlot(conflict)}
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-full text-white disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90"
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
              )}
            </div>

            {isAdmin && suggestion && (
              <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--alert-border)' }}>
                <div
                  className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-xl p-4 border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div>
                    <p
                      className="text-xs font-semibold"
                      style={{ color: 'var(--accent-secondary)' }}
                    >
                      AI Recommended Resolution
                    </p>
                    <p
                      className="text-sm font-semibold mt-1"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Move “{suggestion.eventNameToMove}” to {suggestion.recommendedVenue}
                    </p>
                    <p
                      className="text-xs font-mono tabular-nums mt-0.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {formatDateShort(suggestion.recommendedDate)} ·{' '}
                      {formatTime12h(suggestion.recommendedStartTime)} –{' '}
                      {formatTime12h(suggestion.recommendedEndTime)}
                    </p>
                    <p className="text-xs mt-1.5 max-w-2xl" style={{ color: 'var(--text-muted)' }}>
                      {suggestion.reason}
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
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full whitespace-nowrap shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-primary-ink)',
                    }}
                  >
                    <span>Apply Slot</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {suggestion.alternatives?.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {suggestion.alternatives.map((alt, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-3 rounded-xl p-3.5 border"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                        }}
                      >
                        <div>
                          <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                            Option {idx + 2}: {alt.venue}
                          </p>
                          <p
                            className="text-xs font-mono tabular-nums mt-0.5"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {formatDateShort(alt.date)} · {formatTime12h(alt.startTime)}–
                            {formatTime12h(alt.endTime)}
                          </p>
                          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                            {alt.note}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            applySuggestion(
                              conflict.id,
                              suggestion.eventIdToMove,
                              alt.venue,
                              alt.date,
                              alt.startTime,
                              alt.endTime
                            )
                          }
                          className="px-3 py-1.5 text-[11px] font-semibold rounded-full border whitespace-nowrap shrink-0 cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-surface-alt)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          Use This
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
