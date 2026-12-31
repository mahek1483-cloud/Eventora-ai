import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyButtonProps {
  text: string;
  label?: string;
  onCopied?: () => void;
  className?: string;
  variant?: 'default' | 'primary' | 'secondary' | 'ghost';
}

export function CopyButton({
  text,
  label = 'Copy',
  onCopied,
  className = '',
  variant = 'default',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onCopied?.();
    window.setTimeout(() => setCopied(false), 1800);
  };

  const inlineStyle =
    variant === 'primary'
      ? {
          backgroundColor: 'var(--accent-primary)',
          color: 'var(--accent-primary-ink)',
          borderColor: 'transparent',
        }
      : variant === 'secondary'
        ? {
            backgroundColor: 'var(--accent-secondary-soft)',
            color: 'var(--accent-secondary)',
            borderColor: 'var(--accent-secondary-border)',
          }
        : variant === 'ghost'
          ? {
              backgroundColor: 'transparent',
              color: 'var(--text-secondary)',
              borderColor: 'var(--border-subtle)',
            }
          : {
              backgroundColor: 'var(--bg-surface-alt)',
              color: 'var(--text-primary)',
              borderColor: 'var(--border-strong)',
            };

  return (
    <button
      type="button"
      onClick={handleCopy}
      style={inlineStyle}
      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full border transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
