import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { AdminUserSession } from './AdminTypes';

interface AdminLoginViewProps {
  setupRequired: boolean;
  hasRecoveryPasscode: boolean;
  onAuthenticated: (token: string, user: AdminUserSession) => void;
}

type AuthMode = 'login' | 'setup' | 'forgot' | 'reset';

const INPUT_CLASS =
  'mt-1.5 w-full border border-[#3A332B] bg-[#1D1A16] px-3.5 py-2.5 text-sm text-[#F8F4EC] placeholder:text-[#8E7F6B] outline-none transition-colors focus:border-[#C2A477]';

export function AdminLoginView({
  setupRequired,
  hasRecoveryPasscode,
  onAuthenticated,
}: AdminLoginViewProps) {
  const [mode, setMode] = useState<AuthMode>(setupRequired ? 'setup' : 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [recoveryPasscode, setRecoveryPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      if (mode === 'setup') {
        const res = await fetch('/api/admin/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fullName, email, password }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          token?: string;
          user?: AdminUserSession;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.token || !data.user) {
          throw new Error(data.error || 'Could not initialize Super Admin account.');
        }
        onAuthenticated(data.token, data.user);
        return;
      }

      if (mode === 'login') {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          token?: string;
          user?: AdminUserSession;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.token || !data.user) {
          throw new Error(data.error || 'Invalid email or password.');
        }
        onAuthenticated(data.token, data.user);
        return;
      }

      if (mode === 'forgot') {
        const res = await fetch('/api/admin/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
        if (!res.ok) {
          throw new Error(data.error || 'Unable to initiate password recovery.');
        }
        setNotice(
          data.message ||
            'If an administrator account matches that email, reset instructions have been prepared. Check server logs or use your recovery passcode.'
        );
        setMode('reset');
        return;
      }

      if (mode === 'reset') {
        const res = await fetch('/api/admin/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            resetToken: resetToken.trim() || undefined,
            recoveryPasscode: recoveryPasscode.trim() || undefined,
            newPassword: password,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Could not reset password.');
        }
        setNotice(data.message || 'Password updated cleanly. You may now sign in.');
        setPassword('');
        setResetToken('');
        setRecoveryPasscode('');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#14120F] text-[#F8F4EC] flex flex-col justify-between px-6 py-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[0.68rem] uppercase tracking-[0.2em] text-[#C2A477] transition-colors hover:text-[#F8F4EC]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Maison Storefront
        </Link>
        <span className="text-[0.62rem] uppercase tracking-[0.26em] text-[#A89A84]">
          Private Executive Suite
        </span>
      </div>

      <div className="mx-auto my-10 w-full max-w-md border border-[#3A332B] bg-[#181511] p-8 md:p-10">
        <div className="border-b border-[#2D2720] pb-6 text-center">
          <p className="text-[0.6rem] uppercase tracking-[0.34em] text-[#C2A477]">
            MAISON SHAMIMA · شَمِيمَة
          </p>
          <h1 className="mt-2 font-display text-3xl font-normal tracking-wide text-[#F8F4EC]">
            {mode === 'setup'
              ? 'Initialize Atelier Admin'
              : mode === 'forgot'
                ? 'Account Recovery'
                : mode === 'reset'
                  ? 'Reset Password'
                  : 'Atelier Administration'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#B6A996]">
            {mode === 'setup'
              ? 'Create the primary Super Admin account to unlock product catalogue, direct orders, inventory, and bespoke clienteling.'
              : mode === 'forgot'
                ? 'Enter your administrator email to initiate a one-time security token.'
                : mode === 'reset'
                  ? 'Confirm your security token or configured recovery passcode alongside your new password.'
                  : 'Sign in with your Maison Shamima administrator credentials.'}
          </p>
        </div>

        {notice && (
          <div className="mt-5 border border-[#C2A477]/50 bg-[#231E17] px-3.5 py-2.5 text-xs leading-relaxed text-[#E9DFC9]">
            {notice}
          </div>
        )}

        {error && (
          <div className="mt-5 border border-[#9E3B46] bg-[#2D1417] px-3.5 py-2.5 text-xs leading-relaxed text-[#F5C7CC]">
            {error}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          {mode === 'setup' && (
            <label className="block">
              <span className="text-[0.62rem] uppercase tracking-[0.2em] text-[#C2A477]">
                Full Name
              </span>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Shamima Al-Mansoor"
                className={INPUT_CLASS}
              />
            </label>
          )}

          <label className="block">
            <span className="text-[0.62rem] uppercase tracking-[0.2em] text-[#C2A477]">
              Administrator Email
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="director@maisonshamima.com"
              className={INPUT_CLASS}
            />
          </label>

          {mode === 'reset' && (
            <>
              <label className="block">
                <span className="text-[0.62rem] uppercase tracking-[0.2em] text-[#C2A477]">
                  One-Time Reset Token (Optional if using Passcode)
                </span>
                <input
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste reset token"
                  className={INPUT_CLASS}
                />
              </label>

              {hasRecoveryPasscode && (
                <label className="block">
                  <span className="text-[0.62rem] uppercase tracking-[0.2em] text-[#C2A477]">
                    Atelier Recovery Passcode
                  </span>
                  <input
                    type="password"
                    value={recoveryPasscode}
                    onChange={(e) => setRecoveryPasscode(e.target.value)}
                    placeholder="ADMIN_PASSCODE"
                    className={INPUT_CLASS}
                  />
                </label>
              )}
            </>
          )}

          {(mode === 'setup' || mode === 'login' || mode === 'reset') && (
            <label className="block">
              <span className="text-[0.62rem] uppercase tracking-[0.2em] text-[#C2A477]">
                {mode === 'reset' ? 'New Password (min 8 chars)' : 'Password'}
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'login' ? 6 : 8}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`${INPUT_CLASS} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 pt-1 text-[#A89A84] hover:text-[#F8F4EC] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 border border-[#C2A477] bg-[#C2A477] px-5 py-3 text-[0.68rem] font-medium uppercase tracking-[0.22em] text-[#14120F] transition-colors hover:bg-[#D5B98C] disabled:opacity-60 cursor-pointer"
          >
            {mode === 'setup' ? (
              <ShieldCheck className="h-4 w-4" />
            ) : mode === 'forgot' || mode === 'reset' ? (
              <KeyRound className="h-4 w-4" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span>
              {submitting
                ? 'Authenticating…'
                : mode === 'setup'
                  ? 'Create Super Admin & Enter'
                  : mode === 'forgot'
                    ? 'Generate Reset Token'
                    : mode === 'reset'
                      ? 'Update Password'
                      : 'Sign In to Dashboard'}
            </span>
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#2D2720] pt-4 text-[0.7rem] text-[#A89A84]">
          {!setupRequired && mode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setMode('forgot');
              }}
              className="underline decoration-[#806747] underline-offset-4 hover:text-[#C2A477] cursor-pointer"
            >
              Forgot Password?
            </button>
          )}
          {!setupRequired && mode === 'login' && hasRecoveryPasscode && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setMode('reset');
              }}
              className="hover:text-[#C2A477] cursor-pointer"
            >
              Reset with Passcode
            </button>
          )}
          {(mode === 'forgot' || mode === 'reset') && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setNotice('');
                setMode('login');
              }}
              className="underline decoration-[#806747] underline-offset-4 hover:text-[#C2A477] cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>

      <p className="text-center text-[0.62rem] uppercase tracking-[0.22em] text-[#6E6353]">
        Protected Session · In-Memory Bearer Authentication · Maison Shamima
      </p>
    </div>
  );
}
