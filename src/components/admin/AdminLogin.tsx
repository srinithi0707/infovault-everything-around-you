import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { BrandLogo } from '../BrandLogo';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  googleProvider,
} from '../../lib/firebase';
import type { AdminSessionUser, AdminSlot, AdminSlotStatus } from '../../types/portal';

interface AdminLoginProps {
  onBackToSite: () => void;
  onAuthenticated: (token: string, admin: AdminSessionUser) => void;
}

export function AdminLogin({ onBackToSite, onAuthenticated }: AdminLoginProps) {
  const [slots, setSlots] = useState<AdminSlotStatus[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<AdminSlot>('admin_one');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'setup'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      try {
        const res = await fetch('/api/admin/auth-status');
        if (!res.ok) throw new Error('Unable to load admin status');
        const data = (await res.json()) as { slots: AdminSlotStatus[] };
        if (active && Array.isArray(data.slots)) {
          setSlots(data.slots);
          const first = data.slots.find((s) => s.slot === 'admin_one');
          if (first && !first.configured) {
            setAuthMode('setup');
          }
        }
      } catch {
        if (active) setError('Could not reach the authentication server.');
      } finally {
        if (active) setLoadingSlots(false);
      }
    };
    void loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const currentSlot = slots.find((s) => s.slot === selectedSlot);

  const handleSelectSlot = (slot: AdminSlot) => {
    setSelectedSlot(slot);
    setError(null);
    const meta = slots.find((s) => s.slot === slot);
    if (meta) {
      setAuthMode(meta.configured ? 'login' : 'setup');
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const userEmail = cred.user.email?.toLowerCase() || '';
      if (!cred.user.emailVerified || userEmail !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
        await signOut(auth);
        setError(
          `Signed-in account (${userEmail || 'unknown'}) is not authorized for Google admin access.`,
        );
        return;
      }
      const idToken = await cred.user.getIdToken();
      onAuthenticated(idToken, {
        slot: 'google_admin',
        label: 'Admin One',
        email: cred.user.email || BOOTSTRAP_ADMIN_EMAIL,
        role: 'super_admin',
        permissions: [
          'apk_manage',
          'reviews_moderate',
          'messages_manage',
          'updates_manage',
          'settings_manage',
          'stats_view',
        ],
        authMethod: 'firebase',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleCredentialSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (authMode === 'setup') {
      if (!email.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
        setError('Please enter a valid email address for this admin account.');
        return;
      }
      if (password.length < 8) {
        setError('Choose a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = authMode === 'setup' ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slot: selectedSlot,
          email: email.trim(),
          password,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        admin?: AdminSessionUser;
        error?: string;
      };
      if (!res.ok || !data.token || !data.admin) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token, data.admin);
    } catch {
      setError('Network error while contacting authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-white flex flex-col">
      {/* Top minimal bar */}
      <div className="border-b border-white/10 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToSite}
          className="cursor-pointer"
          aria-label="Back to InfoVault site"
        >
          <BrandLogo variant="dark" size="sm" />
        </button>

        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Public Website
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-white/10 bg-[#141417]">
          {/* Left info column */}
          <div className="lg:col-span-5 p-8 bg-[#0E0E10] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between">
            <div>
              <div className="w-11 h-11 rounded-xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center mb-5">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="font-display font-bold text-2xl text-white mb-2">
                InfoVault Admin Portal
              </h1>
              <p className="text-sm text-[#A1A1AA] leading-relaxed mb-8">
                Restricted management console for uploading Android APK releases, moderating reviews, responding to inquiries, and updating roadmap settings.
              </p>

              <div className="space-y-3">
                {[
                  { label: 'Admin One', role: 'Super Admin · Full Access' },
                  { label: 'Admin Two', role: 'Release Manager · APK & Updates' },
                  { label: 'Admin Three', role: 'Moderator · Reviews & Messages' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-start gap-2.5 text-xs text-[#D4D4D8]"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">{item.label}</p>
                      <p className="text-[#A1A1AA]">{item.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-[11px] text-[#71717A] mt-8 leading-relaxed">
              Credentials are never stored in browser code. Passwords are verified on the server using scrypt hashing and role-based access control.
            </p>
          </div>

          {/* Right auth controls */}
          <div className="lg:col-span-7 p-6 sm:p-8">
            {/* Primary Google Admin Sign-In */}
            <div className="pb-6 border-b border-white/10 mb-6">
              <p className="text-xs font-semibold text-[#A1A1AA] mb-3">
                Official Google Admin Access (Full Database &amp; APK Control)
              </p>
              <button
                type="button"
                disabled={googleLoading}
                onClick={() => void handleGoogleSignIn()}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-white text-[#0D0D0D] hover:bg-[#F4F4F5] disabled:opacity-60 text-sm font-bold transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.9-.1-1.7-.2-2.5H12v4.7h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.3 7.3 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10.1 0 12s.5 3.8 1.3 5.4l4-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"
                  />
                </svg>
                {googleLoading ? 'Signing in...' : 'Sign in with Google Admin'}
              </button>
            </div>

            {/* Individual Admin Slot Selector */}
            <div>
              <p className="text-xs font-semibold text-[#A1A1AA] mb-3 inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#FF6B00]" />
                Individual Admin Account Login
              </p>

              {loadingSlots ? (
                <div className="h-10 bg-white/5 rounded-xl animate-pulse mb-4" />
              ) : (
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0B0B0C] rounded-xl border border-white/10 mb-5">
                  {(['admin_one', 'admin_two', 'admin_three'] as AdminSlot[]).map((slotKey) => {
                    const meta = slots.find((s) => s.slot === slotKey);
                    const active = selectedSlot === slotKey;
                    const label =
                      slotKey === 'admin_one'
                        ? 'Admin One'
                        : slotKey === 'admin_two'
                          ? 'Admin Two'
                          : 'Admin Three';
                    return (
                      <button
                        key={slotKey}
                        type="button"
                        onClick={() => handleSelectSlot(slotKey)}
                        className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#FF6B00] text-white'
                            : 'text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {label}
                        {meta && !meta.configured ? ' *' : ''}
                      </button>
                    );
                  })}
                </div>
              )}

              {currentSlot && !currentSlot.configured && (
                <div className="mb-4 rounded-xl bg-[#FF6B00]/10 border border-[#FF6B00]/30 px-3.5 py-2.5 text-xs text-[#FFD7B8]">
                  <span className="font-semibold text-white">First-Run Setup:</span>{' '}
                  {currentSlot.label} has no password configured yet. Set its initial password below (or configure{' '}
                  <span className="font-mono">
                    {selectedSlot.toUpperCase()}_PASSWORD
                  </span>{' '}
                  in Secrets).
                </div>
              )}

              <form onSubmit={handleCredentialSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1"
                  >
                    Admin Email {authMode === 'setup' ? '*' : '(optional if env uses password only)'}
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required={authMode === 'setup'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] focus:border-[#FF6B00] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1"
                  >
                    Password *
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    minLength={authMode === 'setup' ? 8 : 6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={authMode === 'setup' ? 'Minimum 8 characters' : 'Enter password'}
                    className="w-full rounded-xl border border-white/15 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] focus:border-[#FF6B00] focus:outline-none"
                  />
                </div>

                {authMode === 'setup' && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="block text-xs font-medium text-[#D4D4D8] mb-1"
                    >
                      Confirm Password *
                    </label>
                    <input
                      id="admin-confirm-password"
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-xl border border-white/15 bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#71717A] focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                )}

                {error && (
                  <p className="text-xs text-red-300 bg-red-950/60 border border-red-500/40 rounded-xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || loadingSlots}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E65D00] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {submitting
                    ? 'Verifying...'
                    : authMode === 'setup'
                      ? `Claim & Initialize ${currentSlot?.label || 'Admin'}`
                      : `Sign In as ${currentSlot?.label || 'Admin'}`}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
