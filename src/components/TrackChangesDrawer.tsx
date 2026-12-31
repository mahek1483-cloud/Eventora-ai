import {
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { ChangeLogAction, ChangeLogEntry } from '../types';

interface TrackChangesDrawerProps {
  open: boolean;
  isAdmin?: boolean;
  logs: ChangeLogEntry[];
  onClose: () => void;
  onSelectEvent?: (eventId: string) => void;
}

const ACTION_META: Record<
  ChangeLogAction,
  { label: string; icon: typeof CheckCircle2; bg: string; border: string; color: string }
> = {
  added: {
    label: 'Added',
    icon: Plus,
    bg: 'var(--ok-bg)',
    border: 'var(--ok-border)',
    color: 'var(--ok-text)',
  },
  edited: {
    label: 'Updated',
    icon: Pencil,
    bg: 'var(--accent-soft)',
    border: 'var(--accent-border)',
    color: 'var(--accent-primary)',
  },
  approved: {
    label: 'Approved',
    icon: CheckCircle2,
    bg: 'var(--ok-bg)',
    border: 'var(--ok-border)',
    color: 'var(--ok-text)',
  },
  pending: {
    label: 'Pending',
    icon: Clock,
    bg: 'var(--alert-bg)',
    border: 'var(--alert-border)',
    color: 'var(--alert-text)',
  },
  deleted: {
    label: 'Removed',
    icon: Trash2,
    bg: 'var(--bg-surface-alt)',
    border: 'var(--border-subtle)',
    color: 'var(--text-muted)',
  },
  resolved: {
    label: 'Clash Resolved',
    icon: AlertTriangle,
    bg: 'var(--ok-bg)',
    border: 'var(--ok-border)',
    color: 'var(--ok-text)',
  },
  venue_added: {
    label: 'New Venue',
    icon: Building2,
    bg: 'var(--accent-soft)',
    border: 'var(--accent-border)',
    color: 'var(--accent-primary)',
  },
  registered: {
    label: 'Registration',
    icon: UserCheck,
    bg: 'var(--ok-bg)',
    border: 'var(--ok-border)',
    color: 'var(--ok-text)',
  },
  clash: {
    label: 'Venue Clash',
    icon: AlertTriangle,
    bg: 'var(--alert-bg)',
    border: 'var(--alert-border)',
    color: 'var(--alert-text)',
  },
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function TrackChangesDrawer({
  open,
  isAdmin = false,
  logs,
  onClose,
  onSelectEvent,
}: TrackChangesDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Notifications"
        className="relative w-full max-w-md h-full border-l shadow-2xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
          style={{
            backgroundColor: 'var(--bg-surface-alt)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-8 h-8 rounded-full border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent-border)',
                color: 'var(--accent-primary)',
              }}
            >
              <Bell className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                className="text-sm font-semibold truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                Notifications
              </h2>
              <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                {isAdmin
                  ? 'Pending approvals, clashes, registrations & schedule changes'
                  : 'Event schedule updates & your registration confirmations'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications drawer"
            className="p-1.5 rounded-full cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {logs.length === 0 ? (
            <div
              className="rounded-xl border p-8 text-center"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                No notifications yet
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                {isAdmin
                  ? 'Pending event approvals, venue clashes, registrations, and updates will appear here in real time.'
                  : 'Venue or time updates for approved events and your registration confirmations will appear here.'}
              </p>
            </div>
          ) : (
            logs.map((entry) => {
              const meta = ACTION_META[entry.action] ?? ACTION_META.edited;
              const Icon = meta.icon;
              return (
                <article
                  key={entry.id}
                  className="rounded-xl border p-4 space-y-2"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border"
                      style={{
                        backgroundColor: meta.bg,
                        borderColor: meta.border,
                        color: meta.color,
                      }}
                    >
                      <Icon className="w-3 h-3" />
                      {meta.label}
                    </span>
                    <time
                      className="text-[11px] font-mono tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {formatTimestamp(entry.timestamp)}
                    </time>
                  </div>
                  <p
                    className="text-sm font-semibold leading-snug"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {entry.title}
                  </p>
                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {entry.detail}
                  </p>
                  {entry.eventId && onSelectEvent && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectEvent(entry.eventId!);
                        onClose();
                      }}
                      className="text-[11.5px] font-semibold hover:underline underline-offset-2 cursor-pointer"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      View event details →
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
