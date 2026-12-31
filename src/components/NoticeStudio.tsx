import { useEffect, useState, type FormEvent } from 'react';
import {
  FileSignature,
  Instagram,
  Loader2,
  MessageCircle,
  Mic,
  Sparkles,
} from 'lucide-react';
import type { CampusEvent, ContentFormat } from '../types';
import { formatDateShort, formatInr, formatTime12h } from '../lib/conflictDetector';
import { CopyButton } from './CopyButton';

interface NoticeStudioProps {
  events: CampusEvent[];
  preselectedEventId?: string | null;
  onNotify: (title: string, type: 'success' | 'error' | 'info') => void;
}

const FORMAT_OPTIONS: Array<{
  id: ContentFormat;
  label: string;
  desc: string;
  icon: typeof FileSignature;
}> = [
  {
    id: 'permission_letter',
    label: 'HOD / Principal Permission Letter',
    desc: 'Formal college approval format',
    icon: FileSignature,
  },
  {
    id: 'whatsapp_announcement',
    label: 'Student WhatsApp Group Notice',
    desc: 'Engaging message with emojis & registration info',
    icon: MessageCircle,
  },
  {
    id: 'instagram_caption',
    label: 'Instagram Fest Caption & Hashtags',
    desc: 'Scroll-stopping caption + campus hashtags',
    icon: Instagram,
  },
  {
    id: 'anchor_script',
    label: 'Stage Anchor / Hosting Script',
    desc: 'Live mic cues, welcome & transitions',
    icon: Mic,
  },
];

export function NoticeStudio({
  events,
  preselectedEventId,
  onNotify,
}: NoticeStudioProps) {
  const [selectedId, setSelectedId] = useState<string>(
    preselectedEventId || events[0]?.id || 'custom'
  );
  const [format, setFormat] = useState<ContentFormat>('permission_letter');
  const [customName, setCustomName] = useState('');
  const [customClub, setCustomClub] = useState('BCA / CS Dept');
  const [customVenue, setCustomVenue] = useState('Main Auditorium');
  const [customDateTime, setCustomDateTime] = useState('18 Feb 2026, 10:00 AM – 4:00 PM');
  const [customFee, setCustomFee] = useState('Free');
  const [languageTone, setLanguageTone] = useState('Crisp English');
  const [extraInstructions, setExtraInstructions] = useState('');

  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (preselectedEventId && events.some((e) => e.id === preselectedEventId)) {
      setSelectedId(preselectedEventId);
    }
  }, [preselectedEventId, events]);

  const selectedEvent = events.find((e) => e.id === selectedId);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    const isCustom = selectedId === 'custom' || !selectedEvent;

    if (isCustom && !customName.trim()) {
      setError('Please enter an event name or select an existing college event.');
      return;
    }

    setError('');
    setLoading(true);

    const eventDetails = isCustom
      ? {
          name: customName.trim(),
          club: customClub.trim() || 'Student Council',
          venue: customVenue.trim() || 'Main Auditorium',
          schedule: customDateTime.trim(),
          registrationFee: customFee.trim() || 'Free',
        }
      : {
          name: selectedEvent.name,
          type: selectedEvent.type,
          organizingClub: selectedEvent.club,
          date: formatDateShort(selectedEvent.date),
          time: `${formatTime12h(selectedEvent.startTime)} – ${formatTime12h(
            selectedEvent.endTime
          )}`,
          venue: selectedEvent.venue,
          expectedStudents: selectedEvent.expectedStudents,
          budget: formatInr(selectedEvent.budgetInr),
          registrationFee: selectedEvent.registrationFee,
          coordinator: selectedEvent.coordinator || 'Student Event Coordinator',
          notes: selectedEvent.notes,
        };

    try {
      const response = await fetch('/api/ai/generate-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format,
          eventDetails,
          languageTone,
          extraInstructions: extraInstructions.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate content.');
      }
      setOutput(data.content);
      onNotify('Draft generated and ready to copy', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate draft.';
      setError(msg);
      onNotify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const wordCount = output.trim() ? output.trim().split(/\s+/).length : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleGenerate}
        className="xl:col-span-5 rounded-2xl p-5 space-y-5 surface-card"
      >
        <div>
          <h2
            className="font-display-serif text-xl font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Notice & Content Studio
          </h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Pull live details from any of our {events.length} campus events or draft custom notices.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            Select Event
          </label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
          >
            {events.map((evt) => (
              <option key={evt.id} value={evt.id}>
                {evt.name} — {evt.venue} ({formatDateShort(evt.date)})
              </option>
            ))}
            <option value="custom">Enter custom event details...</option>
          </select>
        </div>

        {selectedId === 'custom' && (
          <div
            className="space-y-3 p-3.5 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Event Name *"
              className="w-full px-3 py-2 rounded-lg text-sm surface-input"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={customClub}
                onChange={(e) => setCustomClub(e.target.value)}
                placeholder="Club / Dept"
                className="w-full px-3 py-2 rounded-lg text-xs surface-input"
              />
              <input
                type="text"
                value={customVenue}
                onChange={(e) => setCustomVenue(e.target.value)}
                placeholder="Venue"
                className="w-full px-3 py-2 rounded-lg text-xs surface-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={customDateTime}
                onChange={(e) => setCustomDateTime(e.target.value)}
                placeholder="Date & Time"
                className="w-full px-3 py-2 rounded-lg text-xs surface-input"
              />
              <input
                type="text"
                value={customFee}
                onChange={(e) => setCustomFee(e.target.value)}
                placeholder="Entry Fee"
                className="w-full px-3 py-2 rounded-lg text-xs surface-input"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
            Output Format
          </label>
          <div className="grid grid-cols-1 gap-2">
            {FORMAT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = format === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className="flex items-start gap-3 p-3 rounded-xl border text-left transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--text-primary)',
                        }
                      : {
                          backgroundColor: 'var(--bg-input)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <Icon
                    className="w-4 h-4 mt-0.5 shrink-0"
                    style={{ color: active ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                  />
                  <div>
                    <p className="text-xs font-semibold leading-snug">{opt.label}</p>
                    <p className="text-[11.5px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {opt.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Language / Tone
            </label>
            <select
              value={languageTone}
              onChange={(e) => setLanguageTone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs surface-input"
            >
              <option value="Crisp English">Crisp English</option>
              <option value="Formal Academic English">Formal Academic</option>
              <option value="Friendly Hinglish (English script)">Friendly Hinglish</option>
              <option value="Energetic College Vibe">Energetic Fest Vibe</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Extra Note (Optional)
            </label>
            <input
              type="text"
              value={extraInstructions}
              onChange={(e) => setExtraInstructions(e.target.value)}
              placeholder="e.g., Add RSVP link note"
              className="w-full px-3 py-2 rounded-xl text-xs surface-input"
            />
          </div>
        </div>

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
              <span>Writing Draft...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate Content</span>
            </>
          )}
        </button>
      </form>

      <div className="xl:col-span-7 rounded-2xl flex flex-col min-h-[520px] surface-card">
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {FORMAT_OPTIONS.find((f) => f.id === format)?.label}
            </h3>
            <p
              className="text-xs mt-0.5 font-mono tabular-nums"
              style={{ color: 'var(--text-muted)' }}
            >
              {output ? `${wordCount} words ready` : 'Select a format and generate draft'}
            </p>
          </div>
          {output && (
            <CopyButton
              text={output}
              label="Copy Content"
              variant="primary"
              onCopied={() => onNotify('Content copied to clipboard', 'success')}
            />
          )}
        </div>

        <div className="p-5 flex-1">
          {loading ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--accent-primary)' }} />
                <span>Drafting your official campus content...</span>
              </div>
              <div className="space-y-3 animate-pulse">
                <div className="h-4 w-1/3 rounded" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
                <div className="h-4 w-full rounded" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
                <div className="h-4 w-5/6 rounded" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
                <div className="h-4 w-2/3 rounded" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
                <div className="h-4 w-full rounded mt-6" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
                <div className="h-4 w-4/5 rounded" style={{ backgroundColor: 'var(--bg-surface-alt)' }} />
              </div>
            </div>
          ) : output ? (
            <textarea
              value={output}
              onChange={(e) => setOutput(e.target.value)}
              className="w-full h-full min-h-[420px] rounded-xl p-4 text-sm leading-relaxed whitespace-pre-wrap surface-input resize-y font-sans"
              aria-label="Generated content editor"
            />
          ) : (
            <div className="h-full min-h-[380px] flex flex-col items-center justify-center text-center px-6">
              <FileSignature className="w-9 h-9" style={{ color: 'var(--border-strong)' }} />
              <p className="mt-3 text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                Your ready-to-send campus draft will appear here
              </p>
              <p className="mt-1 text-xs max-w-sm" style={{ color: 'var(--text-muted)' }}>
                Edit inline after generation and copy straight to Word, email, WhatsApp, or Instagram.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
