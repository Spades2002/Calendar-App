import {BIG_DAY} from '../lib/time';
import React, {useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {Clock, Gift, ImageOff, Lock, Sparkles, Ticket, X} from 'lucide-react';
import type {RecipientDoor} from '../types/calendar';
import {formatCountdown, formatUnlockDateLabel} from '../lib/time';
import {GoldStar, HollySprig} from './FestiveDecor';

interface DoorRevealModalProps {
  door: RecipientDoor;
  senderName: string;
  recipientName: string;
  serverAlignedNowMs: number;
  isPreview?: boolean;
  onClose: () => void;
}

export const DoorRevealModal: React.FC<DoorRevealModalProps> = ({
  door,
  senderName,
  recipientName,
  serverAlignedNowMs,
  isPreview = false,
  onClose,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [imageFailed, setImageFailed] = useState(false);
  const unlockAtMs = Date.parse(door.unlock_at_utc);
  const msRemaining = Math.max(0, unlockAtMs - serverAlignedNowMs);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="door-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={prefersReducedMotion ? false : {opacity: 0, y: 24, scale: 0.98}}
        animate={{opacity: 1, y: 0, scale: 1}}
        transition={{duration: prefersReducedMotion ? 0.1 : 0.28, ease: [0.16, 1, 0.3, 1]}}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#FAF5EB] text-[#2B0B13] shadow-2xl border border-[#C89B3C]/45 overflow-hidden max-h-[90vh] flex flex-col paper-texture"
      >
        {/* Header bar */}
        <div
          className={`px-6 py-4 flex items-center justify-between gap-4 border-b border-[#4A0E1B]/12 ${
            door.door_number === BIG_DAY
              ? 'bg-gradient-to-r from-[#E5C16C]/45 to-[#FAF5EB]'
              : 'bg-[#F3E8D6]/70'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {door.door_number === BIG_DAY ? (
              <GoldStar className="w-5 h-5 shrink-0" />
            ) : (
              <span className="w-7 h-7 rounded-lg bg-[#4A0E1B] text-[#FAF5EB] font-display text-sm font-bold flex items-center justify-center tabular-nums">
                {door.door_number}
              </span>
            )}
            <div>
              <h2 id="door-modal-title" className="font-display text-lg font-semibold text-[#3C0B17]">
                {door.door_number === BIG_DAY
                  ? 'Door 18 · Graduation day'
                  : `Door ${door.door_number} · ${door.door_number} December`}
              </h2>
              {isPreview && (
                <p className="text-[11px] text-[#153827] font-medium">
                  Creator preview mode
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close door"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#4A0E1B]/70 hover:text-[#4A0E1B] hover:bg-[#4A0E1B]/8 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {!door.is_unlocked ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#4A0E1B] text-[#E5C16C] flex items-center justify-center mx-auto shadow-md">
                <Lock className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-xl font-semibold text-[#3C0B17]">
                  Patience, {recipientName}
                </h3>
                <p className="text-sm text-[#4A0E1B]/80 max-w-xs mx-auto leading-relaxed">
                  This little door is still tied up with ribbon. It opens at{' '}
                  <strong className="font-semibold text-[#3C0B17]">
                    {formatUnlockDateLabel(door.door_number)}
                  </strong>{' '}
                  in your time zone.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#4A0E1B]/8 px-4 py-2.5 text-sm font-semibold text-[#4A0E1B] tabular-nums">
                <Clock className="w-4 h-4 text-[#9E1B24]" aria-hidden="true" />
                <span>Opens in {formatCountdown(msRemaining)}</span>
              </div>
            </div>
          ) : door.content_type === 'empty' || !door.content_type ? (
            <div className="py-6 text-center space-y-4">
              <HollySprig className="w-12 h-12 mx-auto" />
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-semibold text-[#3C0B17]">
                  A surprise is on its way
                </h3>
                <p className="text-sm text-[#4A0E1B]/80 max-w-xs mx-auto leading-relaxed">
                  {senderName} is still finishing the wrapping on Door {door.door_number}. Check back a little later!
                </p>
              </div>
              <div className="inline-flex items-center gap-2 text-xs text-[#9E1B24] font-medium">
                <Gift className="w-4 h-4" aria-hidden="true" />
                <span>Little Doors · Kept warm for you</span>
              </div>
            </div>
          ) : door.content_type === 'text' ? (
            <div className="rounded-2xl bg-white/85 border border-[#C89B3C]/30 p-6 shadow-sm space-y-3">
              {door.title && (
                <h3 className="font-display text-2xl font-semibold text-[#3C0B17]">
                  {door.title}
                </h3>
              )}
              <p className="text-base text-[#2B0B13]/90 whitespace-pre-wrap leading-relaxed">
                {door.text_content}
              </p>
              <p className="pt-3 font-handwritten text-2xl text-[#9E1B24]">
                With love, {senderName}
              </p>
            </div>
          ) : door.content_type === 'photo' ? (
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden bg-[#2B0B13]/8 border border-[#C89B3C]/35 shadow-sm">
                {door.media_url && !imageFailed ? (
                  <img
                    src={door.media_url}
                    alt={door.title || `Photo behind door ${door.door_number}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="w-full max-h-[55vh] object-contain bg-[#1E080E]"
                  />
                ) : (
                  <div className="py-12 px-6 text-center text-[#4A0E1B]/70 space-y-2">
                    <ImageOff className="w-8 h-8 mx-auto opacity-60" aria-hidden="true" />
                    <p className="text-sm">
                      Photo preview expired or unavailable. Refresh the page to fetch a fresh link.
                    </p>
                  </div>
                )}
              </div>
              {(door.title || door.text_content) && (
                <div className="rounded-2xl bg-white/80 border border-[#4A0E1B]/10 p-4 space-y-1">
                  {door.title && (
                    <h3 className="font-display text-lg font-semibold text-[#3C0B17]">
                      {door.title}
                    </h3>
                  )}
                  {door.text_content && (
                    <p className="text-sm text-[#2B0B13]/85 whitespace-pre-wrap leading-relaxed">
                      {door.text_content}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : door.content_type === 'video' ? (
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden bg-black border border-[#C89B3C]/35 shadow-sm">
                {door.media_url ? (
                  <video
                    src={door.media_url}
                    controls
                    playsInline
                    className="w-full max-h-[55vh]"
                  />
                ) : (
                  <div className="py-12 px-6 text-center text-[#FAF5EB]/80 text-sm">
                    Video unavailable right now. Refresh to reload a secure link.
                  </div>
                )}
              </div>
              {(door.title || door.text_content) && (
                <div className="rounded-2xl bg-white/80 border border-[#4A0E1B]/10 p-4 space-y-1">
                  {door.title && (
                    <h3 className="font-display text-lg font-semibold text-[#3C0B17]">
                      {door.title}
                    </h3>
                  )}
                  {door.text_content && (
                    <p className="text-sm text-[#2B0B13]/85 whitespace-pre-wrap leading-relaxed">
                      {door.text_content}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : door.content_type === 'voice_note' ? (
            <div className="rounded-2xl bg-white/85 border border-[#C89B3C]/35 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#153827] text-[#E5C16C] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#3C0B17]">
                    {door.title || `A voice note from ${senderName}`}
                  </h3>
                  <p className="text-xs text-[#4A0E1B]/70">
                    Press play to listen
                  </p>
                </div>
              </div>

              {door.media_url ? (
                <audio src={door.media_url} controls className="w-full" />
              ) : (
                <p className="text-sm text-[#9E1B24]">
                  Audio link unavailable. Refresh to fetch a fresh link.
                </p>
              )}

              {door.text_content && (
                <p className="text-sm text-[#2B0B13]/85 whitespace-pre-wrap leading-relaxed pt-1 border-t border-[#4A0E1B]/10">
                  {door.text_content}
                </p>
              )}
            </div>
          ) : (
            /* Voucher */
            <div className="rounded-2xl bg-gradient-to-br from-[#FFFDF8] to-[#F3E6CC] border-2 border-[#C89B3C] p-3 shadow-md">
              <div className="rounded-xl border border-dashed border-[#9E1B24]/45 p-5 text-center space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#9E1B24]">
                  <Ticket className="w-4 h-4" aria-hidden="true" />
                  <span>Personal Gift Voucher</span>
                </div>
                <h3 className="font-display text-2xl font-bold text-[#3C0B17] text-balance">
                  {door.title || 'A special treat'}
                </h3>
                {door.text_content && (
                  <p className="text-sm text-[#2B0B13]/85 whitespace-pre-wrap leading-relaxed max-w-sm mx-auto">
                    {door.text_content}
                  </p>
                )}
                {door.voucher_code && (
                  <div className="inline-block rounded-lg bg-[#4A0E1B]/8 px-3.5 py-1.5 text-xs font-mono font-semibold text-[#4A0E1B]">
                    {door.voucher_code}
                  </div>
                )}
                <div className="pt-2 border-t border-[#C89B3C]/30 flex items-center justify-between text-xs text-[#4A0E1B]/75">
                  <span>For {recipientName}</span>
                  <span className="font-handwritten text-lg text-[#9E1B24]">
                    Redeemable with {senderName}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 pb-6 pt-2 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-[#4A0E1B] text-[#FAF5EB] text-sm font-medium hover:bg-[#5E1424] transition-colors"
          >
            {door.is_unlocked ? 'Back to calendar' : 'Close'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
