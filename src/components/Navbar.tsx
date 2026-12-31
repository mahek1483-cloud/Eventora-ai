import { useState } from 'react';
import { Bell, GraduationCap, LogOut, Menu, Moon, ShieldCheck, Sun, Trees, X } from 'lucide-react';
import type { CoordinatorUser, ThemeMode, TopNavTarget } from '../types';

interface NavbarProps {
  activeNav: TopNavTarget;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onSelectNav: (target: TopNavTarget) => void;
  user: CoordinatorUser | null;
  updatesCount: number;
  onOpenUpdates: () => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
}

const PUBLIC_LINKS: Array<{ id: TopNavTarget; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'dashboard', label: 'Events' },
  { id: 'venues', label: 'Venues' },
];

const ADMIN_LINKS: Array<{ id: TopNavTarget; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'dashboard', label: 'Events' },
  { id: 'planner', label: 'AI Planner' },
  { id: 'studio', label: 'Content Studio' },
  { id: 'crisis', label: 'Crisis Mode' },
  { id: 'venues', label: 'Venues' },
  { id: 'admin', label: 'Admin Panel' },
];

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'ivory', label: 'Ivory', icon: Sun },
  { id: 'midnight', label: 'Midnight', icon: Moon },
  { id: 'emerald', label: 'Emerald', icon: Trees },
];

export function Navbar({
  activeNav,
  theme,
  onChangeTheme,
  onSelectNav,
  user,
  updatesCount,
  onOpenUpdates,
  onOpenAuth,
  onSignOut,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = user?.roleType === 'admin';

  const visibleLinks = isAdmin ? ADMIN_LINKS : PUBLIC_LINKS;

  const handleLink = (target: TopNavTarget) => {
    onSelectNav(target);
    setMobileOpen(false);
  };

  return (
    <header
      className="sticky top-0 z-40 h-16 backdrop-blur-md border-b transition-colors"
      style={{
        backgroundColor: 'var(--bg-nav)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Brand logo + green CAMPUS pill badge */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer rounded-full pr-1 py-1"
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-ink)',
            }}
          >
            <GraduationCap className="w-4 h-4" />
          </span>
          <span
            className="font-display-serif text-lg font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Eventora AI
          </span>
          <span
            className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-[0.14em] uppercase border"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent-primary)',
            }}
          >
            Campus
          </span>
        </button>

        {/* Center: Dark Rounded Pill Nav Buttons (active = solid Emerald Green #10B981) */}
        <nav className="hidden xl:flex items-center gap-1.5" aria-label="Primary">
          {visibleLinks.map((link) => {
            const isActive = activeNav === link.id;
            const isAdminLink = link.id === 'admin';
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLink(link.id)}
                aria-current={isActive ? 'page' : undefined}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer"
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--nav-btn-active-bg)',
                        borderColor: 'var(--nav-btn-active-border)',
                        color: 'var(--nav-btn-active-text)',
                      }
                    : isAdminLink
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent-primary)',
                        }
                      : {
                          backgroundColor: 'var(--nav-btn-bg)',
                          borderColor: 'var(--nav-btn-border)',
                          color: 'var(--nav-btn-text)',
                        }
                }
              >
                {isAdminLink && <ShieldCheck className="w-3.5 h-3.5 shrink-0" />}
                <span>{link.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: 3-mode Theme Switcher + User Role / Login (no ₹ INR pill) */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div
            className="hidden md:flex items-center p-0.5 rounded-full border"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
            }}
            role="group"
            aria-label="Theme switcher"
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme(opt.id)}
                  aria-pressed={active}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-primary)',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
                        }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  <Icon className="w-3 h-3" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Role-filtered Notifications trigger (Admins & Students) */}
          <button
            type="button"
            onClick={onOpenUpdates}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            title="Notifications"
            aria-label="Open Notifications"
          >
            <Bell className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
            <span className="hidden sm:inline">Notifications</span>
            {updatesCount > 0 && (
              <span
                className="px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums font-bold leading-none"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent-primary)',
                }}
              >
                {updatesCount}
              </span>
            )}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <div className="text-right leading-tight">
                <p
                  className="text-xs font-semibold whitespace-nowrap"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {user.name}
                </p>
                <span
                  className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap"
                  style={
                    isAdmin
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent-primary)',
                        }
                      : {
                          backgroundColor: 'var(--ok-bg)',
                          borderColor: 'var(--ok-border)',
                          color: 'var(--ok-text)',
                        }
                  }
                >
                  {isAdmin && <ShieldCheck className="w-2.5 h-2.5" />}
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="p-2 rounded-full border transition-colors cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-surface)',
                }}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="px-4 py-2 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                Login
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="xl:hidden p-2 rounded-lg border cursor-pointer"
            style={{
              borderColor: 'var(--nav-btn-border)',
              color: 'var(--nav-btn-text)',
              backgroundColor: 'var(--nav-btn-bg)',
            }}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div
          className="xl:hidden border-b px-4 py-4 space-y-3 shadow-xl"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {visibleLinks.map((link) => {
              const isActive = activeNav === link.id;
              const isAdminLink = link.id === 'admin';
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleLink(link.id)}
                  className="inline-flex items-center justify-center gap-1 px-3.5 py-2.5 rounded-full text-xs font-semibold text-center transition-colors cursor-pointer border"
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--nav-btn-active-bg)',
                          borderColor: 'var(--nav-btn-active-border)',
                          color: 'var(--nav-btn-active-text)',
                        }
                      : isAdminLink
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            borderColor: 'var(--accent-border)',
                            color: 'var(--accent-primary)',
                          }
                        : {
                            backgroundColor: 'var(--nav-btn-bg)',
                            borderColor: 'var(--nav-btn-border)',
                            color: 'var(--nav-btn-text)',
                          }
                  }
                >
                  {isAdminLink && <ShieldCheck className="w-3.5 h-3.5 shrink-0" />}
                  <span>{link.label}</span>
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div
              className="flex items-center p-0.5 rounded-full border"
              style={{
                backgroundColor: 'var(--bg-surface-alt)',
                borderColor: 'var(--border-subtle)',
              }}
              role="group"
              aria-label="Theme switcher"
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTheme(opt.id)}
                    aria-pressed={active}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-primary)',
                          }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    <Icon className="w-3 h-3" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {user ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  setMobileOpen(false);
                }}
                className="text-xs font-medium px-3 py-1.5 rounded-full border cursor-pointer"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                Sign Out ({user.name})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onOpenAuth('signin');
                  setMobileOpen(false);
                }}
                className="text-xs font-semibold px-4 py-1.5 rounded-full border cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface-alt)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                Student / Admin Login
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
