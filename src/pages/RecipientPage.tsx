import React, {useCallback, useEffect, useState} from 'react';
import {Loader2, RotateCcw} from 'lucide-react';
import type {RecipientCalendarResponse, RecipientDoor} from '../types/calendar';
import {calendarService} from '../lib/calendarService';
import {detectBrowserTimeZone} from '../lib/time';
import {SealedEnvelope} from '../components/SealedEnvelope';
import {CalendarBoard} from '../components/CalendarBoard';
import {FairyLights, HollySprig} from '../components/FestiveDecor';

export const RECIPIENT_TOKEN_STORAGE_KEY = 'littledoors_recipient_token';

interface RecipientPageProps {
  token: string;
  onGoHome: () => void;
}

export const RecipientPage: React.FC<RecipientPageProps> = ({token, onGoHome}) => {
  const [data, setData] = useState<RecipientCalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [envelopeOpened, setEnvelopeOpened] = useState(false);

  // Remember private link so adding to home screen reopens her calendar directly
  useEffect(() => {
    try {
      localStorage.setItem(RECIPIENT_TOKEN_STORAGE_KEY, token);
    } catch {
      // Ignore storage error
    }
  }, [token]);

  const fetchCalendar = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    setError(null);
    try {
      const tz = detectBrowserTimeZone();
      const response = await calendarService.fetchRecipientCalendar(token, tz);
      setData(response);
      setEnvelopeOpened((prev) => prev || response.calendar.envelope_opened);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'We could not open this calendar just now.'
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchCalendar(true);
  }, [fetchCalendar]);

  // Refresh from server when reopening app / returning to tab
  useEffect(() => {
    const handleReopen = () => {
      if (document.visibilityState === 'visible') {
        void fetchCalendar(false);
      }
    };
    const handleFocus = () => void fetchCalendar(false);
    const handlePageShow = () => void fetchCalendar(false);

    document.addEventListener('visibilitychange', handleReopen);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      document.removeEventListener('visibilitychange', handleReopen);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [fetchCalendar]);

  const handleOpenEnvelope = async () => {
    const tz = detectBrowserTimeZone();
    try {
      await calendarService.openRecipientEnvelope(token, tz);
    } catch {
      // Still let her enter the board if fetch succeeded
    }
    setEnvelopeOpened(true);
  };

  const handleOpenDoor = async (doorNumber: number): Promise<RecipientDoor | null> => {
    const result = await calendarService.openRecipientDoor(token, doorNumber);
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        server_now_iso: result.server_now_iso,
        doors: prev.doors.map((d) =>
          d.door_number === doorNumber ? result.door : d
        ),
      };
    });
    return result.door;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#2B0811] to-[#141233] text-[#FAF5EB] flex flex-col">
        <FairyLights />
        <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#E5C16C]" aria-hidden="true" />
          <p className="font-display text-xl text-[#FAF5EB]">
            Unwrapping your calendar…
          </p>
        </div>
      </div>
    );
  }

  // A failed background refresh keeps the calendar already on screen
  if (!data) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#2B0811] to-[#141233] text-[#FAF5EB] flex flex-col">
        <FairyLights />
        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF5EB] text-[#2B0B13] p-7 text-center space-y-4 shadow-2xl border border-[#C89B3C]/40">
            <HollySprig className="w-11 h-11 mx-auto" />
            <h1 className="font-display text-2xl font-bold text-[#3C0B17]">
              Calendar unavailable
            </h1>
            <p className="text-sm text-[#4A0E1B]/80 leading-relaxed">
              {error || 'We could not find a calendar at this link. Please check the link you were sent.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void fetchCalendar(true)}
                className="min-h-[44px] px-5 rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-medium inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Try again</span>
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[44px] px-4 rounded-xl border border-[#4A0E1B]/25 text-sm font-medium text-[#4A0E1B]"
              >
                Little Doors home
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!envelopeOpened) {
    return (
      <SealedEnvelope
        recipientName={data.calendar.recipient_name}
        onOpen={handleOpenEnvelope}
      />
    );
  }

  return (
    <CalendarBoard
      recipientName={data.calendar.recipient_name}
      senderName={data.calendar.sender_name}
      recipientTimezone={data.calendar.recipient_timezone}
      serverNowIso={data.server_now_iso}
      doors={data.doors}
      onOpenDoor={handleOpenDoor}
      onRefreshMidnight={() => fetchCalendar(false)}
    />
  );
};
