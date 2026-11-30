import React, {useCallback, useEffect, useState} from 'react';
import {
  Check,
  Copy,
  Edit3,
  Loader2,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import type {AuthUser, CalendarWithSummary} from '../types/calendar';
import {calendarService} from '../lib/calendarService';
import {formatBytes} from '../lib/mediaUtils';
import {FairyLights, HollySprig} from '../components/FestiveDecor';
import {SupabasePreviewNotice} from '../components/SupabasePreviewNotice';

interface DashboardPageProps {
  user: AuthUser;
  onSelectCalendar: (calendarId: string) => void;
  onSignedOut: () => void;
  onGoHome: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  onSelectCalendar,
  onSignedOut,
  onGoHome,
}) => {
  const [calendars, setCalendars] = useState<CalendarWithSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadCalendars = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await calendarService.listCalendars(user.id);
      setCalendars(list);
      if (list.length === 0) {
        setShowCreateForm(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load calendars.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    void loadCalendars();
  }, [loadCalendars]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !senderName.trim()) {
      setError("Please enter both the recipient's name and your name.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const cal = await calendarService.createCalendar(
        user.id,
        recipientName,
        senderName
      );
      onSelectCalendar(cal.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create calendar.');
      setCreating(false);
    }
  };

  const handleCopyLink = async (cal: CalendarWithSummary) => {
    const url = `${window.location.origin}/c/${cal.share_token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(cal.id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const handleDelete = async (cal: CalendarWithSummary) => {
    try {
      await calendarService.deleteCalendar(user.id, cal.id);
      setCalendars((prev) => prev.filter((item) => item.id !== cal.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete calendar.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF5EB] text-[#2B0B13] flex flex-col">
      <SupabasePreviewNotice />
      <div className="bg-[#420E1B] text-[#FAF5EB]">
        <FairyLights />
        <header className="max-w-5xl mx-auto px-4 sm:px-6 pb-4 pt-1 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onGoHome}
            className="font-display text-xl font-bold text-[#FAF5EB] whitespace-nowrap"
          >
            Little Doors
          </button>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-[#F3E8D6]/75 truncate max-w-[200px]">
              {user.email}
            </span>
            <button
              type="button"
              onClick={async () => {
                await calendarService.signOut();
                onSignedOut();
              }}
              className="min-h-[40px] px-3 rounded-lg border border-[#E2BA64]/35 text-xs font-medium text-[#FAF5EB] hover:bg-[#5A1425] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </header>
      </div>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#3C0B17]">
              Your advent calendars
            </h1>
            <p className="text-sm text-[#4A0E1B]/75 mt-1">
              Create a personalised 24-door calendar or continue wrapping an existing one.
            </p>
          </div>

          {!showCreateForm && (
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="min-h-[44px] px-5 rounded-xl bg-[#9E1B24] text-[#FAF5EB] text-sm font-semibold hover:bg-[#82151D] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New calendar</span>
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#9E1B24]/10 border border-[#9E1B24]/30 px-4 py-3 text-sm text-[#9E1B24]"
          >
            {error}
          </div>
        )}

        {showCreateForm && (
          <section
            aria-labelledby="create-cal-title"
            className="rounded-3xl bg-white border border-[#C89B3C]/40 shadow-sm p-6 sm:p-8 max-w-2xl"
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 id="create-cal-title" className="font-display text-2xl font-semibold text-[#3C0B17]">
                  Who is this calendar for?
                </h2>
                <p className="text-sm text-[#4A0E1B]/75 mt-1">
                  These names appear on the sealed envelope and the star at the top of the calendar.
                </p>
              </div>
              <HollySprig className="w-10 h-10 shrink-0" />
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="recipient-name" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                    Recipient&apos;s name
                  </label>
                  <input
                    id="recipient-name"
                    type="text"
                    required
                    maxLength={80}
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Hannah"
                    className="w-full min-h-[46px] rounded-xl bg-[#FAF5EB]/55 border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
                  />
                </div>

                <div>
                  <label htmlFor="sender-name" className="block text-xs font-semibold text-[#4A0E1B] mb-1.5">
                    Your name (sender)
                  </label>
                  <input
                    id="sender-name"
                    type="text"
                    required
                    maxLength={80}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Tom"
                    className="w-full min-h-[46px] rounded-xl bg-[#FAF5EB]/55 border border-[#4A0E1B]/20 px-3.5 py-2.5 text-sm text-[#2B0B13]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={creating}
                  className="min-h-[46px] px-6 rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-semibold hover:bg-[#5E1424] transition-colors inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {creating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Setting up 24 doors…</span>
                    </>
                  ) : (
                    <span>Start filling 24 doors</span>
                  )}
                </button>
                {calendars.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="min-h-[46px] px-4 rounded-xl text-sm font-medium text-[#4A0E1B]/75 hover:text-[#4A0E1B]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>
        )}

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2.5 text-sm text-[#4A0E1B]/75">
            <Loader2 className="w-5 h-5 animate-spin text-[#9E1B24]" aria-hidden="true" />
            <span>Loading your calendars…</span>
          </div>
        ) : calendars.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-5">
            {calendars.map((cal) => (
              <div
                key={cal.id}
                className="rounded-2xl bg-white border border-[#4A0E1B]/12 p-6 shadow-sm flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#3C0B17]">
                        For {cal.recipient_name}
                      </h2>
                      <p className="text-xs text-[#4A0E1B]/70 mt-0.5 flex flex-wrap items-center gap-2">
                        <span>Made by {cal.sender_name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{cal.is_sent ? 'Sent' : 'Draft'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatBytes(cal.storage_bytes)}</span>
                      </p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="pt-2 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#4A0E1B]/80">
                      <span>Doors filled</span>
                      <span className="font-semibold tabular-nums">{cal.filled_count} / 24</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#4A0E1B]/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#153827] transition-all"
                        style={{width: `${(cal.filled_count / 24) * 100}%`}}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#4A0E1B]/10">
                  <button
                    type="button"
                    onClick={() => onSelectCalendar(cal.id)}
                    className="min-h-[44px] px-4 rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-xs font-semibold hover:bg-[#5E1424] transition-colors inline-flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit doors</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {cal.is_sent && (
                      <button
                        type="button"
                        onClick={() => void handleCopyLink(cal)}
                        className="min-h-[44px] px-3.5 rounded-xl border border-[#4A0E1B]/20 text-xs font-medium text-[#4A0E1B] hover:bg-[#FAF5EB] inline-flex items-center gap-1.5"
                      >
                        {copiedId === cal.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#153827]" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Copy link</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleDelete(cal)}
                      aria-label={`Delete calendar for ${cal.recipient_name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#9E1B24]/75 hover:text-[#9E1B24] hover:bg-[#9E1B24]/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </main>
    </div>
  );
};
