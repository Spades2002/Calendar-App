import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useReducedMotion} from 'motion/react';
import {Eye, Mail, RotateCcw} from 'lucide-react';
import type {RecipientDoor} from '../types/calendar';
import {FairyLights, GoldStar, HollySprig, Snowfall} from './FestiveDecor';
import {GiftDoorTile} from './GiftDoorTile';
import {DoorRevealModal} from './DoorRevealModal';
import {PWAInstallButton, RecipientHomeScreenTip} from './PWAInstallControls';

interface CalendarBoardProps {
  recipientName: string;
  senderName: string;
  recipientTimezone: string;
  serverNowIso: string;
  doors: RecipientDoor[];
  isPreview?: boolean;
  onExitPreview?: () => void;
  onShowEnvelopePreview?: () => void;
  onOpenDoor: (doorNumber: number) => Promise<RecipientDoor | null>;
  onRefreshMidnight?: () => Promise<void>;
}

export const CalendarBoard: React.FC<CalendarBoardProps> = ({
  recipientName,
  senderName,
  recipientTimezone,
  serverNowIso,
  doors,
  isPreview = false,
  onExitPreview,
  onShowEnvelopePreview,
  onOpenDoor,
  onRefreshMidnight,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedDoor, setSelectedDoor] = useState<RecipientDoor | null>(null);
  const [openingDoorNumber, setOpeningDoorNumber] = useState<number | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Sync clock offset strictly from server timestamp, never trusting device clock
  const serverBaseMs = useMemo(() => Date.parse(serverNowIso) || Date.now(), [serverNowIso]);
  const clientAtSyncMs = useMemo(() => Date.now(), [serverNowIso]);
  const [serverAlignedNowMs, setServerAlignedNowMs] = useState<number>(serverBaseMs);
  const midnightTriggeredRef = useRef<string | null>(null);

  useEffect(() => {
    setServerAlignedNowMs(serverBaseMs);
    const interval = window.setInterval(() => {
      const elapsed = Math.max(0, Date.now() - clientAtSyncMs);
      setServerAlignedNowMs(serverBaseMs + elapsed);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [serverBaseMs, clientAtSyncMs]);

  // Automatically refresh from server when the next locked door reaches 00:00
  useEffect(() => {
    if (isPreview || !onRefreshMidnight) return;
    const nextLocked = doors
      .filter((d) => !d.is_unlocked)
      .sort((a, b) => Date.parse(a.unlock_at_utc) - Date.parse(b.unlock_at_utc))[0];

    if (!nextLocked) return;

    const unlockAtMs = Date.parse(nextLocked.unlock_at_utc);
    if (
      serverAlignedNowMs >= unlockAtMs + 400 &&
      midnightTriggeredRef.current !== nextLocked.unlock_at_utc
    ) {
      midnightTriggeredRef.current = nextLocked.unlock_at_utc;
      void onRefreshMidnight();
    }
  }, [doors, isPreview, onRefreshMidnight, serverAlignedNowMs]);

  const openedCount = doors.filter((d) => d.is_opened).length;

  const handleDoorTap = async (door: RecipientDoor) => {
    setErrorBanner(null);
    if (!door.is_unlocked) {
      setSelectedDoor(door);
      return;
    }

    // Real recipients re-request opened doors, as media links expire after 5 minutes
    if (door.is_opened && isPreview) {
      setSelectedDoor(door);
      return;
    }

    setOpeningDoorNumber(door.door_number);
    try {
      if (!prefersReducedMotion) {
        await new Promise((r) => setTimeout(r, 280));
      }
      const revealed = await onOpenDoor(door.door_number);
      setSelectedDoor(revealed ?? door);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Could not open this door just now.'
      );
    } finally {
      setOpeningDoorNumber(null);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#2B0811] via-[#3E0D19] to-[#122C20] text-[#FAF5EB] pb-16 overflow-x-hidden">
      <FairyLights className="relative z-20" />
      <Snowfall />

      {isPreview && (
        <div className="relative z-30 bg-[#153827]/95 border-b border-[#E2BA64]/35 px-4 py-2.5">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#FAF5EB]">
              <Eye className="w-4 h-4 text-[#E2BA64] shrink-0" aria-hidden="true" />
              <span>Creator preview · All 24 doors unlocked for you</span>
            </div>
            <div className="flex items-center gap-2">
              {onShowEnvelopePreview && (
                <button
                  type="button"
                  onClick={onShowEnvelopePreview}
                  className="min-h-[38px] px-3 rounded-lg border border-[#E2BA64]/45 text-xs font-medium text-[#F4D78C] hover:bg-[#1E4A34] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  Preview envelope
                </button>
              )}
              {onExitPreview && (
                <button
                  type="button"
                  onClick={onExitPreview}
                  className="min-h-[38px] px-3.5 rounded-lg bg-[#E2BA64] text-[#2B0B13] text-xs font-semibold hover:bg-[#EDD086] transition-colors whitespace-nowrap"
                >
                  Back to editor
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="relative z-20 max-w-4xl mx-auto px-4 sm:px-6 pt-3 sm:pt-6">
        {/* Recipient Header */}
        <header className="text-center space-y-3 pb-6">
          <div className="flex items-center justify-between gap-3">
            <span className="font-display text-sm font-semibold tracking-wide text-[#F4D78C]/90">
              Little Doors
            </span>
            {!isPreview && <PWAInstallButton variant="dark" />}
          </div>

          <div className="pt-2 flex flex-col items-center">
            <HollySprig className="w-11 h-11 mb-1" />
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#FAF5EB] tracking-tight text-balance">
              For {recipientName}
            </h1>

            {/* "made by [sender]" star */}
            <div className="mt-3 inline-flex items-center gap-2.5 px-4 py-1.5 rounded-xl bg-[#24060E]/65 border border-[#E2BA64]/40 shadow-sm">
              <GoldStar className="w-5 h-5 shrink-0" />
              <span className="font-handwritten text-xl sm:text-2xl text-[#F4D78C] leading-none">
                made by {senderName}
              </span>
              <GoldStar className="w-5 h-5 shrink-0" />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#F3E8D6]/75">
              <span className="tabular-nums">{openedCount} of 24 doors opened</span>
              <span aria-hidden="true">·</span>
              <span>Time zone: {recipientTimezone}</span>
            </div>
          </div>
        </header>

        {/* Optional Add to Home Screen Tip */}
        {!isPreview && (
          <div className="mb-6">
            <RecipientHomeScreenTip />
          </div>
        )}

        {errorBanner && (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-[#9E1B24]/90 border border-[#E2BA64]/40 px-4 py-3 text-sm text-[#FAF5EB] flex items-center justify-between gap-3"
          >
            <span>{errorBanner}</span>
            {onRefreshMidnight && (
              <button
                type="button"
                onClick={() => {
                  setErrorBanner(null);
                  void onRefreshMidnight();
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4D78C] underline underline-offset-4 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Refresh
              </button>
            )}
          </div>
        )}

        {/* 24 Gift-Box Doors */}
        <section aria-label="24 Advent Doors" className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {doors.map((door) => (
            <GiftDoorTile
              key={door.door_number}
              door={door}
              serverAlignedNowMs={serverAlignedNowMs}
              isOpeningNow={openingDoorNumber === door.door_number}
              onSelect={handleDoorTap}
            />
          ))}
        </section>
      </div>

      {selectedDoor && (
        <DoorRevealModal
          door={selectedDoor}
          senderName={senderName}
          recipientName={recipientName}
          serverAlignedNowMs={serverAlignedNowMs}
          isPreview={isPreview}
          onClose={() => setSelectedDoor(null)}
        />
      )}
    </div>
  );
};
