import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import type { EventType } from '../types';

export interface EventSuggestionOption {
  name: string;
  type: EventType;
  categoryLabel: string;
}

export const EVENT_SUGGESTIONS: EventSuggestionOption[] = [
  { name: '24-Hour Hackathon', type: 'Hackathon', categoryLabel: 'Hackathon' },
  { name: 'Annual Tech Fest', type: 'Tech Fest', categoryLabel: 'Tech Fest' },
  { name: 'Cultural Night & DJ', type: 'Cultural Fest', categoryLabel: 'Cultural Fest' },
  { name: 'AI & Cloud Workshop', type: 'Workshop', categoryLabel: 'Workshop' },
  { name: 'Robotics & Drone Expo', type: 'Tech Fest', categoryLabel: 'Tech Fest' },
  { name: 'Campus Startup Pitch Day', type: 'Seminar', categoryLabel: 'Seminar' },
  { name: 'Inter-College Sports Meet', type: 'Sports Fest', categoryLabel: 'Sports Fest' },
  { name: 'BCA Coding Bootcamp', type: 'Workshop', categoryLabel: 'Workshop' },
  { name: 'National Science Exhibition', type: 'Exhibition', categoryLabel: 'Exhibition' },
  { name: 'Alumni Career Seminar', type: 'Seminar', categoryLabel: 'Seminar' },
  { name: 'Debate & Quiz Championship', type: 'Competition', categoryLabel: 'Competition' },
  { name: 'UI/UX Design Sprint', type: 'Workshop', categoryLabel: 'Workshop' },
];

interface EventNameAutocompleteProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onSelectSuggestion?: (option: EventSuggestionOption) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  dropdownAlign?: 'left' | 'right';
}

export function EventNameAutocomplete({
  id,
  value,
  onChange,
  onSelectSuggestion,
  placeholder = 'Type or pick a college event...',
  required = false,
  className = '',
  dropdownAlign = 'left',
}: EventNameAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const filteredOptions = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (!query) return EVENT_SUGGESTIONS;
    const matches = EVENT_SUGGESTIONS.filter(
      (opt) =>
        opt.name.toLowerCase().includes(query) ||
        opt.categoryLabel.toLowerCase().includes(query)
    );
    return matches;
  }, [value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectOption = (option: EventSuggestionOption) => {
    onChange(option.name);
    onSelectSuggestion?.(option);
    setOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          value={value}
          required={required}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={(e) => {
            if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              setOpen(true);
              return;
            }
            if (!open) return;

            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIndex((prev) =>
                filteredOptions.length > 0 ? (prev + 1) % filteredOptions.length : -1
              );
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIndex((prev) =>
                filteredOptions.length > 0
                  ? (prev - 1 + filteredOptions.length) % filteredOptions.length
                  : -1
              );
            } else if (e.key === 'Enter' && activeIndex >= 0 && filteredOptions[activeIndex]) {
              e.preventDefault();
              selectOption(filteredOptions[activeIndex]);
            } else if (e.key === 'Escape') {
              setOpen(false);
              setActiveIndex(-1);
            }
          }}
          className={`w-full pr-9 ${className}`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle event suggestions"
          onClick={() => setOpen((prev) => !prev)}
          className="absolute right-2.5 p-1 rounded-md opacity-60 hover:opacity-100 cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          className={`absolute z-50 mt-1.5 w-full min-w-[260px] max-h-64 overflow-y-auto rounded-xl border p-1.5 shadow-xl ${
            dropdownAlign === 'right' ? 'right-0' : 'left-0'
          }`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
          {filteredOptions.length > 0 ? (
            <>
              <p
                className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
                style={{ color: 'var(--text-muted)' }}
              >
                Suggested Campus Events
              </p>
              {filteredOptions.map((option, idx) => {
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={option.name}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    onMouseDown={(e) => {
                      // Prevent blur before selection registers
                      e.preventDefault();
                      selectOption(option);
                    }}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm transition-colors cursor-pointer"
                    style={
                      isHighlighted
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--text-primary)',
                          }
                        : { color: 'var(--text-primary)' }
                    }
                  >
                    <span className="font-medium truncate">{option.name}</span>
                    <span
                      className="text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-surface-alt)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {option.categoryLabel}
                    </span>
                  </button>
                );
              })}
            </>
          ) : (
            <div
              className="flex items-center gap-2 px-3 py-2.5 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <span>
                Using custom event name: <strong>“{value.trim()}”</strong>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
