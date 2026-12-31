import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  GraduationCap,
  Lock,
  ShieldCheck,
  User,
  X,
  Zap,
} from 'lucide-react';
import type { CoordinatorUser } from '../types';
import { COLLEGE_DEPARTMENTS } from '../data/campusOptions';

interface AuthModalProps {
  open: boolean;
  initialTab?: 'student' | 'admin';
  onClose: () => void;
  onAuthenticate: (user: CoordinatorUser) => void;
}

const DEMO_ADMIN_EMAIL = 'admin@college.edu';
const DEMO_ADMIN_PASS = 'admin123';

export function AuthModal({
  open,
  initialTab = 'student',
  onClose,
  onAuthenticate,
}: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<'student' | 'admin'>(initialTab);
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentDept, setStudentDept] = useState<string>(COLLEGE_DEPARTMENTS[0]);

  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setError('');
    }
  }, [open, initialTab]);

  if (!open) return null;

  const handleInstantStudent = () => {
    onAuthenticate({
      name: 'Aarav Kulkarni',
      email: 'aarav.kulkarni@college.edu',
      role: 'Student',
      roleType: 'student',
      club: 'BCA / CS Dept',
    });
    onClose();
  };

  const handleStudentSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedEmail = studentEmail.trim();
    const inferredName =
      studentName.trim() ||
      (cleanedEmail ? cleanedEmail.split('@')[0]?.replace(/[._-]/g, ' ') : '') ||
      'Campus Student';

    onAuthenticate({
      name: inferredName.replace(/\b\w/g, (c) => c.toUpperCase()),
      email: cleanedEmail || 'student@college.edu',
      role: 'Student',
      roleType: 'student',
      club: studentDept.trim() || 'Student Council',
    });
    onClose();
  };

  const handleDemoAdmin = () => {
    onAuthenticate({
      name: 'Dr. Meera Deshmukh',
      email: DEMO_ADMIN_EMAIL,
      role: 'Admin · Faculty',
      roleType: 'admin',
      club: 'Faculty Event Coordinator',
    });
    onClose();
  };

  const handleAdminSubmit = (e: FormEvent) => {
    e.preventDefault();
    const emailNorm = adminEmail.trim().toLowerCase();
    const passVal = adminPassword.trim();

    if (!emailNorm || !passVal) {
      setError('Please enter both faculty email and password.');
      return;
    }

    if (emailNorm !== DEMO_ADMIN_EMAIL || passVal !== DEMO_ADMIN_PASS) {
      setError('Invalid credentials. Use admin@college.edu / admin123 or click Demo Teacher Admin Login.');
      return;
    }

    setError('');
    handleDemoAdmin();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Header */}
        <div
          className="px-6 py-5 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: activeTab === 'admin' ? 'var(--nav-btn-active-bg)' : 'var(--accent-primary)',
                color: activeTab === 'admin' ? 'var(--nav-btn-active-text)' : 'var(--accent-primary-ink)',
              }}
            >
              {activeTab === 'admin' ? (
                <ShieldCheck className="w-4 h-4" />
              ) : (
                <GraduationCap className="w-4 h-4" />
              )}
            </span>
            <div>
              <h2
                className="font-display-serif text-lg font-semibold leading-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {activeTab === 'admin' ? 'Teacher / Admin Login' : 'Student Login'}
              </h2>
              <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                {activeTab === 'admin'
                  ? 'Full event management, approvals & registrations'
                  : 'Register for campus events & select your needs'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Role Switcher Tabs */}
          <div
            className="grid grid-cols-2 p-1 rounded-full border gap-1"
            style={{
              backgroundColor: 'var(--bg-surface-alt)',
              borderColor: 'var(--border-subtle)',
            }}
            role="tablist"
            aria-label="Login role selector"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'student'}
              onClick={() => {
                setActiveTab('student');
                setError('');
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer"
              style={
                activeTab === 'student'
                  ? {
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                    }
                  : { color: 'var(--text-muted)' }
              }
            >
              <User className="w-3.5 h-3.5" />
              <span>Student Login</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'admin'}
              onClick={() => {
                setActiveTab('admin');
                setError('');
              }}
              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer"
              style={
                activeTab === 'admin'
                  ? {
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
                    }
                  : { color: 'var(--text-muted)' }
              }
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Teacher / Admin</span>
            </button>
          </div>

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

          {activeTab === 'student' ? (
            <>
              {/* 1-Click Student Login */}
              <button
                type="button"
                onClick={handleInstantStudent}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-full text-sm font-semibold transition-opacity hover:opacity-90 shadow-md cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-ink)',
                }}
              >
                <Zap className="w-4 h-4" />
                <span>Continue as Student</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
                <span
                  className="text-[11px] uppercase tracking-widest"
                  style={{ color: 'var(--text-muted)' }}
                >
                  or enter your details
                </span>
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
              </div>

              <form onSubmit={handleStudentSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      className="block text-xs font-medium mb-1"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Priya Nair"
                      className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
                    />
                  </div>
                  <div>
                    <label
                      className="block text-xs font-medium mb-1"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Department
                    </label>
                    <select
                      value={studentDept}
                      onChange={(e) => setStudentDept(e.target.value)}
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
                <div>
                  <label
                    className="block text-xs font-medium mb-1"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    College Email
                  </label>
                  <input
                    type="email"
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                    placeholder="you@college.edu"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Sign In as Student
                </button>
              </form>
            </>
          ) : (
            <>
              {/* Convenient 1-Click Demo Teacher Admin Login */}
              <button
                type="button"
                onClick={handleDemoAdmin}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-full text-sm font-semibold transition-opacity hover:opacity-90 shadow-md cursor-pointer"
                style={{
                  backgroundColor: 'var(--nav-btn-active-bg)',
                  color: 'var(--nav-btn-active-text)',
                }}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Demo Teacher Admin Login</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
                <span
                  className="text-[11px] uppercase tracking-widest"
                  style={{ color: 'var(--text-muted)' }}
                >
                  or sign in manually
                </span>
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
              </div>

              <form onSubmit={handleAdminSubmit} className="space-y-3">
                <div>
                  <label
                    htmlFor="admin-email-input"
                    className="block text-xs font-medium mb-1"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Faculty Email
                  </label>
                  <input
                    id="admin-email-input"
                    type="email"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@college.edu"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm surface-input"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-password-input"
                    className="block text-xs font-medium mb-1"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <Lock
                      className="w-3.5 h-3.5 absolute left-3 pointer-events-none"
                      style={{ color: 'var(--text-muted)' }}
                    />
                    <input
                      id="admin-password-input"
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="admin123"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl text-sm surface-input"
                    />
                  </div>
                </div>
                <p
                  className="text-[11px] font-mono px-2.5 py-1.5 rounded-lg border"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-muted)',
                  }}
                >
                  Demo credentials: admin@college.edu / admin123
                </p>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface-alt)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Log In as Teacher / Admin
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
