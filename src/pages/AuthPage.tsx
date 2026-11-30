import React, {useState} from 'react';
import {ArrowLeft, Loader2, Lock} from 'lucide-react';
import type {AuthUser} from '../types/calendar';
import {calendarService} from '../lib/calendarService';
import {FairyLights, HollySprig} from '../components/FestiveDecor';
import {SupabasePreviewNotice} from '../components/SupabasePreviewNotice';

interface AuthPageProps {
  onBack: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({onBack, onAuthenticated}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmationNotice(null);

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const user = await calendarService.signInWithPassword(email, password);
        onAuthenticated(user);
      } else {
        const res = await calendarService.signUpWithPassword(email, password);
        if (res.needsEmailConfirmation) {
          setConfirmationNotice(
            'Account created! Please check your inbox and confirm your email address before signing in.'
          );
          setMode('signin');
        } else if (res.user) {
          onAuthenticated(res.user);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF5EB] text-[#2B0B13] flex flex-col">
      <SupabasePreviewNotice />
      <div className="bg-[#420E1B] text-[#FAF5EB]">
        <FairyLights />
        <header className="max-w-4xl mx-auto px-4 sm:px-6 pb-4 pt-1 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 text-sm text-[#F3E8D6] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <span className="font-display text-xl font-bold text-[#FAF5EB]">Little Doors</span>
          <div className="w-14" aria-hidden="true" />
        </header>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl bg-white border border-[#4A0E1B]/12 shadow-lg p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <HollySprig className="w-10 h-10 mx-auto" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3C0B17]">
              {mode === 'signin' ? 'Creator sign in' : 'Create your creator account'}
            </h1>
            <p className="text-sm text-[#4A0E1B]/75">
              Sign in with your email and password to build and edit your advent calendars.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#4A0E1B]/8 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-[#4A0E1B] text-[#FAF5EB]'
                  : 'text-[#4A0E1B]/80 hover:text-[#4A0E1B]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                mode === 'signup'
                  ? 'bg-[#4A0E1B] text-[#FAF5EB]'
                  : 'text-[#4A0E1B]/80 hover:text-[#4A0E1B]'
              }`}
            >
              Create account
            </button>
          </div>

          {confirmationNotice && (
            <div className="rounded-xl bg-[#153827]/10 border border-[#153827]/25 px-4 py-3 text-sm text-[#153827]">
              {confirmationNotice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#9E1B24]/10 border border-[#9E1B24]/30 px-4 py-3 text-sm text-[#9E1B24]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.co.uk"
                className="w-full min-h-[46px] rounded-xl bg-[#FAF5EB]/55 border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[46px] rounded-xl bg-[#FAF5EB]/55 border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-[#9E1B24] text-[#FAF5EB] text-sm font-semibold hover:bg-[#82151D] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Please wait…</span>
                </>
              ) : mode === 'signin' ? (
                <span>Sign in</span>
              ) : (
                <span>Create account</span>
              )}
            </button>
          </form>

          <p className="text-xs text-[#4A0E1B]/65 text-center flex items-center justify-center gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Only you can access and edit your calendars.</span>
          </p>
        </div>
      </main>
    </div>
  );
};
