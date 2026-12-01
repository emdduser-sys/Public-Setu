import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const TeamLoginGate: React.FC = () => {
  const {
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithPassword,
    setSessionFromBootstrap,
    refreshTeamSession,
  } = useApp();

  const [needsBootstrap, setNeedsBootstrap] = useState<boolean | null>(null);
  const [requiresPasscode, setRequiresPasscode] = useState(false);

  const [mode, setMode] = useState<'google' | 'password'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [setupPasscode, setSetupPasscode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/team/auth/bootstrap-status')
      .then((r) => r.json())
      .then((d) => {
        setNeedsBootstrap(Boolean(d.needsBootstrap));
        setRequiresPasscode(Boolean(d.requiresPasscode));
      })
      .catch(() => setNeedsBootstrap(false));
  }, []);

  const handleGoogleLogin = async () => {
    setLocalError(null);
    clearAuthError();
    setSubmitting(true);
    await signInWithGoogle();
    setSubmitting(false);
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();
    setSubmitting(true);
    await signInWithPassword(email, password);
    setSubmitting(false);
  };

  const handleBootstrapPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/team/auth/bootstrap-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, setupPasscode }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setLocalError(data.error || 'Setup failed.');
      } else {
        setSessionFromBootstrap(data.token, data.user);
      }
    } catch {
      setLocalError('Network error during initial administrator setup.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapGoogle = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      const { auth, googleAuthProvider } = await import('../../lib/firebase.ts');
      const { signInWithPopup } = await import('firebase/auth');
      const result = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await result.user.getIdToken();
      const resp = await fetch('/api/team/auth/bootstrap-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ setupPasscode }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setLocalError(data.error || 'Google Super Admin setup failed.');
      } else {
        await refreshTeamSession(idToken);
      }
    } catch (err: any) {
      setLocalError(err?.message || 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (needsBootstrap === null) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#172C62]" />
      </div>
    );
  }

  const displayedError = localError || authError;

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-14">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="bg-[#172C62] text-white px-6 py-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-300 mb-1">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Authorised Personnel Only</span>
          </div>
          <h1 className="font-display font-bold text-2xl">
            {needsBootstrap ? 'Initial Super Administrator Setup' : 'PUBLIC SETU Team Area Sign-In'}
          </h1>
          <p className="mt-1.5 text-xs text-blue-100 leading-relaxed">
            {needsBootstrap
              ? 'No Super Administrator is registered yet. Complete this one-time server-side setup to claim Super Administrator access. Once claimed, public setup locks permanently.'
              : 'Private complaint management, waste request verification, and administrative tools.'}
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-5">
          {displayedError && (
            <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium" role="alert">
              {displayedError}
            </div>
          )}

          {needsBootstrap ? (
            <div className="space-y-5">
              {requiresPasscode && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Initial Setup Passcode (from server environment) *
                  </label>
                  <input
                    type="password"
                    value={setupPasscode}
                    onChange={(e) => setSetupPasscode(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleBootstrapGoogle}
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#710044] hover:bg-[#50002F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Claim Super Admin via Google Sign-In</span>
              </button>

              <div className="relative text-center">
                <span className="px-2 bg-white text-xs text-slate-400 relative z-10">
                  Or create email &amp; password administrator credentials
                </span>
                <div className="border-t border-slate-200 absolute inset-x-0 top-1/2" />
              </div>

              <form onSubmit={handleBootstrapPassword} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Administrator Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Strong Password (min 8 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#172C62] hover:bg-[#10204A] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  <span>Create Initial Super Administrator</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex p-1 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setMode('google')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                    mode === 'google' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Google Sign-In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('password')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                    mode === 'password' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Email &amp; Password
                </button>
              </div>

              {mode === 'google' ? (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Sign in with your authorised Google account. Your email must be registered in the Team Management directory by an administrator.
                  </p>
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md bg-[#710044] hover:bg-[#50002F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    <span>Continue with Google Sign-In</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePasswordLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Team Email *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#172C62] hover:bg-[#10204A] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                    <span>Sign In Securely</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
