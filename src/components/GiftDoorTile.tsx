import {BIG_DAY} from '../lib/time';
import React from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {Check, Gift, Image as ImageIcon, Lock, Mic, Ticket, Type, Video} from 'lucide-react';
import type {DoorContentType, RecipientDoor} from '../types/calendar';
import {formatCountdown} from '../lib/time';
import {GoldStar} from './FestiveDecor';

interface GiftDoorTileProps {
  door: RecipientDoor;
  serverAlignedNowMs: number;
  isOpeningNow: boolean;
  onSelect: (door: RecipientDoor) => void;
}

type WrapTheme = 'burgundy' | 'forest' | 'crimson' | 'cream';

const DOOR_THEMES: WrapTheme[] = [
  'burgundy',
  'forest',
  'cream',
  'crimson',
  'forest',
  'burgundy',
  'crimson',
  'cream',
  'burgundy',
  'forest',
  'crimson',
  'cream',
  'forest',
  'burgundy',
  'cream',
  'crimson',
  'burgundy',
  'forest',
  'crimson',
  'cream',
  'forest',
  'burgundy',
  'crimson',
];

// Asymmetric gift-box sizing across mobile (2-col) and desktop (4-col)
function getDoorSpanClass(doorNumber: number): string {
  if (doorNumber === BIG_DAY) {
    return 'col-span-2 sm:col-span-4 min-h-[168px] sm:min-h-[192px]';
  }
  switch (doorNumber) {
    case 1:
    case 12:
    case 17:
    case 19:
      return 'col-span-2 min-h-[136px] sm:min-h-[152px]';
    case 6:
    case 15:
    case 21:
      return 'col-span-1 sm:col-span-2 min-h-[136px] sm:min-h-[152px]';
    case 4:
    case 9:
      return 'col-span-1 min-h-[152px] sm:min-h-[164px]';
    default:
      return 'col-span-1 min-h-[128px] sm:min-h-[144px]';
  }
}

function getThemeStyles(theme: WrapTheme, isOpened: boolean, isUnlocked: boolean) {
  if (theme === 'cream') {
    return {
      bg: isOpened
        ? 'bg-[#F5EBDA] text-[#3C0B17]'
        : isUnlocked
          ? 'bg-gradient-to-br from-[#FAF5EB] to-[#EFE1C6] text-[#3C0B17]'
          : 'bg-[#E9DEC8]/90 text-[#4A0E1B]/80',
      ribbon: 'bg-[#9E1B24]/85',
      ribbonBorder: 'border-[#7C121A]/30',
      bow: 'text-[#9E1B24]',
      border: 'border-[#C89B3C]/45',
    };
  }
  if (theme === 'forest') {
    return {
      bg: isOpened
        ? 'bg-[#19402C] text-[#FAF5EB]'
        : isUnlocked
          ? 'bg-gradient-to-br from-[#1A4731] to-[#102E1F] text-[#FAF5EB]'
          : 'bg-[#112A1E]/95 text-[#F3E8D6]/85',
      ribbon: 'bg-[#D7AD50]',
      ribbonBorder: 'border-[#F4D78C]/40',
      bow: 'text-[#E5C16C]',
      border: 'border-[#E2BA64]/35',
    };
  }
  if (theme === 'crimson') {
    return {
      bg: isOpened
        ? 'bg-[#8F1922] text-[#FAF5EB]'
        : isUnlocked
          ? 'bg-gradient-to-br from-[#AC1E29] to-[#7F131B] text-[#FAF5EB]'
          : 'bg-[#6F131A]/95 text-[#F3E8D6]/85',
      ribbon: 'bg-[#E5C16C]',
      ribbonBorder: 'border-[#FAF5EB]/30',
      bow: 'text-[#F4D78C]',
      border: 'border-[#E2BA64]/40',
    };
  }
  // burgundy
  return {
    bg: isOpened
      ? 'bg-[#561323] text-[#FAF5EB]'
      : isUnlocked
        ? 'bg-gradient-to-br from-[#65172A] to-[#420C19] text-[#FAF5EB]'
        : 'bg-[#3A0B16]/95 text-[#F3E8D6]/85',
    ribbon: 'bg-[#D9B055]',
    ribbonBorder: 'border-[#F4D78C]/35',
    bow: 'text-[#E5C16C]',
    border: 'border-[#E2BA64]/35',
  };
}

function getContentIcon(type?: DoorContentType) {
  switch (type) {
    case 'text':
      return Type;
    case 'photo':
      return ImageIcon;
    case 'video':
      return Video;
    case 'voice_note':
      return Mic;
    case 'voucher':
      return Ticket;
    default:
      return Gift;
  }
}

export const GiftDoorTile: React.FC<GiftDoorTileProps> = ({
  door,
  serverAlignedNowMs,
  isOpeningNow,
  onSelect,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isBigDay = door.door_number === BIG_DAY;
  const spanClass = getDoorSpanClass(door.door_number);
  const unlockAtMs = Date.parse(door.unlock_at_utc);
  const msRemaining = Math.max(0, unlockAtMs - serverAlignedNowMs);

  const theme = DOOR_THEMES[(door.door_number - 1) % DOOR_THEMES.length];
  const styles = getThemeStyles(theme, door.is_opened, door.is_unlocked);
  const ContentIcon = getContentIcon(door.content_type);

  if (isBigDay) {
    return (
      <motion.button
        type="button"
        onClick={() => onSelect(door)}
        whileTap={prefersReducedMotion ? undefined : {scale: 0.985}}
        animate={
          isOpeningNow && !prefersReducedMotion
            ? {scale: [1, 1.03, 0.98, 1]}
            : undefined
        }
        transition={{duration: 0.4}}
        aria-label={`Door ${BIG_DAY}, Graduation day${door.is_unlocked ? (door.is_opened ? ', opened' : ', unlocked and ready to open') : ', locked'}`}
        className={`${spanClass} group relative rounded-2xl overflow-hidden text-left p-5 sm:p-6 shadow-[0_14px_34px_rgba(0,0,0,0.32)] border-2 border-[#FCE39D]/70 bg-gradient-to-br from-[#F2D27B] via-[#D8AA45] to-[#AE7E20] text-[#2B0B13] focus-visible:ring-2 focus-visible:ring-[#FAF5EB]`}
      >
        {/* Satin burgundy ribbons on the big day */}
        {!door.is_opened && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-5 bg-[#7B1323]/85 shadow-inner"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 bg-[#7B1323]/85 shadow-inner"
            />
          </>
        )}

        <div className="relative z-10 h-full flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 bg-[#FAF5EB]/90 px-3 py-1.5 rounded-xl border border-[#7B1323]/20 shadow-sm">
              <GoldStar className="w-5 h-5 shrink-0" />
              <span className="font-display text-2xl sm:text-3xl font-bold text-[#4A0E1B] tabular-nums leading-none">
                {BIG_DAY}
              </span>
            </div>

            {door.is_opened ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#153827] text-[#FAF5EB] px-2.5 py-1 text-xs font-semibold">
                <Check className="w-3.5 h-3.5 text-[#E5C16C]" aria-hidden="true" />
                Opened
              </span>
            ) : !door.is_unlocked ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#2B0B13]/85 text-[#FAF5EB] px-2.5 py-1 text-xs font-medium tabular-nums">
                <Lock className="w-3.5 h-3.5 text-[#E5C16C]" aria-hidden="true" />
                {formatCountdown(msRemaining)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A0E1B] text-[#FAF5EB] px-3 py-1 text-xs font-semibold shadow-sm">
                Tap to unwrap
              </span>
            )}
          </div>

          <div className="bg-[#FAF5EB]/92 rounded-xl px-4 py-3 border border-[#7B1323]/15 shadow-sm flex items-center justify-between gap-3">
            <div>
              <p className="font-display text-xl sm:text-2xl font-bold text-[#3D0B17]">
                Graduation day
              </p>
              <p className="text-xs text-[#4A0E1B]/75 mt-0.5">
                {door.is_opened
                  ? door.title || '18 December · Tap to view again'
                  : door.is_unlocked
                    ? '18 December · Ready to open'
                    : 'Unlocks 00:00 on 18 December'}
              </p>
            </div>
            <ContentIcon className="w-5 h-5 text-[#9E1B24] shrink-0" aria-hidden="true" />
          </div>
        </div>
      </motion.button>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(door)}
      whileTap={prefersReducedMotion ? undefined : {scale: 0.97}}
      animate={
        isOpeningNow && !prefersReducedMotion
          ? {rotateY: [0, -14, 6, 0], scale: [1, 1.03, 1]}
          : undefined
      }
      transition={{duration: 0.35}}
      aria-label={`Door ${door.door_number}${door.is_unlocked ? (door.is_opened ? ', opened' : ', unlocked and ready to open') : `, locked, unlocks in ${formatCountdown(msRemaining)}`}`}
      className={`${spanClass} group relative rounded-2xl overflow-hidden text-left p-4 border ${styles.border} ${styles.bg} shadow-[0_10px_24px_rgba(0,0,0,0.24)] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#E5C16C]`}
    >
      {/* Wrapped present satin ribbons (untied / hidden once opened) */}
      {!door.is_opened && (
        <>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-3 ${styles.ribbon} opacity-80`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-2.5 ${styles.ribbon} opacity-80`}
          />
          {/* Small bow knot */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#F4D78C]/90 border border-[#7C5817]/40 shadow-sm flex items-center justify-center"
          >
            <div className="w-2 h-2 rounded-full bg-[#4A0E1B]/45" />
          </div>
        </>
      )}

      {/* Subtle opened dashed crease frame */}
      {door.is_opened && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-xl border border-dashed border-current opacity-20"
        />
      )}

      <div className="relative z-10 h-full flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-2">
          <span
            className={`font-display text-2xl sm:text-3xl font-bold tabular-nums leading-none px-2 py-1 rounded-lg ${
              theme === 'cream'
                ? 'bg-white/80 text-[#4A0E1B]'
                : 'bg-black/25 text-[#FAF5EB]'
            }`}
          >
            {door.door_number}
          </span>

          {door.is_opened ? (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                theme === 'cream'
                  ? 'bg-[#153827] text-[#FAF5EB]'
                  : 'bg-[#FAF5EB]/18 text-[#F4D78C]'
              }`}
            >
              <Check className="w-3 h-3" aria-hidden="true" />
              Opened
            </span>
          ) : !door.is_unlocked ? (
            <span
              className={`inline-flex items-center justify-center w-7 h-7 rounded-lg ${
                theme === 'cream' ? 'bg-[#4A0E1B]/12 text-[#4A0E1B]' : 'bg-black/25 text-[#F4D78C]'
              }`}
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          ) : (
            <span
              className={`inline-flex items-center justify-center w-7 h-7 rounded-lg ${
                theme === 'cream' ? 'bg-[#9E1B24] text-[#FAF5EB]' : 'bg-[#E5C16C] text-[#2B0B13]'
              }`}
            >
              <Gift className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          )}
        </div>

        <div className="mt-auto">
          {door.is_opened ? (
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium max-w-full ${
                theme === 'cream'
                  ? 'bg-white/85 text-[#3C0B17]'
                  : 'bg-black/30 text-[#FAF5EB]'
              }`}
            >
              <ContentIcon className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
              <span className="truncate">
                {door.content_type === 'empty'
                  ? 'Surprise on its way'
                  : door.title || 'View surprise'}
              </span>
            </div>
          ) : door.is_unlocked ? (
            <span
              className={`inline-block rounded-lg px-2.5 py-1 text-xs font-semibold ${
                theme === 'cream'
                  ? 'bg-[#4A0E1B] text-[#FAF5EB]'
                  : 'bg-[#FAF5EB]/90 text-[#2B0B13]'
              }`}
            >
              Open
            </span>
          ) : (
            <span
              className={`inline-block rounded-lg px-2 py-1 text-[11px] font-medium tabular-nums ${
                theme === 'cream'
                  ? 'bg-white/80 text-[#4A0E1B]'
                  : 'bg-black/35 text-[#F3E8D6]'
              }`}
            >
              {formatCountdown(msRemaining)}
            </span>
          )}
        </div>
      </div>
    </motion.button>
  );
};
